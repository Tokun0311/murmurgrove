// Recognise only explicit bilingual pairs. Never split collaboration identities.
const east=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const latin=/\p{Script=Latin}/u;
const norm=s=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
const split=s=>s.normalize('NFKC').split(/\s*(?:\+|&|×)\s*|\s+with\s+/iu).map(x=>x.trim());
const latinOnly=s=>latin.test(s)&&!east.test(s)&&/^[\p{Script=Latin}\p{M}\d\s.'’ʼ\-+&×]+$/u.test(s);
const eastOnly=s=>east.test(s)&&/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{M}\s・･ー々]+$/u.test(s);
function pair(primary,local){
 if(!latinOnly(primary)||!east.test(local))return false;
 const a=split(primary),b=split(local);
 if(a.length===1&&eastOnly(local))return !/^(?:共同制作|共同製作|合作|コラボレーション|共同研究)$/u.test(local.trim());
 if(a.length!==b.length||a.length<2)return false;
 return b.every((v,i)=>eastOnly(v)||(latinOnly(v)&&norm(v)===norm(a[i])));
}
export function bilingualName(value){
 const m=String(value??'').trim().match(/^([^()（）]+?)\s*[（(]([^()（）]+)[）)]$/u);if(!m)return null;
 const a=m[1].trim(),b=m[2].trim();if(pair(a,b))return {primary:a,local:b};if(pair(b,a))return {primary:b,local:a};return null;
}
