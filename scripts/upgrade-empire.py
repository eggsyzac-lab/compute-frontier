"""Run python scripts/upgrade-empire.py signed-4.4.0.apk path/to/signed-4.3.0.apk in a disposable offline Chromium profile."""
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
 for wid,ht in [(1060,570),(640,320)]:
  p=b.new_page(viewport={'width':wid,'height':ht},has_touch=True,is_mobile=True)
  p.set_default_timeout(10000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def tap(name):
   print(name,flush=True)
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
  new=ZipFile(v44) if v44.is_file() else None
  def serve(r):
   req=urlparse(r.request.url)
   path=req.path.lstrip('/') or 'index.html'
   assert req.hostname=='localhost' and '..' not in path
   if old:r.fulfill(body=signed.read('assets/public/'+path),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
   elif not new:r.fulfill(path=v44/path)
   else:r.fulfill(body=new.read('assets/public/'+path),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
  p.route('**/*',serve)
  key='compute-frontier.advanced.v5.0'
  protected=key+'.upgrade44'
  other='compute-frontier.advanced.v5.1'
  p.goto('https://localhost/')
  check('Import company')
  tap("Import company")
  seed=json.loads(Path("src/fixtures/v2.0.0-company.json").read_text())
  seed.update(version=4)
  seed['state']['models'][-1]['name']='GPT-6'
  seed['state'].update(users=dict(free=990000000,pro=9100000,ultra=900000),cash=100_000_000_000)
  p.locator('input[type=file]').set_input_files(dict(name='v3.json',mimeType='application/json',buffer=json.dumps(seed).encode()))
  tap("Import company")
  check("Data center")
  before=raw()
  assert sum(before[key]['state']['users'].values())==1000000000
  old=False
  p.reload()
  tap("Continue")
  check("Data center")
  upgraded=raw()
  assert before[key]['state']==upgraded[key]['state']==upgraded[protected]['state']
  print("4.3 → 4.4, full company state and 1,000,000,000 users preserved",flush=True)

  assert upgraded[key]['state']['cash']==100_000_000_000
  assert upgraded[key]['state']['models'][-1]['name']=='GPT-6'
  def menu(group,label):
   tap('Menu')
   if group!='Headquarters':tap(group)
   else:check('Close menu')
   p.locator('.lead-entry b',has_text=label).first.tap()
  tap('Menu')
  check('Close menu')
  shot('directory')
  tap('Close menu')
  for group,label,back in [
   ('Headquarters','Brand studio','Close Brand Studio'),
   ('Headquarters','Executive tower','Close executive tower'),
   ('Headquarters','Personal life','Close executive tower'),
   ('Marketing','Social desk','Close social desk'),
   ('Marketing','CEO profile','Close social desk'),
   ('Marketing','Developer conference','Close social desk'),
   ('AI laboratory','University','Close university'),
   ('Business','Manufacturing','Close factory'),
   ('Global','Valuation ranking','Close devices'),
   ('Academy','Settings and backups','Close drawer')]:
    menu(group,label)
    shot(label)
    tap(back)
    assert not errors,errors
  menu('Infrastructure','Frontier projects')
  check('Close council')
  shot('projects')
  p.locator('.co-primary').tap()
  tap('Mandate')
  p.locator('.co-row').first.tap()
  tap('Apply mandate')
  check('Mandate saved')
  tap('Response')
  shot('response')
  tap('History')
  shot('history')
  tap('Close council')
  first=raw()
  assert first[key]['state']['cash']==100_000_000_000-1_200_000_000
  assert first[key]['state']['council']['power']
  assert first[protected]==upgraded[protected]
  p.reload()
  tap("Continue")
  check("Menu")
  assert raw()[key]['state']==first[key]['state']
  if v44.is_file():
   tap('Menu')
   tap('Guide to Brand studio')
   frame=p.frame_locator('iframe[title="Frontier Academy"]')
   frame.locator('h1').first.wait_for()
   assert 'identity' in frame.locator('h1').first.inner_text().lower()
   frame.locator('#exit').tap()
  assert not errors,errors
  print('Verified all main 4.4 routes, billion-user company, cash, GPT-6, commissioning and reload',flush=True)
  p.close()
 b.close()
