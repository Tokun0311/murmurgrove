// A bounded, non-ranking trace indicator and uniform Fisher-Yates permutation.
export function traceCount(traces=[]){return new Set(traces.filter(t=>t.engagement!=='Planned').map(t=>t.key)).size;}
export function traceDots(count){return [1,2,4,8,20,60,200].filter(n=>count>=n).length;}
export function driftOrder(items,previousFirst='',key=x=>x,random=Math.random){
 const a=[...items];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
 // Avoid immediately repeating the same first entry when a new permutation is requested.
 if(a.length>1&&key(a[0])===previousFirst){const j=1+Math.floor(random()*(a.length-1));[a[0],a[j]]=[a[j],a[0]];}
 return a;
}
