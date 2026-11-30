import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
const kinds=new Set(['capture','document','reflect','connect']);
const types=new Set(['exhibitions','people','institutions','concepts','writing']);
const slugOk=s=>typeof s==='string'&&s.length<=100&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
const err=m=>Object.assign(new Error(m),{status:422});
const exists=async p=>{try{await fs.access(p);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}};
export async function workTasks(root,privateDir,p){
 const file=path.join(privateDir,'work-tasks.json');let rows=[];
 try{rows=JSON.parse(await fs.readFile(file,'utf8'));if(!Array.isArray(rows))throw Error('Invalid private task file');}catch(e){if(e.code!=='ENOENT')throw e;}
 if(p.action!=='list'){
  const {type,slug,task}=p;if(!types.has(type)||!slugOk(slug)||!kinds.has(task)||!['keep','complete','reopen'].includes(p.action))throw err('Invalid research task');
  const i=rows.findIndex(r=>r.type===type&&r.slug===slug&&r.task===task);
  if(p.action==='keep'){
   if(!await exists(path.join(root,'src/data',type,slug+'.md'))&&!await exists(path.join(privateDir,'drafts',type,slug+'.json')))throw err('Save this record first.');
   const item={type,slug,task,title:String(p.title||slug).slice(0,300),status:'open',updatedAt:new Date().toISOString()};if(i<0)rows.push(item);else rows[i]={...rows[i],...item};
  }else{if(i<0)throw err('Task not found');rows[i]={...rows[i],status:p.action==='complete'?'completed':'open',updatedAt:new Date().toISOString()};}
  await fs.mkdir(privateDir,{recursive:true});const temp=file+'.'+randomUUID()+'.tmp';try{await fs.writeFile(temp,JSON.stringify(rows,null,2)+'\n',{mode:0o600});await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true});}
 }
 const items=[];for(const r of rows){if(!types.has(r.type)||!slugOk(r.slug)||!kinds.has(r.task))throw Error('Invalid saved task');const draft=await exists(path.join(privateDir,'drafts',r.type,r.slug+'.json')),published=await exists(path.join(root,'src/data',r.type,r.slug+'.md'));items.push({...r,draft,available:draft||published});}
 return {items:items.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))};
}
