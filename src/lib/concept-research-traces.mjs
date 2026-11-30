// Read-only projection of current, explicitly approved claims. No automatic text mining.
export function conceptResearchTraces(graph,id){
 const key='concepts:'+id,records=new Map(graph.records.map(r=>[r.key,r]));
 const claims=new Map((graph.claims||[]).filter(c=>c.reviewStatus==='current').map(c=>[c.id,c]));
 const result=new Map();
 for(const e of graph.relations){
  if(e.target!==key||e.source===key)continue;
  for(const p of e.provenance||[]){
   if(p.method!=='reviewed-claim')continue;
   const c=claims.get(p.claimId);if(!c||c.target.type!=='concepts')continue;
   const source=records.get(c.source.type+':'+c.source.id);
   if(!source||source.engagement==='planned')continue;
   result.set(c.id,{id:c.id,source,kind:c.kind,evidence:c.evidence,reason:c.reason,at:c.at,originalTarget:c.target.id});
  }
 }
 return [...result.values()].sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))||a.id.localeCompare(b.id));
}
