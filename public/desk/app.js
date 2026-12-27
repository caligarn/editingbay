'use strict';
const KEY='editingbay.private.slate.v1', GATES=['Concept / brief','Script / story','Assets / footage','Assembly / rough cut','Fine cut / picture lock','Audio / captions / color','Rights / approvals','Release package / schedule','Published'];
const STATUSES=['Concept','Script','Production','Rough cut','Review','Blocked','Ready','Published','Parked'];
const cats=['All','Original films','Series & interviews','Studio & social','Promos & recaps','Explainers','Script bank','Released'];
const BRANDS=[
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
const brandOf=p=>BRANDS.find(b=>b.id===p.channel)||BRANDS[BRANDS.length-1];
const MC_AREAS=[{id:'shows',name:'Shows & Series'},{id:'events',name:'Community & Events'},{id:'hub',name:'Hub & Product'},{id:'awards',name:'Awards & Campaigns'},{id:'editorial',name:'Editorial & Social'},{id:'unassigned',name:'Unassigned'}];
const areaOf=p=>MC_AREAS.find(a=>a.id===p.area)||MC_AREAS[MC_AREAS.length-1];
const queue=p=>['Review','Ready'].includes(p.status);
let brandFilter='all',areaFilter='all';
let projects=[];try{projects=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(projects))projects=[]}catch{}let filter='All',q='',sort='priority';
const $=id=>document.getElementById(id),e=(tag,cls,t)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(t!==undefined)n.textContent=t;return n},save=()=>{localStorage.setItem(KEY,JSON.stringify(projects));render()},frac=p=>Math.round((p.gates||[]).filter(Boolean).length/GATES.length*100);
function safeURL(s){try{let u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}}
function safeImg(s){return typeof s==='string'&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)||safeURL(s))}
const val=(p,k)=>p[k]??'';
function render(){
 $('date').textContent=new Date().toLocaleDateString(undefined,{month:'long',day:'numeric',year:'numeric'});
 const stats=[['Projects',projects.length],['Active',projects.filter(p=>!['Parked','Published'].includes(p.status)).length],['Review / ready',projects.filter(p=>['Review','Ready'].includes(p.status)).length],['Published',projects.filter(p=>p.status==='Published').length]];
 $('stats').replaceChildren(...stats.map(([label,n])=>{let a=e('div','stat');a.append(e('strong','',n),e('span','',label));return a}));
 $('filters').replaceChildren(...cats.map(c=>{let b=e('button',c===filter?'active':'',c);b.onclick=()=>{filter=c;render()};return b}));
 let list=projects.filter(p=>(filter==='All'||(filter==='Released'?p.status==='Published':p.category===filter))&&JSON.stringify([p.title,p.category,p.status,p.next,p.notes,p.platforms,p.channel,p.area,brandOf(p).name,brandOf(p).id==='mc'?areaOf(p).name:'']).toLowerCase().includes(q));
 list.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='readiness'?frac(b)-frac(a):(a.priority??99)-(b.priority??99));
 $('brandnav').replaceChildren(...[{id:'all',name:'All channels',mark:'All'},...BRANDS].map(b=>{const n=e('button',brandFilter===b.id?'active':'');n.setAttribute('aria-pressed',String(brandFilter===b.id));n.append(e('span','',b.name),e('small','',b.id==='all'?projects.length:projects.filter(p=>brandOf(p).id===b.id).length));n.onclick=()=>{brandFilter=b.id;areaFilter='all';render()};return n}));
 const visible=BRANDS.filter(b=>brandFilter==='all'||b.id===brandFilter);let count=0;
 $('grid').replaceChildren(...visible.map(b=>{const rows=list.filter(p=>brandOf(p).id===b.id);count+=rows.length;const all=projects.filter(p=>brandOf(p).id===b.id),sec=e('section','channel-section');sec.id='channel-'+b.id;
 const head=e('div','channel-head'),identity=e('div','channel-identity'),mark=e('span','channel-mark',b.mark);if(b.logo){const im=e('img');im.alt='';im.referrerPolicy='no-referrer';im.onload=()=>{mark.replaceChildren(im)};im.onerror=()=>{};im.src=b.logo;}identity.append(mark);const txt=e('div');txt.append(e('h2','',b.name),e('p','',all.length+' projects · '+all.filter(p=>!['Parked','Published'].includes(p.status)).length+' active · '+all.filter(queue).length+' review / ready · '+all.filter(p=>p.status==='Published').length+' published'));identity.append(txt);head.append(identity);
 const socials=e('div','social-links');for(const [label,url] of b.links){const link=e('a','social-link',label+' ↗');link.href=url;link.target='_blank';link.rel='noopener noreferrer';socials.append(link)}if(!b.links.length)socials.append(e('span','note','No verified public accounts'));head.append(socials);sec.append(head);
 if(b.id==='mc'){const nav=e('nav','area-nav');nav.setAttribute('aria-label','Machine Cinema areas');for(const area of [{id:'all',name:'All areas'},...MC_AREAS]){const count=area.id==='all'?all.length:all.filter(p=>areaOf(p).id===area.id).length;const btn=e('button',areaFilter===area.id?'active':'',area.name+' · '+count);btn.setAttribute('aria-pressed',String(areaFilter===area.id));btn.onclick=()=>{areaFilter=area.id;render()};nav.append(btn)}sec.append(nav);for(const ar of MC_AREAS.filter(x=>areaFilter==='all'||x.id===areaFilter)){const group=rows.filter(p=>areaOf(p).id===ar.id),total=all.filter(p=>areaOf(p).id===ar.id);const section=e('section','area-section');section.dataset.area=ar.id;const title=e('div','area-head');title.append(e('h3','',ar.name),e('span','',total.length+' projects · '+total.filter(queue).length+' review / ready'));section.append(title);renderQueues(section,group);sec.append(section)}}else renderQueues(sec,rows);return sec}));
 $('empty').hidden=count>0;
}
function renderQueues(parent,rows){const pending=rows.filter(queue),other=rows.filter(p=>!queue(p));if(pending.length){parent.append(e('h4','queue-title','Publishing queue · '+pending.length));const wrap=e('div','project-grid');wrap.append(...pending.map(card));parent.append(wrap)}if(other.length){parent.append(e('h4','queue-title','Other projects · '+other.length));const wrap=e('div','project-grid');wrap.append(...other.map(card));parent.append(wrap)}if(!rows.length)parent.append(e('p','note','No matching projects.'))}
function card(p){
 const a=e('article','card');a.dataset.status=String(p.status||'Concept').toLowerCase().replaceAll(' ','-');a.tabIndex=0;a.setAttribute('role','button');a.setAttribute('aria-label','Open '+p.title);a.onclick=()=>detail(p);a.onkeydown=x=>{if(x.key==='Enter'||x.key===' '){x.preventDefault();detail(p)}};
 const th=e('div','thumb');th.dataset.art=p.category==='Original films'?'original':p.category==='Studio & social'?'studio':'post';
 if(safeImg(p.thumbnail)){const im=e('img');im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.alt=p.title+' reference';im.onerror=()=>{im.remove();lab.textContent='FRAME PENDING';th.classList.remove('has-frame')};im.onload=()=>th.classList.add('has-frame');im.src=p.thumbnail;th.append(im)}
 const lab=e('span','thumb-label',p.thumbnail?(p.thumbLabel||'REFERENCE'):'FRAME PENDING');th.append(lab,e('span','status',p.status||'Concept'));
 const bd=e('div','cardbody');bd.append(e('div','cat',p.category),e('h3','',p.title));const tags=e('div','platform-tags');for(const s of String(p.platforms||'').split(',').map(x=>x.trim()).filter(Boolean))tags.append(e('span','platform-tag',s));if(tags.childNodes.length)bd.append(tags);bd.append(e('p','next',p.next||'Next action not specified'));
 const b=e('div','bar');const i=e('i');i.style.width=frac(p)+'%';b.append(i);bd.append(b);const r=e('div','readiness');r.append(e('span','',`${(p.gates||[]).filter(Boolean).length}/9 gates`),e('span','badge',frac(p)+'%'));bd.append(r,e('div','meta',p.updated?'Evidence · '+p.updated:'No dated evidence'));a.append(th,bd);return a;
}
function field(label,kind,value){const l=e('label','field',label);let x=e(kind==='area'?'textarea':'input');if(kind!=='area')x.type=kind;x.value=value??'';l.append(x);return [l,x]}
function detail(p){
 const body=$('detailbody');body.replaceChildren(e('p','eyebrow',p.category||'PROJECT'),e('h2','',p.title||'New project'));
 const [tl,t]=field('Title','text',p.title),[nl,n]=field('Next action / blocker','area',p.next),[ev,v]=field('Evidence / notes','area',p.notes),[dt,d]=field('Evidence date','date',p.updated),[pub,pu]=field('Published URL','url',p.publishedUrl),[thumb,tu]=field('Thumbnail URL (optional)','text',p.thumbnail?.startsWith('https:')?p.thumbnail:'');
 const sc=e('select');for(const s of STATUSES){const o=e('option','',s);o.value=s;o.selected=p.status===s;sc.append(o)}const cc=e('select');for(const s of cats.slice(1,-1)){const o=e('option','',s);o.value=s;o.selected=p.category===s;cc.append(o)}
 const row=e('div','formrow');row.append(sc,cc);const bc=e('select');for(const b of BRANDS){const o=e('option','',b.name);o.value=b.id;o.selected=brandOf(p).id===b.id;bc.append(o)}const bl=e('label','field','Publishing channel / brand');bl.append(bc);const [pl,pt]=field('Target platforms (comma-separated; planned, not published)','text',p.platforms);const ac=e('select');for(const ar of MC_AREAS){const o=e('option','',ar.name);o.value=ar.id;o.selected=areaOf(p).id===ar.id;ac.append(o)}const al=e('label','field','Machine Cinema area');al.append(ac);al.hidden=bc.value!=='mc';bc.onchange=()=>{al.hidden=bc.value!=='mc'};body.append(tl,row,bl,al,pl,nl,ev,dt);
 const gs=e('div','gates');const checks=GATES.map((s,i)=>{let l=e('label','gate'),c=e('input');c.type='checkbox';c.checked=!!p.gates?.[i];l.append(c,e('span','',s));gs.append(l);return c});body.append(e('h3','','Publication gates'),gs);
 const links=e('div','links');for(const link of p.links||[]){const u=safeURL(link.url);if(u){const a=e('a','',link.label||'Source');a.href=u;a.target='_blank';a.rel='noopener noreferrer';links.append(a)}}body.append(e('h3','','Source / latest review'),links,pub,thumb);
 body.append(e('h3','','Post-release results'),e('p','note','Leave unknown metrics blank. Report dates and platform are editable.'));
 const mx=e('div','metrics'), metrics={};for(const [k,label,typ] of [['platform','Platform','text'],['asOf','Metrics date','date'],['views','Views','number'],['watchHours','Watch hours','number'],['likes','Likes','number'],['comments','Comments','number'],['shares','Shares','number'],['retention','Avg % watched','number']]){const [l,x]=field(label,typ,p.metrics?.[k]);mx.append(l);metrics[k]=x}body.append(mx);const b=e('button','primary','Save project');b.onclick=()=>{if(!t.value.trim())return;let np={...p,title:t.value.trim(),category:cc.value,channel:bc.value,area:ac.value,platforms:pt.value,status:sc.value,next:n.value,notes:v.value,updated:d.value,publishedUrl:pu.value,thumbnail:tu.value||p.thumbnail,gates:checks.map(c=>c.checked),metrics:Object.fromEntries(Object.entries(metrics).map(([k,x])=>[k,x.value]))};if(!np.id)np.id=crypto.randomUUID();if(projects.some(x=>x.id===np.id))projects=projects.map(x=>x.id===np.id?np:x);else projects.push(np);save();$('detail').close()};body.append(b);$('detail').showModal();
}
$('search').oninput=x=>{q=x.target.value.toLowerCase();render()};$('sort').onchange=x=>{sort=x.target.value;render()};
$('new').onclick=()=>detail({category:'Original films',status:'Concept',channel:brandFilter==='all'?'unassigned':brandFilter,area:areaFilter==='all'?'unassigned':areaFilter,gates:Array(9).fill(false)});
$('export').onclick=()=>{const a=e('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,projects},null,2)],{type:'application/json'}));a.download='editingbay-slate.json';a.click();URL.revokeObjectURL(a.href)};
$('import').onclick=()=>$('importdialog').showModal();$('localfile').onchange=async()=>{const input=$('localfile'),file=input.files?.[0];if(!file)return;try{if(file.size>5000000)throw Error('JSON file exceeds 5 MB; split into smaller batches');const content=await file.text();JSON.parse(content);$('paste').value=content;$('importstatus').textContent='Loaded locally: '+file.name+' · '+Math.round(file.size/1024)+' KB. Click Import to save in this browser.'}catch(err){$('importstatus').textContent='Could not load JSON: '+err.message}finally{input.value=''}};$('confirmimport').onclick=()=>{try{const o=JSON.parse($('paste').value);if(o&&Array.isArray(o.channelAssignments)){const rows=o.channelAssignments;if(rows.some(r=>!r||typeof r.id!=='string'||!projects.some(p=>p.id===r.id)||!BRANDS.some(b=>b.id===r.channel)||(r.platforms!==undefined&&typeof r.platforms!=='string')||(r.area!==undefined&&!MC_AREAS.some(a=>a.id===r.area))))throw Error('Invalid channel assignments');const m=new Map(rows.map(r=>[r.id,r]));projects=projects.map(p=>{const r=m.get(p.id);return r?{...p,channel:r.channel,...(r.area===undefined?{}:{area:r.area}),...(r.platforms===undefined?{}:{platforms:r.platforms})}:p});save();$('importstatus').textContent='Updated '+rows.length+' channel assignments';$('importdialog').close();return}if(o&&Array.isArray(o.thumbnails)){const rows=o.thumbnails;if(rows.some(r=>!r||typeof r.id!=='string'||!projects.some(p=>p.id===r.id)||!safeImg(r.thumbnail)||r.thumbnail.length>250000||(r.thumbLabel!==undefined&&(typeof r.thumbLabel!=='string'||r.thumbLabel.length>120))))throw Error('Invalid thumbnail records');const m=new Map(rows.map(r=>[r.id,r]));const next=projects.map(p=>{const r=m.get(p.id);return r?{...p,thumbnail:r.thumbnail,...(r.thumbLabel===undefined?{}:{thumbLabel:r.thumbLabel})}:p});localStorage.setItem(KEY,JSON.stringify(next));projects=next;render();$('importstatus').textContent='Updated '+rows.length+' thumbnails';$('importdialog').close();return}const rows=Array.isArray(o)?o:o.projects;if(!Array.isArray(rows)||rows.some(p=>!p.id||typeof p.id!=='string'||!p.title||typeof p.title!=='string'||(p.gates&&!Array.isArray(p.gates))||!cats.includes(p.category)||!STATUSES.includes(p.status)))throw Error('Invalid project records');const m=new Map(projects.map(p=>[p.id,p]));for(const p of rows)m.set(p.id,{...m.get(p.id),...p,gates:Array.from({length:9},(_,i)=>!!p.gates?.[i])});projects=[...m.values()];save();$('importstatus').textContent='Imported '+rows.length+' projects';$('importdialog').close()}catch(err){$('importstatus').textContent='Could not import: '+err.message}};
render();
