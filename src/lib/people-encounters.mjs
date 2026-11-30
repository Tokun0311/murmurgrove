// MURMURGROVE_LATENT_ENCOUNTERS_V1
// Only published, explicit archive connections. Dates are record dates, not meetings.
import {personEvidence} from '../../murmurgrove-editor/assets/people-evidence.mjs';
const cache=new WeakMap();
export function buildPeopleTraces(graph,evidence){
 const cached=cache.get(graph);if(cached&&cached.evidence===evidence)return cached.result;
 const records=new Map(graph.records.map(r=>[r.key,r]));
 const traces=new Map(graph.records.filter(r=>r.type==='people').map(r=>[r.id,new Map()]));
 for(const edge of graph.relations){
  if(!['recorded-link','archive-association'].includes(edge.kind))continue;
  const a=records.get(edge.source),b=records.get(edge.target);
  const p=a?.type==='people'?a:b?.type==='people'?b:null;
  const r=p===a?b:p===b?a:null;
  if(!p||!r||!['exhibitions','writing'].includes(r.type))continue;
  const date=String(r.date||'').slice(0,10);
  traces.get(p.id).set(r.key,{key:r.key,title:r.title,path:r.path,type:r.type,evidence:personEvidence(r.type,evidence?.get(r.key),p.id),day:/^\d{4}-\d{2}-\d{2}$/.test(date)&&!isNaN(Date.parse(date))?date:'',engagement:r.type==='writing'?'Writing':r.engagement==='planned'?'Planned':r.engagement==='researched'?'Researched':'Visited'});
 }
 const result=new Map([...traces].map(([id,rows])=>[id,[...rows.values()].sort((a,b)=>b.day.localeCompare(a.day)||a.key.localeCompare(b.key))]));
 cache.set(graph,{evidence,result});return result;
}
export function encounterMeta(id,traces){
 const rows=(traces||[]).filter(r=>r.engagement!=='Planned'&&r.day);
 const days=[...new Set(rows.map(r=>r.day))].sort();
 return {id,first:days[0]||'',last:days.at(-1)||'',days:days.length};
}
export function encounterPools(people){
 const tie=(a,b)=>a.id.localeCompare(b.id,'en');
 return [
  people.filter(p=>p.first).sort((a,b)=>b.first.localeCompare(a.first)||tie(a,b)).slice(0,12),
  people.filter(p=>p.days>=2).sort((a,b)=>b.last.localeCompare(a.last)||tie(a,b)).slice(0,12),
  [...people].sort((a,b)=>(a.last||'').localeCompare(b.last||'')||tie(a,b))
 ];
}
export function chooseEncounters(pools,step=0){
 const used=new Set(),slots=[];
 for(let i=0;i<pools.length;i++){
  const pool=pools[i];let chosen;
  for(let k=0;k<pool.length;k++){const p=pool[(step+k)%pool.length];if(!used.has(p.id)){chosen=p;break;}}
  if(chosen){used.add(chosen.id);slots.push({slot:i,...chosen});}
 }
 return slots;
}
