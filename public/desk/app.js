'use strict';
const KEY='editingbay.private.slate.v1', GATES=['Concept / brief','Script / story','Assets / footage','Assembly / rough cut','Fine cut / picture lock','Audio / captions / color','Rights / approvals','Release package / schedule','Published'];
const STATUSES=['Concept','Script','Production','Rough cut','Review','Blocked','Ready','Published','Parked'];
const cats=['All','Original films','Series & interviews','Studio & social','Promos & recaps','Explainers','Script bank','Released'];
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
 let list=projects.filter(p=>(filter==='All'||(filter==='Released'?p.status==='Published':p.category===filter))&&JSON.stringify([p.title,p.category,p.status,p.next,p.notes]).toLowerCase().includes(q));
 list.sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='readiness'?frac(b)-frac(a):(a.priority??99)-(b.priority??99));
 $('grid').replaceChildren(...list.map(card));$('empty').hidden=list.length>0;
}
function card(p){
 const a=e('article','card');a.tabIndex=0;a.setAttribute('role','button');a.setAttribute('aria-label','Open '+p.title);a.onclick=()=>detail(p);a.onkeydown=x=>{if(x.key==='Enter'||x.key===' '){x.preventDefault();detail(p)}};
 const th=e('div','thumb');th.dataset.art=p.category==='Original films'?'original':p.category==='Studio & social'?'studio':'post';
 if(safeImg(p.thumbnail)){const im=e('img');im.src=p.thumbnail;im.alt=p.title+' reference';im.onerror=()=>{im.remove();lab.textContent='NO VERIFIED THUMBNAIL'};th.append(im)}
 const lab=e('span','thumb-label',p.thumbnail?(p.thumbLabel||'REFERENCE'):'NO VERIFIED THUMBNAIL');th.append(lab,e('span','status',p.status||'Concept'));
 const bd=e('div','cardbody');bd.append(e('div','cat',p.category),e('h3','',p.title),e('p','next',p.next||'Next action not specified'));
 const b=e('div','bar');const i=e('i');i.style.width=frac(p)+'%';b.append(i);bd.append(b);const r=e('div','readiness');r.append(e('span','',`${(p.gates||[]).filter(Boolean).length}/9 gates`),e('span','badge',frac(p)+'%'));bd.append(r,e('div','meta',p.updated?'Evidence · '+p.updated:'No dated evidence'));a.append(th,bd);return a;
}
function field(label,kind,value){const l=e('label','field',label);let x=e(kind==='area'?'textarea':'input');if(kind!=='area')x.type=kind;x.value=value??'';l.append(x);return [l,x]}
function detail(p){
 const body=$('detailbody');body.replaceChildren(e('p','eyebrow',p.category||'PROJECT'),e('h2','',p.title||'New project'));
 const [tl,t]=field('Title','text',p.title),[nl,n]=field('Next action / blocker','area',p.next),[ev,v]=field('Evidence / notes','area',p.notes),[dt,d]=field('Evidence date','date',p.updated),[pub,pu]=field('Published URL','url',p.publishedUrl),[thumb,tu]=field('Thumbnail URL (optional)','text',p.thumbnail?.startsWith('https:')?p.thumbnail:'');
 const sc=e('select');for(const s of STATUSES){const o=e('option','',s);o.value=s;o.selected=p.status===s;sc.append(o)}const cc=e('select');for(const s of cats.slice(1,-1)){const o=e('option','',s);o.value=s;o.selected=p.category===s;cc.append(o)}
 const row=e('div','formrow');row.append(sc,cc);body.append(tl,row,nl,ev,dt);
 const gs=e('div','gates');const checks=GATES.map((s,i)=>{let l=e('label','gate'),c=e('input');c.type='checkbox';c.checked=!!p.gates?.[i];l.append(c,e('span','',s));gs.append(l);return c});body.append(e('h3','','Publication gates'),gs);
 const links=e('div','links');for(const link of p.links||[]){const u=safeURL(link.url);if(u){const a=e('a','',link.label||'Source');a.href=u;a.target='_blank';a.rel='noopener noreferrer';links.append(a)}}body.append(e('h3','','Source / latest review'),links,pub,thumb);
 body.append(e('h3','','Post-release results'),e('p','note','Leave unknown metrics blank. Report dates and platform are editable.'));
 const mx=e('div','metrics'), metrics={};for(const [k,label,typ] of [['platform','Platform','text'],['asOf','Metrics date','date'],['views','Views','number'],['watchHours','Watch hours','number'],['likes','Likes','number'],['comments','Comments','number'],['shares','Shares','number'],['retention','Avg % watched','number']]){const [l,x]=field(label,typ,p.metrics?.[k]);mx.append(l);metrics[k]=x}body.append(mx);const b=e('button','primary','Save project');b.onclick=()=>{if(!t.value.trim())return;let np={...p,title:t.value.trim(),category:cc.value,status:sc.value,next:n.value,notes:v.value,updated:d.value,publishedUrl:pu.value,thumbnail:tu.value||p.thumbnail,gates:checks.map(c=>c.checked),metrics:Object.fromEntries(Object.entries(metrics).map(([k,x])=>[k,x.value]))};if(!np.id)np.id=crypto.randomUUID();if(projects.some(x=>x.id===np.id))projects=projects.map(x=>x.id===np.id?np:x);else projects.push(np);save();$('detail').close()};body.append(b);$('detail').showModal();
}
$('search').oninput=x=>{q=x.target.value.toLowerCase();render()};$('sort').onchange=x=>{sort=x.target.value;render()};
$('new').onclick=()=>detail({category:'Original films',status:'Concept',gates:Array(9).fill(false)});
$('export').onclick=()=>{const a=e('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,projects},null,2)],{type:'application/json'}));a.download='editingbay-slate.json';a.click();URL.revokeObjectURL(a.href)};
$('import').onclick=()=>$('importdialog').showModal();$('confirmimport').onclick=()=>{try{const o=JSON.parse($('paste').value);const rows=Array.isArray(o)?o:o.projects;if(!Array.isArray(rows)||rows.some(p=>!p.id||typeof p.id!=='string'||!p.title||typeof p.title!=='string'||(p.gates&&!Array.isArray(p.gates))||!cats.includes(p.category)||!STATUSES.includes(p.status)))throw Error('Invalid project records');const m=new Map(projects.map(p=>[p.id,p]));for(const p of rows)m.set(p.id,{...m.get(p.id),...p,gates:Array.from({length:9},(_,i)=>!!p.gates?.[i])});projects=[...m.values()];save();$('importstatus').textContent='Imported '+rows.length+' projects';$('importdialog').close()}catch(err){$('importstatus').textContent='Could not import: '+err.message}};
render();
