'use strict';
const KEY='editingbay.private.slate.v1', GATES=['Concept / brief','Script / story','Assets / footage','Assembly / rough cut','Fine cut / picture lock','Audio / captions / color','Rights / approvals','Release package / schedule','Published'];
const STATUSES=['Concept','Script','Production','Footage captured','Rough cut','Review','Blocked','Ready','Published','Parked'];
const cats=['All','Original films','Series & interviews','Studio & social','Promos & recaps','Explainers','Script bank','Released'];
const BUILTIN_BRANDS=[
  {
    "id": "mc",
    "name": "Machine Cinema",
    "mark": "MC",
    "logo": "brand/machine-cinema-mark-white.svg",
    "links": [
      [
        "YouTube",
        "https://www.youtube.com/channel/UCnPopH-FI5UF3ArDLQZvFug"
      ],
      [
        "Instagram",
        "https://www.instagram.com/machinecinema"
      ],
      [
        "TikTok",
        "https://www.tiktok.com/@machine.cinema"
      ],
      [
        "LinkedIn",
        "https://www.linkedin.com/company/machinecinema"
      ],
      [
        "X",
        "https://x.com/MachineCinemaAI"
      ],
      [
        "Newsletter",
        "https://text.machinecinema.ai"
      ],
      [
        "Hub",
        "https://hub.machinecinema.ai"
      ]
    ]
  },
  {
    "id": "fd",
    "name": "Fantastic Day",
    "mark": "FD",
    "logo": "brand/fantastic-day-icon.svg",
    "links": [
      [
        "LinkedIn",
        "https://www.linkedin.com/company/fantasticday"
      ],
      [
        "Website",
        "https://www.fantastic.day"
      ]
    ]
  },
  {
    "id": "personal",
    "name": "Minh / personal",
    "mark": "MD",
    "logo": "https://minhdo.com/assets/Minh-Do-Portrait.jpg",
    "links": [
      [
        "YouTube",
        "https://youtube.com/@minhsmindtv"
      ],
      [
        "Instagram",
        "https://www.instagram.com/minhsmind"
      ],
      [
        "LinkedIn",
        "https://www.linkedin.com/in/minhsmind"
      ],
      [
        "X",
        "https://x.com/minhsmind"
      ],
      [
        "Website",
        "https://minhdo.com"
      ]
    ]
  },
  {
    "id": "partner",
    "name": "Other / partner",
    "mark": "OP",
    "links": []
  },
  {
    "id": "unassigned",
    "name": "Unassigned",
    "mark": "?",
    "links": []
  }
];
const WORKSPACES_KEY='editingbay.private.workspaces.v1';
const readWorkspaces=()=>{try{
 const rows=JSON.parse(localStorage.getItem(WORKSPACES_KEY)||'[]');
 if(!Array.isArray(rows))return [];
 const seen=new Set(BUILTIN_BRANDS.map(b=>b.id));
 return rows.filter(w=>w&&typeof w.id==='string'&&/^ws-[a-z0-9-]{1,80}$/.test(w.id)&&typeof w.name==='string'&&w.name.trim()&&w.name.length<=80&&!seen.has(w.id)&&seen.add(w.id)).map(w=>({id:w.id,name:w.name,mark:w.name.trim().split(/\s+/).slice(0,2).map(a=>a[0].toUpperCase()).join(''),links:[],custom:true}));
}catch{return []}};
let customWorkspaces=readWorkspaces();
let BRANDS=[...BUILTIN_BRANDS,...customWorkspaces];
const brandOf=p=>BRANDS.find(b=>b.id===p.channel)||BUILTIN_BRANDS.find(b=>b.id==='unassigned');
const isCustomProject=p=>typeof p.channel==='string'&&p.channel.startsWith('ws-');
const inScope=p=>brandFilter==='all'?!isCustomProject(p):brandOf(p).id===brandFilter;
const baseProjects=()=>projects.filter(inScope);
const MC_AREAS=[{id:'shows',name:'Shows & Series',icon:'🎬'},{id:'events',name:'Community & Events',icon:'🎞️'},{id:'hub',name:'Hub & Product',icon:'🧩'},{id:'awards',name:'Awards & Campaigns',icon:'🏆'},{id:'editorial',name:'Editorial & Social',icon:'✍️'},{id:'unassigned',name:'Unassigned',icon:'📌'}];
const areaOf=p=>MC_AREAS.find(a=>a.id===p.area)||MC_AREAS[MC_AREAS.length-1];
const seriesName=p=>typeof p.series==='string'?p.series.trim():'';
const seriesKey=p=>seriesName(p).toLowerCase();
const releaseDate=p=>typeof p.releaseDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.releaseDate)?p.releaseDate:'';
const releaseLabel=p=>releaseDate(p)?new Date(releaseDate(p)+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})+(p.releaseTentative?' · Tentative':''):'Date unconfirmed';
const seriesOrder=(a,b)=>{const da=releaseDate(a),db=releaseDate(b);if(da!==db)return da&&db?da.localeCompare(db):da?-1:1;const ao=Number.isFinite(a.releaseOrder)?a.releaseOrder:9999,bo=Number.isFinite(b.releaseOrder)?b.releaseOrder:9999;return ao-bo||(a.priority??99)-(b.priority??99)||a.title.localeCompare(b.title)};
let collapsedSeries=new Set();
const STATUS_ICON={Concept:'💡',Script:'📝',Production:'🎥','Footage captured':'🎞️','Rough cut':'✂️',Review:'⏳',Blocked:'⚠️',Ready:'🟢',Published:'✅',Parked:'⏸️'};
const queue=p=>['Review','Ready'].includes(p.status);
let brandFilter='all',areaFilter='all';
let projects=[];try{projects=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(projects))projects=[]}catch{}let filter='All',q='',sort='priority',stageFilter='All stages';
const $=id=>document.getElementById(id),e=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n},save=()=>{localStorage.setItem(KEY,JSON.stringify(projects));render()},frac=p=>Math.round((p.gates||[]).filter(Boolean).length/GATES.length*100);
function safeURL(s){try{let u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}}
function safeImg(s){return typeof s==='string'&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)||safeURL(s))}
const val=(p,k)=>p[k]??'';
// A designed title slate is an honest representation, never a simulated footage still.
function titleSlate(p){
 const a=e('div','title-slate');let h=0;for(const c of String(p.id||p.title||''))h=(Math.imul(31,h)+c.charCodeAt(0))|0;
 a.dataset.palette=String((h>>>0)%6);a.setAttribute('aria-hidden','true');
 const kicker=e('span','slate-kicker',p.series||brandOf(p).name);const title=e('strong','slate-title',p.title||'Untitled project');
 const foot=e('span','slate-footer',p.category+' · TITLE CARD');a.append(kicker,title,foot);return a;
}
let previousFilters='';
function animateGrid(){
 const key=[filter,stageFilter,brandFilter,areaFilter,sort,q].join('|');if(key===previousFilters)return;previousFilters=key;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 // Only animate the first visible cohort; no perpetual animations or layout shifts.
 [...$('grid').querySelectorAll('.card')].slice(0,12).forEach((c,i)=>c.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,delay:i*22,easing:'cubic-bezier(.22,.61,.36,1)',fill:'backwards'}));
}
function render(){
 $('date').textContent=new Date().toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'});
 const scoped=baseProjects();
 const stats=[['Projects',scoped.length],['Active',scoped.filter(p=>!['Parked','Published'].includes(p.status)).length],['Review / ready',scoped.filter(p=>['Review','Ready'].includes(p.status)).length],['Published',scoped.filter(p=>p.status==='Published').length]];
 $('stats').replaceChildren(...stats.map(([label,n])=>{let a=e('div','stat');a.append(e('strong','',n),e('span','',label));return a}));
 $('filters').replaceChildren(...cats.map(c=>{let b=e('button',c===filter?'active':'',c);b.onclick=()=>{filter=c;render()};return b}));
 let list=scoped.filter(p=>(stageFilter==='All stages'||p.status===stageFilter)&&(filter==='All'||(filter==='Released'?p.status==='Published':p.category===filter))&&JSON.stringify([p.title,p.category,p.status,p.next,p.notes,p.platforms,p.channel,p.area,p.series,p.releaseDate,brandOf(p).name,brandOf(p).id==='mc'?areaOf(p).name:'']).toLowerCase().includes(q));
 list.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='readiness'?frac(b)-frac(a):(a.priority??99)-(b.priority??99));
 $('brandnav').replaceChildren(...[{id:'all',name:'All channels',mark:'All'},...BRANDS].map(b=>{const n=e('button',brandFilter===b.id?'active':'');n.setAttribute('aria-pressed',String(brandFilter===b.id));n.append(e('span','',b.name),e('small','',b.id==='all'?projects.filter(p=>!isCustomProject(p)).length:projects.filter(p=>brandOf(p).id===b.id).length));n.onclick=()=>{brandFilter=b.id;areaFilter='all';render()};return n}));
 const addWorkspace=e('button','workspace-create','+ Workspace');addWorkspace.type='button';addWorkspace.onclick=()=>workspaceDialog();$('brandnav').append(addWorkspace);
 const visible=BRANDS.filter(b=>brandFilter==='all'?!b.custom:b.id===brandFilter);let count=0;
 $('grid').replaceChildren(...visible.map(b=>{const rows=list.filter(p=>brandOf(p).id===b.id);count+=rows.length;const all=projects.filter(p=>brandOf(p).id===b.id),sec=e('section','channel-section');sec.id='channel-'+b.id;
 const head=e('div','channel-head'),identity=e('div','channel-identity'),mark=e('span','channel-mark',b.mark);if(b.logo){const im=e('img');im.alt='';im.referrerPolicy='no-referrer';im.onload=()=>{mark.replaceChildren(im)};im.onerror=()=>{};im.src=b.logo;}identity.append(mark);const txt=e('div');txt.append(e('h2','',b.name),e('p','',all.length+' projects · '+all.filter(p=>!['Parked','Published'].includes(p.status)).length+' active · '+all.filter(queue).length+' review / ready · '+all.filter(p=>p.status==='Published').length+' published'));identity.append(txt);head.append(identity);
 const socials=e('div','social-links');for(const [label,url] of b.links){const link=e('a','social-link',label+' ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';socials.append(link)}if(b.custom){
  const batch=e('button','workspace-batch','+ Add editing queue');batch.type='button';batch.onclick=()=>workspaceDialog(b);socials.append(batch);
 }else if(!b.links.length)socials.append(e('span','note','No verified public accounts'));head.append(socials);sec.append(head);
 if(b.id==='mc'){const nav=e('nav','area-nav');nav.setAttribute('aria-label','Machine Cinema areas');for(const area of [{id:'all',name:'All areas'},...MC_AREAS]){const count=area.id==='all'?all.length:all.filter(p=>areaOf(p).id===area.id).length;const btn=e('button',areaFilter===area.id?'active':'',(area.icon?area.icon+' ':'')+area.name+' · '+count);btn.setAttribute('aria-pressed',String(areaFilter===area.id));btn.onclick=()=>{areaFilter=area.id;render()};nav.append(btn)}sec.append(nav);for(const ar of MC_AREAS.filter(x=>areaFilter==='all'||x.id===areaFilter)){const group=rows.filter(p=>areaOf(p).id===ar.id),total=all.filter(p=>areaOf(p).id===ar.id);const section=e('section','area-section');section.dataset.area=ar.id;const title=e('div','area-head');title.append(e('h3','',ar.icon+' '+ar.name),e('span','',total.length+' projects · '+total.filter(queue).length+' review / ready'+(total.some(p=>p.status==='Footage captured')?' · '+total.filter(p=>p.status==='Footage captured').length+' captured, not started':'')));section.append(title);renderQueues(section,group);sec.append(section)}}else if(b.id==='personal'){const personalGroups=[{id:'personal-productions',name:'🎬 Personal Productions',matches:p=>p.category==='Original films'},{id:'personal-socials',name:'📱 Socials',matches:p=>p.category!=='Original films'}];for(const g of personalGroups){const total=all.filter(g.matches),group=rows.filter(g.matches);if(!group.length&&!total.length)continue;const section=e('section','area-section personal-area');section.dataset.area=g.id;const title=e('div','area-head');title.append(e('h3','',g.name),e('span','',total.length+' projects · '+total.filter(queue).length+' review / ready · '+total.filter(p=>p.status==='Published').length+' published'));section.append(title);renderQueues(section,group);sec.append(section)}}else renderQueues(sec,rows);return sec}));
 $('empty').hidden=count>0;animateGrid();
}
// Owner-created workspaces store records locally, never in the public bundle.
function workspaceDialog(existing){
 const modal=e('dialog','workspace-dialog');modal.setAttribute('aria-labelledby','workspace-title');
 const heading=e('h2','',existing?'Add editing queue':'Create separate workspace');heading.id='workspace-title';
 const [nameLabel,name]=field('Workspace name','text',existing?.name||'');name.maxLength=80;
 if(existing)name.readOnly=true;
 const [folderLabel,folder]=field('Optional source folder · Google Drive','url','');folder.placeholder='https://drive.google.com/drive/folders/…';
 const [queueLabel,queueInput]=field('Queue titles or tab-separated ID · title · status · review URL (optional)','area','');queueInput.rows=9;queueInput.maxLength=100000;
 queueInput.placeholder='Video 01\nVideo 02\nVideo 03';
 const [programLabel,program]=field('Optional program / series','text','');program.maxLength=120;
 const tip=e('p','note','Separate tabs stay out of All channels. Existing projects are never replaced. Titles and links stay in this browser; no upload.');
 const error=e('p','move-error');error.setAttribute('role','alert');
 const cancel=e('button','','Cancel');cancel.type='button';cancel.onclick=()=>modal.close();
 const submit=e('button','primary',existing?'Add queue':'Create workspace');submit.type='button';
 submit.onclick=()=>{
  const label=name.value.trim(),source=folder.value.trim(),lines=queueInput.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const rows=lines.map(line=>{const cols=line.split('\t').map(x=>x.trim());return cols.length===1?{title:cols[0]}:{externalId:cols[0],title:cols[1],state:cols[2]||'',reviewUrl:cols[3]||'',invalid:cols.length>4}});
  if(!label||label.length>80){error.textContent='Enter a workspace name (1–80 characters).';return}
  if(source&&!driveFolderURL(source)){error.textContent='Enter a valid Google Drive folder link.';return}
  if(rows.length>100||rows.some(r=>r.invalid||!r.title||r.title.length>180||(r.externalId!==undefined&&!/^[a-zA-Z0-9_.-]{1,80}$/.test(r.externalId))||(r.state&&!['Production','Review'].includes(r.state))||(r.reviewUrl&&!safeURL(r.reviewUrl)))){error.textContent='Use up to 100 valid titles or ID, title, Production/Review, and optional HTTPS review link.';return}
  const latestWorkspaces=readWorkspaces();let latestProjects;
  try{latestProjects=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(latestProjects))throw Error()}catch{error.textContent='Could not read the current slate. Reload and try again.';return}
  const match=latestWorkspaces.find(w=>w.name.toLowerCase()===label.toLowerCase());
  if(!existing&&[...BUILTIN_BRANDS,...latestWorkspaces].some(w=>w.name.toLowerCase()===label.toLowerCase())){error.textContent='That workspace already exists. Select it to add a queue.';return}
  if(existing&&(!match||match.id!==existing.id)){error.textContent='This workspace changed. Reload and try again.';return}
  const id=existing?.id||('ws-'+crypto.randomUUID());
  const nextWorkspaces=existing?latestWorkspaces:[...latestWorkspaces,{id,name:label}];
  const date=new Date().toISOString().slice(0,10),series=program.value.trim();
  const known=latestProjects.filter(p=>p.channel===id);
  const updates=new Map(),additional=[];
  const indexed=new Set();
  for(const [i,r] of rows.entries()){
   const identity=r.externalId?'id:'+r.externalId:'title:'+r.title.toLowerCase();
   if(indexed.has(identity))continue;indexed.add(identity);
   const prev=(r.externalId?known.find(p=>p.externalId===r.externalId):null)||known.find(p=>(!r.externalId||!p.externalId)&&String(p.title||'').trim().toLowerCase()===r.title.toLowerCase())||additional.find(p=>(r.externalId&&p.externalId===r.externalId)||((!r.externalId||!p.externalId)&&String(p.title||'').trim().toLowerCase()===r.title.toLowerCase()));
   if(prev){
    // Only attach explicit new evidence. Never reset edits, approvals or release state.
    if(updates.has(prev.id)||additional.includes(prev))continue;
    const link=r.reviewUrl?{label:'Verified review cut',url:safeURL(r.reviewUrl),kind:'review'}:null;
    const links=[...(Array.isArray(prev.links)?prev.links:[])];if(link&&!links.some(x=>safeURL(x.url)===link.url))links.push(link);
    let next={...prev,...(r.externalId&&!prev.externalId?{externalId:r.externalId}:{}),...(link?{links}: {})};
    if(r.state==='Review'&&link&&['Concept','Script','Production','Footage captured','Rough cut'].includes(prev.status))next={...next,status:'Review',...(!prev.next||prev.next==='Edit and verify review cut'?{next:'Review cut, feedback, and approve changes'}:{}),updated:date};
    updates.set(prev.id,next);continue;
   }
   const state=r.state==='Review'&&r.reviewUrl?'Review':'Production';
   const links=[];if(source)links.push({label:'Source archive',url:driveFolderURL(source),kind:'folder'});if(r.reviewUrl)links.push({label:'Verified review cut',url:safeURL(r.reviewUrl),kind:'review'});
   additional.push({id:crypto.randomUUID(),title:r.title,channel:id,category:'Promos & recaps',status:state,
    ...(r.externalId?{externalId:r.externalId}:{}),area:'unassigned',next:state==='Review'?'Review cut, feedback, and approve changes':'Edit and verify review cut',series,releaseOrder:i+1,priority:10,updated:date,gates:Array(9).fill(false),...(source?{driveFolderUrl:driveFolderURL(source)}:{}),...(links.length?{links}:{})});
  }
  const nextProjects=[...latestProjects.map(p=>updates.get(p.id)||p),...additional];
  const oldWorkspaces=localStorage.getItem(WORKSPACES_KEY);
  try{
   localStorage.setItem(WORKSPACES_KEY,JSON.stringify(nextWorkspaces));
   localStorage.setItem(KEY,JSON.stringify(nextProjects));
  }catch{
   try{oldWorkspaces===null?localStorage.removeItem(WORKSPACES_KEY):localStorage.setItem(WORKSPACES_KEY,oldWorkspaces)}catch{}
   error.textContent='Could not save the workspace. Your earlier slate was preserved.';return;
  }
  projects=nextProjects;customWorkspaces=readWorkspaces();BRANDS=[...BUILTIN_BRANDS,...customWorkspaces];
  brandFilter=id;areaFilter='all';filter='All';stageFilter='All stages';q='';$('search').value='';$('stage-filter').value=stageFilter;modal.close();render();
 };
 modal.append(heading,tip,nameLabel,folderLabel,programLabel,queueLabel,error,cancel,submit);
 modal.addEventListener('close',()=>modal.remove(),{once:true});document.body.append(modal);modal.showModal();
}
function renderQueues(parent,rows){const grouped=new Map();const solo=[];for(const p of rows){const key=seriesKey(p);if(key){if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(p)}else solo.push(p)}for(const [key,items] of grouped){const ordered=items.slice().sort(seriesOrder);const full=projects.filter(p=>seriesKey(p)===key&&brandOf(p).id===brandOf(items[0]).id);const box=e('details','series-group');const id=brandOf(items[0]).id+'|'+key;box.open=!collapsedSeries.has(id);box.ontoggle=()=>{if(box.open)collapsedSeries.delete(id);else collapsedSeries.add(id)};const summary=e('summary','series-summary');const label=e('div','series-label');label.append(e('span','series-kicker','SERIES'),e('h4','',(items[0].seriesIcon||'🎬')+' '+seriesName(items[0])));const meta=e('div','series-rollup');meta.append(e('strong','',full.length+' projects'),e('span','',full.filter(queue).length+' review / ready · '+full.filter(p=>p.status==='Published').length+' published'));if(key==='watch me cook'){const logo=e('img','series-logo');logo.src='/desk/brand/watch-me-cook-clean-no-rays-v3.png';logo.alt='';logo.width=80;logo.height=100;logo.loading='lazy';summary.append(logo)}summary.append(label,meta);box.append(summary);const list=e('div','project-grid series-grid');list.append(...ordered.map(p=>card(p,true)));box.append(list,e('p','series-note','Ordered by available release plan; unconfirmed dates follow. Individual project gates and approvals remain unchanged.'));parent.append(box)}const pending=solo.filter(queue),captured=solo.filter(p=>p.status==='Footage captured'),other=solo.filter(p=>!queue(p)&&p.status!=='Footage captured');if(pending.length){parent.append(e('h4','queue-title','Publishing queue · '+pending.length));const wrap=e('div','project-grid');wrap.append(...pending.map(p=>card(p)));parent.append(wrap)}if(captured.length){parent.append(e('h4','queue-title capture-title','🎞️ Footage captured · '+captured.length+' · editing not started'));const wrap=e('div','project-grid');wrap.append(...captured.map(p=>card(p)));parent.append(wrap)}if(other.length){parent.append(e('h4','queue-title','Other projects · '+other.length));const wrap=e('div','project-grid');wrap.append(...other.map(p=>card(p)));parent.append(wrap)}if(!rows.length)parent.append(e('p','note','No matching projects.'))}
function linkKind(link){const url=safeURL(link.url);if(!url)return '';if(['review','footage','folder','reference','published'].includes(link.kind))return link.kind;const u=new URL(url),label=String(link.label||'').toLowerCase();if(u.hostname==='drive.google.com'&&u.pathname.includes('/folders/'))return 'folder';if((u.hostname==='www.youtube.com'||u.hostname==='youtube.com'||u.hostname==='youtu.be'||u.hostname==='vimeo.com')&&(/published|release|official/.test(label)))return 'published';if(u.hostname==='drive.google.com'&&/\/file\/d\//.test(u.pathname)){if(/^(author rough|review export|actual r\d+|review clip|v\d+ review)$/i.test(label))return 'review';if(/^actual footage$/i.test(label))return 'footage'}return 'reference'}
function projectLinks(p){const rows=(Array.isArray(p.links)?p.links:[]).filter(x=>x&&safeURL(x.url)).map(x=>({...x,explicitKind:!!x.kind,kind:linkKind(x)}));const published=safeURL(p.publishedUrl);if(p.status==='Published'&&published&&!rows.some(x=>safeURL(x.url)===published))rows.unshift({label:'Published URL',url:published,kind:'published'});return rows}
const LINK_TEXT={review:'▶ Watch review cut',footage:'▶ Watch footage',folder:'📁 Open source folder',reference:'🔗 Source / review',published:'▶ View published release'};
function preferredLink(rows,kind){const candidates=rows.filter(l=>l.kind===kind);return candidates.slice().reverse().find(l=>l.explicitKind)||candidates[0]}
function chooseLink(p,kinds){const rows=projectLinks(p);for(const kind of kinds){const l=preferredLink(rows,kind);if(l)return l}}
function anchorFor(link,text){const a=e('a','project-link',text||LINK_TEXT[link.kind]||'🔗 Open reference');a.href=safeURL(link.url);a.target='_blank';a.rel='noopener noreferrer';a.title=link.label||text||'Source link';a.setAttribute('aria-label',(text||LINK_TEXT[link.kind]||'Open reference')+(link.label?' · '+link.label:''));return a}
function isSlackThread(link){try{const u=new URL(link.url);return u.protocol==='https:'&&u.hostname.endsWith('.slack.com')&&u.pathname.split('/').length===4&&u.pathname.startsWith('/archives/')&&/^p[0-9]+$/.test(u.pathname.split('/')[3])}catch{return false}}
function driveFolderURL(value){
 if(typeof value!=='string'||!safeURL(value))return null;
 const u=new URL(value);
 if(u.origin!=='https://drive.google.com'||u.username||u.password)return null;
 return /^\/(?:drive\/(?:u\/\d+\/)?)?folders\/[\w-]+\/?$/.test(u.pathname)?u.href:null;
}
function videoFolder(p,rows){
 const url=driveFolderURL(p.driveFolderUrl);
 if(url)return {url,kind:'folder',label:'Latest video files'};
 // Assignment imports append links. Prefer a designated current folder to an older source directory.
 const folders=rows.filter(l=>driveFolderURL(l.url)&&!/\b(archive|archived|obsolete|outdated|superseded|older versions)\b/i.test(l.label)).reverse();
 return folders.find(l=>/\b(latest|current)\b/i.test(l.label))||
        folders.find(l=>l.kind==='folder'&&l.explicitKind)||folders[0];
}
function quickLinks(p,shownFolder){
 const wrap=e('div','quick-links');
 const rows=projectLinks(p).filter(l=>!shownFolder||safeURL(l.url)!==safeURL(shownFolder.url));
 for(const kind of ['review','published','footage','folder']){
  const l=preferredLink(rows,kind);
  if(l)wrap.append(anchorFor(l));
 }
 if(!wrap.childNodes.length){
  const l=rows.find(x=>x.kind==='reference'&&!isSlackThread(x));
  if(l)wrap.append(anchorFor(l));
 }
 return wrap;
}
function usableFrames(p){const seen=new Set([p.thumbnail]);return (Array.isArray(p.frames)?p.frames:[]).filter(f=>f&&safeImg(f.url)&&!seen.has(f.url)&&seen.add(f.url))}
function detailMedia(p,folder){const media=e('section','detail-media');const hero=e('div','detail-hero'),cap=e('div','detail-caption');const show=(url,label)=>{hero.replaceChildren();hero.classList.remove('has-frame');hero.append(titleSlate(p));const text=e('span','detail-frame-fallback','TITLE CARD · NO VERIFIED FRAME');if(safeImg(url)){const im=e('img');im.alt=p.title+' reference';im.referrerPolicy='no-referrer';im.onload=()=>{text.hidden=true;hero.classList.add('has-frame')};im.onerror=()=>{im.remove();text.hidden=false;hero.classList.remove('has-frame')};im.src=url;hero.append(im)}hero.append(text);cap.textContent=label||'Title card — no verified footage frame'};show(p.thumbnail,p.thumbnail?(p.thumbLabel||'Reference frame'):'Title card — no verified footage frame');media.append(hero,cap);const actions=quickLinks(p,folder);if(actions.childNodes.length)media.append(actions);const slack=projectLinks(p).filter(isSlackThread);if(slack.length){const wrap=e('div','slack-links');for(const link of slack){const a=anchorFor(link,'💬 Slack thread');a.classList.add('slack-link');wrap.append(a)}media.append(wrap)}const extra=usableFrames(p);media.append(e('h3','filmstrip-title','Additional footage frames'));if(extra.length){const strip=e('div','filmstrip');strip.tabIndex=0;strip.setAttribute('aria-label','Additional footage frames');if(safeImg(p.thumbnail)){const first=e('button','frame-choice');first.type='button';const im=e('img');im.src=p.thumbnail;im.alt='Main reference';im.referrerPolicy='no-referrer';first.append(im,e('span','','Main reference'));first.onclick=()=>show(p.thumbnail,p.thumbLabel||'Reference frame');strip.append(first)}for(const f of extra){const cell=e('button','frame-choice');cell.type='button';const im=e('img');im.src=f.url;im.referrerPolicy='no-referrer';im.alt=f.caption||'Additional reference frame';cell.append(im,e('span','',[f.timecode,f.caption].filter(Boolean).join(' · ')||'Additional reference frame'));cell.onclick=()=>show(f.url,[f.timecode,f.caption].filter(Boolean).join(' · ')||'Additional reference frame');strip.append(cell)}media.append(strip)}else media.append(e('p','note','No additional frames yet.'));return media}
const PROJECT_ICONS={'Original films':'🎬','Series & interviews':'🎙️','Studio & social':'📱','Promos & recaps':'🎞️','Explainers':'🧠','Script bank':'✍️'};
function projectIcon(p){return p.seriesIcon||(p.channel==='mc'&&p.area==='hub'?'🧩':p.channel==='mc'&&p.area==='awards'?'🏆':p.channel==='mc'&&p.area==='events'?'🎪':PROJECT_ICONS[p.category]||'🎬')}
function card(p,inSeries=false){
 const a=e('article','card');a.dataset.status=String(p.status||'Concept').toLowerCase().replaceAll(' ','-');a.onclick=x=>{if(!x.target.closest('a,button'))detail(p)};
 const mediaLinks=projectLinks(p);const watch=preferredLink(mediaLinks,'review')||preferredLink(mediaLinks.filter(l=>/(youtu\.be\/|youtube\.com\/watch\?|youtube\.com\/shorts\/|vimeo\.com\/\d|\.mp4(?:$|\?))/i.test(l.url)),'published')||preferredLink(mediaLinks,'footage');const th=watch?e('a','thumb thumb-action'):e('button','thumb thumb-action');if(watch){th.href=safeURL(watch.url);th.target='_blank';th.rel='noopener noreferrer';th.setAttribute('aria-label',(LINK_TEXT[watch.kind]||'Watch video')+' · '+p.title)}else{th.type='button';th.setAttribute('aria-label','Open project details for '+p.title);th.onclick=()=>detail(p)}th.dataset.art=p.category==='Original films'?'original':p.category==='Studio & social'?'studio':'post';
 th.append(titleSlate(p));th.dataset.representation='title-card';if(safeImg(p.thumbnail)){const im=e('img');im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.alt=p.title+' reference';im.onerror=()=>{im.remove();lab.textContent='TITLE CARD · FRAME UNAVAILABLE';th.classList.remove('has-frame');th.dataset.representation='title-card'};im.onload=()=>{th.classList.add('has-frame');th.dataset.representation='image'};im.src=p.thumbnail;th.append(im)}
 const lab=e('span','thumb-label',safeImg(p.thumbnail)?(p.thumbLabel||'REFERENCE'):'TITLE CARD · NO VERIFIED FRAME');th.append(lab,e('span','status',(STATUS_ICON[p.status]||STATUS_ICON.Concept)+' '+(p.status||'Concept')));if(watch)th.append(e('span','thumb-play','▶'));
 const bd=e('div','cardbody');const title=e('h3'),titleBtn=e('button','title-button');const symbol=e('span','project-glyph',projectIcon(p));symbol.setAttribute('aria-hidden','true');titleBtn.append(symbol,document.createTextNode(p.title));titleBtn.dataset.projectId=p.id;titleBtn.type='button';titleBtn.setAttribute('aria-label','Open '+p.title);titleBtn.onclick=()=>detail(p);title.append(titleBtn);bd.append(e('div','cat',p.category),title);if(inSeries)bd.append(e('p','release-label'+(p.releaseTentative?' tentative':''),releaseLabel(p)));const tags=e('div','platform-tags');for(const s of String(p.platforms||'').split(',').map(x=>x.trim()).filter(Boolean))tags.append(e('span','platform-tag',s));if(tags.childNodes.length)bd.append(tags);bd.append(e('p','next',p.next||'Next action not specified'));
 const b=e('div','bar');b.setAttribute('role','progressbar');b.setAttribute('aria-label','Production gates complete');b.setAttribute('aria-valuenow',String(frac(p)));b.setAttribute('aria-valuemin','0');b.setAttribute('aria-valuemax','100');const i=e('i');i.style.width=frac(p)+'%';b.append(i);bd.append(b);const r=e('div','readiness');r.append(e('span','',`${(p.gates||[]).filter(Boolean).length}/9 gates`),e('span','badge',frac(p)+'%'));bd.append(r,e('div','meta',p.updated?'Evidence · '+p.updated:'No dated evidence'));const quick=quickLinks(p);if(quick.childNodes.length)bd.append(quick);a.append(th,bd);return a;
}
function field(label,kind,value){const l=e('label','field',label);let x=e(kind==='area'?'textarea':'input');if(kind!=='area')x.type=kind;x.value=value??'';l.append(x);return [l,x]}
let detailReturnFocus=null;
let backdropStart=false;
function dismissDetail(){const modal=$('detail');if(modal.open)modal.close()}
$('detail-close').onclick=dismissDetail;
$('detail').addEventListener('pointerdown',ev=>{const r=$('detail').getBoundingClientRect();backdropStart=ev.target===$('detail')&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)});
$('detail').addEventListener('pointercancel',()=>{backdropStart=false});
$('detail').addEventListener('click',ev=>{const r=$('detail').getBoundingClientRect();const outside=ev.target===$('detail')&&(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom);if(backdropStart&&outside)dismissDetail();backdropStart=false});
$('detail').addEventListener('close',()=>{const target=detailReturnFocus;detailReturnFocus=null;if(target?.isConnected)target.focus({preventScroll:true});else $('new').focus({preventScroll:true})});
function decisionSummary(p){
 const row=e('p','decision-summary');
 const date=releaseDate(p)?(p.status==='Published'?'Published plan: ':p.releaseTentative?'Tentative target: ':'Target: ')+new Date(releaseDate(p)+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):(p.status==='Published'?'Published · date not logged':'Date TBD');
 const decision=String(p.next||'Choose the next decision and target date').trim().replace(/\s+/g,' ').replace(/[.!?](?=\s+[A-Z])/g,';').replace(/[.!?]+$/,'');
 const when=e('span','decision-date','📅 '+date),what=e('span','decision-next','🎯 '+decision+'.');
 row.append(when,document.createTextNode(' · '),what);return row;
}
function detail(p){
 detailReturnFocus=document.activeElement;const body=$('detailbody');const heading=e('h2','');const glyph=e('span','project-glyph',projectIcon(p));glyph.setAttribute('aria-hidden','true');heading.append(glyph,document.createTextNode(p.title||'New project'));heading.id='detail-title';const folder=videoFolder(p,projectLinks(p));
 const folderAction=folder?anchorFor(folder,'📁 Latest videos · Google Drive'):e('button','','+ Add Google Drive folder');
 folderAction.classList.add('video-folder');
 body.replaceChildren(e('p','eyebrow',p.category||'PROJECT'),heading,decisionSummary(p),folderAction,detailMedia(p,folder));
 const settings=e('section','project-settings');const editButton=e('button','edit-toggle','✏️ Edit project');editButton.type='button';const edit=e('div','project-settings-fields');edit.id='project-editor';edit.hidden=!!p.id;editButton.setAttribute('aria-controls',edit.id);editButton.setAttribute('aria-expanded',String(!edit.hidden));editButton.onclick=()=>{edit.hidden=!edit.hidden;editButton.setAttribute('aria-expanded',String(!edit.hidden));editButton.textContent=edit.hidden?'✏️ Edit project':'Hide edit fields';if(!edit.hidden)edit.querySelector('input')?.focus()};if(!edit.hidden)editButton.textContent='Hide edit fields';settings.append(editButton,edit);body.append(settings);
 const [tl,t]=field('Title','text',p.title),[nl,n]=field('Next action / blocker','area',p.next),[ev,v]=field('Evidence / notes','area',p.notes),[dt,d]=field('Evidence date','date',p.updated),[pub,pu]=field('Published URL','url',p.publishedUrl),[thumb,tu]=field('Thumbnail URL (optional)','text',p.thumbnail?.startsWith('https:')?p.thumbnail:'');
 const [folderField,folderInput]=field('Latest videos · Google Drive folder URL','url',driveFolderURL(p.driveFolderUrl)||'');
 folderInput.placeholder=folder?.url||'https://drive.google.com/drive/folders/…';
 folderInput.oninput=()=>folderInput.setCustomValidity('');
 if(!folder)folderAction.onclick=()=>{
  if(edit.hidden)editButton.click();
  folderInput.focus();
  folderInput.scrollIntoView({block:'center'});
 };
 const sc=e('select');for(const s of STATUSES){const o=e('option','',s);o.value=s;o.selected=p.status===s;sc.append(o)}const cc=e('select');for(const s of cats.slice(1,-1)){const o=e('option','',s);o.value=s;o.selected=p.category===s;cc.append(o)}
 const row=e('div','formrow');row.append(sc,cc);const bc=e('select');for(const b of BRANDS){const o=e('option','',b.name);o.value=b.id;o.selected=brandOf(p).id===b.id;bc.append(o)}const bl=e('label','field','Publishing channel / brand');bl.append(bc);const [pl,pt]=field('Target platforms (comma-separated; planned, not published)','text',p.platforms);const ac=e('select');for(const ar of MC_AREAS){const o=e('option','',ar.name);o.value=ar.id;o.selected=areaOf(p).id===ar.id;ac.append(o)}const al=e('label','field','Machine Cinema area');al.append(ac);al.hidden=bc.value!=='mc';bc.onchange=()=>{al.hidden=bc.value!=='mc'};const [sl,si]=field('Series / program (optional)','text',p.series);const [sil,sii]=field('Series icon (optional emoji)','text',p.seriesIcon);sii.maxLength=12;const [rd,ri]=field('Planned release date (optional)','date',p.releaseDate);const [ol,oi]=field('Release order (optional tie-break)','number',p.releaseOrder);oi.min=1;oi.step=1;const tc=e('input');tc.type='checkbox';tc.checked=!!p.releaseTentative;const tent=e('label','gate');tent.append(tc,e('span','','Tentative / pending release confirmation'));edit.append(tl,folderField,row,bl,al,sl,sil,rd,ol,tent,pl,nl,ev,dt);
 const gs=e('div','gates');const checks=GATES.map((s,i)=>{let l=e('label','gate'),c=e('input');c.type='checkbox';c.checked=!!p.gates?.[i];l.append(c,e('span','',s));gs.append(l);return c});edit.append(e('h3','','Publication gates'),gs);
 const links=e('div','links');for(const link of p.links||[]){const u=safeURL(link.url);if(u){const a=e('a','',link.label||'Source');a.href=u;a.target='_blank';a.rel='noopener noreferrer';links.append(a)}}edit.append(e('h3','','Source / latest review'),links,pub,thumb);
 edit.append(e('h3','','Post-release results'),e('p','note','Leave unknown metrics blank. Report dates and platform are editable.'));
 const mx=e('div','metrics'), metrics={};for(const [k,label,typ] of [['platform','Platform','text'],['asOf','Metrics date','date'],['views','Views','number'],['watchHours','Watch hours','number'],['likes','Likes','number'],['comments','Comments','number'],['shares','Shares','number'],['retention','Avg % watched','number']]){const [l,x]=field(label,typ,p.metrics?.[k]);mx.append(l);metrics[k]=x}edit.append(mx);const b=e('button','primary','Save project');b.onclick=()=>{if(!t.value.trim())return;
 const folderValue=folderInput.value.trim();
 if(folderValue&&!driveFolderURL(folderValue)){
  folderInput.setCustomValidity('Paste a Google Drive folder link, such as https://drive.google.com/drive/folders/…');
  folderInput.reportValidity();
  return;
 }
 const latest=projects.find(x=>x.id===p.id)||p;let np={...latest,title:t.value.trim(),category:cc.value,channel:bc.value,area:ac.value,series:si.value.trim(),seriesIcon:sii.value.trim().slice(0,12),releaseDate:ri.value,releaseOrder:oi.value?Number(oi.value):null,releaseTentative:tc.checked,platforms:pt.value,status:sc.value,next:n.value,notes:v.value,updated:d.value,publishedUrl:pu.value,thumbnail:tu.value===(p.thumbnail?.startsWith('https:')?p.thumbnail:'')?latest.thumbnail:(tu.value||latest.thumbnail),gates:checks.map(c=>c.checked),metrics:Object.fromEntries(Object.entries(metrics).map(([k,x])=>[k,x.value]))};
 if(folderValue)np.driveFolderUrl=driveFolderURL(folderValue);
 else delete np.driveFolderUrl;
 if(!np.id)np.id=crypto.randomUUID();if(projects.some(x=>x.id===np.id))projects=projects.map(x=>x.id===np.id?np:x);else projects.push(np);save();$('detail').close()};edit.append(b);$('detail').showModal();$('detail').scrollTop=0;$('detail-close').focus({preventScroll:true});
}
$('stage-filter').replaceChildren(...['All stages',...STATUSES].map(s=>{const o=e('option','',s);o.value=s;return o}));$('stage-filter').onchange=x=>{stageFilter=x.target.value;render()};$('search').oninput=x=>{q=x.target.value.toLowerCase();render()};$('sort').onchange=x=>{sort=x.target.value;render()};
$('new').onclick=()=>detail({category:'Original films',status:'Concept',channel:brandFilter==='all'?'unassigned':brandFilter,area:areaFilter==='all'?'unassigned':areaFilter,gates:Array(9).fill(false)});
$('export').onclick=()=>{const a=e('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,projects,workspaces:customWorkspaces.map(({id,name})=>({id,name}))},null,2)],{type:'application/json'}));a.download='editingbay-slate.json';a.click();URL.revokeObjectURL(a.href)};
$('import').onclick=()=>$('importdialog').showModal();$('localfile').onchange=async()=>{const input=$('localfile'),file=input.files?.[0];if(!file)return;try{if(file.size>5000000)throw Error('JSON file exceeds 5 MB; split into smaller batches');const content=await file.text();JSON.parse(content);$('paste').value=content;$('importstatus').textContent='Loaded locally: '+file.name+' · '+Math.round(file.size/1024)+' KB. Click Import to save in this browser.'}catch(err){$('importstatus').textContent='Could not load JSON: '+err.message}finally{input.value=''}};$('confirmimport').onclick=()=>{try{const o=JSON.parse($('paste').value);if(o&&Array.isArray(o.channelAssignments)){const rows=o.channelAssignments;if(rows.some(r=>!r||typeof r.id!=='string'||!projects.some(p=>p.id===r.id)||!BRANDS.some(b=>b.id===r.channel)||(r.platforms!==undefined&&typeof r.platforms!=='string')||(r.area!==undefined&&!MC_AREAS.some(a=>a.id===r.area))||(r.series!==undefined&&(typeof r.series!=='string'||r.series.length>120))||(r.seriesIcon!==undefined&&(typeof r.seriesIcon!=='string'||r.seriesIcon.length>12))||(r.releaseDate!==undefined&&(typeof r.releaseDate!=='string'||(r.releaseDate!==''&&!/^\d{4}-\d{2}-\d{2}$/.test(r.releaseDate))))||(r.releaseOrder!==undefined&&r.releaseOrder!==null&&(!Number.isInteger(r.releaseOrder)||r.releaseOrder<1))||(r.releaseTentative!==undefined&&typeof r.releaseTentative!=='boolean')))throw Error('Invalid channel assignments');const m=new Map(rows.map(r=>[r.id,r]));projects=projects.map(p=>{const r=m.get(p.id);return r?{...p,channel:r.channel,...(r.area===undefined?{}:{area:r.area}),...(r.series===undefined?{}:{series:r.series}),...(r.seriesIcon===undefined?{}:{seriesIcon:r.seriesIcon}),...(r.releaseDate===undefined?{}:{releaseDate:r.releaseDate}),...(r.releaseOrder===undefined?{}:{releaseOrder:r.releaseOrder}),...(r.releaseTentative===undefined?{}:{releaseTentative:r.releaseTentative}),...(r.platforms===undefined?{}:{platforms:r.platforms})}:p});save();$('importstatus').textContent='Updated '+rows.length+' channel assignments';$('importdialog').close();return}if(o&&Array.isArray(o.frames)){const rows=o.frames;if(rows.some(r=>!r||typeof r.id!=='string'||!projects.some(p=>p.id===r.id)||!Array.isArray(r.frames)||r.frames.length>12||r.frames.some(f=>!f||!safeImg(f.url)||f.url.length>250000||(f.caption!==undefined&&(typeof f.caption!=='string'||f.caption.length>240))||(f.timecode!==undefined&&(typeof f.timecode!=='string'||f.timecode.length>32)))))throw Error('Invalid additional frame records');const m=new Map(rows.map(r=>[r.id,r.frames]));const next=projects.map(p=>{const batch=m.get(p.id);if(!batch)return p;const f=new Map((Array.isArray(p.frames)?p.frames:[]).map(x=>[x.url,x]));for(const x of batch)if(x.url!==p.thumbnail)f.set(x.url,x);if(f.size>12)throw Error('Maximum 12 distinct additional frames per project');return {...p,frames:[...f.values()]}});localStorage.setItem(KEY,JSON.stringify(next));projects=next;render();$('importstatus').textContent='Updated '+rows.length+' filmstrips';$('importdialog').close();return}if(o&&Array.isArray(o.linkAssignments)){const rows=o.linkAssignments;if(rows.some(r=>!r||typeof r.id!=='string'||!projects.some(p=>p.id===r.id)||!Array.isArray(r.links)||r.links.length>30||r.links.some(l=>!l||typeof l.label!=='string'||l.label.length>160||!safeURL(l.url)||(l.kind!==undefined&&!['review','footage','folder','reference','published'].includes(l.kind)))))throw Error('Invalid link assignment records');const m=new Map(rows.map(r=>[r.id,r.links]));const next=projects.map(p=>{const batch=m.get(p.id);if(!batch)return p;const map=new Map((Array.isArray(p.links)?p.links:[]).map(l=>[safeURL(l.url),l]));for(const l of batch)map.set(safeURL(l.url),l);return {...p,links:[...map.values()]}});localStorage.setItem(KEY,JSON.stringify(next));projects=next;render();$('importstatus').textContent='Updated '+rows.length+' project links';$('importdialog').close();return}if(o&&Array.isArray(o.thumbnails)){const rows=o.thumbnails;if(rows.some(r=>!r||typeof r.id!=='string'||!projects.some(p=>p.id===r.id)||!safeImg(r.thumbnail)||r.thumbnail.length>250000||(r.thumbLabel!==undefined&&(typeof r.thumbLabel!=='string'||r.thumbLabel.length>120))))throw Error('Invalid thumbnail records');const m=new Map(rows.map(r=>[r.id,r]));const next=projects.map(p=>{const r=m.get(p.id);return r?{...p,thumbnail:r.thumbnail,...(r.thumbLabel===undefined?{}:{thumbLabel:r.thumbLabel})}:p});localStorage.setItem(KEY,JSON.stringify(next));projects=next;render();$('importstatus').textContent='Updated '+rows.length+' thumbnails';$('importdialog').close();return}const rows=Array.isArray(o)?o:o.projects;if(!Array.isArray(rows)||rows.some(p=>!p.id||typeof p.id!=='string'||!p.title||typeof p.title!=='string'||(p.gates&&!Array.isArray(p.gates))||!cats.includes(p.category)||!STATUSES.includes(p.status)))throw Error('Invalid project records');const m=new Map(projects.map(p=>[p.id,p]));for(const p of rows)m.set(p.id,{...m.get(p.id),...p,gates:Array.from({length:9},(_,i)=>!!p.gates?.[i])});if(!Array.isArray(o)&&Array.isArray(o.workspaces)){
 const merged=new Map(customWorkspaces.map(({id,name})=>[id,{id,name}]));
 for(const w of o.workspaces){if(!w||typeof w.id!=='string'||!/^ws-[a-z0-9-]{1,80}$/.test(w.id)||typeof w.name!=='string'||!w.name.trim()||w.name.length>80)throw Error('Invalid workspace metadata');if(!merged.has(w.id))merged.set(w.id,{id:w.id,name:w.name.trim()})}
 localStorage.setItem(WORKSPACES_KEY,JSON.stringify([...merged.values()]));customWorkspaces=readWorkspaces();BRANDS=[...BUILTIN_BRANDS,...customWorkspaces];
 }projects=[...m.values()];save();$('importstatus').textContent='Imported '+rows.length+' projects';$('importdialog').close()}catch(err){$('importstatus').textContent='Could not import: '+err.message}};
if(typeof window!=='undefined')window.addEventListener('storage',event=>{if(event.key===WORKSPACES_KEY){customWorkspaces=readWorkspaces();BRANDS=[...BUILTIN_BRANDS,...customWorkspaces];if(brandFilter!=='all'&&!BRANDS.some(b=>b.id===brandFilter))brandFilter='all';render();return}if(event.key!==KEY||!event.newValue)return;try{const fresh=JSON.parse(event.newValue);if(Array.isArray(fresh)){projects=fresh;render()}}catch{}});
render();

// Move links keep the search in the fragment. Opening one never writes to the slate.
function moveText(value){
 return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}

function finishMove(modal,selected,changes,area='all'){
 const error=modal.querySelector('[role=alert]');
 if(selected.some(p=>!projects.includes(p))){
  error.textContent='The slate changed. Reload to review the current projects.';
  return;
 }
 if(changes){
  const targets=new Set(selected);
  const next=projects.map(p=>targets.has(p)?{...p,...changes}:p);
  try{
   localStorage.setItem(KEY,JSON.stringify(next));
  }catch{
   error.textContent='Could not save the move. Check browser storage and try again.';
   return;
  }
  projects=next;
 }
 modal.close();
 brandFilter='mc';areaFilter=area;filter='All';stageFilter='All stages';q='';
 $('search').value='';$('stage-filter').value=stageFilter;
 for(const p of selected)collapsedSeries.delete('mc|'+seriesKey(changes?.series?changes:p));
 render();
 const first=[...$('grid').querySelectorAll('.title-button')].find(btn=>btn.dataset.projectId===selected[0].id);
 first?.focus({preventScroll:true});
 first?.closest('.card').scrollIntoView({block:'center'});
}

function channelChoices(modal,search,area){
 const destination=area?.name||'Machine Cinema';
 const phrase=moveText(search);
 const compact=phrase.replaceAll(' ','');
 const matches=value=>{
  const text=moveText(value);
  return (' '+text+' ').includes(' '+phrase+' ')||text.split(' ').includes(compact);
 };
 const selected=new Set();
 const list=e('div','move-list');
 const button=e('button','primary');
 const update=()=>{
  button.disabled=!selected.size;
  button.textContent='Move '+selected.size+' to '+destination;
 };
 const rows=projects.filter(p=>!isCustomProject(p)).map(p=>{
  const label=e('label','move-check'),check=e('input');
  const matched=matches(p.title)||matches(seriesName(p));
  check.type='checkbox';
  check.disabled=p.channel==='mc'&&(!area||areaOf(p).id===area.id);
  check.checked=matched&&!check.disabled;
  if(check.checked)selected.add(p);
  check.onchange=()=>{
   if(check.checked)selected.add(p);else selected.delete(p);
   update();
  };
  const description=e('span');
  description.append(e('strong','',p.title),e('small','',[
   check.disabled?'Already in '+destination:brandOf(p).name,
   area&&!check.disabled&&p.channel==='mc'?areaOf(p).name:'',seriesName(p),p.status
  ].filter(Boolean).join(' · ')));
  label.append(check,description);
  return {label,matched};
 });
 const results=rows.filter(r=>r.matched);
 const message=e('p','',area?
  'Move the selected projects to '+destination+' and keep their current series.':
  'Review the selected projects. Only the publishing channel will change.');
 if(!results.length)message.textContent='No matching title or series. Select the projects to move.';
 else if(!selected.size)message.textContent='All matching projects are already in '+destination+'.';
 list.append(...(results.length?results:rows).map(r=>r.label));
 modal.append(message,list);
 if(results.length&&results.length<rows.length){
  const more=e('button','show-more','Show other projects');
  more.onclick=()=>{
   list.append(...rows.filter(r=>!r.matched).map(r=>r.label));
   more.remove();
  };
  modal.append(more);
 }
 update();
 const changes=area?{channel:'mc',area:area.id}:{channel:'mc'};
 button.onclick=()=>finishMove(modal,[...selected],changes,area?.id);
 modal.append(button);
}

function seriesChoices(modal,search,series,icon){
 const words=moveText(search).split(' ');
 const matches=projects.filter(p=>!isCustomProject(p)).filter(p=>{
  const title=moveText(p.title).split(' ');
  return words.every(word=>title.includes(word));
 });
 const choices=e('div');
 function addChoice(p){
  const row=e('div','move-choice');
  row.append(e('strong','',p.title),e('p','', [brandOf(p).name,seriesName(p),p.status].filter(Boolean).join(' · ')));
  const already=p.channel==='mc'&&p.area==='shows'&&seriesKey(p)===series.toLowerCase();
  const move=e('button','primary',already?'Show in '+series:'Move to '+series);
  move.onclick=()=>finishMove(modal,[p],already?null:{channel:'mc',area:'shows',series,seriesIcon:icon},'shows');
  row.append(move);choices.append(row);
 }
 if(!matches.length){
  const label=e('label','field','No title matches “'+search+'”. Choose a project to move.');
  const select=e('select');
  select.append(new Option('Select project…',''));
  projects.forEach((p,i)=>{if(!isCustomProject(p))select.append(new Option(p.title,String(i)))});
  select.onchange=()=>{
   choices.replaceChildren();
   if(select.value!=='')addChoice(projects[Number(select.value)]);
  };
  label.append(select);
  modal.append(label);
 }
 matches.forEach(addChoice);
 modal.append(choices);
}

function offerMove(){
 const params=new URLSearchParams(location.hash.slice(1));
 const search=params.get('move')?.trim(),requested=params.get('series')?.trim();
 const batch=params.get('channel')==='mc'&&!requested;
 const area=MC_AREAS.find(item=>item.id===params.get('area'));
 if(params.has('area')&&(!batch||!area))return;
 if(!search||search.length>120||!moveText(search))return;
 if(!batch&&(!requested||requested.length>120||!moveText(requested)))return;
 if(document.querySelector('dialog[open]'))return;
 const modal=e('dialog','series-move');
 modal.setAttribute('aria-labelledby','move-title');
 const heading=e('h2','',search);
 heading.id='move-title';
 modal.append(e('p','eyebrow',batch?'Move to Machine Cinema':'Machine Cinema / Shows & Series'),heading);
 const cancel=e('button','',projects.length?'Cancel':'Close');
 cancel.onclick=()=>modal.close();
 modal.onclose=()=>{
  modal.remove();
  history.replaceState(null,'',location.pathname+location.search);
 };
 if(!projects.length){
  modal.append(e('p','','Open this link in the browser where you saved your EditingBay projects.'));
 }else if(batch){
  channelChoices(modal,search,area);
 }else{
  const key=moveText(requested).replaceAll(' ','');
  const destination=projects.find(p=>p.channel==='mc'&&p.area==='shows'&&moveText(seriesName(p)).replaceAll(' ','')===key);
  const series=destination?seriesName(destination):requested;
  heading.textContent=series;
  seriesChoices(modal,search,series,destination?.seriesIcon||'');
 }
 const error=e('p','move-error');
 error.setAttribute('role','alert');
 modal.append(cancel,error);
 document.body.append(modal);
 modal.showModal();
}
window.addEventListener('hashchange',offerMove);
offerMove();
