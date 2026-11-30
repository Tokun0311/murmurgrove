export function visitStatus(value){return ['visited','researched','unspecified'].includes(value)?value:'unspecified';}
export function visitLabel(value){return {visited:'Visited',researched:'Research / reference only',unspecified:'Visit not specified'}[visitStatus(value)];}
// Explicit snapshot migration only. Never overwrite a manual status or modify the body.
export function addVisitStatus(text,status){
 if(!['visited','researched'].includes(status))throw Error('Invalid initial status');
 const head=text.match(/^(\uFEFF?---\r?\n)([\s\S]*?)(^---(?:\r?\n|$))/m);
 if(!head||head.index!==0)throw Error('Invalid institution frontmatter');
 if(/^visitStatus\s*:/m.test(head[2]))return text;
 const eol=head[1].endsWith('\r\n')?'\r\n':'\n';
 return head[1]+'visitStatus: '+status+eol+text.slice(head[1].length);
}
