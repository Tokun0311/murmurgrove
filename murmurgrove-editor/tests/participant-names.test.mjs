import test from 'node:test';import assert from 'node:assert/strict';import {parseParticipantList,planParticipants,splitParticipantName,participantSignature} from '../assets/participant-names.mjs';
const input=`- **青野真澄** (Masumi Aono)
- **浅山夏音** (Canon Asayama)
- **飯田竜太** (Ryuta Iida)
- **石井琢郎** (Takuro Ishii)
- **大槻孝之** (Takayuki Ohtsuki)
- **海崎三郎** (Saburo Kaizaki)
- **金沢健一** (Kenichi Kanazawa)
- **キンシンヨウ** (JIN XINYANG)
- **鞍掛純一** (Junichi Kurakake)
- **小林紗己** (Saki Kobayashi)
- **小番凛太朗** (Rintaro Kotsugai)
- **菅沼緑** (Roku Suganuma)
- **鈴木麻弓** (Mayumi Suzuki)
- **テーケンシ** (DING JIANXIN)
- **寺内曜子** (Yoko Terauchi)
- **伴野乃花** (Nonoka Ban)
- **平林洋** (Yo Hirabayashi)
- **古井彩夏** (Ayaka Furui)
- **細井篤** (Atsushi Hosoi)
- **松本涼** (Ryo Matsumoto)
- **望月集** (Shu Mochizuki)
- **弓良麻由子** (Mayuko Yumira)
- **リハクシン** (LI BOCHEN)
- **LIU RUIQI** (リュウ ズイキ)
- **リショウエイ** (Lee Shang Ying)
- **土谷武** (Takeshi Tsuchitani) `;
const names=s=>parseParticipantList(s).names;const id=async s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'people-hash';
const plan=(s,p=[],n=[],d=[],l=[])=>planParticipants(names(s),p,n,d,l,id);
test('all 26 supplied names, 21 native forms and five kana aliases',()=>{const p=names(input);assert.equal(p.length,26);assert.equal(p.filter(x=>x.nativeName).length,21);assert.equal(p.filter(x=>x.alternativeNames.length).length,5);assert.deepEqual(p[0],{original:'青野真澄 (Masumi Aono)',name:'Masumi Aono',nativeName:'青野真澄',alternativeNames:[]});assert.deepEqual(p[23].alternativeNames,['リュウ ズイキ']);assert.equal(p[25].name,'Takeshi Tsuchitani');assert.equal(p[7].name,'JIN XINYANG');assert.equal(p[7].nativeName,'');});
test('all 26 create single new candidates',async()=>{const p=await plan(input);assert.equal(p.length,26);assert.ok(p.every(x=>x.status==='new'));assert.equal(new Set(p.map(x=>x.slug)).size,26);});
test('fullwidth and reversed order',()=>{assert.equal(splitParticipantName('Masumi Aono（青野真澄）').nativeName,'青野真澄');assert.equal(splitParticipantName('青野真澄（Masumi Aono）').name,'Masumi Aono');});
test('preserves collectives and qualifier parentheses',()=>{for(const x of ['Artist A & Artist B','Collective (Paris)','A & B (共同制作)','青野真澄','ジャン・デュポン'])assert.equal(splitParticipantName(x).name,x);assert.equal(names('ジャン・デュポン').length,1);});
test('normal delimiters, quotes, no phantom entries',()=>{assert.equal(names('Artists: Alice, Bob; Carol\n- **Dan**\n"Doe, Jane"\nほか').length,5);assert.throws(()=>names('A (B'));});
test('equivalent bilingual rows deduplicate, reverse order',()=>{const p=parseParticipantList('青野真澄 (Masumi Aono)\nMasumi Aono（青野真澄）');assert.equal(p.names.length,1);assert.equal(p.duplicates.length,1);});
test('matches native, roman and tagged aliases without rewriting existing',async()=>{const [r]=await plan('青野真澄 (Masumi Aono)',[{slug:'aono',title:'Aono Masumi',fields:{alternativeNames:['ja: 青野真澄']}}]);assert.equal(r.slug,'aono');assert.equal(r.status,'existing');assert.equal(r.title,'Aono Masumi');});
test('conflicting bilingual identities cannot be added',async()=>{const [r]=await plan('青野真澄 (Masumi Aono)',[{slug:'a',title:'青野真澄'},{slug:'b',title:'Masumi Aono'}]);assert.equal(r.status,'conflict');});
test('staged aliases and private drafts are respected',async()=>{assert.equal((await plan('青野真澄 (Masumi Aono)',[],[{type:'people',slug:'a',name:'Masumi Aono',nativeName:'青野真澄'}]))[0].status,'staged');assert.equal((await plan('青野真澄 (Masumi Aono)',[],[],[{slug:'a',title:'青野真澄'}]))[0].status,'conflict');});
test('overlapping different rows are both held for review',async()=>{const r=await plan('青野真澄 (Masumi Aono)\n別人 (Masumi Aono)');assert.ok(r.every(x=>x.status==='conflict'));});
test('preview signature notices changed name fields',async()=>{const r=await plan('青野真澄 (Masumi Aono)');assert.notEqual(participantSignature(r),participantSignature([{...r[0],nativeName:'別人'}]));});

import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createEditor} from '../server.mjs';
test('local API serves parser; full list saves and publishes multilingual fields, documented links and source',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'mg-participant-names-'));let app;
 try{
  for(const t of ['people','institutions','exhibitions','concepts','writing'])await fs.mkdir(path.join(root,'src/data',t),{recursive:true});
  await fs.writeFile(path.join(root,'src/content.config.ts'),'// fixture');
  app=await createEditor({root,port:0,privateRoot:path.join(root,'.private')});const base=app.address;
  const asset=await fetch(base+'/assets/participant-names.mjs');assert.equal(asset.status,200);assert.match(asset.headers.get('content-type'),/javascript/);assert.match(await asset.text(),/splitParticipantName/);
  const get=async route=>(await fetch(base+route)).json();const token=(await get('/api/bootstrap')).token;
  const post=async(route,p)=>{const r=await fetch(base+route,{method:'POST',headers:{'content-type':'application/json',origin:base,'x-editor-token':token},body:JSON.stringify(p)});return {status:r.status,data:await r.json()}};
  const rows=await plan(input),ids=rows.map(r=>r.slug),bundle=rows.map(r=>({type:'people',slug:r.slug,name:r.name,nativeName:r.nativeName,alternativeNames:r.alternativeNames,body:'',kind:'other',reviewed:true}));
  const event={type:'exhibitions',slug:'bilingual-list',fields:{title:'Test exhibition',engagement:'visited',visitedOn:'2026-11-30',region:'Tokyo',location:'Test venue',kind:'exhibition',artists:ids,documentedArtists:ids,encounteredArtists:[],participantSources:['Test catalogue, p. 1']},body:'Original note.',bundle,confirmPublic:true};
  const res=await post('/api/bundle-publish',event);assert.equal(res.status,200,JSON.stringify(res.data));
  const ex=await get('/api/record?type=exhibitions&slug=bilingual-list');assert.equal(ex.fields.artists.length,26);assert.deepEqual(ex.fields.documentedArtists,ids);assert.deepEqual(ex.fields.participantSources,event.fields.participantSources);assert.deepEqual(ex.fields.encounteredArtists,[]);
  for(const r of rows){const p=await get('/api/record?type=people&slug='+r.slug);assert.equal(p.fields.name,r.name);assert.equal(p.fields.nativeName||'',r.nativeName);assert.deepEqual(p.fields.alternativeNames||[],r.alternativeNames);}
  const existing=(await get('/api/records?type=people')).items;assert.ok((await plan(input,existing,[],[],ids)).every(r=>r.status==='linked'));
 }finally{await app?.close();await fs.rm(root,{recursive:true,force:true});}
});
