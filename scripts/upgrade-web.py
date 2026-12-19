"""Run python scripts/upgrade-web.py dist path/to/signed-4.3.0.apk in a disposable offline Chromium profile."""
from playwright.sync_api import sync_playwright
from zipfile import ZipFile
from pathlib import Path
from urllib.parse import urlparse
import os,sys,json,mimetypes
root=Path(os.getenv('CF_QA_DIR','test-results'))
root.mkdir(exist_ok=True,parents=True)
v44=Path(sys.argv[1])
with ZipFile(sys.argv[2]) as signed,sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-webgl','--disable-gpu'])
 for wid,ht in [(640,320),(844,390)]:
  p=b.new_page(viewport={'width':wid,'height':ht},has_touch=True,is_mobile=True)
  p.set_default_timeout(10000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def tap(name):
   p.get_by_role('button',name=name,exact=True).first.tap()
  def check(name):
   p.get_by_role('button',name=name,exact=True).first.wait_for()
  def shot(name):
   p.wait_for_timeout(300)
   p.screenshot(path=str(root/f'save{wid}-{name}.png'))
  def raw():
   p.wait_for_timeout(550)
   return p.evaluate("""async ()=>new Promise((resolve,reject)=>{
     const r=indexedDB.open("cf-advanced",1)
     r.onsuccess=()=>{
       const t=r.result.transaction('saves','readonly'),s=t.objectStore('saves'),keys=s.getAllKeys(),vals=s.getAll()
       t.oncomplete=()=>{r.result.close();resolve(Object.fromEntries(keys.result.map((k,i)=>[k,JSON.parse(vals.result[i])])))}
       t.onabort=()=>reject(t.error)
     }
   })""")
  old=True
  def serve(r):
   req=urlparse(r.request.url)
   path=req.path.lstrip('/') or 'index.html'
   assert req.hostname=='localhost' and '..' not in path
   if old:r.fulfill(body=signed.read('assets/public/'+path),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
   else:r.fulfill(path=v44/path)
  p.route('**/*',serve)
  key='compute-frontier.advanced.v5.0'
  protected=key+'.upgrade44'
  other='compute-frontier.advanced.v5.1'
  p.goto('https://localhost/')
  check('Import company')
  tap('New game')
  tap('Next')
  p.get_by_placeholder('Name your AI lab').fill('Kepler Cloud')
  p.get_by_placeholder('Your CEO name').fill('Amina')
  tap('Next')
  tap('Found company')
  tap('Data center')
  tap('Preview rack')
  p.locator('.wk-go').filter(has_text='Confirm').first.tap()
  tap('Close Global')
  before=raw()
  old=False
  p.reload()
  check('Continue')
  check('Frontier Academy')
  shot('title')
  tap('Load game')
  shot('load')
  tap('Back')
  tap('Continue')
  check('Data center')
  upgraded=raw()
  assert upgraded[key]['state']==before[key]['state']
  assert upgraded[protected]['state']==before[key]['state']
  assert upgraded[key]['writer']=='4.4.0'
  assert upgraded[key+'.start']==before[key+'.start']
  assert before[key].get('writer')==upgraded[protected].get('writer')
  print(wid,'old→4.4 same company, paid rack and starting point, verified recovery copy',flush=True)
  p.reload()
  tap('Load game')
  tap('Backups')
  safe=p.locator('.slot[data-protected=true]')
  safe.wait_for()
  shot('backups')
  safe.tap()
  check('Data center')
  restored=raw()
  assert restored[other]['state']==before[key]['state']
  assert restored[key]==upgraded[key] or restored[key]['state']==upgraded[key]['state']
  assert restored[protected]==upgraded[protected]
  assert restored[other]['speed']==0
  p.reload()
  tap('Load game')
  tap('Delete slot 1')
  tap('Cancel')
  assert (awaited:=raw())[protected]==upgraded[protected]
  tap('Delete slot 1')
  tap('Delete permanently')
  p.get_by_text('Slot 1 deleted').wait_for()
  deleted=raw()
  assert all(not k.startswith(key) for k in deleted)
  assert deleted[other]['state']==before[key]['state']
  assert not errors, errors
  print(wid,'Restored protected snapshot in free slot, canceled deletion, confirmed only one removed',flush=True)
  p.close()
 b.close()
