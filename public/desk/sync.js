'use strict';

// The original browser slate stays under KEY. A cloud session never overwrites it.
const remote = window.editingBayCloud;
const cloudDialog = $('cloud-dialog');
const activeKey = 'editingbay.cloud.active';
let activeUser = null;
function resetFilters() {
  filter='All'; brandFilter=areaFilter='all'; stageFilter='All stages'; q='';
  $('search').value=''; $('stage-filter').value=stageFilter;
  collapsedSeries.clear();
}
function restoreLocalView() {
  for(const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  $('detailbody').replaceChildren();
  $('paste').value='';
  $('importstatus').textContent='';
  resetFilters();
}
let revisions = new Map();
let writing = false;
let reading = false;
let pending = false;
const isCloud = () => activeUser !== null;

function syncStatus(message, failed=false) {
  $('cloud-button').textContent = isCloud() ? 'Cloud slate' : 'Cloud sync';
  $('cloud-button').dataset.active = String(isCloud());
  $('sync-status').textContent = message;
  $('sync-status').dataset.error = String(failed);
}

function browserSlate() {
  const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
  if (!Array.isArray(rows)) throw Error('The browser slate could not be read.');
  return rows;
}

function checkProjects(rows) {
  const seen = new Set();
  for (const p of rows) {
    if (!p || typeof p.id !== 'string' || !p.id || seen.has(p.id) ||
        typeof p.title !== 'string' || !p.title.trim() ||
        ['links','frames','gates'].some(k=>p[k]!=null && !Array.isArray(p[k]))) {
      throw Error('Check project IDs, titles and media before syncing. No local data was replaced.');
    }
    seen.add(p.id);
  }
}

async function commitProjects(next) {
  if (writing) throw Error('Another save is in progress.');
  if (isCloud() && activeUser.id!==localStorage.getItem(activeKey)) {
    throw Error('This browser switched slates. Reload to continue.');
  }
  if (!isCloud()) {
    try { localStorage.setItem(KEY,JSON.stringify(next)); }
    catch { throw Error('Check browser storage and try again.'); }
  } else {
    checkProjects(next);
    const original = new Map(projects.map(p=>[p.id,p]));
    const changes = next.filter(p=>original.get(p.id)!==p).map(project=>({
      project, base:revisions.get(project.id) || null
    }));
    const owner = activeUser;
    writing = true;
    syncStatus('Saving…');
    try {
      if (changes.length) {
        const saved = await remote.save(owner.id,changes);
        if (owner!==activeUser) throw Error('Session changed. Reopen the cloud slate.');
        for (const {project} of changes) revisions.set(project.id,saved[project.id]);
      }
      syncStatus('Synced');
    } catch (error) {
      syncStatus('Save failed',true);
      throw error;
    } finally { writing=false; }
  }
  projects=next;
  render();
}

function showBrowserSlate() {
  activeUser=null;
  revisions.clear();
  localStorage.removeItem(activeKey);
  restoreLocalView();
  projects=browserSlate();
  syncStatus('This browser');
  render();
}

function openCloud(user, rows) {
  const incoming=rows.map(row=>row.project);
  checkProjects(incoming);
  localStorage.setItem(activeKey,user.id);
  revisions=new Map(rows.map(row=>[row.project.id,row.revision]));
  activeUser=user;
  projects=incoming;
  resetFilters();
  syncStatus('Synced');
  render();
}

async function refreshCloud(manual=false) {
  if (!isCloud() || reading || writing) return;
  if (!manual && (document.hidden || document.querySelector('dialog[open]'))) return;
  const owner=activeUser, snapshot=projects;
  reading=true;
  try {
    const changes=await remote.read(owner.id,Object.fromEntries(revisions));
    if (owner!==activeUser || snapshot!==projects || writing ||
        (!manual && document.querySelector('dialog[open]'))) return;
    if (changes.length) {
      const next=new Map(projects.map(p=>[p.id,p]));
      for (const {project} of changes) next.set(project.id,project);
      checkProjects(next.values());
      for (const row of changes) revisions.set(row.project.id,row.revision);
      projects=[...next.values()];
      render();
    }
    syncStatus('Synced');
  } catch(error) {
    if (owner===activeUser && error.accessDenied) {
      showBrowserSlate();
      syncStatus('Access revoked · browser copy',true);
    } else if (owner===activeUser) syncStatus('Refresh failed',true);
    if (manual) throw error;
  } finally { reading=false; }
}

function explain(...lines) {
  $('cloud-info').replaceChildren(...lines.map(line=>e('p','',line)));
  $('cloud-actions').replaceChildren();
  $('cloud-signin').hidden=true;
  $('cloud-verify').hidden=true;
}

async function attempt(task) {
  if (pending) return;
  pending=true;
  $('cloud-error').textContent='';
  cloudDialog.setAttribute('aria-busy','true');
  for (const control of cloudDialog.querySelectorAll('button,input')) control.disabled=true;
  try { await task(); }
  catch(error) { $('cloud-error').textContent=error.message || 'Unable to sync. Try again.'; }
  finally {
    pending=false;
    cloudDialog.removeAttribute('aria-busy');
    for (const control of cloudDialog.querySelectorAll('button,input')) control.disabled=false;
  }
}

function action(text,task,primary=false) {
  const button=e('button',primary?'primary':'',text);
  button.onclick=()=>attempt(task);
  $('cloud-actions').append(button);
}

function signIn() {
  explain('Sign in to use the shared EditingBay slate. Your browser projects stay local until you choose to upload them.');
  $('cloud-signin').hidden=false;
  $('cloud-token').value='';
}

function showAccount(user) {
  explain('Signed in as '+user.email+'.');
  action('Sign out',async()=>{
    await remote.signOut();
    if (isCloud()) showBrowserSlate();
    signIn();
  });
}

async function chooseSlate(user) {
  if (!user) { signIn(); return; }
  showAccount(user);
  if (isCloud()) {
    $('cloud-info').append(e('p','',projects.length+' projects · Changes sync when saved. This desk checks for updates every 30 seconds.'));
    action('Refresh now',async()=>{await refreshCloud(true);cloudDialog.close();},true);
    action('Use browser copy',()=>{showBrowserSlate();cloudDialog.close();});
    return;
  }
  const rows=await remote.read(user.id,{});
  const local=browserSlate();
  const note=rows.length?
    'Open '+rows.length+' cloud projects. Your '+local.length+' browser projects will stay separate.':
    'The cloud slate is empty. Your original browser copy will stay here as a backup.';
  $('cloud-info').append(e('p','',note));
  if (!rows.length && local.length) {
    action('Back up and sync '+local.length+(local.length===1?' project':' projects'),async()=>{
      checkProjects(local);
      if (JSON.stringify(browserSlate())!==JSON.stringify(local)) throw Error('Your browser slate changed. Reopen Cloud sync.');
      const saved=await remote.save(user.id,local.map(project=>({project,base:null})),true);
      openCloud(user,local.map(project=>({project,revision:saved[project.id]})));
      cloudDialog.close();
    },true);
  }
  action(rows.length?'Open cloud slate':'Open empty cloud slate',async()=>{
    openCloud(user,await remote.read(user.id,{}));
    cloudDialog.close();
  },rows.length || !local.length);
}

$('cloud-signin').onsubmit=event=>{
  event.preventDefault();
  attempt(async()=>{
    await remote.send($('cloud-email').value.trim());
    explain('Check '+$('cloud-email').value.trim()+' for a sign-in email.');
    $('cloud-verify').hidden=false;
  });
};
$('cloud-verify').onsubmit=event=>{
  event.preventDefault();
  attempt(async()=>{
    const value=$('cloud-token').value.trim();
    $('cloud-token').value='';
    const user=await remote.verify($('cloud-email').value.trim(),value);
    await chooseSlate(user);
  });
};
$('cloud-restart').onclick=signIn;
$('cloud-close').onclick=()=>cloudDialog.close();
cloudDialog.oncancel=event=>{if(pending)event.preventDefault();};
cloudDialog.onclose=()=>{
  $('cloud-token').value='';
  if(location.hash==='#sync') history.replaceState(null,'',location.pathname+location.search);
};
$('cloud-button').onclick=()=>{
  explain('Checking your session…');
  cloudDialog.showModal();
  attempt(async()=>{
    if (!remote) throw Error('Cloud sync is unavailable. Reload the desk and try again.');
    await chooseSlate(await remote.user());
  });
};

function openDeskLink(){
  if(location.hash==='#sync' && remote) $('cloud-button').click();
  else offerMove();
}

async function startDesk(){
  if (!remote) {
    $('cloud-button').hidden=true;
    if (localStorage.getItem(activeKey)) syncStatus('Sync unavailable · browser copy',true);
  }
  if (remote) {
    remote.onSignOut(()=>{
      if (!isCloud()) return;
      showBrowserSlate();
    });
    if (localStorage.getItem(activeKey)) {
      syncStatus('Connecting…');
      document.querySelector('main').inert=true;
      document.querySelector('header').inert=true;
      try {
        const user=await remote.user();
        if (user && localStorage.getItem(activeKey)===user.id) {
          openCloud(user,await remote.read(user.id,{}));
        } else showBrowserSlate();
      } catch {
        syncStatus('Offline · browser copy',true);
      } finally {
        document.querySelector('main').inert=false;
        document.querySelector('header').inert=false;
      }
    }
  }
  if(!isCloud()) render();
  window.addEventListener('storage',event=>{
    if(event.key===activeKey || event.key===null) {
      if(isCloud() && !event.newValue) showBrowserSlate();
      else if(!isCloud() && event.newValue) syncStatus('Cloud active in another tab · reload',true);
    }
  });
  window.addEventListener('hashchange',openDeskLink);
  window.addEventListener('focus',()=>refreshCloud());
  setInterval(()=>refreshCloud(),30000);
  openDeskLink();
}
startDesk();
