// MURMURGROVE_ARTIST_DEFAULT_INLINE_ENCOUNTERS_V1
// MURMURGROVE_MULTILINGUAL_PARTICIPANTS_V1
import {parseParticipantList,planParticipants as planMultilingualParticipants,participantSignature} from './participant-names.mjs';
// MURMURGROVE_INSTITUTION_VISITS_V1
// MURMURGROVE_DOCUMENTED_DEFAULT_V1
// MURMURGROVE_LATENT_ENCOUNTERS_V1
import {ROOT_GROUPS as BUNDLE_GROUPS,ASSOCIATIONS,STAGE_TYPES,PROFILE_KEYS,refKey,recordRefs,reachableBundle,externalBundleRefs,conceptLanguageTag,conceptNameVariants,setConceptLanguage} from './bundle-links.mjs';
import {personEvidence,evidenceLabels,priorPresences} from './people-evidence.mjs';
const LABELS={exhibitions:'Exhibitions',people:'People',institutions:'Institutions',concepts:'Concepts',writing:'Writing'};
const SCHEMA={
  exhibitions:[['title','Exhibition / event title','text'],['engagement','Engagement / 接触方式','select',['visited','researched','planned']],['visitedOn','Visit date','date'],['researchOn','Research date / 研究日期','date'],['plannedOn','Expected visit / 预计参观日期（选填）','date'],['recordedOn','Record date / 档案建立日期','date'],['researchSources','Research sources / 研究来源','text'],['region','Region','text'],['location','Venue / location','text'],['kind','Kind','select',['exhibition','event','biennale','performance','screening','film-viewing','theatre','talk','lecture','field-visit','reading','festival','other']],['verification','Research verification (NOT publication status)','select',['needs-review','recorded']],['exhibitionStart','Exhibition start (optional)','date'],['exhibitionEnd','Exhibition end (optional)','date'],['institution','Main institution','institution'],['artists','Artists and collectives','people'],['curators','Curators / 策展人','people'],['concepts','Related concepts','concepts'],['relatedInstitutions','Other institutions','institutions'],['participantSources','Participant-list sources / 参展名单来源（每行一条）','lines'],["website", "Official website / 官方网站", "text"],["sources", "Sources / 资料来源（每行一条，可为链接或书目）", "lines"]],
  people:[['name','Name / 主姓名（任何语言）','text'],['researchContext','Research context / 研究语境（选填 · 公开）','text'],['nativeName','Native name / 原文姓名（选填）','text'],['alternativeNames','Other names / 其他姓名（逗号分隔）','tags'],['kind','Kind','select',['artist','collective','curator','writer','researcher','architect','designer','critic','other']],['reading','Reading (optional)','text'],['sortName','Sorting name (optional)','text'],["birthYear", "Birth year / 出生年", "text"],["deathYear", "Death year / 去世年", "text"],["birthplace", "Birthplace / 出生地", "text"],["basedIn", "Based in / 活动地区", "text"],["practiceFields", "Fields of practice / 主要领域（逗号分隔）", "tags"],["website", "Official website / 官方网站", "text"],["roles", "Other roles / 其他身份（逗号分隔）", "tags"],["sources", "Sources / 资料来源（每行一条，可为链接或书目）", "lines"]],
  institutions:[['name','Institution name','text'],['visitStatus','Visit status / 到访状态（公开）','select',['','visited','researched','unspecified']],['city','City (optional)','text'],['locationType','Location precision','select',['','site','city','variable']],['address','Address (optional)','text'],['addressStatus','Address status','select',['','verified','needs-review']],['addressSource','Address source URL','text'],['latitude','Latitude (optional)','number'],['longitude','Longitude (optional)','number'],['venueName','Venue name (optional)','text'],['venueAddress','Venue address (optional)','text'],['venueStatus','Venue status','select',['','user-supplied','reference']],['associatedProject','Associated project (optional)','text'],["nativeName", "Native name / 原文名称", "text"],["alternativeNames", "Other names / 别名（逗号分隔）", "tags"],["foundedYear", "Founded / 成立年份", "text"],["closedYear", "Closed / 关闭年份", "text"],["country", "Country / 国家", "text"],["institutionTypes", "Institution types / 机构类型（逗号分隔）", "tags"],["website", "Official website / 官方网站", "text"],["sources", "Sources / 资料来源（每行一条，可为链接或书目）", "lines"]],
  concepts:[['title','Concept title','text'],["nativeName", "Native name / 原文名称", "text"],["alternativeNames", "Other names / 别名（逗号分隔）", "tags"],["theoreticalSource", "Theoretical context / 理论来源", "text"],["sources", "Sources / 资料来源（每行一条，可为链接或书目）", "lines"]],
  writing:[['title','Writing title','text'],['date','Date','date'],['type','Type','text'],['language','Language','select',['EN','JA','ZH','Other']],['description','Short description','text'],['tags','Topics / tags (comma separated)','tags'],["website", "Official website / 官方网站", "text"],["sources", "Sources / 资料来源（每行一条，可为链接或书目）", "lines"]]
};
const $=id=>document.getElementById(id);
const state={type:'exhibitions',token:null,writingRoute:false,lists:{},drafts:{},slug:'',hash:null,mode:'new',view:'published',fields:{},body:'',dirty:false,analysis:null,aiSuggestions:null,analysisNonce:0,analysisTimer:null,reviewSelections:new Set(),newSuggestions:[],createdNewDrafts:new Set(),pendingNodes:[]};
const qs=(o)=>new URLSearchParams(o).toString();
async function api(endpoint,opts){const res=await fetch(endpoint,{cache:'no-store',...opts});let data;try{data=await res.json()}catch{data={error:`HTTP ${res.status}`}}if(!res.ok)throw new Error(data.error||`HTTP ${res.status}`);return data;}
async function post(endpoint,data){return api(endpoint,{method:'POST',headers:{'Content-Type':'application/json','X-Editor-Token':state.token},body:JSON.stringify(data)});}
// MURMURGROVE_EDITOR_V15: non-interrupting notifications and bulk participant intake.
let v15ToastTimer;
function warn(text,error=false){
 const alert=$('alert'),toast=$('editor-toast');
 if(alert){alert.hidden=false;alert.className=error?'error':'';alert.textContent=String(text);}
 if(toast){clearTimeout(v15ToastTimer);toast.hidden=false;toast.dataset.status=error?'error':'notice';$('editor-toast-text').textContent=String(text);v15ToastTimer=setTimeout(()=>{toast.hidden=true;},error?11000:4200);}
 // No scrolling or focus stealing. The full message stays by Publish.
}
function clearWarn(){const a=$('alert'),t=$('editor-toast');if(a)a.hidden=true;if(t)t.hidden=true;clearTimeout(v15ToastTimer);}
function refreshLinkedUI(){for(const node of $('connect-fields').querySelectorAll('[data-field]'))node.refreshLinkedRecords?.();renderBundleReview();refreshV13();}

function participantVariants(row){const f=row.fields||{};return [row.title,row.slug,f.name,f.nativeName,f.reading,f.sortName,...(Array.isArray(f.aliases)?f.aliases:[]),...(Array.isArray(f.alternativeNames)?f.alternativeNames:[])].flatMap(x=>conceptNameVariants([x])).map(bundleNorm).filter(Boolean);}
function conceptVariants(row){const f=row.fields||{};return [...new Set([...participantVariants(row),...conceptNameVariants([row.title,f.title,f.nativeName,...(f.alternativeNames||[])]).map(bundleNorm)])].filter(Boolean);}
async function participantId(name){let id=slugify(name);if(id==='new-record'){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name.normalize('NFKC').toLowerCase()));id='people-'+Array.from(new Uint8Array(bytes)).slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');}return id;}
async function planParticipants(names,published,pending,drafts,linked){return planMultilingualParticipants(names,published,pending,drafts,linked,participantId);}
function participantImport(box){
 const wrap=el('details','v15-bulk');wrap.append(el('summary','','批量添加艺术家 / Paste participant list'));
 const help=el('p','micro-copy','从官网复制整份名单。支持 Markdown、日英双语（两个顺序）、逗号、分号、换行。片假名读音保留为别名；不推测原文姓名。已有档案不自动改名。');
 const input=el('textarea','bundle-input');input.rows=5;input.placeholder='- **青野真澄** (Masumi Aono)\n- LIU RUIQI (リュウ ズイキ)';input.setAttribute('aria-label','Paste participant names');
 const sourceLabel=el('label','micro-copy','Participant-list source / 名单来源（网址或书目）');const source=el('input','bundle-input');source.type='text';source.placeholder='Official exhibition page / catalogue';sourceLabel.append(source);
 const preview=el('button','action-link','Preview matches / 预览匹配');preview.type='button';
 const message=el('p','v15-bulk-message');message.setAttribute('role','status');const results=el('div','v15-bulk-results');
 const controls=el('div','v15-bulk-actions'),allButton=el('button','action-link','Select all available / 全选可添加'),noneButton=el('button','action-link','Clear selection / 取消全选'),apply=el('button','publish','Add selected / 添加所选');for(const b of [allButton,noneButton,apply])b.type='button';controls.append(allButton,noneButton,apply);controls.hidden=true;
 wrap.append(help,input,sourceLabel,preview,message,results,controls);box.append(wrap);
 let rows=[],checks=[],run=0,parsed=null,record=null;
 function selection(){return checks.filter(x=>x.check.checked).map(x=>x.row);}
 function update(){apply.disabled=selection().length===0;apply.textContent='Add selected / 添加所选 ('+selection().length+')';}
 function reset(){run++;rows=[];checks=[];parsed=null;record=null;results.replaceChildren();controls.hidden=true;message.textContent='';preview.disabled=false;}
 input.addEventListener('input',reset);
 allButton.onclick=()=>{for(const x of checks)x.check.checked=true;update();};noneButton.onclick=()=>{for(const x of checks)x.check.checked=false;update();};
 async function freshPlan(list){const [p,d]=await Promise.all([api('/api/records?type=people'),api('/api/drafts?type=people')]);state.lists.people=p.items||[];return planParticipants(list,state.lists.people,state.pendingNodes,d.items||[],state.fields.artists||[]);}
 function show(){results.replaceChildren();checks=[];const counts={existing:0,staged:0,linked:0,new:0,conflict:0};const labels={existing:'已有 / Existing',staged:'已暂存 / Staged',linked:'已关联 / Linked',new:'新候选 / New',conflict:'冲突 / Check'};
  for(const row of rows){counts[row.status]++;const line=el('label','v15-bulk-row');line.dataset.status=row.status;const check=el('input');check.type='checkbox';check.disabled=row.status==='conflict'||(row.status==='linked'&&(state.fields.documentedArtists||[]).includes(row.slug));check.checked=!check.disabled;const label=el('div','v15-bulk-name');label.append(el('strong','',row.name));if(row.nativeName)label.append(el('small','',`Native name / 原文：${row.nativeName}`));if(row.alternativeNames?.length)label.append(el('small','',`Aliases / 别名：${row.alternativeNames.join(' · ')}`));if(row.status==='existing'||row.status==='linked'||row.status==='staged')label.append(el('small','','Existing names are preserved / 保留已有姓名'));if(row.title&&row.title!==row.name)label.append(el('small','',`→ ${row.title}`));if(row.note)label.append(el('small','',row.note));line.append(check,label,el('span','v15-match-status',labels[row.status]));results.append(line);if(!check.disabled){checks.push({row,check});check.onchange=update;}}
  message.textContent=`${rows.length} 个名称 · ${counts.existing} 已有 · ${counts.new} 新候选 · ${counts.linked+counts.staged} 已关联或暂存 · ${counts.conflict} 需处理 · ${parsed.duplicates.length} 重复输入已去重。`;
  controls.hidden=false;update();}
 preview.onclick=async()=>{reset();const id=run;record=state.fields;preview.disabled=true;try{const p=parseParticipantList(input.value);if(!p.names.length)throw Error('Paste at least one participant name / 请粘贴名单。');const plan=await freshPlan(p.names);if(id!==run||record!==state.fields||!wrap.isConnected)return;parsed=p;rows=plan;show();}catch(e){if(id===run)message.textContent=e.message;}finally{if(id===run)preview.disabled=false;}};
 apply.onclick=async()=>{const id=run,chosen=selection();if(!chosen.length||!parsed)return;apply.disabled=true;preview.disabled=true;try{
  const citation=source.value.trim();if(!citation)throw Error('Enter the source of this participant list / 请填写名单来源。');
  const latest=await freshPlan(parsed.names);if(id!==run||record!==state.fields||state.type!=='exhibitions'||!wrap.isConnected)return;
  if(participantSignature(latest)!==participantSignature(rows)){rows=latest;show();message.textContent+=' 档案状态已变化，请重新核对后再添加。';return;}
  const incoming=chosen.filter(r=>r.status==='new');if(state.pendingNodes.length+incoming.length>200)throw Error('每篇展览最多暂存 200 个新档案 / Up to 200 new linked records per Exhibition.');
  // All validated before mutation. Names only; no invented biographies or automatic approval.
  state.pendingNodes.push(...incoming.map(r=>({type:'people',slug:r.slug,name:r.name,nativeName:r.nativeName||'',alternativeNames:r.alternativeNames||[],body:'',kind:'artist',reviewed:false})));
  for(const r of chosen){bundleLink('artists',r.slug);bundleLink('documentedArtists',r.slug);}state.fields.participantSources=[...new Set([...(state.fields.participantSources||[]),citation])];if($('field-participantSources'))$('field-participantSources').value=state.fields.participantSources.join('\n');setDirty();refreshLinkedUI();const added=new Set(chosen.map(r=>r.name));rows=rows.map(r=>added.has(r.name)?{...r,status:'linked'}:r);show();for(const x of checks)x.check.checked=false;update();
  warn(`Added ${chosen.length} participants / 已添加 ${chosen.length} 项关联 · ${incoming.length} new names need review / 个新名称待审核（发布区）。`);
 }catch(e){if(id===run)message.textContent=e.message;}finally{if(id===run){preview.disabled=false;update();}}};
}

// Editor 2.0: private recovery never replaces saved drafts or public files.
let recoveryId=crypto.randomUUID(), recoveryTimer=0, revision=0, recoverySaved=-1, recoveryQueue=Promise.resolve(), busy=false, sourcePending=null, recoveryWrites=0;
let workspace='capture';
function resetRecovery(){state.draftFingerprint=null;clearTimeout(recoveryTimer);recoveryId=crypto.randomUUID();revision=0;recoverySaved=-1;}
function queueRecovery(){
 clearTimeout(recoveryTimer);if(!state.token||!state.dirty||busy)return;
 const id=recoveryId,version=revision,data=JSON.parse(JSON.stringify({...serialize(),mode:state.mode}));
 recoveryWrites++;recoveryQueue=recoveryQueue.catch(()=>{}).then(()=>post('/api/recovery-save',{id,data})).then(()=>{
  if(id===recoveryId&&revision===version&&state.dirty){recoverySaved=version;$('dirty-indicator').textContent='PRIVATE RECOVERY SAVED';}else if(id!==recoveryId)loadRecoveries();
 }).catch(e=>{if(id===recoveryId&&state.dirty){$('dirty-indicator').textContent='RECOVERY FAILED — SAVE DRAFT';warn(e.message,true);}}).finally(()=>{recoveryWrites--;});
}
function scheduleRecovery(){revision++;clearTimeout(recoveryTimer);recoveryTimer=setTimeout(queueRecovery,650);}
async function finishRecovery(){clearTimeout(recoveryTimer);const id=recoveryId;await recoveryQueue;try{await post('/api/recovery-delete',{id});}catch(e){warn('Could not remove the old recovery copy: '+e.message,true);}resetRecovery();loadRecoveries();}
async function loadRecoveries(){try{const result=await api('/api/recoveries');const list=$('recovery-list');list.replaceChildren();const items=result.items.filter(x=>x.id!==recoveryId);$('recovery-panel').hidden=!items.length;for(const item of items){const row=el('div','recovery-row');row.append(el('span','',item.title+' · '+item.updatedAt.slice(0,16).replace('T',' ')));const resume=el('button','action-link','Resume');resume.type='button';resume.onclick=async()=>{if(!ensureSafeSwitch())return;try{const saved=await api('/api/recovery?'+qs({id:item.id}));const d=saved.data;state.type=d.type;state.view='drafts';$('show-published').classList.remove('selected');$('show-drafts').classList.add('selected');newRecord();recoveryId=saved.id;state.mode=d.mode;state.slug=d.slug;state.hash=d.hash;state.fields={...blankFields(d.type),...d.fields};if(d.type==='exhibitions'){state.fields.visitedOn=d.fields.visitedOn||'';state.fields.recordedOn=d.fields.recordedOn||'';}state.pendingNodes=Array.isArray(d.bundle)?d.bundle:[];$('slug').value=d.slug;$('slug').disabled=d.mode!=='new';$('body').value=d.body;window.__murmurgroveOriginalSha=d.originalTextSha||null;window.__murmurgroveWordSha=d.wordOriginalSha||null;$('record-mode').textContent='RECOVERED PRIVATE EDIT';$('slug').dataset.manual='true';renderFields();updateTitle();setDirty();await loadList();loadRecoveries();}catch(e){warn(e.message,true);}};const remove=el('button','action-link','Discard copy');remove.type='button';remove.onclick=async()=>{if(!confirm('Delete this recovery copy only? Saved drafts and public files are unaffected.'))return;try{await post('/api/recovery-delete',{id:item.id});loadRecoveries();}catch(e){warn(e.message,true);}};row.append(resume,remove);list.append(row);}}catch(e){warn('Recovery list unavailable: '+e.message,true);}}
function workspaceUI(next){workspace=next;document.body.dataset.workspace=next;for(const key of ['capture','archive','research'])$('workspace-'+key).setAttribute('aria-pressed',String(next===key));}
function publicationSummary(){const q=$('link-current-question');if(q)q.hidden=state.mode!=='existing'||state.dirty||!state.slug;const pane=$('publication-summary');if(!pane)return;const links=[...Object.keys(BUNDLE_GROUPS),'linkedInstitutions','linkedPeople','linkedExhibitions','linkedConcepts','linkedWriting'].reduce((n,k)=>n+(Array.isArray(state.fields[k])?state.fields[k].length:state.fields[k]?1:0),0);pane.textContent='1 record · '+state.pendingNodes.length+' new linked records · '+links+' links';const missing=state.pendingNodes.filter(n=>n.type==='institutions'&&(!n.city||!indexedCities.includes(n.city)));if(missing.length)pane.textContent+=' · '+missing.length+' institution locations to check';}
window.addEventListener('beforeunload',e=>{if(sourcePending||recoveryWrites||(state.dirty&&recoverySaved!==revision)){e.preventDefault();e.returnValue='';}});
function setDirty(v=true){queueMicrotask(()=>refreshV13());if(v)$('confirm-public').checked=false;if(v&&state.type==='exhibitions')scheduleAnalysis();$('delete-draft').hidden=state.mode!=='draft';$('draft-maintenance').hidden=state.mode!=='draft';$('record-management').hidden=state.mode!=='existing';state.dirty=v;if(v)scheduleRecovery();else clearTimeout(recoveryTimer);$('dirty-indicator').textContent=v?'UNSAVED CHANGES':state.mode==='existing'?'ORIGINAL FILE LOADED':state.mode==='draft'?'PRIVATE DRAFT':'NEW RECORD';}
function ensureSafeSwitch(){if(busy||sourcePending){warn('Please let the original snapshot finish first.');return false;}if(!state.dirty)return true;if(!confirm('Leave this edit? A private recovery copy will be kept.'))return false;queueRecovery();return true;}
function niceDate(){const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
function slugify(s){const base=String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,75);return base||'new-record';}
function unicodeId(type,name){const bytes=new TextEncoder().encode(name.normalize('NFKC').trim().toLowerCase());let a=2166136261,b=2246822507;for(const v of bytes){a=Math.imul(a^v,16777619);b=Math.imul(b^v,3266489917);}return type+'-'+(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');}
function blankFields(type){if(type==='exhibitions')return{engagement:'visited',visitedOn:niceDate(),recordedOn:niceDate(),kind:'exhibition',verification:'needs-review',artists:[],concepts:[],relatedInstitutions:[]};if(type==='people')return{kind:'artist'};if(type==='writing')return{date:niceDate(),type:'Research note',language:'EN',tags:[],draft:false};return{};}
function renderCollectionTabs(){$('collection-tabs').replaceChildren();for(const [type,label] of Object.entries(LABELS)){const b=document.createElement('button');b.type='button';b.textContent=label;b.classList.toggle('active',type===state.type);b.setAttribute('aria-pressed',String(type===state.type));b.onclick=async()=>{if(type===state.type||!ensureSafeSwitch())return;state.type=type;state.view='published';$('archive-maintenance').value='all';workspaceUI('archive');await loadList();newRecord();if(type!=='exhibitions'){$('edit-form').hidden=true;$('record-id-wrap').hidden=true;$('editor-title').textContent=LABELS[type];$('intro-note').textContent='Choose an existing record on the left to edit, or click + New record. New linked entries can be created directly in Exhibitions.';}};$('collection-tabs').append(b);}}
async function getList(type){if(!state.lists[type])state.lists[type]=(await api('/api/records?'+qs({type}))).items;return state.lists[type]}
async function loadList(){renderCollectionTabs();try{if(state.view==='drafts')state.drafts[state.type]=(await api('/api/drafts?'+qs({type:state.type}))).items;else state.lists[state.type]=(await api('/api/records?'+qs({type:state.type}))).items;renderList();}catch(e){warn(e.message,true);}}
function recordNameKeys(row){const f=row.fields||{};return [...new Set([row.title,f.name,f.title,f.nativeName,f.sortName,f.reading,...(f.alternativeNames||[])].flatMap(x=>conceptNameVariants([x])).map(bundleNorm).filter(Boolean))];}
function showNameMatch(){const p=$('name-match');if(!p)return;p.textContent='';if(!['people','institutions','concepts'].includes(state.type))return;const keys=recordNameKeys({fields:state.fields});const rows=(state.lists[state.type]||[]).filter(r=>!(state.mode==='existing'&&r.slug===state.slug)&&recordNameKeys(r).some(k=>keys.includes(k)));if(rows.length)p.textContent='Possible existing record / 可能重复：'+rows.slice(0,5).map(r=>r.title+' ('+r.slug+')').join(' · ')+'。Please check; homonyms are allowed.';}
function renderList(){const box=$('record-list');box.replaceChildren();let items=(state.view==='drafts'?(state.drafts[state.type]||[]):(state.lists[state.type]||[]));const q=$('filter-records').value.toLowerCase().trim();const mode=$('archive-maintenance').value;const all=items;items=items.filter(x=>bundleNorm(`${x.title} ${x.slug} ${x.subtitle||''} ${x.fields?.nativeName||''} ${x.fields?.reading||''} ${x.fields?.sortName||''} ${(x.fields?.alternativeNames||[]).join(' ')}`).includes(bundleNorm(q)));
if(state.view==='published'&&workspace==='archive'){
 if(mode==='minimal')items=items.filter(x=>['people','institutions','concepts'].includes(state.type)&&x.hasBody===false);
 if(mode==='city')items=items.filter(x=>state.type==='institutions'&&(!x.fields?.city||!indexedCities.includes(canonicalCity(x.fields.city))));
 if(mode==='duplicate')items=items.filter(x=>all.some(y=>y.slug!==x.slug&&recordNameKeys(x).some(k=>recordNameKeys(y).includes(k))));
}if(!items.length){const p=document.createElement('div');p.className='hint';p.textContent=state.view==='drafts'?'No private drafts for this collection.':'No matching records.';box.append(p);return;}
for(const item of items){const b=document.createElement('button');b.type='button';b.className='record-item';b.classList.toggle('active',state.slug===item.slug&&(state.view==='drafts'?state.mode==='draft':state.mode==='existing'));const title=document.createElement('span');title.textContent=item.title;const sub=document.createElement('small');sub.textContent=item.subtitle||item.updatedAt?.slice(0,10)||item.slug;b.append(title,sub);b.onclick=async()=>{if(!ensureSafeSwitch())return;await openRecord(item.slug,state.view==='drafts');};box.append(b);}}
function newRecord(){mgResetPlan();resetRecovery();attemptedPublish=false;showResearch(false);state.pendingNodes=[];$('edit-form').hidden=false;$('record-id-wrap').hidden=false;window.__murmurgroveWordSha=null;window.__murmurgroveOriginalSha=null;if($('original-message'))$('original-message').textContent='No original text snapshot captured in this session.';resetAnalysis();state.mode='new';state.slug='';state.hash=null;state.fields=blankFields(state.type);state.body='';$('slug').disabled=false;$('slug').value='';delete $('slug').dataset.manual;$('confirm-public').checked=false;$('record-mode').textContent='03 / NEW RECORD';$('editor-title').textContent='A new '+({exhibitions:'exhibition',people:'person',institutions:'institution',concepts:'concept',writing:'writing'}[state.type])+' record';$('intro-note').textContent=state.type==='writing'&&!state.writingRoute?'Writing files can be saved, but the existing site may not yet have an enabled Writing section.':'Write first, save privately, publish only when you are ready.';$('advanced-fields-wrap').open=false;$('profile-sources').open=false;renderFields();$('body').value='';setDirty(false);mgSetTask(state.type==='writing'?'reflect':'capture');clearWarn();renderList();scheduleAnalysis();}
async function openRecord(slug,draft){try{mgResetPlan();resetRecovery();attemptedPublish=false;resetAnalysis();const doc=await api((draft?'/api/draft':'/api/record')+'?'+qs({type:state.type,slug}));showResearch(false);state.pendingNodes=draft&&Array.isArray(doc.bundle)?doc.bundle:[];$('edit-form').hidden=false;$('record-id-wrap').hidden=false;window.__murmurgroveWordSha=doc.wordOriginalSha||null;window.__murmurgroveOriginalSha=doc.originalTextSha||null;if($('original-message'))$('original-message').textContent=window.__murmurgroveOriginalSha?'Original text already preserved locally (SHA-256 ' + window.__murmurgroveOriginalSha.slice(0,14) + '…).':'No original text snapshot linked to this record.';state.slug=slug;state.hash=doc.hash||null;state.draftFingerprint=draft?doc.draftFingerprint||null:null;state.fields={...blankFields(state.type),...doc.fields};if(state.type==='exhibitions'){state.fields.visitedOn=doc.fields.visitedOn||'';state.fields.recordedOn=doc.fields.recordedOn||'';}state.body=doc.body||'';state.mode=draft?'draft':'existing';$('slug').value=slug;$('slug').disabled=true;$('body').value=state.body;$('confirm-public').checked=false;$('record-mode').textContent=draft?'03 / PRIVATE DRAFT':'03 / EXISTING RECORD';$('editor-title').textContent=state.fields.title||state.fields.name||slug;$('intro-note').textContent=state.type==='writing'&&!state.writingRoute?'Writing content is saved locally, but this project currently has no active Writing index page.':(draft?'Draft saved locally. You can continue editing or publish it.':'Changes are written only when you click Publish.');$('advanced-fields-wrap').open=false;$('profile-sources').open=false;renderFields();setDirty(false);mgSetTask(state.type==='writing'?'reflect':'document');clearWarn();renderList();scheduleAnalysis();}catch(e){warn(e.message,true);}}
function conceptNamesField(fields,onChange){
 const wrap=el('div','form-field concept-language-fields');wrap.append(el('span','form-label','Display names / 三语名称（选填）'),el('small','field-help','保留主名称；只填写已确认的译名。空白时保留已有名称规则，不会自动翻译。 / English is the preferred index label for People and Institutions. Blank fields preserve existing names; no automatic translation.'));
 for(const [lang,label] of [['zh','中文'],['en','English'],['ja','日本語']]){
  const l=el('label','concept-language-row',label),input=el('input','bundle-input');input.type='text';input.maxLength=300;input.value=(fields.alternativeNames||[]).map(conceptLanguageTag).filter(m=>m&&m[1].toLowerCase()===lang).at(-1)?.[2]||'';
  input.placeholder=lang==='en'?'Preferred English name / 英文显示名':'Optional / 选填';input.oninput=()=>{fields.alternativeNames=setConceptLanguage(fields.alternativeNames,lang,input.value);onChange();};l.append(input);wrap.append(l);
 }
 const other=el('label','concept-language-row','Other aliases / 其他别名'),input=el('input','bundle-input');input.type='text';input.value=(fields.alternativeNames||[]).filter(a=>!conceptLanguageTag(a)).join(', ');input.placeholder='Comma separated / 逗号分隔';
 input.oninput=()=>{fields.alternativeNames=[...(fields.alternativeNames||[]).filter(conceptLanguageTag),...input.value.split(/[,，]/).map(v=>v.trim()).filter(Boolean)];onChange();};other.append(input);wrap.append(other);return wrap;
}
function makeField(field){const [key,label,kind,options]=field;const wrap=document.createElement('div');wrap.className='form-field';const l=document.createElement('label');l.textContent=label;wrap.append(l);let input;
  if(kind==='select'){input=document.createElement('select');for(const opt of options){const o=document.createElement('option');o.value=opt;o.textContent=opt||'Not specified';input.append(o);}input.value=state.fields[key]||'';}
  else {input=document.createElement(kind==='lines'?'textarea':'input');if(kind==='lines'){input.rows=3;input.value=(state.fields[key]||[]).join('\n');}else {input.type=kind==='number'?'number':kind==='date'?'date':'text';if(kind==='number')input.step='any';input.value=kind==='tags'?(state.fields[key]||[]).join(', '):(state.fields[key]??'');input.placeholder=key==='region'?'Tokyo / Kansai / Seoul…':'';}}
  if(key==='researchContext'){input.maxLength=120;input.placeholder='A short phrase / 一句短语（可留空）';}input.id='field-'+key;l.htmlFor=input.id;input.addEventListener('input',()=>{state.fields[key]=['tags','lines'].includes(kind)?input.value.split(kind==='lines'?/\r?\n/:/[,，]/).map(s=>s.trim()).filter(Boolean):input.value;setDirty();if(key==='engagement'){if(input.value==='researched'&&!state.fields.researchOn){state.fields.researchOn=niceDate();$('field-researchOn').value=state.fields.researchOn;}refreshV13();}if(['engagement','participantSources'].includes(key))$('connect-fields').querySelector('[data-field=artists]')?.refreshLinkedRecords?.();if(['title','name','engagement','visitedOn','researchOn','recordedOn'].includes(key))updateTitle();if(['nativeName','alternativeNames','reading','sortName'].includes(key))showNameMatch();});input.addEventListener('change',()=>{state.fields[key]=['tags','lines'].includes(kind)?input.value.split(kind==='lines'?/\r?\n/:/[,，]/).map(s=>s.trim()).filter(Boolean):input.value;setDirty();});wrap.append(input);return wrap;
}
// MURMURGROVE_EDITOR_V13
// MURMURGROVE_EXHIBITION_FIRST_V12
// Exhibition-first helpers (included by the installer in editor.js).
// MURMURGROVE_EDITOR_V16
let indexedCities=['Tokyo','Takamatsu','Yokohama','Fukuoka','Kitakyushu','Kyoto','Hiroshima','Gero','Tokamachi','Seoul','Gwangju','Busan','Hong Kong','Singapore','East Java','Phuket','Berlin','Copenhagen','London','Arles'];
const cityKey=s=>String(s||'').normalize('NFKC').trim().toLowerCase();
const cityAliases={'東京':'Tokyo','东京':'Tokyo','京都':'Kyoto','横浜':'Yokohama','横滨':'Yokohama','福岡':'Fukuoka','福冈':'Fukuoka','高松':'Takamatsu','ソウル':'Seoul','首尔':'Seoul','서울':'Seoul','釜山':'Busan','부산':'Busan','光州':'Gwangju','광주':'Gwangju','香港':'Hong Kong'};
let geoRegistry={};
function applyGeography(cities){geoRegistry=cities||{};if(Object.keys(geoRegistry).length)indexedCities=Object.keys(geoRegistry);for(const [city,meta] of Object.entries(geoRegistry))for(const alias of meta.aliases||[])cityAliases[alias]=city;document.querySelectorAll('datalist[id^=v16-cities-]').forEach(list=>{list.replaceChildren(...indexedCities.map(city=>{const op=el('option');op.value=city;return op;}));});}
function canonicalCity(s){const t=String(s||'').trim();return indexedCities.find(c=>cityKey(c)===cityKey(t))||(Object.entries(cityAliases).find(([a])=>cityKey(a)===cityKey(t))?.[1]||t);}
function institutionCityField(value='',suggest=false,onChange=()=>{},caption='City / 机构所在城市'){
 const wrap=el('div','v16-city');const label=el('label','micro-copy',caption);const input=el('input','bundle-input');input.type='text';input.value=value;input.maxLength=120;input.placeholder='Tokyo / Seoul / …';input.setAttribute('aria-label','Institution city');
 const choices=el('datalist');choices.id='v16-cities-'+(++institutionCityField.sequence);for(const city of indexedCities){const option=el('option');option.value=city;choices.append(option);}input.setAttribute('list',choices.id);label.append(input);wrap.append(label,choices);
 const hint=el('p','micro-copy');wrap.append(hint);const refresh=()=>{const city=canonicalCity(input.value);hint.textContent=!city?'未填写：公开后会归入 Location not yet specified。':indexedCities.includes(city)?'地理索引 / Geographic index: '+city:'此城市尚不在当前网站地理索引中；记录仍可保存，但会归入未分类。';hint.dataset.status=indexedCities.includes(city)?'ready':'attention';};
 const add=el('button','action-link','+ Add city / 新增城市');add.type='button';
 const panel=el('div','form-field');panel.hidden=true;
 const fields=[['country','Country / 国家','text'],['lat','Latitude / 纬度','number'],['lon','Longitude / 经度','number'],['aliases','Aliases / 多语言别名（逗号分隔，可选）','text']];const inputs={};
 for(const [key,text,type] of fields){const lab=el('label','micro-copy',text);const f=el('input','bundle-input');f.type=type;if(type==='number')f.step='any';inputs[key]=f;lab.append(f);panel.append(lab);}
 const save=el('button','action-link','Save city to index / 保存城市');save.type='button';panel.append(save);wrap.append(add,panel);
 const update=()=>{const known=indexedCities.includes(canonicalCity(input.value));add.hidden=known||!input.value.trim();if(known||!input.value.trim())panel.hidden=true;refresh();};
 add.onclick=()=>{panel.hidden=!panel.hidden;};save.onclick=async()=>{try{if(!inputs.lat.value.trim()||!inputs.lon.value.trim())throw Error('请填写城市中心经纬度 / Enter city coordinates.');save.disabled=true;const name=input.value.trim();const result=await post('/api/geography-add',{name,country:inputs.country.value,lat:Number(inputs.lat.value),lon:Number(inputs.lon.value),aliases:inputs.aliases.value.split(/[,，]/).map(x=>x.trim()).filter(Boolean)});applyGeography(result.cities);input.value=canonicalCity(name);changed();warn('City saved to local geographic index. Build and Push manually.');}catch(e){warn(e.message,true);}finally{save.disabled=false;}};
 const changed=()=>{update();onChange(canonicalCity(input.value));};input.addEventListener('input',changed);input.addEventListener('change',()=>{input.value=canonicalCity(input.value);changed();});
 if(suggest){const use=el('button','action-link','使用本次展览的 Region / Use exhibition city');use.type='button';use.onclick=()=>{const region=canonicalCity(state.fields.region);if(!region){warn('请先填写展览 Region。',true);return;}input.value=region;changed();};wrap.append(use);}
 update();return {wrap,input};
}
institutionCityField.sequence=0;

const bundleNorm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
const bundleRows=type=>state.pendingNodes.filter(n=>n.type===type);
function bundleItems(type){return bundleRows(type).map(n=>({slug:n.slug,title:n.name,fields:{...n.profile,...n},pending:true}));}
function bundleLink(field,id){if(field==='institution')state.fields[field]=id;else state.fields[field]=[...new Set([...(state.fields[field]||[]),id])];}
// Resolve old independent linked drafts into the same review bundle. Nothing is published here.
let linkScan={owner:null,signature:null,pending:false,issues:[]};
function scanSignature(){return JSON.stringify([state.type,state.slug,state.pendingNodes.map(refKey).sort(),externalBundleRefs(state.type,state.slug,state.fields,state.pendingNodes).map(refKey).sort()]);}
function scheduleLinkScan(force=false){
 if(!state.token)return Promise.resolve();
 const owner=state.fields,signature=scanSignature();
 if(!force&&linkScan.owner===owner&&linkScan.signature===signature)return linkScan.promise||Promise.resolve();
 const refs=externalBundleRefs(state.type,state.slug,state.fields,state.pendingNodes),scan={owner,signature,pending:refs.length>0,issues:[]};linkScan=scan;
 if(!refs.length)return Promise.resolve();
 scan.promise=(async()=>{try{
   const {items}=await post('/api/bundle-inspect',{refs});
   if(linkScan!==scan||state.fields!==owner||scanSignature()!==signature)return;
   const candidates=items.filter(x=>x.status==='draft').map(x=>x.candidate);
   scan.issues=items.filter(x=>!['existing','draft'].includes(x.status)).map(x=>x.type+'/'+x.slug+(x.message?' ('+x.message+')':''));
   if(state.pendingNodes.length+candidates.length>200){scan.issues.push('超过 200 个暂存档案 / Too many linked drafts');return;}
   if(candidates.length){state.pendingNodes.push(...candidates);setDirty();refreshLinkedUI();warn(`已恢复 ${candidates.length} 个关联私人草稿，请在发布区审核。 / ${candidates.length} linked private drafts restored for review. Nothing published.`);}
 }catch(e){if(linkScan===scan&&state.fields===owner)scan.issues=['关联检查失败 / Link check failed: '+e.message];}
 finally{if(linkScan===scan&&state.fields===owner){scan.pending=false;updateReviewStatus();}}})();
 return scan.promise;
}
async function settleLinkScan(){
 const owner=state.fields;
 while(state.fields===owner){await scheduleLinkScan();if(linkScan.owner!==owner||(!linkScan.pending&&linkScan.signature===scanSignature()))return;}
}
function removeBundleNode(n){state.pendingNodes=state.pendingNodes.filter(x=>x!==n);for(const other of state.pendingNodes){for(const [field,target] of Object.entries({linkedInstitutions:'institutions',linkedPeople:'people',linkedExhibitions:'exhibitions',linkedConcepts:'concepts',linkedWriting:'writing'})){if(target===n.type&&(other[field]||[]).includes(n.slug)){other[field]=other[field].filter(id=>id!==n.slug);other.reviewed=false;}}}for(const [f,t] of Object.entries(BUNDLE_GROUPS)){if(t!==n.type)continue;if(f==='institution'){if(state.fields[f]===n.slug)state.fields[f]='';}else state.fields[f]=(state.fields[f]||[]).filter(x=>x!==n.slug);}for(const [key,target] of Object.entries({curators:'people',linkedPeople:'people',linkedInstitutions:'institutions',linkedExhibitions:'exhibitions',linkedConcepts:'concepts',linkedWriting:'writing'}))if(target===n.type&&Array.isArray(state.fields[key]))state.fields[key]=state.fields[key].filter(id=>id!==n.slug);setDirty();refreshLinkedUI();}
async function stageBundleNode(field,name,requestedId,body='',city=''){
 const type=BUNDLE_GROUPS[field];if(state.type!=='exhibitions'||!type)throw Error('Select an Exhibition first.');
 const title=String(name||'').trim();if(!title||title.length>300)throw Error('Enter a name (up to 300 characters).');
 const token=state.analysisNonce,record=state.fields;
 const items=await getList(type);let conceptMeta={};if(type==='concepts')conceptMeta=(await api('/api/concept-meta')).concepts||{};
 if(state.fields!==record||state.type!=='exhibitions')throw Error('Record changed; try again.');
 const matches=items.filter(x=>[...(type==='concepts'?conceptVariants(x):participantVariants(x)),...conceptNameVariants(conceptMeta[x.slug]?.aliases||[]).map(bundleNorm)].includes(bundleNorm(title)));
 if(matches.length>1)throw Error('Multiple matching records; choose an existing record.');
 const match=matches[0];
 if(match){const target=conceptMeta[match.slug]?.mergedInto||match.slug;bundleLink(field,target);setDirty();refreshLinkedUI();warn('Linked existing record: '+match.title+'. No duplicate created.');return;}
 const previous=bundleRows(type).find(n=>bundleNorm(n.name)===bundleNorm(title)||(type==='concepts'?conceptVariants:participantVariants)({title:n.name,slug:n.slug,fields:{...n.profile,...n}}).includes(bundleNorm(title)));if(previous){bundleLink(field,previous.slug);setDirty();refreshLinkedUI();warn('Linked staged record: '+previous.name);return;}
 const drafts=(await api('/api/drafts?'+qs({type}))).items||[];
 if(state.fields!==record||state.type!=='exhibitions')throw Error('Record changed; try again.');
 const draftMatches=drafts.filter(x=>(type==='concepts'?conceptVariants:participantVariants)(x).includes(bundleNorm(title))||(requestedId&&x.slug===requestedId));
 if(draftMatches.length>1)throw Error('Multiple matching private drafts; choose one from the search results.');
 if(draftMatches.length===1){bundleLink(field,draftMatches[0].slug);setDirty();refreshLinkedUI();warn('Linked private draft; review it in the Publish section.');return;}
 let id=String(requestedId||'').trim()||slugify(title);
 if(!requestedId&&id==='new-record'){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(title.normalize('NFKC').toLowerCase()));id=type+'-'+Array.from(new Uint8Array(bytes)).slice(0,8).map(b=>b.toString(16).padStart(2,'0')).join('');}
 if(state.fields!==record||state.type!=='exhibitions')throw Error('Record changed; try again.');
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||id.length>100)throw Error('Enter a valid unique English ID.');
 if([...items,...bundleItems(type),...drafts].some(x=>x.slug===id))throw Error('That record ID already exists. Use a different ID or link the existing entry.');
 if(state.pendingNodes.length>=200)throw Error('Limit: 200 new linked records in one exhibition.');
 state.pendingNodes.push({type,slug:id,name:title,body:String(body||''),kind:field==='curators'?'curator':field==='artists'?'artist':'other',...(type==='institutions'?{city:canonicalCity(city)}:{}),reviewed:false});bundleLink(field,id);setDirty();refreshLinkedUI();warn('Added '+title+' to this Exhibition. Review it in the Publish section before publication.');
}
// Explicit archive connections; selecting a record is not proof of employment or participation.
// MG_CONNECTION_DRAFT_V1
function associationEditor(type,record,onChange){
 const wrap=el('div','association-editor');if(type==='writing')wrap.append(el('p','micro-copy','People links here mean an explicit writing reference / 仅关联文章实际讨论或引用的人物。These links appear as Engaged in People.'));const specs=type==='exhibitions'?[['linkedExhibitions','exhibitions','Related exhibitions / 相关展览'],['linkedWriting','writing','Related writing / 相关写作']]:[['linkedPeople','people','People / 人物'],['linkedInstitutions','institutions','Institutions / 机构'],['linkedExhibitions','exhibitions','Exhibitions / 展览'],['linkedConcepts','concepts','Concepts / 概念'],['linkedWriting','writing','Writing / 写作']];
 wrap.append(el('p','micro-copy','仅选择已核实的关联。人物、机构及概念可与当前档案统一暂存、审核和发布。 / People, institutions and concepts can be reviewed and published together with this record.'));
 for(const [key,target,label] of specs){
  const section=el('section','relation-field');section.append(el('h3','form-label',label));const chips=el('div','chips'),search=el('input','relation-search'),list=el('div','relation-list');search.type='search';search.placeholder='搜索 / Search '+target;search.setAttribute('aria-label',label);section.append(chips,search,list);wrap.append(section);
  let rows=[],drafts=[],meta={},ready=false,creating=false;const owner=state.fields;
  const selected=()=>new Set(record[key]||[]);
  const self=id=>target===type&&id===(record===state.fields?state.slug:record.slug);
  const choose=(id,remove=false)=>{if(state.fields!==owner||(!remove&&self(id)))return;const ids=selected();if(remove)ids.delete(id);else ids.add(id);record[key]=[...ids];onChange();refreshV13();draw();};
  const variants=r=>[...(target==='concepts'?conceptVariants(r):participantVariants(r)),...conceptNameVariants(meta[r.slug]?.aliases||[]).map(bundleNorm),...rows.filter(x=>meta[x.slug]?.mergedInto===r.slug).flatMap(x=>[...(target==='concepts'?conceptVariants(x):participantVariants(x)),...conceptNameVariants(meta[x.slug]?.aliases||[]).map(bundleNorm)])];
  const allRows=()=>{const all=[...drafts.map(r=>({...r,privateDraft:true})),...rows,...bundleItems(target)];if(target===state.type&&state.slug)all.push({slug:state.slug,title:state.fields.title||state.fields.name||state.slug,fields:state.fields});return [...new Map(all.map(x=>[x.slug,x])).values()].filter(r=>!meta[r.slug]?.mergedInto);};
  const addWrap=el('details','v13-add'),summary=el('summary','','+ 新建并关联 / Create & link');addWrap.append(summary);
  const name=el('input','bundle-input');name.placeholder='名称 / Name';name.setAttribute('aria-label','New '+target+' name');
  const aliases=el('input','bundle-input');aliases.placeholder='其他语言名称 / Other names (optional)';aliases.setAttribute('aria-label','Other names');
  const note=el('textarea','bundle-input');note.rows=2;note.placeholder='简短说明 / Description (optional)';note.setAttribute('aria-label','Description');
  const add=el('button','action-link v13-create','Create & link / 新建并关联');add.type='button';add.disabled=true;
  addWrap.append(name);if(['people','institutions','concepts'].includes(target))addWrap.append(aliases);addWrap.append(note,el('p','micro-copy',STAGE_TYPES.includes(target)?'与当前档案一起审核，无需退出编辑。 / Review together, without leaving this edit.':'展览与写作仍需单独审核发布。 / Exhibitions and Writing require separate publication.'),add);section.append(addWrap);
  const load=async()=>{const [p,d,m]=await Promise.all([api('/api/records?'+qs({type:target})),api('/api/drafts?'+qs({type:target})),target==='concepts'?api('/api/concept-meta'):Promise.resolve({})]);rows=(p.items||[]).filter(r=>target!=='writing'||r.fields?.draft!==true);drafts=d.items||[];meta=m.concepts||{};ready=true;add.disabled=creating;draw();};
  function draw(){chips.replaceChildren();list.replaceChildren();const ids=selected(),all=allRows();for(const id of ids){const row=all.find(r=>r.slug===id);const b=el('button','chip bundle-chip',(row?.title||id)+(row?.pending?' · NEW':row?.privateDraft?' · DRAFT':'')+' ×');b.type='button';b.onclick=()=>choose(id,true);chips.append(b);}const q=bundleNorm(search.value);const visible=all.filter(r=>q&&variants(r).some(v=>v.includes(q))&&!self(r.slug)).sort((a,b)=>a.title.localeCompare(b.title)).slice(0,100);for(const row of visible){const b=el('button','bundle-result',(ids.has(row.slug)?'✓ ':'＋ ')+row.title+(row.pending?' · NEW':row.privateDraft?' · DRAFT / 草稿':''));b.type='button';b.setAttribute('aria-pressed',String(ids.has(row.slug)));b.onclick=()=>choose(row.slug,ids.has(row.slug));list.append(b);}if(ready&&q&&!all.some(r=>variants(r).includes(q))){const b=el('button','action-link','+ Create “'+search.value.trim()+'”');b.type='button';b.onclick=()=>{addWrap.open=true;name.value=search.value.trim();name.focus();};list.append(b);}}
  summary.addEventListener('click',()=>{if(!addWrap.open&&!name.value)name.value=search.value.trim();});
  add.onclick=async()=>{if(!ready||creating)return;creating=true;add.disabled=true;try{
    const title=name.value.trim()||search.value.trim();if(!title||title.length>300||!bundleNorm(title))throw Error('Enter a valid name / 请输入有效名称。');
    await load();if(state.fields!==owner||!section.isConnected)throw Error('Record changed; try again.');
    const other=aliases.value.split(/[,，]/).map(v=>v.trim()).filter(Boolean),keys=new Set(conceptNameVariants([title,...other]).map(bundleNorm));
    const matches=allRows().filter(r=>variants(r).some(v=>keys.has(v)));
    if(matches.length>1)throw Error('Multiple matching records; choose an existing record.');
    if(matches.length===1){if(self(matches[0].slug))throw Error('Cannot link a record to itself.');choose(matches[0].slug);warn('Linked existing record / 已关联现有档案');}
    else{let slug=slugify(title);if(slug==='new-record')slug=unicodeId(target,title);if(target==='exhibitions')slug=niceDate()+'-'+slug;
      const fields={...blankFields(target),...(['people','institutions'].includes(target)?{name:title}:{title}),...(['people','institutions','concepts'].includes(target)?{alternativeNames:other}:{}),...(target==='people'?{kind:'other'}:{})};
      if(target==='exhibitions'){delete fields.visitedOn;fields.engagement='';fields.recordedOn=niceDate();}
      if(allRows().some(r=>r.slug===slug)||self(slug))throw Error('Record ID conflict; use another name.');
      if(STAGE_TYPES.includes(target)){
        if(state.pendingNodes.length>=200)throw Error('最多暂存 200 个新档案 / Up to 200 linked records.');
        state.pendingNodes.push({type:target,slug,name:title,body:note.value,kind:'other',...(target==='people'?{alternativeNames:other}:{profile:{alternativeNames:other}}),reviewed:false});
        choose(slug);name.value='';aliases.value='';note.value='';search.value='';addWrap.open=false;draw();refreshLinkedUI();warn('已暂存并关联，请统一审核 / Staged and linked for grouped review.');return;
      }
      await post('/api/draft',{type:target,slug,fields,body:note.value,createOnly:true});
      if(state.fields!==owner||!section.isConnected){warn('Private draft created; current record changed, so no link was added.');return;}
      drafts.push({slug,title,fields});state.drafts[target]=null;choose(slug);warn('Private draft created and linked / 已新建私人草稿并关联。');
    }
    name.value='';aliases.value='';note.value='';search.value='';addWrap.open=false;draw();
  }catch(e){warn(e.message,true);}finally{creating=false;add.disabled=!ready;}};
  search.oninput=draw;load().catch(e=>warn(e.message,true));draw();
 }return wrap;
}
function renderBundleReview(){
 const pane=$('bundle-review');const open=new Map([...pane.querySelectorAll('[data-node-key]')].map(row=>[row.dataset.nodeKey,[...row.querySelectorAll('details')].map(d=>d.open)]));pane.replaceChildren();pane.hidden=!state.pendingNodes.length;if(pane.hidden)return;
 pane.append(el('h3','',`New linked records · ${state.pendingNodes.length}`),el('p','micro-copy','新档案与当前档案一起暂存，包括二级关联。仅审核确认可公开的内容；恢复的独立草稿保留原副本。'));
 const eligible=()=>state.pendingNodes.filter(n=>state.type==='exhibitions'&&(state.fields.artists||[]).includes(n.slug)&&n.type==='people'&&!n.sourceDraftHash&&!n.reviewed&&!n.body.trim()&&!Object.values(n.profile||{}).some(v=>Array.isArray(v)?v.length:!!v)&&!['linkedInstitutions','linkedPeople','linkedExhibitions','linkedConcepts','linkedWriting'].some(k=>(n[k]||[]).length)&&isBundleLinked(n));
 const reviewTools=el('div','v15-review-tools'),approveAll=el('button','action-link','Review all name-only participants / 批量审核仅姓名的参展者');approveAll.type='button';approveAll.disabled=!eligible().length;
 approveAll.onclick=()=>{const list=eligible();if(!list.length)return;if(!window.confirm(`Confirm that you have checked these ${list.length} participant names, their identity/type and participation against the source, and approve these name-only records for public use?\n\n${list.map(n=>[n.name,n.nativeName,...(n.alternativeNames||[])].filter(Boolean).join(' / ')).join('\n')}\n\n确认已核对以上名单及参展关系，同意公开仅姓名的档案。此操作不会发布，也不会审核含简介的记录。`))return;for(const n of list)n.reviewed=true;setDirty();renderBundleReview();refreshV13();warn(`Reviewed ${list.length} name-only participants / 已审核 ${list.length} 个仅姓名的参展者。尚未发布。`);};reviewTools.append(approveAll);pane.append(reviewTools);const reviewList=el('div','v15-review-list');pane.append(reviewList);
 for(const n of state.pendingNodes){const row=el('section','bundle-node v15-review-row');row.dataset.nodeKey=refKey(n);row.append(el('strong','',n.name+(n.type==='people'?[n.nativeName,...(n.alternativeNames||[])].filter(Boolean).map(v=>' / '+v).join(''):'')),el('small','micro-copy',`${n.type} / ${n.slug}`+(n.sourceDraftHash?' · 已恢复私人草稿 / Recovered draft':'')));
  const detail=el('details','v15-review-detail');detail.append(el('summary','','Edit details / 补充或编辑资料（选填）'));let approve;
  function invalidate(){n.reviewed=false;approve.checked=false;setDirty();approveAll.disabled=!eligible().length;}
  if(n.type==='people'){for(const [key,label] of [['name','Name / 主姓名'],['nativeName','Native name / 原文姓名']]){const l=el('label','micro-copy',label),i=el('input','bundle-input');i.value=key==='alternativeNames'?(n[key]||[]).join(', '):n[key]||'';i.oninput=()=>{n[key]=key==='alternativeNames'?i.value.split(',').map(x=>x.trim()).filter(Boolean):i.value;invalidate();};l.append(i);detail.append(l);}const lab=el('label','micro-copy','Person type / 类型');const select=el('select','bundle-input');for(const k of ['other','artist','collective','curator','writer','researcher','architect','designer','critic']){const op=el('option','',k);op.value=k;select.append(op);}select.value=n.kind;select.onchange=()=>{n.kind=select.value;invalidate();};lab.append(select);detail.append(lab);}
  if(n.type!=='people'){const l=el('label','micro-copy','Name / 名称'),i=el('input','bundle-input');i.value=n.name;i.oninput=()=>{n.name=i.value;invalidate();};l.append(i);detail.append(l);}
  if(n.type==='institutions'){const city= institutionCityField(n.city||'',false,value=>{n.city=value;invalidate();});row.append(city.wrap);}
  const profileKeys=PROFILE_KEYS[n.type]||[];
  const profileFold=el('details','profile-candidate');profileFold.append(el('summary','','Context & sources / 背景及来源（选填）'));n.profile||={};
  if(n.type==='people')detail.append(conceptNamesField(n,invalidate));
  if(['concepts','institutions'].includes(n.type))detail.append(conceptNamesField(n.profile,invalidate));
  for(const [key,label,kind,options] of SCHEMA[n.type].filter(f=>profileKeys.includes(f[0])&&!(['concepts','institutions'].includes(n.type)&&f[0]==='alternativeNames'))){const l=el('label','micro-copy',label),i=el(kind==='lines'?'textarea':kind==='select'?'select':'input','bundle-input');if(kind==='lines')i.rows=2;if(kind==='number'){i.type='number';i.step='any';}if(kind==='select'){for(const value of options||[]){const opt=el('option','',value||'—');opt.value=value;i.append(opt);}}i.value=kind==='lines'?(n.profile[key]||[]).join('\n'):kind==='tags'?(n.profile[key]||[]).join(', '):(n.profile[key]??'');i.oninput=()=>{n.profile[key]=['lines','tags'].includes(kind)?i.value.split(kind==='lines'?/\r?\n/:/[,，]/).map(v=>v.trim()).filter(Boolean):i.value;invalidate();};l.append(i);profileFold.append(l);}
  detail.append(profileFold);
  const connectionsFold=el('details','profile-candidate');connectionsFold.append(el('summary','','Connections / 档案关联（选填）'),associationEditor(n.type,n,invalidate));detail.append(connectionsFold);
  const lab=el('label','micro-copy',n.type==='concepts'?'Definition / your interpretation (optional)':'Verified description or source (optional)');const area=el('textarea','bundle-input');area.rows=3;area.value=n.body;area.oninput=()=>{n.body=area.value;invalidate();};lab.append(area);detail.append(lab);row.append(detail);
  const confirm=el('label','confirmation');approve=el('input');approve.type='checkbox';approve.checked=n.reviewed;approve.onchange=()=>{n.reviewed=approve.checked;setDirty();approveAll.disabled=!eligible().length;};confirm.append(approve,document.createTextNode(' 已核对此记录及关联，可公开 / Reviewed for public use.'));row.append(confirm);
  const remove=el('button','action-link','Remove candidate & links / 移除');remove.type='button';remove.onclick=()=>{if(window.confirm('Remove this staged candidate and its links? Existing archive files are unaffected.'))removeBundleNode(n);};row.append(remove);reviewList.append(row);const savedOpen=open.get(refKey(n));if(savedOpen)[...row.querySelectorAll('details')].forEach((d,i)=>{d.open=!!savedOpen[i];});
 }
 highlightBundleReview();
}

// v1.3: full concept catalogue, explicit validation, inline creation.
const requiredByType={exhibitions:['title','region','location','kind'],people:['name'],institutions:['name'],concepts:['title'],writing:['title','date','description']};
// MURMURGROVE_EDITOR_V14
const fieldLabels={exhibitionStart:'Start / 开始日期',exhibitionEnd:'End / 结束日期',title:'Title / 标题',visitedOn:'Visit date / 参观日期',region:'Region / 地区',location:'Venue / 实际场地',kind:'Type / 类型',name:'Name / 名称',date:'Date / 日期',description:'Short description / 简介'};
const fieldHints={region:'城市或地区，例如 Tokyo、Seoul。',location:'作品或活动实际发生的地方，可与主办机构同名，也可以是公园、电影院或其他场地。',institution:'负责组织或承载该活动的机构档案；不一定是实际场地。',relatedInstitutions:'协办、合作或研究涉及的其他机构，可不填。',artists:'参展艺术家、导演或其他参与者。历史记录保持不变，不自动重分类。',curators:'仅录入已核实的策展人，不从其他人物关系推测。',concepts:'搜索任一语言名称，或浏览全部概念；已选关系始终可见。'};
let attemptedPublish=false;
function isBundleLinked(n){return reachableBundle(state.type,state.fields,state.pendingNodes).has(refKey(n));}
function validPeriodDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;const d=new Date(value+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===value;}
function periodIssue(){if(state.type!=='exhibitions')return '';const a=String(state.fields.exhibitionStart||''),b=String(state.fields.exhibitionEnd||'');if(a&&!validPeriodDate(a)||b&&!validPeriodDate(b))return '会期日期无效 / Invalid exhibition date';if(a&&b&&a>b)return '开始日期不能晚于结束日期 / Start must be on or before end';return '';}
function reviewIssues(){const required=[...(requiredByType[state.type]||[]),...(state.type==='exhibitions'?(state.fields.engagement==='researched'?['researchOn']:state.fields.engagement==='planned'?[]:['visitedOn']):[])];const missing=required.filter(k=>!String(state.fields[k]??'').trim());const invalidId=!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test($('slug').value.trim())||$('slug').value.trim().length>100;const pending=state.pendingNodes.filter(n=>!n.reviewed||!isBundleLinked(n)||!String(n.name||'').trim());const linkPending=linkScan.owner===state.fields&&(linkScan.pending||linkScan.signature!==scanSignature());const linkIssues=linkScan.owner===state.fields?linkScan.issues:[];return {missing,invalidId,pending,periodError:periodIssue(),linkPending,linkIssues};}
function updateReviewStatus(){const status=$('editor-review-status');if(!status)return;const {missing,invalidId,pending,periodError,linkPending,linkIssues}=reviewIssues();const problems=missing.length+Number(invalidId)+pending.length+Number(!!periodError)+Number(!!linkPending)+linkIssues.length;status.replaceChildren();status.dataset.status=problems?(attemptedPublish||periodError?'error':'attention'):'ready';status.append(el('strong','',problems?'需要处理 / Needs attention':'资料齐备 / Ready for review'));
 const messages=[];if(missing.length)messages.push('必填：'+missing.map(k=>fieldLabels[k]||k).join('、'));if(invalidId)messages.push('Record ID 尚未有效（可展开高级字段修改）');if(pending.length)messages.push(pending.length+' 个新档案仍需审核或关联');if(periodError)messages.push(periodError);if(linkPending)messages.push('正在检查关联档案 / Checking linked records');if(linkIssues.length)messages.push('关联缺失或需单独审核 / Missing or separate linked records: '+linkIssues.join(' · '));if(!problems)messages.push('请核实内容并勾选公开确认；这里不代表事实已核实。');status.append(el('span','',messages.join(' · ')));if(linkIssues.length){const retry=el('button','action-link','重新检查关联 / Recheck links');retry.type='button';retry.onclick=()=>{scheduleLinkScan(true);updateReviewStatus();};status.append(retry);}
 for(const k of requiredByType[state.type]||[]){const node=$('field-'+k);if(node){const invalid=missing.includes(k)&&(attemptedPublish||node.dataset.touched==='true');node.setAttribute('aria-invalid',String(invalid));node.closest('.form-field')?.classList.toggle('field-invalid',invalid);}}$('slug').setAttribute('aria-invalid',String(attemptedPublish&&invalidId));
 const c=$('connect-count');if(c){const count=Object.entries(BUNDLE_GROUPS).reduce((sum,[k])=>sum+(Array.isArray(state.fields[k])?state.fields[k].length:state.fields[k]?1:0),0);c.textContent=state.type==='exhibitions'?`${count} 条关联 · ${state.pendingNodes.length} 个新档案`:'';}
}
function highlightBundleReview(){for(const [i,n] of state.pendingNodes.entries()){const row=$('bundle-review').querySelectorAll('.bundle-node')[i];if(!row)continue;const stateText=!isBundleLinked(n)?'未关联 / Unlinked':n.reviewed?'已审核 / Reviewed':'待审核 / Review needed';row.dataset.status=!isBundleLinked(n)?'error':n.reviewed?'ready':'attention';let badge=row.querySelector('.bundle-state');if(!badge){badge=el('span','bundle-state');row.prepend(badge);}badge.textContent=stateText;}}
function refreshV13(){if(state.type==='exhibitions'){const mode=state.fields.engagement||'visited';for(const [k,show] of Object.entries({visitedOn:mode==='visited',researchOn:mode!=='planned',researchSources:mode!=='planned',plannedOn:mode==='planned'||(mode==='researched'&&!!state.fields.plannedOn)})){const n=$('field-'+k)?.closest('.form-field');if(n)n.hidden=!show;}const research=$('field-researchOn')?.closest('.form-field');if(research){const dest=mode==='researched'?$('typed-fields'):$('advanced-fields');if(research.parentElement!==dest){if(mode==='researched')$('field-engagement')?.closest('.form-field')?.after(research);else dest.prepend(research);}}}publicationSummary();scheduleLinkScan();updateReviewStatus();highlightBundleReview();if(!$('preview').hidden)renderPreview();const error=periodIssue();for(const k of ['exhibitionStart','exhibitionEnd']){const input=$('field-'+k);if(input){input.setAttribute('aria-invalid',String(!!error));input.closest('.form-field')?.classList.toggle('field-invalid',!!error);}}const notice=$('period-notice');if(notice){const a=state.fields.exhibitionStart,b=state.fields.exhibitionEnd,v=state.fields.engagement==='visited'?state.fields.visitedOn:null;const outside=!!v&&((!!a&&v<a)||(!!b&&v>b));notice.dataset.status=error?'error':outside?'attention':'neutral';notice.textContent=error|| (outside?'参观日期在已填写的会期之外，请确认（预展、闭幕后访问等情况仍可保存）。 / Check visit date; exceptions are allowed.':'两端均可留空，只知道一端也可以填写。 / Either date may be left blank.');}}
async function makeRelationField(field){
 const [key,label]=field,type=BUNDLE_GROUPS[key],multi=key!=='institution';const box=el('section','relation-field v13-relation');box.dataset.field=key;
 const header=el('div','relation-head');header.append(el('h3','form-label',label));const count=el('span','relation-count');header.append(count);box.append(header,el('p','relation-explanation',fieldHints[key]||''));
 const published=await getList(type);const privateRows=((await api('/api/drafts?'+qs({type}))).items||[]).map(r=>({...r,privateDraft:true}));const combined=()=>[...new Map([...privateRows,...(state.lists[type]||published),...bundleItems(type)].map(r=>[r.slug,r])).values()];let items=combined();const meta=type==='concepts'?(await api('/api/concept-meta')).concepts||{}:{};
 const aliasList=item=>[...(meta[item.slug]?.aliases||[]),...items.filter(x=>meta[x.slug]?.mergedInto===item.slug).flatMap(x=>[x.title,...(meta[x.slug]?.aliases||[])])];
 const activeItems=()=>items.filter(x=>!meta[x.slug]?.mergedInto).sort((a,b)=>a.title.localeCompare(b.title,undefined,{sensitivity:'base'}));let active=activeItems();
 const chips=el('div','chips'),search=el('input','relation-search'),list=el('div','relation-list v13-options');search.type='search';search.placeholder=type==='concepts'?'筛选概念 / Filter concepts (optional)':'搜索已有档案 / Search records';search.setAttribute('aria-label',label);box.append(chips,search,list);
 const selected=()=>new Set(multi?(state.fields[key]||[]):state.fields[key]?[state.fields[key]]:[]);
 function unlink(id){if(multi)state.fields[key]=(state.fields[key]||[]).filter(v=>v!==id);else if(state.fields[key]===id)state.fields[key]='';if(key==='artists')for(const f of ['documentedArtists','encounteredArtists'])state.fields[f]=(state.fields[f]||[]).filter(x=>x!==id);}
 function choose(id){const adding=!selected().has(id);if(!adding)unlink(id);else bundleLink(key,id);setDirty();drawChips();draw();refreshV13();if(key==='artists'){drawEvidence();if(adding)showEcho(id);}}
 // MURMURGROVE_ARTIST_DEFAULT_INLINE_ENCOUNTERS_V1
 function setArtistEncounter(id,on){
  if(key!=='artists'||!selected().has(id))return false;
  if(on&&state.fields.engagement==='planned'){warn('A planned visit cannot be marked as an encounter.',true);return false;}
  const set=new Set(state.fields.encounteredArtists||[]);if(on)set.add(id);else set.delete(id);
  state.fields.encounteredArtists=[...set];setDirty();return true;
 }
 function artistEncounterButton(id,title){
  const marked=(state.fields.encounteredArtists||[]).includes(id),planned=state.fields.engagement==='planned';
  const b=el('button','mg-inline-encounter');b.type='button';b.disabled=planned&&!marked;
  b.setAttribute('aria-pressed',String(marked));b.setAttribute('aria-label',title+' · '+(marked?'Encountered; click to clear':'Documented; click to mark Encountered'));
  b.title=planned&&!marked?'Planned visit / 计划参观':marked?'Encountered / 有印象 · Click to clear':'Documented / 文献关联 · Click to mark Encountered';
  Object.assign(b.style,{display:'inline-flex',alignItems:'center',justifyContent:'center',width:'28px',height:'28px',flex:'0 0 28px',padding:'0',border:'0',background:'transparent',color:'var(--green)'});
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),dot=document.createElementNS(ns,'circle');
  svg.setAttribute('viewBox','0 0 16 16');svg.setAttribute('width','14');svg.setAttribute('height','14');svg.setAttribute('aria-hidden','true');
  dot.setAttribute('cx','8');dot.setAttribute('cy','8');dot.setAttribute('r','4');dot.setAttribute('stroke','currentColor');dot.setAttribute('stroke-width','1.25');dot.setAttribute('fill',marked&&!planned?'currentColor':'none');svg.append(dot);b.append(svg);
  b.onclick=()=>{if(setArtistEncounter(id,!marked)){drawChips();drawEvidence();}};return b;
 }
 const drawChips=()=>{chips.replaceChildren();for(const id of selected()){const item=items.find(x=>x.slug===id);const b=el('button','chip bundle-chip',(item?.title||id)+(item?.pending?' · NEW':item?.privateDraft?' · DRAFT':'')+' ×');b.type='button';b.setAttribute('aria-label','Remove '+(item?.title||id));b.onclick=()=>choose(id);if(key==='artists'){const pair=el('span','mg-artist-pair');Object.assign(pair.style,{display:'inline-flex',alignItems:'center',maxWidth:'100%',gap:'0'});pair.append(artistEncounterButton(id,item?.title||id),b);chips.append(pair);}else chips.append(b);}count.textContent=`${selected().size} selected / 已选`;if(type==='concepts'&&selected().size>=4){const n=selected().size;count.textContent+=` · ${n*(n-1)/2} possible pairs / 共同出现组合`;}};
 let browseAllConcepts=false;
 const searchNames=x=>[...(type==='concepts'?conceptVariants(x):participantVariants(x)),...conceptNameVariants(aliasList(x)).map(bundleNorm)];
 const draw=()=>{list.replaceChildren();const q=bundleNorm(search.value);const matches=active.filter(x=>!q||searchNames(x).some(v=>v.includes(q)));const visible=type==='concepts'?(q||browseAllConcepts?matches:matches.filter(x=>!selected().has(x.slug)).slice(0,12)):q?matches:matches.filter(x=>selected().has(x.slug));list.hidden=!visible.length&&!q;list.classList.toggle('concept-options',type==='concepts');for(const item of visible){const b=el('button','bundle-result',item.title+(item.pending?' · NEW':item.privateDraft?' · DRAFT':''));b.type='button';b.setAttribute('aria-pressed',String(selected().has(item.slug)));const mark=el('span','selection-mark',selected().has(item.slug)?'✓':'＋');b.prepend(mark);b.onclick=()=>choose(item.slug);list.append(b);}if(q&&!active.some(x=>searchNames(x).includes(q))){const create=el('button','action-link','+ Create “'+search.value.trim()+'”');create.type='button';create.onclick=()=>{addWrap.open=true;name.value=search.value.trim();name.focus();};list.append(create);}if(type==='concepts'){catalogCount.textContent=`显示 ${visible.length} / ${matches.length} · ${active.length} 个有效概念`;browseToggle.hidden=Boolean(q)||(!browseAllConcepts&&matches.filter(x=>!selected().has(x.slug)).length<=12);browseToggle.textContent=browseAllConcepts?'收起 / Show fewer':'查看全部概念 / Browse all concepts';}};
 const catalogCount=el('p','micro-copy',''),browseToggle=el('button','action-link','查看全部概念 / Browse all concepts');browseToggle.type='button';browseToggle.onclick=()=>{browseAllConcepts=!browseAllConcepts;draw();};if(type==='concepts')box.append(catalogCount,browseToggle,el('p','micro-copy','建议只选择本次记录真正讨论的概念，不必覆盖所有可能主题。所有已选关联仍可保留。 / Select concepts actually discussed; no hard limit.')); 
 const evidencePanel=el('details','v15-bulk'),evidenceHeader=el('summary','form-label','Recorded encounters / 有印象的艺术家'),evidenceRows=el('div','v15-bulk-results'),echoPanel=el('div','micro-copy');echoPanel.setAttribute('role','status');let echoRun=0;
 const owner=state.fields;
 async function showEcho(id){const run=++echoRun;const person=items.find(x=>x.slug===id);if(!person||person.pending||person.privateDraft){echoPanel.replaceChildren();return;}
  evidencePanel.open=true;echoPanel.replaceChildren(el('p','micro-copy','Checking earlier archive links… / 查找此前关联…'));
  try{const [e,w]=await Promise.all([getList('exhibitions'),getList('writing')]);if(run!==echoRun||state.fields!==owner||!box.isConnected)return;
   const previous=priorPresences(e,w,person,state.slug);echoPanel.replaceChildren(el('strong','',person.title+' · Archive Echo / 档案回声'));
   if(!previous.length)echoPanel.append(el('p','micro-copy','No other published exhibition or writing links found.'));
   for(const row of previous.slice(0,5)){const line=el('div','micro-copy');const a=el('span','',row.title);line.append(el('span','',`${row.date||'Undated'} · ${row.planned?'Planned · ':''}${evidenceLabels[row.evidence]} · `),a);echoPanel.append(line);}if(previous.length>5)echoPanel.append(el('p','micro-copy',`+ ${previous.length-5} further records; see the person page.`));
  }catch(e){if(run===echoRun&&state.fields===owner)echoPanel.replaceChildren(el('p','micro-copy',e.message));}}
 function drawEvidence(){if(key!=='artists')return;const ids=[...selected()];evidenceHeader.textContent=`Recorded encounters / 有印象的艺术家 (${(state.fields.encounteredArtists||[]).filter(x=>ids.includes(x)).length})`;evidenceRows.replaceChildren();
  for(const id of ids){const line=el('div','v15-bulk-row'),lab=el('label','v15-bulk-name'),check=el('input');check.type='checkbox';check.checked=(state.fields.encounteredArtists||[]).includes(id);check.disabled=state.fields.engagement==='planned'&&!check.checked;lab.append(check,el('span','',items.find(x=>x.slug===id)?.title||id));const kind=el('span','v15-match-status',evidenceLabels[personEvidence('exhibitions',state.fields,id)]);const prior=el('button','action-link','Archive Echo');prior.type='button';prior.onclick=()=>showEcho(id);check.onchange=()=>{setArtistEncounter(id,check.checked);drawChips();drawEvidence();};line.append(lab,kind,prior);if((state.fields.documentedArtists||[]).includes(id)){const clear=el('button','action-link','Clear explicit source mark / 取消明确来源标记');clear.type='button';clear.onclick=()=>{state.fields.documentedArtists=state.fields.documentedArtists.filter(x=>x!==id);setDirty();drawEvidence();};line.append(clear);}evidenceRows.append(line);}
  evidencePanel.hidden=!ids.length;
 }
 if(key==='artists'){const hint=el('p','micro-copy','○ Documented · ● Encountered — click the dot beside an artist to mark or clear a remembered encounter / 点击姓名旁的圆点标记或取消本次遭遇。');chips.before(hint);participantImport(box);evidencePanel.append(evidenceHeader,el('p','micro-copy','Optional. Mark only practices you remember. All recorded artist links default to Documented; a participant-list source is only recorded when supplied. No need to mark everyone.'),evidenceRows,echoPanel);box.append(evidencePanel);drawEvidence();}
 const addWrap=el('details','v13-add');const summary=el('summary','',key==='institution'?'+ 新建主机构 / Create institution':'+ 新建并关联 / Create & link');addWrap.append(summary);
 const name=el('input','bundle-input');name.type='text';name.placeholder='名称 / Name';name.setAttribute('aria-label','New '+type+' name');const id=el('input','bundle-input');id.type='text';id.placeholder='URL ID (optional; English letters / numbers)';id.setAttribute('aria-label','New record ID');const note=el('textarea','bundle-input');note.rows=2;note.placeholder='简短说明或研究依据（可选）';note.setAttribute('aria-label','New record description');const geoField=type==='institutions'?institutionCityField('',key==='institution'):null;const add=el('button','action-link v13-create','Create & link / 新建并关联');add.type='button';add.onclick=async()=>{try{const title=name.value.trim()||search.value.trim();if(!title)throw Error('请输入名称 / Enter a name.');let requested=id.value.trim();await stageBundleNode(key,title,requested,note.value,geoField?.input.value);name.value="";id.value="";note.value="";if(geoField){geoField.input.value="";geoField.input.dispatchEvent(new Event("input"));}refreshV13();}catch(e){warn(e.message,true);}};addWrap.append(name);if(geoField)addWrap.append(geoField.wrap);addWrap.append(id,note,add);summary.addEventListener('click',()=>{if(!addWrap.open&&!name.value)name.value=search.value.trim();});box.append(addWrap);
 if(key==='institution'){const copy=el('button','action-link','与场地同名时：使用机构名称作为 Venue');copy.type='button';copy.onclick=()=>{const item=items.find(x=>x.slug===state.fields.institution);if(!item){warn('请先选择主机构。',true);return;}if(state.fields.location&&state.fields.location!==item.title&&!window.confirm('Replace the existing venue text?'))return;state.fields.location=item.title;const input=$('field-location');if(input)input.value=item.title;setDirty();refreshV13();};box.append(copy);}
 box.refreshLinkedRecords=()=>{items=combined();active=activeItems();drawChips();draw();drawEvidence();};
 if(key==='artists')search.addEventListener('paste',event=>{const raw=event.clipboardData?.getData('text/plain')||'';try{if(parseParticipantList(raw).names.length>1){const bulk=box.querySelector('.v15-bulk');const area=bulk?.querySelector('textarea');if(area){event.preventDefault();bulk.open=true;area.value=raw;area.dispatchEvent(new Event('input'));area.focus();}}}catch{}});
 search.oninput=draw;drawChips();draw();return box;
}
function renderFields(){const box=$('typed-fields'),connect=$('connect-fields'),advanced=$('advanced-fields');box.replaceChildren();connect.replaceChildren();advanced.replaceChildren();$('source-fields').replaceChildren();const type=state.type,record=state.fields;showNameMatch();$('record-management').open=false;$('draft-maintenance').open=false;
 $('connect-workspace').hidden=false;$('advanced-fields-wrap').hidden=false;
 const period=el('details','v14-period');period.append(el('summary','form-label','Exhibition period / 展览会期（选填）'));period.open=!!(record.exhibitionStart||record.exhibitionEnd);const dates=el('div','v14-period-dates'),notice=el('p','v14-period-notice');notice.id='period-notice';notice.setAttribute('role','status');period.append(dates,notice);
 const optional=new Set(['recordedOn','researchSources','birthYear','deathYear','birthplace','basedIn','practiceFields','website','roles','alternativeNames','foundedYear','closedYear','country','institutionTypes','theoreticalSource','verification','reading','sortName','alternativeNames','locationType','address','addressStatus','addressSource','latitude','longitude','venueName','venueAddress','venueStatus','associatedProject','tags']);
 const labels={title:type==='exhibitions'?'Exhibition / event title · 展览或活动标题':type==='concepts'?'Concept title · 概念名称':type==='writing'?'Writing title · 文章标题':'Title',visitedOn:'Visit date · 实际参观日期',exhibitionStart:'Start date · 开始日期（选填）',exhibitionEnd:'End date · 结束日期（选填）',region:'Region · 城市 / 地区',location:'Venue · 实际场地',kind:'Kind · 类型',institution:'Main institution · 主机构',artists:'Artists & participants · 艺术家 / 其他参与者',curators:'Curators · 策展人',concepts:'Concepts · 研究概念',relatedInstitutions:'Other institutions · 其他机构',verification:'Verification · 资料核实状态'};
 for(const original of SCHEMA[type]){const field=[...original];if(['people','institutions','concepts'].includes(type)&&field[0]==='alternativeNames')continue;if(labels[field[0]])field[1]=labels[field[0]];if(BUNDLE_GROUPS[field[0]]&&type==='exhibitions'){const node=el('div','relation-placeholder');node.dataset.key=field[0];connect.append(node);makeRelationField(field).then(rendered=>{if(state.fields===record&&node.isConnected)node.replaceWith(rendered);}).catch(e=>{if(node.isConnected)warn(e.message,true);});}else{const node=['city','region'].includes(field[0])?institutionCityField(record[field[0]]||'',false,v=>{record[field[0]]=v;setDirty();refreshV13();},field[1]).wrap:makeField(field);if(['city','region'].includes(field[0])){node.classList.add('form-field');node.querySelector('input').id='field-'+field[0];}node.dataset.key=field[0];const input=node.querySelector('input,select,textarea');if((requiredByType[type]||[]).includes(field[0])){node.querySelector('label')?.append(el('span','required-label',' *'));input?.addEventListener('blur',()=>{input.dataset.touched='true';refreshV13();});}if(fieldHints[field[0]])node.append(el('small','field-help',fieldHints[field[0]]));if(type==='exhibitions'&&['exhibitionStart','exhibitionEnd'].includes(field[0]))dates.append(node);else (['sources','participantSources'].includes(field[0])?$('source-fields'):optional.has(field[0])?advanced:box).append(node);if((type==='concepts'&&field[0]==='title')||(['people','institutions'].includes(type)&&field[0]==='name')){const names=el('details','name-translation-fold');names.append(el('summary','form-label','Additional names / 多语言名称（选填）'),conceptNamesField(record,()=>{setDirty();showNameMatch();}));box.append(names);}}}
 if(type==='exhibitions')advanced.append(period);
 const more=el('details','extra-connections');more.append(el('summary','form-label',type==='exhibitions'?'Related exhibitions & writing / 其他研究关联':'Related records / 关联档案'),associationEditor(type,record,()=>setDirty()));more.open=type!=='exhibitions'||['linkedExhibitions','linkedWriting'].some(k=>record[k]?.length);connect.append(more);if(type!=='exhibitions')$('connections-fold').open=false;else $('connections-fold').open=true;
 renderBundleReview();refreshV13();mgSetTask(mgTask);
}
function bundleReviewText(data){const lines=[`${data.type}: src/data/${data.type}/${data.slug}.md`];for(const n of data.bundle||[]){lines.push(`NEW ${n.type}/${n.slug}.md — ${n.name} (${n.reviewed?'reviewed':'NOT REVIEWED'})`);const links=recordRefs(n.type,n).map(r=>r.field+': '+r.type+'/'+r.slug);if(links.length)lines.push('  '+links.join(' · '));}const links=recordRefs(data.type,data.fields).map(r=>r.field+': '+r.type+'/'+r.slug);lines.push('Linked IDs: '+links.join(' · '));return lines.join('\n');}
function showResearch(show){workspaceUI(show?'research':workspace==='research'?'archive':workspace);$('research-workspace').hidden=!show;$('record-workspace').hidden=show;$('switch-research').setAttribute('aria-pressed',String(show));$('switch-record').setAttribute('aria-pressed',String(!show));if(show)window.dispatchEvent(new Event('editor-research-open'));}

function updateTitle(){showNameMatch();const t=state.fields.title||state.fields.name||'A new record';$('editor-title').textContent=t;if(state.mode==='new'&&!$('slug').dataset.manual){const basic=slugify(t.split(" / ")[0]);const prefix=state.type==='exhibitions'?((state.fields.engagement==='researched'?state.fields.researchOn:state.fields.engagement==='planned'?state.fields.recordedOn:state.fields.visitedOn)||niceDate())+'-':'';$('slug').value=(prefix+(basic==='new-record'&&t!=='A new record'?unicodeId(state.type,t):basic)).slice(0,100);state.slug=$('slug').value;}}
function serialize(){const fields={...state.fields};if(state.type==='exhibitions'){for(const k of ['documentedArtists','encounteredArtists'])fields[k]=(fields[k]||[]).filter(id=>(fields.artists||[]).includes(id));fields.engagement||='visited';if(fields.engagement!=='visited'){delete fields.visitedOn;delete fields.dateLabel;}else fields.dateLabel=(fields.visitedOn||'').slice(5);if(fields.engagement==='planned'){delete fields.researchOn;delete fields.researchSources;}if(fields.engagement==='visited')delete fields.plannedOn;}if(state.type==='writing')fields.draft=false;return{type:state.type,slug:$('slug').value.trim(),fields,body:$('body').value,hash:state.hash,draftFingerprint:state.draftFingerprint||null,wordOriginalSha:window.__murmurgroveWordSha||null,originalTextSha:window.__murmurgroveOriginalSha||null,bundle:state.pendingNodes};}
async function saveDraft(){if(busy||sourcePending){warn('Please let the original snapshot finish first.');return;}busy=true;$('record-workspace').inert=true;document.querySelector('.sidebar').inert=true;try{await settleLinkScan();const data=serialize();if(state.mode!=='draft'){const drafts=await api('/api/drafts?'+qs({type:state.type}));if(drafts.items.some(x=>x.slug===data.slug)&&!confirm('A separate private draft uses this ID. Replace that draft?'))return;}const result=await post('/api/draft',data);await finishRecovery();state.draftFingerprint=result.draftFingerprint||null;state.mode='draft';state.slug=data.slug;state.fields=data.fields;state.body=data.body;$('slug').disabled=true;$('record-mode').textContent='03 / PRIVATE DRAFT';renderFields();setDirty(false);await loadList();warn('Private draft saved. Not published.');void scanArchiveTasks();await mgTaskPost({action:'list'});return true;}catch(e){warn(e.message,true);}finally{busy=false;$('record-workspace').inert=false;document.querySelector('.sidebar').inert=false;if(state.dirty)scheduleRecovery();}}
async function refreshWithdrawn(){const pane=$('withdrawn-list');pane.replaceChildren();try{const {items}=await api('/api/withdrawn-records');if(!items.length)pane.append(el('p','micro-copy','No withdrawn records / 无已撤回档案'));for(const item of items){const row=el('div','recovery-row');row.append(el('span','',item.title+' · '+item.type));for(const [action,label] of [['restore','Restore / 恢复'],['delete','Delete local copy / 删除撤回副本']]){const b=el('button',action==='delete'?'danger-link':'action-link',label);b.type='button';b.onclick=async()=>{if(busy||state.dirty){warn('Save or close the current edit first.');return;}if(prompt(label+'\nType record ID to confirm: '+item.slug)!==item.slug)return;busy=true;try{await post('/api/record-'+action,{type:item.type,slug:item.slug,confirm:item.slug});state.lists={};await loadList();await refreshWithdrawn();warn('Local change saved. Build and Push to update the public site.');}catch(e){warn(e.message,true);}finally{busy=false;}};row.append(b);}pane.append(row);}}catch(e){pane.append(el('p','micro-copy',e.message));}}
async function removeRecord(action){if(busy||sourcePending||state.mode!=='existing')return;if(state.dirty){warn('Publish or discard unsaved changes before removing the record.',true);return;}busy=true;try{const type=state.type,slug=state.slug;const preview=await api('/api/record-removal-preview?'+qs({type,slug}));if(preview.hash!==state.hash)throw Error('Record changed. Reload first.');const affected=preview.affected.map(x=>x.file+' ('+x.fields.join(', ')+')').join('\n');const message=(action==='withdraw'?'Withdraw / 撤回':'Delete local record / 删除档案')+'\n'+preview.title+'\n'+preview.affected.length+' affected files / 受影响文件\n'+affected+'\nHistorical snapshots, Git history, private originals and caches are not erased.\nType exact record ID: '+slug;if(prompt(message)!==slug)return;await post('/api/record-'+action,{type,slug,hash:preview.hash,confirm:slug});state.lists={};newRecord();await loadList();await refreshWithdrawn();warn('Local record removed. Build and Push to update the public site.');}catch(e){warn(e.message,true);}finally{busy=false;}}
$('withdraw-record').addEventListener('click',()=>removeRecord('withdraw'));$('delete-record').addEventListener('click',()=>removeRecord('delete'));$('load-withdrawn').addEventListener('click',refreshWithdrawn);$('withdrawn-panel').addEventListener('toggle',()=>{if($('withdrawn-panel').open)refreshWithdrawn();});
async function deleteDraft(){if(state.mode!=='draft'||!window.confirm('Permanently delete this PRIVATE draft? Your original published file, if any, is unaffected.'))return;try{await post('/api/delete-draft',{type:state.type,slug:state.slug});state.drafts[state.type]=null;newRecord();await loadList();warn('Private draft deleted.');void scanArchiveTasks();}catch(e){warn(e.message,true);}}
async function publish(){if(busy||sourcePending){warn('Please let the original snapshot finish first.');return;}busy=true;try{attemptedPublish=true;refreshV13();const issues=reviewIssues();if(issues.missing.length||issues.invalidId||issues.pending.length||issues.periodError||issues.linkPending||issues.linkIssues.length){if(issues.invalidId)$('record-id-wrap').open=true;if(issues.periodError){$('advanced-fields-wrap').open=true;$('period-notice')?.closest('details')?.setAttribute('open','');}$('editor-review-status').dataset.status='error';throw Error('请先处理标红的必填项、会期、Record ID 或待审核关联。 / Resolve the highlighted items before publication.');}if(!$('confirm-public').checked)throw new Error('Please check the public-publication confirmation before publishing.');const data=serialize();const grouped=!!data.bundle?.length;if(grouped&&data.bundle.some(n=>!n.reviewed))throw new Error('Review all new linked records first, or remove those you do not want to publish.');data.confirmPublic=true;data.workPlan=mgPublicationPlan();let result;$('record-workspace').inert=true;$('switch-research').disabled=true;$('switch-record').disabled=true;document.querySelector('.sidebar').inert=true;try{result=await post(grouped?'/api/bundle-publish':'/api/publish',data);}finally{$('record-workspace').inert=false;$('switch-research').disabled=false;$('switch-record').disabled=false;document.querySelector('.sidebar').inert=false;}await finishRecovery();state.drafts={};if(grouped){for(const n of state.pendingNodes)state.lists[n.type]=null;state.pendingNodes=[];}state.mode='existing';state.slug=data.slug;state.fields=data.fields;state.hash=result.sha256;state.body=data.body;$('slug').disabled=true;$('record-mode').textContent='03 / EXISTING RECORD';$('confirm-public').checked=false;state.lists[state.type]=null;await loadList();renderFields();setDirty(false);window.dispatchEvent(new Event('editor-research-open'));void scanArchiveTasks();mgResetPlan();await mgTaskPost({action:'list'});mgRenderPublicationPlan();warn((result.workTaskWarning?'Published, but task saving failed: '+result.workTaskWarning+' — ':'')+'Local archive saved; research sync completed. Build and Push manually. Online status is not verified.'+(result.draftCleanup?.archived?' Archived '+result.draftCleanup.archived+' private draft(s).':'')+(result.draftCleanup?.warnings?.length?' '+result.draftCleanup.warnings.join('; '):''));$('publication-progress').dataset.local='saved';}catch(e){warn(e.message,true);}finally{busy=false;if(state.dirty)scheduleRecovery();}}
function renderPreview(){const box=$('preview');if(box.hidden)return;box.replaceChildren();const data=serialize();box.append(el('h2','',data.fields.title||data.fields.name||'Untitled'),el('p','micro-copy',[data.fields.region,data.fields.location,data.fields.engagement||'visited',data.fields.visitedOn||data.fields.researchOn||data.fields.recordedOn].filter(Boolean).join(' · ')));if(data.fields.exhibitionStart||data.fields.exhibitionEnd)box.append(el('p','micro-copy',[data.fields.exhibitionStart,data.fields.exhibitionEnd].filter(Boolean).join(' – ')));const article=el('div','reading-preview');for(const line of data.body.split(/\r?\n/)){const m=line.match(/^(#{1,3})\s+(.*)$/);article.append(m?el('h'+(m[1].length+2),'',m[2]):el('p','',line));}box.append(article);if(data.bundle?.length||recordRefs(data.type,data.fields).length){const detail=el('div','micro-copy');for(const line of bundleReviewText(data).split('\n'))detail.append(el('p','',line));box.append(detail);}}
function preview(){const box=$('preview');box.hidden=!box.hidden;if(!box.hidden)renderPreview();$('toggle-preview').textContent=box.hidden?'Preview / 预览':'Hide preview / 收起预览';}

function outline(){const outlines={exhibitions:'## Exhibition overview\n\n## Observations\n\n## Questions\n\n## Sources\n\n',people:'## Practice\n\n## Related work\n\n## Sources\n\n',institutions:'## Overview\n\n## Programmes and context\n\n## Sources\n\n',concepts:'## Definition\n\n## Interpretation\n\n## Development\n\n## Sources\n\n',writing:'## Research question\n\n## Notes\n\n## References\n\n'};if($('body').value.trim()&&!window.confirm('Append a blank outline to the end of your notes?'))return;$('body').value+=($('body').value.trim()?'\n\n':'')+outlines[state.type];setDirty();}
// v0.2: evidence-first analysis. All suggestions are session-only until manually applied.
function resetAnalysis(){clearTimeout(state.analysisTimer);state.analysisNonce++;state.analysis=null;state.aiSuggestions=null;state.reviewSelections=new Set();state.newSuggestions=[];state.createdNewDrafts=new Set();$('new-node-list').replaceChildren();$('analysis-results').replaceChildren();$('analysis-status').textContent='READY TO SCAN';$('apply-analysis').disabled=true;$('analysis-section').hidden=state.type!=='exhibitions';$('analysis-fold').hidden=state.type!=='exhibitions';$('editor-stepnav').hidden=state.type!=='exhibitions';$('ai-json').value='';}
function scheduleAnalysis(){if(state.type!=='exhibitions'||!state.token)return;clearTimeout(state.analysisTimer);state.analysisNonce++;const current=state.analysisNonce;$('analysis-status').textContent='TEXT CHANGED';if($('analysis-fold').open)state.analysisTimer=setTimeout(()=>runAnalysis(current),1100);}
function analysisPayload(){return{type:'exhibitions',slug:$('slug').value.trim(),title:String(state.fields.title||''),location:String(state.fields.location||''),body:$('body').value,fields:{artists:state.fields.artists||[],concepts:state.fields.concepts||[],relatedInstitutions:state.fields.relatedInstitutions||[],institution:state.fields.institution||''}};}
function el(tag,className,text){const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;}
async function runAnalysis(nonce){if(state.type!=='exhibitions'||!state.token)return;clearTimeout(state.analysisTimer);const call=nonce??++state.analysisNonce;const payload=analysisPayload();if(!payload.title.trim()&&!payload.body.trim()&&!payload.location.trim()){$('analysis-status').textContent='AWAITING TEXT';state.analysis=null;renderAnalysis();return;}
  $('analysis-status').textContent='SCANNING';try{const result=await post('/api/analyze',payload);if(call!==state.analysisNonce)return;state.analysis=result;state.aiSuggestions=null;state.reviewSelections=new Set();state.newSuggestions=result.newProposalReview?.newRecords||[];$('analysis-status').textContent='LOCAL / EVIDENCE-BASED';renderAnalysis();}catch(err){if(call!==state.analysisNonce)return;$('analysis-status').textContent='SCAN FAILED';const wrap=$('analysis-results');wrap.replaceChildren(el('p','analysis-placeholder',err.message));}}
function suggestionKey(g,item){return `${g}:${item.id}`;}
function suggestionGroups(){const local=state.analysis?.groups||{};const external=state.aiSuggestions?.groups||{};const output={people:[],institutions:[],concepts:[]};for(const group of Object.keys(output)){
  const seen=new Set();for(const item of [...(local[group]||[]),...(external[group]||[])]){if(seen.has(item.id))continue;seen.add(item.id);output[group].push(item);}
}return output;}
function renderAnalysis(){const pane=$('analysis-results');pane.replaceChildren();$('apply-analysis').disabled=true;if(state.type!=='exhibitions')return;
  if(!state.analysis){pane.append(el('p','analysis-placeholder','The local scan reads your exhibition title and notes. No link is written automatically.'));renderNewProposals();return;}
  pane.append(el('h3','analysis-summary-label','Preliminary reading'));
  pane.append(el('p','analysis-summary',state.analysis.summary));
  const keys=state.analysis.keywords||[];
  if(keys.length){const row=el('div','keyword-row');for(const k of keys){const span=el('span','keyword',k.term);row.append(span);}pane.append(row);}
  let total=0;const categories=[['people','People / Collectives'],['institutions','Institutions'],['concepts','Concepts']];const groups=suggestionGroups();
  for(const [key,label] of categories){const sec=el('div','analysis-group');const header=el('div','analysis-group-heading',`${label} · ${groups[key].length}`);sec.append(header);
    if(!groups[key].length)sec.append(el('p','analysis-none','No supported match yet.'));
    for(const item of groups[key]){total++;
      const row=el('label','analysis-candidate');const input=document.createElement('input');input.type='checkbox';input.checked=state.reviewSelections.has(suggestionKey(key,item));input.setAttribute('aria-label',`Approve ${item.title}`);
      input.onchange=()=>{const id=suggestionKey(key,item);if(input.checked)state.reviewSelections.add(id);else state.reviewSelections.delete(id);$('apply-analysis').disabled=state.reviewSelections.size===0;};
      const content=el('div','candidate-text'),first=el('div','candidate-title');first.append(el('strong','',item.title),el('span','candidate-method',item.method==='ai-inference'?'AI / REVIEW':item.method==='vocabulary'?'VOCABULARY MATCH':'EXACT MATCH'));content.append(first,el('p','candidate-reason',item.reason),el('blockquote','candidate-evidence',`“${item.evidence?.quote||''}”`),el('small','candidate-source',`Source: ${item.evidence?.source||'note'} · Existing ID: ${item.id}`));row.append(input,content);sec.append(row);
    }pane.append(sec);
  }
  if(total===0)pane.append(el('p','analysis-placeholder','No existing IDs matched. You can still edit relations manually or request AI-assisted ideas.'));
  if(state.aiSuggestions)pane.append(el('p','analysis-note',`${state.aiSuggestions.acceptedCandidates} AI candidates passed ID and quote checks; ${state.aiSuggestions.discarded} were rejected. All are still unverified suggestions.`));
  const similar=state.analysis.similar||[];if(similar.length){const sec=el('div','analysis-group');sec.append(el('div','analysis-group-heading','Related archived exhibitions / overlap only'));for(const item of similar.slice(0,6)){const row=el('div','similar-item');row.append(el('strong','',item.title),el('small','',`Shared record IDs: ${item.shared.join(', ')}. This does not establish a meaningful relationship.`));sec.append(row);}pane.append(sec);}
  $('apply-analysis').disabled=state.reviewSelections.size===0;
  renderNewProposals();
}
async function applyAnalysis(){const groups=suggestionGroups();let count=0;for(const [g,items] of Object.entries(groups))for(const item of items){if(!state.reviewSelections.has(suggestionKey(g,item)))continue;
  if(g==='people'){const list=new Set(state.fields.artists||[]);if(!list.has(item.id)){list.add(item.id);state.fields.artists=[...list];count++;}}
  if(g==='concepts'){const list=new Set(state.fields.concepts||[]);if(!list.has(item.id)){list.add(item.id);state.fields.concepts=[...list];count++;}}
  if(g==='institutions'){if(!state.fields.institution&&item.evidence?.source==='location'){state.fields.institution=item.id;count++;}
    else if(state.fields.institution!==item.id){const list=new Set(state.fields.relatedInstitutions||[]);if(!list.has(item.id)){list.add(item.id);state.fields.relatedInstitutions=[...list];count++;}}}
}if(count){setDirty();refreshLinkedUI();warn(`${count} reviewed relation(s) added to form. Nothing has been published. Save a private draft or publish later.`);}else warn('No new references were added; they may already be in the record.');}
async function copyAiPrompt(){try{const result=await post('/api/ai-prompt',analysisPayload());try{await navigator.clipboard.writeText(result.prompt);warn('AI prompt copied. Paste it into ChatGPT, then paste the JSON response below. The prompt includes your note content.');}catch{const t=$('ai-json');t.value=result.prompt;t.select();warn('Clipboard blocked. Prompt placed in the text area; copy it manually, then replace it with AI JSON.');}}catch(e){warn(e.message,true)}}
async function importAi(){try{const value=$('ai-json').value.trim();if(!value)throw new Error('Paste AI JSON first.');const result=await post('/api/ai-review',{...analysisPayload(),ai:value});state.aiSuggestions=result;state.reviewSelections=new Set();mergeNewSuggestions(result.newRecords||[]);renderAnalysis();warn(`Validated ${result.acceptedCandidates} existing links and ${result.newAccepted||0} new record proposals; ${result.newDiscarded||0} new proposals rejected. Review each before saving.`);}catch(e){warn(e.message,true)}}
function mergeNewSuggestions(items){
  const existing=new Set(state.newSuggestions.map(x=>x.group+':'+x.name.normalize('NFKC').toLowerCase()));
  for(const item of items){const key=item.group+':'+item.name.normalize('NFKC').toLowerCase();if(existing.has(key))continue;existing.add(key);state.newSuggestions.push(item);}
}
function sourceForNew(){const p=analysisPayload();return{slug:p.slug,title:p.title,location:p.location,body:p.body};}
function renderNewProposals(){
  const pane=$('new-node-list');pane.replaceChildren();
  if(state.type!=='exhibitions')return;
  if(!state.newSuggestions.length){pane.append(el('p','analysis-none','No new records proposed. Add an explicit line (Director: … / Institution: … / Concept: …), use manual proposal, or import AI JSON.'));return;}
  for(const item of state.newSuggestions){
    const row=el('div','new-node-candidate');
    const title=el('div','candidate-title');title.append(el('strong','',item.name),el('span','candidate-method',`${item.group.toUpperCase()} · ${item.method==='explicit-label'?'EXPLICIT LABEL':'AI / INFERENCE'}`));row.append(title);
    row.append(el('p','candidate-reason',item.reason));
    row.append(el('blockquote','candidate-evidence',`“${item.evidence?.quote||''}”`));
    if(item.possibleDuplicates?.length)row.append(el('p','analysis-note','Possible existing records: '+item.possibleDuplicates.map(x=>`${x.title} (${x.id})`).join(', ')+'. Check these before creating a new node.'));
    const slugWrap=el('label','new-slug-label','Proposed ID (lowercase)');const slugInput=el('input','new-slug-input');slugInput.type='text';slugInput.value=item.id;slugInput.setAttribute('aria-label','New record ID for '+item.name);slugWrap.append(slugInput);row.append(slugWrap);
    const actions=el('div','new-node-actions');const create=el('button','action-link','Add to this Exhibition');create.type='button';
    const notice=el('span','analysis-note');const key=item.group+':'+item.id;
    if(state.createdNewDrafts.has(key)){create.disabled=true;notice.textContent='Added here · review in Publish';}
    create.onclick=async()=>{
      create.disabled=true;notice.textContent='Checking duplicate records…';
      try{
        const candidate={group:item.group,name:item.name,id:slugInput.value.trim(),evidence:item.evidence.quote,reason:item.reason,method:item.method};
        const result=await post('/api/new-review',{source:sourceForNew(),candidate});
        const checked=result.candidate;const field=checked.group==='people'?'artists':checked.group==='concepts'?'concepts':(!state.fields.institution&&checked.evidence?.source==='location'?'institution':'relatedInstitutions');
        await stageBundleNode(field,checked.name,slugInput.value.trim());
        state.createdNewDrafts.add(item.group+':'+slugInput.value.trim());
        notice.textContent='Added to this Exhibition. Review in Publish before publishing.';
      }catch(e){notice.textContent=e.message;create.disabled=false;}
    };actions.append(create,notice);row.append(actions);pane.append(row);
  }
}
async function addManualProposal(){
  try{
    const candidate={group:$('manual-group').value,name:$('manual-name').value.trim(),evidence:$('manual-evidence').value.trim(),reason:$('manual-reason').value.trim()};
    const r=await post('/api/new-review',{source:sourceForNew(),candidate});
    mergeNewSuggestions([r.candidate]);renderNewProposals();warn('New proposal added for review. No draft or public record has been created.');
  }catch(e){warn('Cannot add candidate: '+e.message,true);}
}
$('check-manual-new').addEventListener('click',addManualProposal);
$('analysis-fold').addEventListener('toggle',()=>{if($('analysis-fold').open&&['TEXT CHANGED','READY TO SCAN'].includes($('analysis-status').textContent))scheduleAnalysis();});$('run-analysis').addEventListener('click',()=>{state.analysisNonce++;runAnalysis(state.analysisNonce);});$('apply-analysis').addEventListener('click',applyAnalysis);$('copy-ai-prompt').addEventListener('click',copyAiPrompt);$('import-ai').addEventListener('click',importAi);
async function boot(){try{const data=await api('/api/bootstrap');state.token=data.token;state.writingRoute=!!data.writingRoute;try{const geo=await api('/api/geography');applyGeography(geo.cities);}catch{}renderCollectionTabs();newRecord();workspaceUI('capture');await loadList();await loadRecoveries();try{const clean=await post('/api/clean-published-drafts',{});if(clean.archived){state.drafts={};await loadList();warn('Archived '+clean.archived+' already published draft(s).');}}catch(e){warn('Draft cleanup skipped: '+e.message,true);}await mgTaskPost({action:'list'});void scanArchiveTasks();}catch(e){warn('Cannot connect to the local editor server: '+e.message,true);}}
$('new-record').addEventListener('click',()=>{if(!ensureSafeSwitch())return;newRecord();});$('filter-records').addEventListener('input',renderList);$('body').addEventListener('input',()=>setDirty());$('slug').addEventListener('input',()=>{$('slug').dataset.manual='true';state.slug=$('slug').value.trim();setDirty();});$('save-draft').addEventListener('click',saveDraft);$('delete-draft').addEventListener('click',deleteDraft);$('edit-form').addEventListener('submit',e=>{e.preventDefault();publish();});$('toggle-preview').addEventListener('click',preview);$('body-outline').addEventListener('click',outline);
for(const [id,view] of [['show-published','published'],['show-drafts','drafts']])$(id).addEventListener('click',async()=>{state.view=view;$('show-published').classList.toggle('selected',view==='published');$('show-drafts').classList.toggle('selected',view==='drafts');await loadList();});
for(const b of document.querySelectorAll('[data-editor-jump]'))b.addEventListener('click',()=>$(b.dataset.editorJump)?.scrollIntoView({behavior:'smooth',block:'start'}));
$('link-current-question').addEventListener('click',()=>{if(state.mode!=='existing'||state.dirty||!state.slug||busy)return;const record=state.type+':'+state.slug;showResearch(true);window.dispatchEvent(new CustomEvent('editor-link-question',{detail:{record}}));});
$('switch-record').addEventListener('click',()=>showResearch(false));$('switch-research').addEventListener('click',()=>showResearch(true));
$('editor-toast-close').addEventListener('click',()=>{$('editor-toast').hidden=true;clearTimeout(v15ToastTimer);});
$('workspace-capture').onclick=async()=>{if(busy||sourcePending)return;if(state.type!=='exhibitions'){if(!ensureSafeSwitch())return;state.type='exhibitions';state.view='published';newRecord();await loadList();}showResearch(false);workspaceUI('capture');};
$('workspace-archive').onclick=()=>{if(busy||sourcePending)return;showResearch(false);workspaceUI('archive');renderList();};
$('workspace-research').onclick=()=>{if(!busy&&!sourcePending)showResearch(true);};
$('archive-maintenance').onchange=renderList;
window.addEventListener('editor-original-saved',()=>setDirty());
$('body').addEventListener('paste',async event=>{
 if(sourcePending||state.mode!=='new'||$('body').value.trim()||window.__murmurgroveOriginalSha)return;
 const text=event.clipboardData?.getData('text/plain');if(!text?.trim())return;
 const id=recoveryId;try{sourcePending=post('/api/capture-original',{text,title:$('editor-title').textContent.slice(0,150)});const result=await sourcePending;if(id===recoveryId){window.__murmurgroveOriginalSha=result.sha256;$('original-message').textContent='First paste preserved privately.';setDirty();}}catch(e){if(id===recoveryId)warn('Original snapshot failed: '+e.message,true);}finally{sourcePending=null;}
});
// MURMURGROVE_EDITOR_TASKS_BEGIN — read-only, deterministic archive checks.
function buildArchiveTasks(records,drafts,cities){
 const tasks=[],groups=Object.keys(records),ids=new Set(groups.flatMap(type=>records[type].map(r=>type+':'+r.slug)));
 const clean=v=>String(v??'').replace(/[\u200B\uFEFF\u2060]/gu,'').normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
 const cityKeys=new Set(Object.entries(cities||{}).flatMap(([name,meta])=>[name,...(Array.isArray(meta?.aliases)?meta.aliases:[])]).map(clean));
 const add=(kind,priority,type,row,reason,targets=[{type,slug:row.slug,title:row.title}],detail='')=>tasks.push({key:JSON.stringify([kind,type,row.slug,detail]),kind,priority,type,title:row.title||row.slug,reason,targets});
 for(const type of groups){
  const names=new Map();
  for(const row of records[type]){
   const f=row.fields||{};
   if(!f.title&&!f.name){add('integrity',0,type,row,'无法读取名称或资料字段；请检查原始档案。');continue;}
   const missing=recordRefs(type,f).filter(r=>!ids.has(r.type+':'+r.slug));
   if(missing.length)add('integrity',0,type,row,'关联目标不在当前目录：'+missing.map(r=>r.type+'/'+r.slug).join(' · '),undefined,missing.map(r=>r.type+':'+r.slug).sort().join('|'));
   if(type==='institutions'&&f.locationType!=='variable'){
    if(!clean(f.city))add('location',2,type,row,'缺少城市；仅在机构确有固定地点时补充。');
    else if(cities&&cityKeys.size&&!cityKeys.has(clean(f.city)))add('location',2,type,row,'城市尚未登记：'+f.city,undefined,clean(f.city));
   }
   if(type==='exhibitions'&&f.verification==='needs-review')add('review',3,type,row,'记录标为待核实；不必为完成任务而改变核实状态。');
   if(type==='exhibitions'&&f.engagement!=='planned'&&row.hasBody&&recordRefs(type,f).length===0)add('connections',4,type,row,'已有研究正文，但尚无结构化关联；可检查是否需要关联。');
   if(['people','institutions','concepts'].includes(type)){
    const primary=clean(f.name||f.title||row.title),native=clean(f.nativeName);
    for(const key of new Set([primary,native].filter(Boolean))){if(!names.has(key))names.set(key,[]);names.get(key).push(row);}
    if(!native&&/[\p{Script=Latin}]/u.test(primary)){
     const candidates=(Array.isArray(f.alternativeNames)?f.alternativeNames:[]).map(v=>String(v).replace(/^(?:zh|ja|en)\s*[:：]\s*/i,'').trim()).filter(v=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(v)&&!/[\p{Script=Latin}]/u.test(v));
     if(candidates.length)add('names',5,type,row,'已有原文候选名称，可确认是否填入 Native name：'+[...new Set(candidates)].join(' / '),undefined,candidates.join('|'));
    }
   }
  }
  const seen=new Set();for(const rows of names.values()){if(rows.length<2)continue;const sorted=[...rows].sort((a,b)=>a.slug.localeCompare(b.slug)),key=sorted.map(r=>r.slug).join('|');if(seen.has(key))continue;seen.add(key);add('duplicate',1,type,sorted[0],'名称完全相同的候选；可能为同名对象，不自动合并。',sorted.map(r=>({type,slug:r.slug,title:r.title})),key);}
  for(const row of drafts[type]||[])add('draft',1,type,row,'继续私人草稿；是否公开由你决定。',[{type,slug:row.slug,title:row.title,draft:true}]);
 }
 return tasks.sort((a,b)=>a.priority-b.priority||a.title.localeCompare(b.title,'en')||a.key.localeCompare(b.key));
}
// MURMURGROVE_EDITOR_TASKS_END
const taskKinds={integrity:'关联与资料',duplicate:'疑似重复',draft:'私人草稿',location:'地点索引',review:'待核实',connections:'研究关联',names:'原文名称'};
let archiveTasks=[],taskDeferred=new Set(),taskLimit=5,taskScanning=false,taskError='',taskReady=false,taskSwitching=false;
function taskButton(label,action){const b=el('button','action-link',label);b.type='button';b.onclick=action;return b;}
function renderArchiveTasks(){
 const box=$('archive-task-list'),filter=$('archive-task-filter').value;
 const active=archiveTasks.filter(t=>!taskDeferred.has(t.key));const rows=active.filter(t=>filter==='all'||t.kind===filter);
 for(const option of $('archive-task-filter').options){const n=option.value==='all'?active.length:active.filter(t=>t.kind===option.value).length;option.textContent=(option.value==='all'?'全部建议':taskKinds[option.value])+(taskReady?' ('+n+')':'');}
 $('archive-task-count').textContent=taskScanning?'扫描中…':taskError?'扫描未完成':taskReady?`${active.length} 项建议`:'尚未扫描';
 $('archive-task-note').textContent=taskError||(taskScanning?'读取本地档案与私人草稿…':'仅提供建议，选中后打开原记录。可暂时跳过，不会自动修改或发布。');
 box.replaceChildren();
 if(!taskError&&!taskScanning&&!rows.length)box.append(el('p','micro-copy',taskReady?'此分类暂时没有待办建议。':'点击扫描以查看建议。'));
 for(const t of rows.slice(0,taskLimit)){
  const row=el('article','archive-task-row');row.append(el('div','archive-task-kind',taskKinds[t.kind]+' · '+LABELS[t.type]),el('strong','archive-task-title',t.title),el('p','micro-copy',t.reason));
  const actions=el('div','archive-task-actions');for(const target of t.targets)actions.append(taskButton(t.targets.length===1?(target.draft?'继续草稿':'打开档案'):'查看 '+target.title+' ('+target.slug+')',()=>openArchiveTask(t,target)));
  actions.append(taskButton('稍后处理',()=>{taskDeferred.add(t.key);renderArchiveTasks();}));row.append(actions);box.append(row);
 }
 $('archive-task-more').hidden=rows.length<=taskLimit;$('archive-task-more').textContent=`显示更多（${Math.max(0,rows.length-taskLimit)}）`;
 $('archive-task-reset').hidden=!taskDeferred.size;$('archive-task-reset').textContent=`恢复本次跳过（${taskDeferred.size}）`;
 $('archive-task-refresh').disabled=taskScanning;
}
async function scanArchiveTasks(){
 if(taskScanning||!state.token)return;taskScanning=true;taskError='';renderArchiveTasks();
 try{const types=Object.keys(LABELS);const [lists,drafts,geo]=await Promise.all([Promise.all(types.map(async type=>[type,(await api('/api/records?'+qs({type}))).items])),Promise.all(types.map(async type=>[type,(await api('/api/drafts?'+qs({type}))).items])),api('/api/geography')]);
 archiveTasks=buildArchiveTasks(Object.fromEntries(lists),Object.fromEntries(drafts),geo.cities);taskReady=true;
 }catch(e){taskError='扫描未完成：'+e.message+'。请重试；旧建议可能已过期。';archiveTasks=[];taskReady=false;}finally{taskScanning=false;renderArchiveTasks();}
}
async function openArchiveTask(task,target){
 if(taskSwitching||!ensureSafeSwitch())return;
 taskSwitching=true;busy=true;$('record-workspace').inert=true;document.querySelector('.sidebar').inert=true;
 try{state.type=target.type;state.view=target.draft?'drafts':'published';$('show-published').classList.toggle('selected',!target.draft);$('show-drafts').classList.toggle('selected',!!target.draft);$('archive-maintenance').value='all';$('filter-records').value='';showResearch(false);workspaceUI('archive');await loadList();await openRecord(target.slug,!!target.draft);
 if(state.slug!==target.slug||state.type!==target.type||state.mode!==(target.draft?'draft':'existing'))return;
 $('record-workspace').inert=false;
 $('archive-tasks').open=false;mgSetTask(task.kind==='connections'||task.kind==='integrity'?'connect':'document');
 if(task.kind==='review')$('advanced-fields-wrap').open=true;
 if(task.kind==='connections'||task.kind==='integrity'){$('connections-fold').open=true;document.querySelector('#connect-fields .extra-connections')?.setAttribute('open','');}
 const focus=task.kind==='location'?'field-city':task.kind==='names'?'field-nativeName':task.kind==='review'?'field-verification':null;
 if(focus&&$(focus)){$(focus).focus();$(focus).scrollIntoView({block:'center'});}else $('editor-title').scrollIntoView({block:'start'});
 }finally{taskSwitching=false;busy=false;$('record-workspace').inert=false;document.querySelector('.sidebar').inert=false;if(state.dirty)scheduleRecovery();}
}
$('archive-task-refresh').onclick=scanArchiveTasks;
$('archive-task-filter').onchange=()=>{taskLimit=5;renderArchiveTasks();};
$('archive-task-more').onclick=()=>{taskLimit+=5;renderArchiveTasks();};
$('archive-task-reset').onclick=()=>{taskDeferred.clear();renderArchiveTasks();};
$('archive-tasks').addEventListener('toggle',()=>{if($('archive-tasks').open)scanArchiveTasks();});

// MURMURGROVE_TASK_WORKSPACE_V1 — existing form remains the only source of edited values.
const mgTaskLabels={capture:'Capture / 捕捉',document:'Document / 资料整理',reflect:'Reflect / 写作',connect:'Connect / 研究关联',review:'Review & publish / 审核发布'};
let mgTask='capture',mgTaskRows=[],mgTaskBusy=false,mgTaskFilter='all',mgTaskLimit=5;
function mgSetTask(task){
 if(!Object.hasOwn(mgTaskLabels,task))return;
 mgTask=task;const form=$('edit-form');form.dataset.mgTask=task;form.dataset.mgCollection=state.type;
 for(const b of $('mg-task-nav').querySelectorAll('button[data-task]'))b.setAttribute('aria-pressed',String(b.dataset.task===task));
 $('mg-task-heading').textContent=mgTaskLabels[task];
 const text={capture:'Save the encounter first. Details and writing can wait. / 先保存经历，不必一次填完。',document:'Official facts, names and sources only. Your research text stays untouched. / 只整理资料。',reflect:'Write at your own pace. Existing facts and encounter names are available below. / 专心写作。',connect:'Link the research you actually discuss. / 建立确实涉及的研究关联。',review:'Check the record before making it public. / 审核与发布。'};
 $('mg-task-hint').textContent=text[task];
 if(task==='document'){$('profile-sources').open=true;$('connections-fold').open=true;}
 if(task==='connect')$('connections-fold').open=true;
 $('mg-task-actions').hidden=task==='review';
 $('mg-remember').hidden=task==='review';$('mg-done').hidden=task==='review';
 if(task==='reflect')mgTaskContext();if(task==='review')mgRenderPublicationPlan();mgTaskButtons();
}
function mgTaskButtons(){const row=mgTaskRows.find(r=>r.type===state.type&&r.slug===state.slug&&r.task===mgTask);$('mg-remember').textContent=mgTask==='capture'&&state.type==='exhibitions'?'Save & plan Document + Reflect / 保存并安排后续':row?.status==='open'?'Keep open / 保留待办':'Remember this task / 稍后继续';$('mg-done').disabled=!Object.hasOwn(mgFollowups,mgTask);$('mg-done').hidden=mgTask==='review'||mgTask==='capture';}
function mgTaskContext(){
 const target=$('mg-reflect-context');target.replaceChildren();
 const facts=[state.fields.region||state.fields.city,state.fields.location,state.fields.visitedOn||state.fields.researchOn||state.fields.date,[state.fields.exhibitionStart,state.fields.exhibitionEnd].filter(Boolean).join(' – ')].filter(Boolean);
 if(facts.length)target.append(el('p','micro-copy',facts.join(' · ')));
 const names=(type,ids)=>ids.map(id=>state.pendingNodes.find(n=>n.type===type&&n.slug===id)?.name||(state.lists[type]||[]).find(n=>n.slug===id)?.title||id);
 const f=state.fields;
 for(const [label,kind,ids] of [['Recorded encounters / 有印象的人物','people',f.encounteredArtists||[]],['Participants / 参展者','people',f.artists||[]],['Institutions / 机构','institutions',[f.institution,...(f.relatedInstitutions||[])].filter(Boolean)]]){
  if(!ids.length)continue;const details=el('details','mg-context-list');details.append(el('summary','',label+' ('+ids.length+')'),el('p','micro-copy',names(kind,ids).join(' · ')));target.append(details);
 }
 for(const v of [...new Set([f.website,...(f.participantSources||[]),...(Array.isArray(f.sources)?f.sources:[])].filter(Boolean))]){if(typeof v!=='string')continue;const p=el('p','micro-copy');if(/^https?:\/\//i.test(v)){const a=el('a','',v);a.href=v;a.target='_blank';a.rel='noopener noreferrer';p.append(a);}else p.textContent=v;target.append(p);}
}
function mgDrawTasks(){
 const box=$('mg-task-list');box.replaceChildren();const active=mgTaskRows.filter(r=>r.status==='open');$('mg-task-count').textContent=active.length+' open';
 if(!active.length)box.append(el('p','micro-copy','No saved tasks. Use “Remember this task” when you want to return. / 暂无待办。'));
 const matching=active.filter(r=>mgTaskFilter==='all'||r.task===mgTaskFilter);
 if(active.length){const filter=el('select','mg-task-filter');filter.setAttribute('aria-label','Filter research tasks');for(const [value,label] of [['all','All tasks / 全部任务'],...Object.entries(mgTaskLabels).filter(([k])=>k!=='review')]){const o=el('option','',label);o.value=value;filter.append(o);}filter.value=mgTaskFilter;filter.onchange=()=>{mgTaskFilter=filter.value;mgTaskLimit=5;mgDrawTasks();};box.append(filter);if(!matching.length)box.append(el('p','micro-copy','No open tasks in this view / 无此类待办。'));}
 const makeRow=r=>{const row=el('div','mg-task-row');const b=el('button','action-link',r.title+' · '+mgTaskLabels[r.task]);b.type='button';b.disabled=!r.available;b.onclick=async()=>{if(busy||mgTaskBusy||!ensureSafeSwitch())return;try{state.type=r.type;state.view=r.draft?'drafts':'published';$('show-published').classList.toggle('selected',!r.draft);$('show-drafts').classList.toggle('selected',r.draft);$('filter-records').value='';$('archive-maintenance').value='all';workspaceUI('archive');await loadList();await openRecord(r.slug,r.draft);if(state.slug===r.slug)mgSetTask(r.task);}catch(e){warn(e.message,true);}};const end=el('button','action-link',r.status==='open'?'Done / 完成':'Reopen / 继续');end.type='button';end.onclick=()=>mgTaskPost({action:r.status==='open'?'complete':'reopen',type:r.type,slug:r.slug,task:r.task});row.append(b,end);if(!r.available)row.append(el('small','micro-copy','Record unavailable / 档案已不可用'));return row;};
 for(const r of matching.slice(0,mgTaskLimit))box.append(makeRow(r));if(matching.length>mgTaskLimit){const more=el('button','action-link','Show more / 更多 ('+(matching.length-mgTaskLimit)+')');more.type='button';more.onclick=()=>{mgTaskLimit+=10;mgDrawTasks();};box.append(more);}
 const complete=mgTaskRows.filter(r=>r.status==='completed');if(complete.length){const d=el('details','mg-completed');d.append(el('summary','',`Completed / 已完成 (${complete.length})`));for(const r of complete)d.append(makeRow(r));box.append(d);}
 mgTaskButtons();
}
async function mgTaskPost(data){try{const result=await post('/api/research-work-tasks',data);mgTaskRows=result.items||[];mgDrawTasks();return true;}catch(e){warn('Research tasks: '+e.message,true);return false;}}
async function mgRemember(){if(mgTaskBusy||busy)return;mgTaskBusy=true;try{const task=mgTask;if(state.dirty||state.mode==='new'){if(!await saveDraft())return;}if(state.mode==='new')return;const next=task==='capture'&&state.type==='exhibitions'?['document','reflect']:[task];let ok=true;for(const t of next){if(!await mgTaskPost({action:'keep',type:state.type,slug:state.slug,task:t,title:state.fields.title||state.fields.name||state.slug}))ok=false;}if(ok){$('mg-tasks').open=true;warn('Saved task locally / 已保存待办。');}}finally{mgTaskBusy=false;}}
function mgInitTasks(){
 for(const b of $('mg-task-nav').querySelectorAll('button[data-task]'))b.onclick=()=>mgSetTask(b.dataset.task);
 $('mg-save').onclick=()=>saveDraft();$('mg-remember').onclick=mgRemember;
 $('mg-publish-current').onclick=()=>mgOpenPublish();$('mg-done').onclick=()=>mgOpenPublish(true);
 $('mg-clean-drafts').onclick=async()=>{if(busy||state.dirty||mgTaskBusy||state.mode==='draft'){warn('Close the current draft or save your changes first.',true);return;}try{const r=await post('/api/clean-published-drafts',{});state.drafts={};await loadList();await mgTaskPost({action:'list'});void scanArchiveTasks();warn(`${r.archived} published copies archived; ${r.retained} retained. / 已归档 ${r.archived} 份，保留 ${r.retained} 份。`+(r.warnings?.length?' '+r.warnings.join('; '):''));}catch(e){warn(e.message,true);}};
 // The old jump link now opens Review; no hidden target scrolling.
 document.querySelector('.editor-review-jump')?.addEventListener('click',e=>{e.preventDefault();mgSetTask('review');$('publish-phase').scrollIntoView({block:'start'});});
 mgSetTask('capture');
}

// MURMURGROVE_PARTIAL_PUBLICATION_V11
const mgFollowups={document:'Document / 补充展览资料',reflect:'Reflect / 继续研究写作',connect:'Connect / 补充研究关联'};
let mgPlanKey=null,mgPlanChoices=new Set(),mgCompleteTask='',mgFinishRequested='';
function mgResetPlan(){mgPlanKey=null;mgPlanChoices=new Set();mgCompleteTask='';mgFinishRequested='';}
function mgRenderPublicationPlan(){
 const box=$('mg-publication-plan');if(!box)return;
 const slug=$('slug').value.trim(),key=[state.type,slug,state.hash||'new'].join(':');
 const rows=mgTaskRows.filter(r=>r.type===state.type&&r.slug===slug);
 if(mgPlanKey!==key){mgPlanKey=key;mgCompleteTask='';mgPlanChoices=new Set(!state.hash&&state.type==='exhibitions'?Object.keys(mgFollowups).filter(t=>!rows.some(r=>r.task===t)):[]);}
 if(mgFinishRequested){mgCompleteTask=mgFinishRequested;mgPlanChoices.delete(mgCompleteTask);mgFinishRequested='';}
 box.replaceChildren();box.append(el('strong','', 'Publish this version / 发布当前版本'),el('p','micro-copy','Only required facts and the public content need review. Optional details and writing may wait. / 不必完成全部任务才发布。下面的待办仅保存在本地。'));
 if(!state.hash&&state.type==='exhibitions')box.append(el('p','micro-copy','首次发布默认安排三个后续任务；已完成或不需要的项目可取消。'));
 for(const [task,label] of Object.entries(mgFollowups)){
  const row=rows.find(r=>r.task===task);const line=el('label','mg-followup-choice');const input=el('input');input.type='checkbox';input.checked=mgPlanChoices.has(task);input.disabled=!!row||mgCompleteTask===task;input.onchange=()=>{if(input.checked)mgPlanChoices.add(task);else mgPlanChoices.delete(task);};line.append(input,el('span','',label+(row?.status==='open'?' · 已在待办中':row?.status==='completed'?' · 已完成':mgCompleteTask===task?' · 本次完成':'')));box.append(line);
 }
 const finish=el('select','mg-task-filter');finish.setAttribute('aria-label','Complete a task with successful publication');const none=el('option','','Keep tasks open / 本次不结束任务');none.value='';finish.append(none);
 for(const [t,l] of Object.entries(mgFollowups)){if(rows.some(r=>r.task===t&&r.status==='completed')&&mgCompleteTask!==t)continue;const o=el('option','',l+' · 发布后完成');o.value=t;finish.append(o);}finish.value=mgCompleteTask;finish.onchange=()=>{mgCompleteTask=finish.value;mgPlanChoices.delete(mgCompleteTask);mgRenderPublicationPlan();};box.append(finish);
 box.append(el('p','micro-copy','Publish includes all reviewed content currently in this form, not just the visible tab. / 本次表单中的全部已审核内容将一并发布；留空的部分可以之后补充。'));
}
function mgPublicationPlan(){return {open:[...mgPlanChoices].filter(t=>t!==mgCompleteTask),complete:mgCompleteTask||null};}
function mgOpenPublish(finish=false){if(busy||mgTaskBusy)return;mgFinishRequested=finish&&Object.hasOwn(mgFollowups,mgTask)?mgTask:'';mgSetTask('review');$('publish-phase').scrollIntoView({block:'start'});}

mgInitTasks();
boot();

$('profile-extract').addEventListener('click',async()=>{const record=state.fields;try{const fields=Object.fromEntries(Object.entries(record).filter(([k,v])=>v!==''&&v!=null&&(!Array.isArray(v)||v.length)));const {suggestions}=await post('/api/profile-suggestions',{type:state.type,fields,body:$('body').value});if(record!==state.fields)return;const pairs=Object.entries(suggestions||{});if(!pairs.length){warn('No unfilled explicitly labelled details found / 未发现可提取的明确资料。');return;}if(!confirm('Apply these explicitly labelled details? / 应用以下资料？\n'+pairs.map(([k,v])=>k+': '+(Array.isArray(v)?v.join(' · '):v)).join('\n')))return;Object.assign(record,suggestions);renderFields();$('advanced-fields-wrap').open=true;setDirty();warn('Details added to the form; review before publishing.');}catch(e){warn(e.message,true);}});
