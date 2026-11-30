import {readArchive} from '../../murmurgrove-editor/research-core.mjs';
// Only public source records; private drafts/research questions are never read.
export const peopleEvidenceSource=new Map((await readArchive(process.cwd())).filter(r=>['exhibitions','writing'].includes(r.type)).map(r=>[r.key,r.fields]));
