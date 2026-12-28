"""Run with Playwright against a built desk. Auth and Data API requests never leave the test."""
import base64, json, shutil, sys, time, uuid
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/desk/'
key = 'editingbay.private.slate.v1'
user = {'id':str(uuid.uuid4()),'email':'owner@example.test','aud':'authenticated'}
def encode(v):
    return base64.urlsafe_b64encode(json.dumps(v).encode()).decode().rstrip('=')
token = '.'.join([encode({'alg':'none'}),encode({'sub':user['id'],'exp':int(time.time())+3600}),'fake'])
cloud = {}
requests = []
def stub(route):
    req = route.request
    endpoint = req.url.split('?')[0].split('/')[-1]
    if req.method == 'OPTIONS':
        return route.fulfill(status=204)
    requests.append(endpoint)
    data = req.post_data_json if req.post_data else {}
    if endpoint == 'otp':
        return route.fulfill(json={})
    if endpoint == 'verify':
        assert data['type']=='email' and data['token_hash']=='test'
        return route.fulfill(json={'user':user,'access_token':token,'refresh_token':'fake','expires_in':3600,'token_type':'bearer'})
    assert req.headers.get('authorization')=='Bearer '+token
    if endpoint=='logout': return route.fulfill(status=204)
    if endpoint=='user': return route.fulfill(json=user)
    if endpoint=='editingbay_read':
        return route.fulfill(json=[row for pid,row in cloud.items() if data['known'].get(pid)!=row['revision']])
    if endpoint=='editingbay_save':
        if (cloud and data['initial']) or any(c['base']!=cloud.get(c['project']['id'],{}).get('revision') for c in data['changes']):
            return route.fulfill(status=409,json={'message':'Conflict'})
        saved={}
        for c in data['changes']:
            pid=c['project']['id']
            saved[pid]=str(uuid.uuid4())
            cloud[pid]={'revision':saved[pid],'project':c['project']}
        return route.fulfill(json=saved)
    raise AssertionError(endpoint)

def local(p):
    return p.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',key)
def button(p,text):
    return p.get_by_role('button',name=text,exact=True)
def session(b,width,slate):
    p=b.new_page(viewport={'width':width,'height':800},ignore_https_errors=True,reduced_motion='reduce')
    p.set_default_timeout(5000)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url.split('/desk/')[0]+'/') else r.abort())
    p.route('https://*.supabase.co/**',stub)
    p.goto(url)
    p.evaluate('([key,data])=>localStorage.setItem(key,JSON.stringify(data))',[key,slate])
    p.reload()
    p.goto(url+'#sync')
    p.locator('#cloud-email').fill(user['email'])
    button(p,'Send sign-in email').click()
    p.locator('#cloud-token').wait_for()
    origin=p.evaluate("performance.getEntriesByType('resource').find(e=>e.name.includes('/auth/v1/otp')).name.split('/auth/')[0]")
    p.locator('#cloud-token').fill(origin+'/auth/v1/verify?token=test&type=signup')
    button(p,'Verify email').click()
    p.locator('#cloud-actions .primary').wait_for()
    return p

first=[dict(id='one',title='First Cut',channel='personal',area='shows',status='Review',gates=[False]*9,category='Original films',notes='preserve')]
errors=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox'])
    a=session(b,1440,first)
    assert cloud=={} and local(a)==first
    button(a,'Back up and sync 1 project').click()
    a.locator('#cloud-dialog').wait_for(state='hidden')
    assert cloud['one']['project']==first[0]
    other=session(b,390,[])
    button(other,'Open cloud slate').click()
    other.locator('[data-project-id="one"]').click()
    other.locator('.edit-toggle').click()
    other.locator('#project-editor input').first.fill('Conflicting copy')
    a.goto(url+'#move=First+Cut&channel=mc&area=events')
    button(a,'Move 1 to Community & Events').click()
    a.locator('.series-move').wait_for(state='detached')
    assert cloud['one']['project']==dict(first[0],channel='mc',area='events')
    assert local(a)==first
    button(other,'Save project').click()
    other.get_by_text('The cloud copy changed.',exact=False).wait_for()
    assert cloud['one']['project']['title']=='First Cut'
    other.keyboard.press('Escape')
    other.reload()
    other.locator('[data-area="events"] [data-project-id="one"]').wait_for()
    other.locator('#new').click()
    other.locator('#project-editor input').first.fill('Mobile project')
    button(other,'Save project').click()
    other.locator('#detail').wait_for(state='hidden')
    assert len(cloud)==2 and local(other)==[]
    a.locator('#cloud-button').click()
    button(a,'Refresh now').click()
    a.locator('#cloud-dialog').wait_for(state='hidden')
    a.locator('#brandnav button').first.click()
    assert a.locator('.card').count()==2
    a.locator('#cloud-button').click()
    button(a,'Sign out').click()
    a.locator('#cloud-dialog').wait_for(state='hidden')
    assert local(a)==first and a.locator('.card').count()==1
    assert not errors,errors
    print('Passed sign-in, opt-in import, second device, batch edit, conflict, reload, create, refresh and sign-out')
    b.close()
