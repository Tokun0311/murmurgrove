import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
export const fingerprint=b=>createHash('sha256').update(b).digest('hex');
const read=async file=>{try{return await fs.readFile(file)}catch(e){if(e.code==='ENOENT')return null;throw e;}};
const safe=s=>typeof s==='string'&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=100;
const bodyKey=s=>String(s??'').replace(/\r\n/g,'\n').replace(/^\n+/,'').trimEnd();
const meaningful=f=>Object.fromEntries(Object.entries(f).filter(([,v])=>v!==undefined&&v!==null&&v!==''&&!(Array.isArray(v)&&!v.length)));
export function equivalentDraft(d,record,normalise){
 if(!d||!record||d.type!==record.type||d.slug!==record.slug||d.bundle?.length)return false;
 try{
  // Compare supported normalized fields, but never ignore unknown private metadata.
  const a=normalise(d.type,d.fields||{},{strict:true}),b=normalise(d.type,record.fields||{},{strict:true});
  if(Object.keys(meaningful(d.fields||{})).some(k=>!Object.hasOwn(a,k)))return false;
  return isDeepStrictEqual(meaningful(a),meaningful(b))&&bodyKey(d.body)===bodyKey(record.body);
 }catch{return false;}
}
async function moveIfUnchanged(privateDir,type,slug,expected){
 if(!safe(type)||!safe(slug))throw Error('Invalid draft identity');const file=path.join(privateDir,'drafts',type,slug+'.json');const bytes=await read(file);if(!bytes||fingerprint(bytes)!==expected)return false;
 const out=path.join(privateDir,'published-draft-backups',type,slug+'-'+Date.now()+'-'+randomUUID()+'.json');await fs.mkdir(path.dirname(out),{recursive:true});
 // Server serializes draft writes. A backup remains private; no original text is deleted.
 await fs.rename(file,out);return true;
}
export async function archiveAfterPublish(privateDir,p,normalise,cleanBundle){
 const result={archived:0,warnings:[]};
 const tryMove=async(type,slug,expected,submitted)=>{try{if(!safe(type)||!safe(slug))return;const bytes=await read(path.join(privateDir,'drafts',type,slug+'.json'));if(!bytes)return;const d=JSON.parse(bytes.toString('utf8'));if(d.type!==type||d.slug!==slug)return;
  let matches=expected===fingerprint(bytes);if(!matches&&submitted){const base={...d,bundle:[]},next={...submitted,bundle:[]};matches=equivalentDraft(base,next,normalise)&&isDeepStrictEqual(cleanBundle(d.bundle||[]),cleanBundle(submitted.bundle||[]));}
  if(matches){if(await moveIfUnchanged(privateDir,type,slug,fingerprint(bytes)))result.archived++;}else result.warnings.push('Kept separate draft: '+type+'/'+slug);
 }catch(e){result.warnings.push('Draft retained: '+type+'/'+slug+' ('+e.message+')');}};
 await tryMove(p.type,p.slug,p.draftFingerprint,p);
 for(const n of p.bundle||[])if(n.sourceDraftHash)await tryMove(n.type,n.slug,n.sourceDraftHash,null);
 return result;
}
export async function cleanPublishedCopies(root,privateDir,types,normalise,parseRecord){
 const result={archived:0,retained:0,warnings:[]};
 for(const type of types){const dir=path.join(privateDir,'drafts',type);let names;try{names=await fs.readdir(dir)}catch(e){if(e.code==='ENOENT')continue;throw e;}
 for(const name of names){if(!name.endsWith('.json'))continue;const slug=name.slice(0,-5);if(!safe(slug))continue;try{const bytes=await read(path.join(dir,name)),pub=await read(path.join(root,'src/data',type,slug+'.md'));if(!bytes||!pub){result.retained++;continue;}const d=JSON.parse(bytes.toString('utf8'));const record={type,slug,...parseRecord(pub.toString('utf8'))};if(equivalentDraft(d,record,normalise)&&await moveIfUnchanged(privateDir,type,slug,fingerprint(bytes)))result.archived++;else result.retained++;}catch(e){result.retained++;result.warnings.push(type+'/'+slug+': '+e.message);}}
 }return result;
}
