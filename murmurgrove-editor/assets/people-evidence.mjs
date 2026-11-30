// Explicit evidence, never inferred from co-participation or a name mention.
export const evidenceKinds=['documented','encountered','engaged','unspecified'];
export const evidenceLabels={documented:'Documented',encountered:'Encountered',engaged:'Engaged',unspecified:'Unspecified'};
const arr=v=>Array.isArray(v)?v:[];
export function personEvidence(type,fields={},id){
 if(type==='writing')return arr(fields.linkedPeople).includes(id)?'engaged':'unspecified';
 if(type!=='exhibitions'||!arr(fields.artists).includes(id))return 'unspecified';
 if(fields.engagement!=='planned'&&arr(fields.encounteredArtists).includes(id))return 'encountered';
 if(arr(fields.documentedArtists).includes(id)&&arr(fields.participantSources).some(s=>typeof s==='string'&&s.trim()))return 'documented';
 return 'unspecified';
}
export function evidenceCounts(traces=[]){
 const counts=Object.fromEntries(evidenceKinds.map(k=>[k,0]));const seen=new Set();
 for(const t of traces){if(t.engagement==='Planned'||seen.has(t.key))continue;seen.add(t.key);counts[evidenceKinds.includes(t.evidence)?t.evidence:'unspecified']++;}
 return counts;
}
export function evidenceDots(counts){
 const types=evidenceKinds.filter(k=>counts[k]>0),n=types.reduce((s,k)=>s+counts[k],0);
 if(!n)return [];
 const budget=Math.max(types.length,[1,2,4,8,20,60,200].filter(x=>n>=x).length),allocated=Object.fromEntries(types.map(k=>[k,1]));
 while(Object.values(allocated).reduce((a,b)=>a+b,0)<budget){const k=types.filter(k=>allocated[k]<counts[k]).sort((a,b)=>counts[b]/(allocated[b]+1)-counts[a]/(allocated[a]+1))[0];if(!k)break;allocated[k]++;}
 return types.flatMap(k=>Array(allocated[k]).fill(k));
}
export function evidenceSummary(counts){return evidenceKinds.filter(k=>counts[k]).map(k=>`${evidenceLabels[k]} ${counts[k]}`).join(' · ');}
export function priorPresences(exhibitions=[],writing=[],person={},currentSlug=''){
 const id=person.slug, f=person.fields||{};if(!id)return [];
 const rows=[];for(const [type,items] of [['exhibitions',exhibitions],['writing',writing]])for(const r of items){
  const rf=r.fields||{};if(type==='exhibitions'&&r.slug===currentSlug||type==='writing'&&(rf.draft===true||rf.draft==='true'))continue;
  const direct=type==='exhibitions'?[...arr(rf.artists),...arr(rf.curators),...arr(rf.linkedPeople)]:arr(rf.linkedPeople);
  if(!direct.includes(id)&&!arr(f[type==='exhibitions'?'linkedExhibitions':'linkedWriting']).includes(r.slug))continue;
  const date=String((type==='writing'?rf.date:rf.engagement==='planned'?rf.recordedOn:rf.engagement==='researched'?rf.researchOn:rf.visitedOn)||'').slice(0,10);
  rows.push({type,slug:r.slug,title:r.title,date,evidence:personEvidence(type,rf,id),planned:type==='exhibitions'&&rf.engagement==='planned'});
 }
 return rows.sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
}
