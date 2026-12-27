// Generic private slate API core. Dependency injected to test without real storage or identities.
export const MAX_BYTES=3500000;
const statuses=new Set(['Concept','Script','Production','Footage captured','Rough cut','Review','Blocked','Ready','Published','Parked']);
const categories=new Set(['Original films','Series & interviews','Studio & social','Promos & recaps','Explainers','Script bank','Released']);
const idPattern=/^[a-zA-Z0-9._-]{1,160}$/;
const rejectKeys=new Set(['__proto__','constructor','prototype']);
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function safeTree(x,depth=0){if(depth>14)return false;if(Array.isArray(x))return x.length<=5000&&x.every(y=>safeTree(y,depth+1));if(isObject(x))return Object.entries(x).every(([k,v])=>!rejectKeys.has(k)&&safeTree(v,depth+1));return x===null||['string','boolean','number'].includes(typeof x)}
function https(v){if(typeof v!=='string'||v.length>4096)return false;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}}
function img(v){return typeof v==='string'&&v.length<=250000&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v)||https(v))}
function validProject(p){if(!isObject(p)||typeof p.id!=='string'||!idPattern.test(p.id)||typeof p.title!=='string'||p.title.trim().length<1||p.title.length>350||!statuses.has(p.status)||!categories.has(p.category))return false;
 if(p.gates!==undefined&&(!Array.isArray(p.gates)||p.gates.length!==9||p.gates.some(x=>typeof x!=='boolean')))return false;
 if(p.thumbnail!=null&&!img(p.thumbnail))return false;
 if(p.frames!==undefined&&(!Array.isArray(p.frames)||p.frames.length>12||p.frames.some(x=>!isObject(x)||!img(x.url)||(x.caption!==undefined&&(typeof x.caption!=='string'||x.caption.length>240))||(x.timecode!==undefined&&(typeof x.timecode!=='string'||x.timecode.length>32)))))return false;
 if(p.links!==undefined&&(!Array.isArray(p.links)||p.links.length>60||p.links.some(l=>!isObject(l)||!https(l.url)||typeof l.label!=='string'||l.label.length>160||(l.kind!==undefined&&!['review','footage','folder','reference','published'].includes(l.kind)))))return false;
 if(p.publishedUrl!=null&&p.publishedUrl!==''&&!https(p.publishedUrl))return false;
 return safeTree(p)}
function distinct(rows){return rows.every(r=>isObject(r)&&typeof r.id==='string')&&new Set(rows.map(r=>r.id)).size===rows.length}
export function validSlate(data,mode){return isObject(data)&&data.version===1&&Array.isArray(data.projects)&&data.projects.length<=500&&distinct(data.projects)&&data.projects.every(p=>validProject(p)&&(mode!=='canary'||p.id.startsWith('test-')))}
const headers={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Type':'application/json; charset=utf-8','Vary':'Cookie'};
const out=(status,body,extra={})=>new Response(JSON.stringify(body),{status,headers:{...headers,...extra}});
function failure(status,error){return out(status,{error})}
function byteLen(s){return new TextEncoder().encode(s).length}
function normalizeETag(s){if(typeof s!=='string'||!s)return null;const t=s.trim();if(/^"[^"\r\n]{1,200}"$/.test(t))return t;if(/^[A-Za-z0-9:._-]{1,200}$/.test(t))return '"'+t+'"';return null}
async function parseBody(req){const length=Number(req.headers.get('content-length')||0);if(!Number.isFinite(length)||length>MAX_BYTES)throw new Error('size');if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))throw new Error('type');const s=await req.text();if(byteLen(s)>MAX_BYTES)throw new Error('size');return JSON.parse(s)}
export function makeSlateHandler({enabled=false,mode='canary',ownerSubject,origin,authorize,store}={}){return async function handle(req){
 // No access to storage unless explicitly enabled, on the intended origin, with verified owner identity.
 if(!enabled||!['canary','live'].includes(mode)||typeof ownerSubject!=='string'||!ownerSubject||typeof origin!=='string'||typeof authorize!=='function'||!store)return failure(503,'Private sync unavailable');
 try{if(new URL(req.url).origin!==origin)return failure(403,'Wrong origin')}catch{return failure(403,'Wrong origin')}
 let subject;try{subject=await authorize(req)}catch{return failure(401,'Sign in required')};if(!subject)return failure(401,'Sign in required');if(subject!==ownerSubject)return failure(403,'Forbidden');
 if(!['GET','PUT','PATCH'].includes(req.method))return out(405,{error:'Method not allowed'},{Allow:'GET, PUT, PATCH'});
 if(req.method!=='GET'&&(req.headers.get('origin')!==origin||req.headers.get('sec-fetch-site')==='cross-site'))return failure(403,'Same-origin requests required');
 try{
  const old=await store.read(mode);
  if(old&&(!validSlate(old.data,mode)||!normalizeETag(old.etag)))return failure(503,'Stored slate unavailable');
  if(req.method==='GET'){if(!old)return failure(404,'Slate not initialized');return out(200,old.data,{ETag:normalizeETag(old.etag)})}
  const ifMatch=normalizeETag(req.headers.get('if-match'));
  const initial=req.headers.get('if-none-match')==='*';
  if(!old&&!(req.method==='PUT'&&initial))return failure(428,'Initialize once with If-None-Match: *');
  if(old&&(initial||req.method==='PUT'||!ifMatch))return failure(428,'Use PATCH with current If-Match');
  if(old&&ifMatch!==normalizeETag(old.etag))return failure(412,'Slate changed; refresh and retry');
  let body;try{body=await parseBody(req)}catch(e){return failure(e.message==='size'?413:400,'Invalid request body')}
  if(!isObject(body)||!Array.isArray(body.projects)||body.projects.length>500||!distinct(body.projects)||body.projects.some(r=>!isObject(r)||typeof r.id!=='string'||!idPattern.test(r.id)||!safeTree(r)))return failure(400,'Invalid project records');
  let candidate;if(!old){candidate={version:1,projects:body.projects}}else{const map=new Map(old.data.projects.map(p=>[p.id,p]));for(const p of body.projects)map.set(p.id,{...map.get(p.id),...p});candidate={version:1,projects:[...map.values()]}}
  if(!validSlate(candidate,mode))return failure(400,'Invalid slate');
  if(byteLen(JSON.stringify(candidate))>MAX_BYTES)return failure(413,'Slate exceeds size limit');
  const written=await store.write(mode,candidate,old?old.etag:null);
  if(written?.conflict)return failure(412,'Slate changed; refresh and retry');
  const etag=normalizeETag(written?.etag);if(!etag)return failure(503,'Private storage unavailable');
  return out(old?200:201,{version:1,count:candidate.projects.length},{ETag:etag})
 }catch{return failure(503,'Private storage unavailable') /* Do not log private request/record content. */}
}}
