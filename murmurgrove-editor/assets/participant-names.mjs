// MURMURGROVE_COLLABORATION_NAMES_V1
import {bilingualName} from './bilingual-name.mjs';
// Local deterministic parser. No translation, identity inference, or network.
export const nameKey=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}\p{Cf}]+/gu,'');
const clean=s=>String(s).trim().replace(/^(?:[-*+]\s+|[•・●]\s*|\d{1,3}[.)、]\s+)/,'').replace(/\*\*([^*]+)\*\*|__([^_]+)__/g,(_,a,b)=>a??b).replace(/\s+/g,' ').trim();
const latin=s=>/\p{Script=Latin}/u.test(s)&&!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(s)&&/^[\p{Script=Latin}\p{M}\s.'’ʼ\-]+$/u.test(s);
const east=s=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(s)&&/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{M}\s・･ー々]+$/u.test(s);
export function splitParticipantName(raw){
 const original=clean(raw);const pair=bilingualName(original);if(pair){const local=pair.local;return {original,name:pair.primary,nativeName:/\p{Script=Han}|\p{Script=Hangul}/u.test(local)?local:'',alternativeNames:/\p{Script=Han}|\p{Script=Hangul}/u.test(local)?[]:[local]};}const m=original.match(/^([^()（）]+?)\s*[（(]([^()（）]+)[）)]$/u);let name=original,nativeName='',alternativeNames=[];
 if(m){const a=clean(m[1]),b=clean(m[2]);if((latin(a)&&east(b))||(east(a)&&latin(b))){name=latin(a)?a:b;const local=east(a)?a:b;if(/\p{Script=Han}|\p{Script=Hangul}/u.test(local)){nativeName=local;}else{alternativeNames=[local];}}}
 return {original,name,nativeName,alternativeNames};
}
export function parseParticipantList(raw){
 const text=String(raw||'').replace(/\r\n?/g,'\n').replace(/^\s*(?:participating artists|artists|参展艺术家|参加アーティスト)\s*[:：]\s*/i,'');
 const parts=[];let chunk='',quote='',stack=[];const opens={'(':')','（':'）','[':']','［':'］','【':'】'},close=new Set(Object.values(opens));
 const flush=()=>{const v=clean(chunk);chunk='';if(v&&!/^(?:and more|and others|etc\.?|其他|等|ほか|…|\.\.\.)[.!。]?$/i.test(v))parts.push(v);};
 for(const c of text){if(quote){if(c===quote)quote='';else chunk+=c;continue;}if(c==='"'||c==='“'){quote=c==='“'?'”':'"';continue;}if(opens[c]){stack.push(opens[c]);chunk+=c;continue;}if(close.has(c)){if(stack.pop()!==c)throw Error('Unbalanced brackets / 括号不匹配，请检查名单。');chunk+=c;continue;}if(!stack.length&&/[,，、;；\n\t]/.test(c)){flush();continue;}chunk+=c;}
 if(stack.length||quote)throw Error('Unclosed brackets or quotation marks / 请检查括号或引号。');flush();
 const names=[],duplicates=[],seen=new Set();for(const raw of parts){if(raw.length>300)throw Error('One name is too long / 单个名称过长。');const p=splitParticipantName(raw);const key=JSON.stringify([nameKey(p.name),nameKey(p.nativeName),p.alternativeNames.map(nameKey)]);if(!nameKey(p.name))continue;if(seen.has(key)){duplicates.push(raw);continue;}seen.add(key);names.push(p);}
 if(names.length>300)throw Error('At most 300 names per import / 单批最多 300 个名称。');return {names,duplicates};
}
export function participantKeys(p){return [...new Set([p.name,p.nativeName,...(p.alternativeNames||[])].map(nameKey).filter(Boolean))];}
export function rowKeys(row){const f=row.fields||{};return [...new Set([row.title,row.slug,f.name,f.nativeName,f.reading,f.sortName,...(Array.isArray(f.aliases)?f.aliases:[]),...(Array.isArray(f.alternativeNames)?f.alternativeNames:[])].flatMap(v=>{const s=String(v??'');return [s,...s.split(/\s+[\/／]\s+|\s*／\s*/u).flatMap(v=>[v.replace(/^(?:en|ja|zh)\s*[:：]\s*/i,''),...participantKeys(splitParticipantName(v))])];}).map(nameKey).filter(Boolean))];}
export async function planParticipants(names,published,pending,drafts,linked,makeId){
 const candidates=pending.filter(n=>n.type==='people').map(n=>({slug:n.slug,title:n.name,pending:true,fields:{...n.profile,...n}}));const all=[...published,...candidates];const indexed=all.map(r=>({r,keys:rowKeys(r)}));const privateRows=drafts.map(r=>({r,keys:rowKeys(r)}));const occupied=new Set(all.map(r=>r.slug));const results=[],used=new Map();
 for(const p of names){const keys=participantKeys(p);const base={...p};const matches=indexed.filter(x=>keys.some(k=>x.keys.includes(k)));const privateMatches=privateRows.filter(x=>keys.some(k=>x.keys.includes(k)));const conflict=note=>({...base,status:'conflict',note});
  let row;
  if(matches.length>1)row=conflict('多个可能匹配 / Multiple matches: '+matches.map(x=>x.r.title+' ('+x.r.slug+')').join(', '));
  else if(privateMatches.some(x=>!matches.some(y=>y.r.slug===x.r.slug)))row=conflict('另有私人草稿 / Separate private draft: '+privateMatches.map(x=>x.r.title).join(', '));
  else if(matches.length===1){const hit=matches[0].r;row={...base,slug:hit.slug,title:hit.title,status:linked.includes(hit.slug)?'linked':hit.pending?'staged':'existing'};}
  else{const id=await makeId(p.name);if(occupied.has(id)||privateRows.some(x=>x.r.slug===id||x.keys.includes(nameKey(id))))row=conflict('名称或 ID 冲突 / Name or ID conflict: '+id);else{row={...base,slug:id,title:p.name,status:'new'};}}
  // Do not silently collapse different rows sharing one alias or ID. Both need review.
  const overlap=[...new Set([...keys,...(row.slug?[`id:${row.slug}`]:[])].map(k=>used.get(k)).filter(i=>i!==undefined))];
  if(overlap.length){for(const i of overlap)results[i]={...results[i],status:'conflict',note:'名单内姓名或身份重叠 / Overlapping names in this list'};row=conflict('名单内姓名或身份重叠 / Overlapping names in this list');}
  for(const k of [...keys,...(row.slug?[`id:${row.slug}`]:[])])used.set(k,results.length);results.push(row);
 }
 return results;
}
export function participantSignature(rows){return JSON.stringify(rows.map(({name,nativeName,alternativeNames,slug,title,status,note})=>[name,nativeName,alternativeNames,slug,title,status,note]));}
