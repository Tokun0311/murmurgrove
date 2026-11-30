import test from 'node:test';import assert from 'node:assert/strict';
import {buildPeopleTraces,encounterMeta,encounterPools,chooseEncounters} from '../src/lib/people-encounters.mjs';
const records=[{key:'people:a',type:'people',id:'a'},{key:'people:b',type:'people',id:'b'},{key:'people:c',type:'people',id:'c'},...['2025-01-01','2026-02-03','2027-03-01'].map((date,i)=>({key:'exhibitions:'+i,type:'exhibitions',date,title:'Ex '+i,path:'/exhibitions/'+i+'/',engagement:i===2?'planned':'visited'})),{key:'writing:w',type:'writing',date:'2026-02-03',title:'Essay',path:'/writing/w/'}];
const edge=(source,target,kind='recorded-link')=>({source,target,kind});
const graph={records,relations:[edge('exhibitions:0','people:a'),edge('exhibitions:1','people:a'),edge('people:a','exhibitions:1','archive-association'),edge('exhibitions:2','people:b'),edge('people:a','writing:w','archive-association'),edge('people:c','writing:w','interpretive'),edge('people:c','writing:private','archive-association')]};
test('deduplicates explicit links, excludes speculative and missing records',()=>{const t=buildPeopleTraces(graph);assert.equal(t.get('a').length,3);assert.equal(t.get('c').length,0);});
test('planned and same-day records do not create repeat encounters',()=>{const t=buildPeopleTraces(graph);assert.deepEqual(encounterMeta('a',t.get('a')),{id:'a',first:'2025-01-01',last:'2026-02-03',days:2});assert.equal(encounterMeta('b',t.get('b')).days,0);});
test('no duplicate names in a selection or invented repeats',()=>{const t=buildPeopleTraces(graph);const p=encounterPools([...t].map(([id,r])=>encounterMeta(id,r)));for(let s=0;s<20;s++){const out=chooseEncounters(p,s);assert.equal(new Set(out.map(x=>x.id)).size,out.length);assert.ok(out.filter(x=>x.slot===1).every(x=>x.days>=2));}assert.equal(chooseEncounters([[],[],[]]).length,0);});
test('all people remain eligible for rediscovery at scale',()=>{const p=encounterPools(Array.from({length:1000},(_,i)=>({id:String(i),first:'',last:'',days:0})));assert.equal(new Set(Array.from({length:1000},(_,i)=>chooseEncounters(p,i)[0].id)).size,1000);});

import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createEditor} from '../murmurgrove-editor/server.mjs';
test('Editor can save, reopen, and clear optional research context without changing person ID or notes',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'mg-context-'));let app;
 try{
  for(const t of ['exhibitions','people','institutions','concepts','writing'])await fs.mkdir(path.join(root,'src/data',t),{recursive:true});
  await fs.writeFile(path.join(root,'src/content.config.ts'),'// fixture');
  await fs.writeFile(path.join(root,'src/data/people/example.md'),'---\nname: Example\nkind: artist\n---\n\nOriginal notes.\n');
  app=await createEditor({root,port:0,openBrowser:false,privateRoot:path.join(root,'.private')});
  const base=app.address,token=(await (await fetch(base+'/api/bootstrap')).json()).token;
  const get=async()=>await (await fetch(base+'/api/record?type=people&slug=example')).json();
  const save=async(doc,context)=>await fetch(base+'/api/publish',{method:'POST',headers:{'content-type':'application/json',origin:base,'x-editor-token':token},body:JSON.stringify({type:'people',slug:'example',hash:doc.hash,fields:{...doc.fields,researchContext:context},body:doc.body,confirmPublic:true})});
  let doc=await get();assert.equal((await save(doc,'影像与公共空间')).status,200);doc=await get();assert.equal(doc.fields.researchContext,'影像与公共空间');assert.match(doc.body,/Original notes/);
  assert.equal((await save(doc,'')).status,200);doc=await get();assert.ok(!doc.fields.researchContext);assert.match(doc.body,/Original notes/);
 }finally{await app?.close();await fs.rm(root,{recursive:true,force:true});}
});
