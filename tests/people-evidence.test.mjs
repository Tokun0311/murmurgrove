import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {personEvidence,evidenceCounts,evidenceDots,priorPresences} from '../murmurgrove-editor/assets/people-evidence.mjs';
import {buildPeopleTraces} from '../src/lib/people-encounters.mjs';import {createEditor} from '../murmurgrove-editor/server.mjs';import {buildGraph,readArchive} from '../murmurgrove-editor/research-core.mjs';
test('evidence is specific to one record, no implicit encounter or writing from reverse links',()=>{
 const f={artists:['a','b'],documentedArtists:['a','b'],participantSources:['Official catalogue'],encounteredArtists:['a']};
 assert.equal(personEvidence('exhibitions',f,'a'),'encountered');assert.equal(personEvidence('exhibitions',f,'b'),'documented');assert.equal(personEvidence('exhibitions',{artists:['a']},'a'),'documented');assert.equal(personEvidence('exhibitions',{...f,participantSources:[]},'b'),'documented');assert.equal(personEvidence('exhibitions',{...f,engagement:'planned'},'a'),'documented');assert.equal(personEvidence('writing',{linkedPeople:['a']},'a'),'engaged');assert.equal(personEvidence('writing',{linkedPeople:[]},'a'),'unspecified');
});
test('compressed symbols preserve each existing kind, at most seven, exact counts deduplicate plans',()=>{
 for(const n of [1,3,10,100,1000,1000000]){const c={documented:n,encountered:1,engaged:1,unspecified:1},d=evidenceDots(c);assert.ok(d.length<=7);assert.equal(new Set(d).size,4);}
 assert.deepEqual(evidenceCounts([{key:'x',evidence:'documented'},{key:'x',evidence:'documented'},{key:'y',evidence:'encountered',engagement:'Planned'},{key:'z'}]),{documented:1,encountered:0,engaged:0,unspecified:1});
});
test('Archive Echo excludes current and private writing, keeps older documented artist links',()=>{
 const e=[{slug:'old',title:'Old',fields:{artists:['a'],visitedOn:'2026-01-01'}},{slug:'current',fields:{artists:['a']}},{slug:'other',fields:{artists:['b']}}],w=[{slug:'note',fields:{linkedPeople:['a'],date:'2027-02-01'}},{slug:'private',fields:{linkedPeople:['a'],draft:true}}];
 assert.deepEqual(priorPresences(e,w,{slug:'a'},'current').map(r=>[r.slug,r.evidence]),[['note','engaged'],['old','documented']]);
});
test('Editor serves new module, saves public evidence with old notes, rejects false or orphaned flags, supports bundled people and writing',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'mg-evidence-'));let app;
 try{for(const t of ['exhibitions','people','institutions','concepts','writing'])await fs.mkdir(path.join(root,'src/data',t),{recursive:true});await fs.writeFile(path.join(root,'src/content.config.ts'),'// fixture');await fs.writeFile(path.join(root,'src/data/people/a.md'),'---\nname: A\n---\n\n');
 app=await createEditor({root,port:0,privateRoot:path.join(root,'.private')});const base=app.address, get=async route=>(await fetch(base+route)).json(),token=(await get('/api/bootstrap')).token;
 const asset=await fetch(base+'/assets/people-evidence.mjs');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);
 const post=async(route,p)=>{const r=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json',origin:base,'x-editor-token':token},body:JSON.stringify(p)});return {status:r.status,data:await r.json()}};
 const fields={title:'Show',region:'Tokyo',location:'Venue',kind:'exhibition',visitedOn:'2026-11-27',artists:['a']};const pub=(slug,f,hash)=>post('/api/publish',{type:'exhibitions',slug,fields:{...fields,...f},hash,body:'Original note.',confirmPublic:true});
 assert.equal((await pub('old',{})).status,200);assert.equal((await pub('bad',{documentedArtists:['a']})).status,422);assert.equal((await pub('bad',{encounteredArtists:['b']})).status,422);assert.equal((await pub('bad',{engagement:'planned',visitedOn:'',encounteredArtists:['a']})).status,422);
 const doc=await get('/api/record?type=exhibitions&slug=old');assert.equal((await pub('old',{documentedArtists:['a'],participantSources:['Official programme'],encounteredArtists:['a']},doc.hash)).status,200);
 const saved=await get('/api/record?type=exhibitions&slug=old');assert.deepEqual(saved.fields.documentedArtists,['a']);assert.deepEqual(saved.fields.encounteredArtists,['a']);assert.match(saved.body,/Original note/);
 const b=await post('/api/bundle-publish',{type:'exhibitions',slug:'batch',fields:{...fields,artists:['a','b'],documentedArtists:['a','b'],participantSources:['https://example.org/programme']},body:'',confirmPublic:true,bundle:[{type:'people',slug:'b',name:'B',kind:'other',body:'',reviewed:true}]});assert.equal(b.status,200,JSON.stringify(b.data));
 assert.equal((await post('/api/publish',{type:'writing',slug:'essay',fields:{title:'Essay',date:'2026-11-29',description:'Test',linkedPeople:['a']},body:'A is discussed.',confirmPublic:true})).status,200);
 const graph=await buildGraph(root),evidence=new Map((await readArchive(root)).map(r=>[r.key,r.fields])),traces=buildPeopleTraces(graph,evidence).get('a');assert.deepEqual(evidenceCounts(traces),{documented:1,encountered:1,engaged:1,unspecified:0});
 assert.equal((await pub('old',{documentedArtists:['a'],participantSources:['Official programme'],encounteredArtists:[]},saved.hash)).status,200);const newer=await get('/api/record?type=exhibitions&slug=old');assert.deepEqual(newer.fields.encounteredArtists,[]);
 }finally{await app?.close();await fs.rm(root,{recursive:true,force:true});}
});

test('legacy default does not invent participant sources or classify unrelated people',()=>{const fields={artists:['a'],curators:['b']};assert.equal(personEvidence('exhibitions',fields,'a'),'documented');assert.equal(personEvidence('exhibitions',fields,'b'),'unspecified');assert.equal(personEvidence('exhibitions',{},'a'),'unspecified');assert.equal(personEvidence('writing',{},'a'),'unspecified');assert.deepEqual(fields,{artists:['a'],curators:['b']});});
