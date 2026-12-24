"""Run python3 scripts/touch.py [width height [package.apk]] after npm run build."""
from pathlib import Path
from zipfile import ZipFile
from time import monotonic
from playwright.sync_api import sync_playwright
import json,sys,os,mimetypes
from urllib.parse import urlparse

root=Path(__file__).resolve().parent.parent
out=Path(os.getenv('CF_QA_DIR',root/'test-results'))
out.mkdir(exist_ok=True,parents=True)
w,h=(int(sys.argv[1]),int(sys.argv[2])) if len(sys.argv)>2 else (844,390)
apk=ZipFile(sys.argv[3]) if len(sys.argv)>3 else None
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,
      args=['--no-sandbox']+(['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'] if os.getenv('CF_GL') else ['--disable-webgl','--disable-gpu']))
    p=b.new_page(viewport={'width':w,'height':h},is_mobile=not bool(os.getenv('CF_DESKTOP')),has_touch=True)
    failures=[]
    p.set_default_timeout(7000)
    p.on('pageerror',lambda e:failures.append(str(e)))
    p.on('console',lambda m: print(m.text[:200],flush=True) if m.type=='error' else None)
    def serve(r):
        req=urlparse(r.request.url)
        path=req.path.lstrip('/') or 'index.html'
        try:
            assert req.hostname=='localhost' and '..' not in path
            if apk:r.fulfill(body=apk.read('assets/public/'+path),content_type=mimetypes.guess_type(path)[0] or 'application/octet-stream')
            else:r.fulfill(path=Path(os.getenv('CF_DIST',root/'dist'))/path)
        except Exception as e:failures.append(str(e) or str(req));r.abort()
    p.route('**/*',serve)
    def tap(name):p.get_by_role('button',name=name,exact=True).first.tap()
    def shot(label,ms=350):
        p.wait_for_timeout(ms)
        p.screenshot(path=out/f'{w}-{label}.png')
        assert not failures, failures
        print(label,p.locator('body').inner_text().replace('\n',' ')[:95],flush=True)
    def slot(i=0,corrupt=False):
        p.wait_for_timeout(380)
        return p.evaluate("""async ([i,corrupt])=>new Promise((resolve,reject)=>{
          const r=indexedDB.open("cf-advanced")
          r.onsuccess=()=>{
           const tx=r.result.transaction('saves','readwrite'),t=tx.objectStore('saves'),k='compute-frontier.advanced.v5.'+i
           const s=t.get(k)
           s.onsuccess=()=>{if(corrupt)t.put('{',k)}
           tx.oncomplete=()=>{r.result.close();resolve(s.result == null ? null : JSON.parse(s.result))}
           tx.onabort=()=>reject('storage')
          }
        })""",[i,corrupt])
    if os.getenv('CF_SOAK'):
        # Use DOM clicks to avoid retaining Playwright touch handles. Do not
        # treat a covered or freshly resumed floor as a sustained FPS sample.
        p.add_init_script("localStorage.setItem('cf.advanced.graphics',JSON.stringify({quality:'low',fps:30,battery:true,scale:.65,monitor:true,noShadows:true,noParticles:true,forceCanvas:true}))")
        p.goto('https://localhost/')
        tap('Import company')
        raw=json.loads((root/'src/fixtures/v2.0.0-company.json').read_text())
        raw.update(version=4)
        raw['state'].update(users=dict(free=16500000,pro=1380000,ultra=120000),cash=5_000_000_000)
        p.locator('input[type=file]').set_input_files(dict(name='v3.json',mimeType='application/json',buffer=json.dumps(raw).encode()))
        tap('Import company')
        p.get_by_role('button',name='Data center',exact=True).wait_for()
        session=p.context.new_cdp_session(p)
        session.send('Performance.enable')
        readings=[]
        tap('5x speed')
        for n in range(10):
            # Daily incidents may open a decision page and pause the clock.
            if n and p.locator('.gx').is_visible():
                print('Paused for a management decision.',flush=True)
                break
            if n:
                p.evaluate("""document.querySelector('button[aria-label="Data center"]').click() """)
                p.wait_for_timeout(650)
                p.evaluate("""document.querySelector('button[aria-label="Rotate view right"]').click() """)
                p.wait_for_timeout(160)
                p.evaluate("""document.querySelector('button[aria-label="Close Global"]').click() """)
            p.wait_for_timeout(2420)
            fps=p.evaluate("document.querySelector('.cf-fps')?.innerText")
            session.send('HeapProfiler.collectGarbage')
            values={m['name']:int(m['value']) for m in session.send('Performance.getMetrics')['metrics']}
            snap=slot()
            reading=dict(cycles=n,day=snap['state']['day'],fps=fps,heap=values['JSHeapUsedSize'],nodes=values['Nodes'],listeners=values['JSEventListeners'],canvases=p.evaluate("document.querySelectorAll('canvas').length"))
            print(json.dumps(reading),flush=True)
            readings.append(reading)
        assert not failures,failures
        assert readings[-1]['day']>readings[0]['day']
        b.close()
        sys.exit(0)
    start=monotonic()
    p.goto('https://localhost/')
    p.get_by_text('Import company',exact=True).wait_for()
    print('Menu ms',int(1000*(monotonic()-start)),'network blocked, local assets only',flush=True)
    shot('menu')
    tap('New game');shot('mode')
    if not os.getenv('CF_45'):
        p.get_by_role('combobox',name='Assistance',exact=True).select_option('standard')
    tap('Next')
    p.get_by_placeholder('Name your AI lab').fill('Aster Compute')
    p.get_by_placeholder('Your CEO name').fill('Mira')
    tap('Next');shot('location');tap('Found company')
    p.get_by_role('button',name='Data center',exact=True).wait_for()
    shot('home',800)
    assert slot()['state']['day']==1
    if os.getenv('CF_46'):
        tap('Menu')
        shot('46-directory')
        tap('Infrastructure')
        item=p.locator('.lead-entry b',has_text='Data center').first
        item.tap()
        p.get_by_role('button',name='Back to previous screen').wait_for()
        p.keyboard.press('Escape')
        assert p.get_by_role('button',name='Infrastructure',exact=True).first.get_attribute('aria-pressed')=='true'
        tap('World')
        p.locator('.lead-detail').evaluate('el=>el.scrollTop=55')
        p.wait_for_timeout(100)
        p.locator('.lead-entry b',has_text='AI rivals').first.tap()
        tap('Pressure')
        shot('46-pressure')
        tap('Back from AI rivals')
        tap('Close menu')
        tap('5x speed')
        p.wait_for_timeout(2250)
        tap('Pause')
        assert len(slot()['state']['rivals'])==26
        tap('Menu')
        p.get_by_role('searchbox').fill('rival')
        tap('Pin AI rivals')
        shot('46-search')
        tap('Favorites')
        p.locator('.lead-entry b',has_text='AI rivals').first.tap()
        p.locator('.race46 aside button',has_text='OpenAI').tap()
        shot('46-compare')
        tap('Launches')
        shot('46-radar')
        tap('Group')
        shot('46-buy')
        tap('Back from AI rivals')
        tap('Social')
        p.locator('.lead-entry b',has_text='Smartphone').first.tap()
        shot('46-phone')
        tap('Lab wire')
        shot('46-wire')
        author=p.locator('.sig-author b').first.text_content().strip()
        tap('Compare')
        assert p.locator('.r46-banner h1').text_content()==author
        tap('Back from AI rivals')
        assert p.locator('.sig-author b').first.text_content().strip()==author
        tap('Back on phone')
        tap('Close social networks')
        tap('Menu')
        tap('World')
        p.locator('.lead-entry b',has_text='Industry awards').first.tap()
        shot('46-awards')
        tap('Partnerships')
        shot('46-deals')
        tap('Back from awards')
        tap('Infrastructure')
        p.locator('.lead-entry b',has_text='Frontier projects').first.tap()
        p.locator('.co-row',has_text='Starwake').tap()
        shot('46-projects')
        tap('Close council')
        tap('Close menu')
        tap('Settings')
        shot('46-update')
        assert not failures,failures
        print('Passed route return, 26 rivals, pins, phone, compare, awards and projects.')
        b.close()
        sys.exit(0)
    if os.getenv('CF_45'):
        def ready(label):p.get_by_role('button',name=label,exact=True).first.wait_for()
        def choose(label):p.get_by_role('button',name=label,exact=False).last.tap()
        def panel(name):
            tap(name)
            p.locator('.guide45').wait_for()
            shot(name)
        def close():tap('Close assistant panel')
        company=slot()['state']
        assert company['guidance']['level']=='beginner'
        assert company['guidance']['compact']
        tap('Review offer')
        choose('Accept')
        tap('Close commissions')
        panel('Review rack')
        assert slot()['state']['cash']==company['cash']-83
        choose('Build rack')
        shot('rack')
        assert slot()['state']['cash']<company['cash']-83
        tap('5x speed')
        ready('File report')
        tap('File report')
        shot('earned')
        tap('Review offer')
        choose('Accept')
        tap('Quick create')
        choose('Add starter rig')
        shot('quick')
        p.locator('.q45-actions .q45-start').last.tap()
        shot('train')
        assert slot()['state']['training']
        tap('5x speed')
        p.get_by_role('button',name='Run at 1×',exact=True).wait_for(timeout=32000)
        tap('5x speed')
        ready('File report')
        tap('File report')
        panel('Review launch')
        tap('Launch now')
        shot('debut')
        assert slot()['state']['liveId']
        p.reload()
        tap('Continue')
        ready('Data center')
        tap('Settings')
        panel('Play style')
        tap('Expert')
        tap('Apply Expert')
        close()
        assert slot()['state']['guidance']['level']=='expert'
        tap('Menu')
        p.locator('.lead-entry b',has_text='Play style').tap()
        tap('Beginner')
        tap('Apply Beginner')
        tap('Inbox')
        tap('Reports')
        shot('reports')
        close()
        tap('ARIA')
        shot('aria')
        tap('Close ARIA')
        assert slot()['state']['liveId'] and not failures, failures
        print('Beginner campus, commission, smart quote, training, launch, reports, ARIA and style switching passed.')
        b.close()
        sys.exit(0)
    if os.getenv('CF_43'):
        def academy(label):
            frame=p.frame_locator('iframe[title="Frontier Academy"]')
            frame.locator('#exit').wait_for()
            frame.locator("h1").first.wait_for()
            shot(label)
            frame.locator('#exit').tap()
            p.locator('iframe').wait_for(state="detached")
        assert slot()['state']['journey']['mode']=='Experienced'
        tap('Menu')
        shot('directory')
        tap('Guide to CEO walk')
        academy('department')
        p.get_by_label('Coaching',exact=True).select_option('Expert')
        tap('Milestones')
        shot('milestones')
        tap('Business')
        p.locator('.lead-entry b',has_text='Devices').tap()
        shot('locked')
        tap('How subscriptions work')
        academy('subscriptions')
        tap('Back to company')
        tap('Close menu')
        assert slot()['state']['journey']['mode']=='Expert'
        tap('Menu')
        tap('World')
        p.locator('.lead-entry b',has_text='Valuation ranking').tap()
        shot('rank')
        tap('Close devices')
        tap('ARIA')
        shot('advice')
        tap('Why this advice?')
        p.locator('.af-guide').tap()
        academy('adviser')
        tap('Close ARIA')
        tap('CEO walk')
        shot('tour',800)
        p.keyboard.press('ArrowRight')
        tap('Close CEO walk')
        tap('Academy')
        academy('academy')
        tap('Models')
        tap('Explain this screen')
        academy('explain')
        tap('Close drawer')
        tap('Global')
        tap('Explain this department')
        academy('operations')
        tap('Close Global')
        assert slot()['state']['day']==1
        p.reload()
        tap('Frontier Academy')
        academy('title-guide')
        tap('Continue')
        shot('resume',750)
        assert not failures,failures
        assert slot()['state']['journey']['mode']=='Expert'
        b.close()
        print("Guide links, coaching, gates, valuation, tour, adviser and resume passed.")
        sys.exit(0)
    if os.getenv('CF_GUIDE'):
        # Disposable profile. The click path must not spend money before Confirm.
        opening=slot()['state']
        tap('Open data center')
        p.get_by_role('button',name='Preview rack',exact=True).wait_for()
        shot('hall',800)
        tap('Preview rack')
        confirm=p.locator('.wk-go').filter(has_text='Confirm').first
        confirm.wait_for()
        shot('first-quote')
        assert slot()['state']['cash']==opening['cash']
        tap('Close Global')
        tap('Data center')
        tap('Preview rack')
        confirm.tap()
        shot('installed',850)
        bought=slot()['state']
        assert bought['cash']<opening['cash'] and not bought['hardware']
        assert any(cell['kind']=='rack' for room in bought['works']['sites'][0]['rooms'] for cell in room['cells'])
        for n in range(3):
            tap('Zoom in')
        shot('closeup',900)
        tap('Fit site')
        tap('Train your first model')
        p.get_by_role('button',name='Close drawer',exact=True).wait_for()
        shot('training')
        tap('Close drawer')
        p.reload()
        tap('Load game')
        tap('Delete slot 1')
        shot('delete')
        tap('Cancel')
        tap('Back')
        tap('Continue')
        p.get_by_role('button',name='Data center',exact=True).wait_for()
        assert slot()['state']==bought
        p.reload()
        tap('Load game')
        tap('Delete slot 1')
        tap('Delete permanently')
        p.get_by_text('Slot 1 deleted').wait_for()
        assert slot() is None
        p.reload()
        tap('Load game')
        p.locator('.slot.empty').nth(3).wait_for()
        assert p.locator('.slot.empty').count()==4
        tap('Backups')
        p.get_by_text('Start or import a company to create your first backup.').wait_for()
        assert not failures, failures
        print('Rack quote, purchase, cancel, permanent deletion and backup removal passed.')
        b.close()
        sys.exit(0)
    if os.getenv('CF_LAB'):
        tap('Lab')
        p.locator('.world canvas').wait_for()
        p.locator('.yard-primary').click()
        tap('Campus')
        p.locator('.yard-scene canvas').wait_for()
        state=slot()['state']
        assert state['hardware'][0]['kind']=='rig'
        ses=p.context.new_cdp_session(p)
        ses.send('Performance.enable')
        samples=[]
        for i in range(20):
            p.keyboard.press('l')
            p.wait_for_function("!!document.querySelector('.world canvas')")
            p.wait_for_timeout(440)
            p.keyboard.press('l')
            p.wait_for_function("!!document.querySelector('.yard-scene canvas')")
            p.wait_for_timeout(360)
            assert not failures, failures
            if i in [0,3,7,11,15,19]:
                ses.send('HeapProfiler.collectGarbage')
                values={m['name']:int(m['value']) for m in ses.send('Performance.getMetrics')['metrics']}
                samples.append(values["JSEventListeners"])
                print(i+1, values['JSHeapUsedSize'],values['Nodes'],values['JSEventListeners'], p.evaluate("document.querySelectorAll('canvas').length"),flush=True)
        assert state==slot()['state']
        assert not failures,failures
        print('Twenty laboratory return trips preserved the entire paused save.')
        # Permit a few delayed bindings on the first visit. A leak adds 16 more here.
        assert samples[-1] <= samples[1]+3, samples
        b.close()
        sys.exit(0)
    if os.getenv('CF_CAMPUS'):
        def inspect_layout():
            for selector in ['.yard-head','.yard-foot nav','.yard-flow','.yard-scene']:
                assert p.locator(selector).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),selector
        inspect_layout()
        assert p.locator('.world canvas').count()==0
        tap('Rotate view right')
        tap('Zoom in')
        p.keyboard.press('c')
        shot('inbox',580)
        p.locator('.cm-cta').tap()
        assert slot()['state']['commissions']['order']['client']==0
        p.locator('.cm-cta').tap()
        p.locator('.wk-go').filter(has_text='Confirm').wait_for()
        shot('quote')
        p.locator('.wk-go').filter(has_text='Confirm').first.tap()
        tap('Close Global')
        p.get_by_label('View 2 of 4').wait_for()
        tap('Fit site')
        shot('linked')
        p.keyboard.press('5')
        p.wait_for_function("document.querySelector('.yard-request.ready')",timeout=12500)
        tap('Pause')
        settled=slot()
        assert settled['state']['commissions']['order']['status']=='paid'
        assert settled['state']['hardware']==[]
        p.reload()
        tap('Continue')
        tap('Commissions')
        shot('receipt')
        tap('File report')
        tap('Close commissions')
        assert slot()['state']['cash']==settled['state']['cash']
        p.keyboard.press('l')
        p.locator('.world canvas').wait_for()
        shot('lab',1250)
        tap('Build')
        shot('hardware')
        tap('Close drawer')
        tap('Campus')
        p.locator('.yard-scene canvas').wait_for()
        p.keyboard.press('m')
        shot('model-drawer')
        p.keyboard.press('Escape')
        p.keyboard.press('g')
        shot('regional')
        tap('Close Global')
        tap('Hide shift panel');tap('Show shift panel')
        inspect_layout()
        assert not failures,failures
        print('Commission accepted and paid, prior camera restored, report reloaded and filed, lab and hotkeys passed.',flush=True)
        b.close()
        sys.exit(0)
    tap('Data center')
    p.get_by_label('Rotate view right').wait_for()
    shot('room',850)
    for turn in range(4):
        tap('Rotate view right')
        p.get_by_label('View '+str((turn+1)%4+1)+' of 4').wait_for()
        shot('view'+str(turn),410)
    tap('Zoom in');tap('Fit site')
    p.get_by_label('Overlay',exact=True).select_option('heat');shot('heat')
    p.get_by_label('Overlay',exact=True).select_option('none')
    p.get_by_label('Campus or hall').select_option('-1');shot('campus',750)
    tap('Managers');shot('manager')
    p.get_by_label('Simulation speed').select_option('5')
    p.wait_for_timeout(2400)
    p.get_by_label('Simulation speed').select_option('0')
    assert slot()['state']['day']>1
    tap('Open Global operations');shot('global')
    for title in ['World markets','Discovery','Dispatch','Career','Regional sites','Enterprise','Products','Silicon','Boardroom','AGI research']:
        p.locator('.gx-grid button').filter(has_text=title).first.tap()
        shot(title.replace(' ','-'))
        tap('Back to previous screen')
    tap('Close Global')
    p.reload()
    tap('Continue');p.get_by_role('button',name='Data center',exact=True).wait_for()
    shot('restored')
    slot(0,True)
    p.reload()
    tap('Load game');shot('recovery')
    assert 'Recovered' in p.locator('body').inner_text()
    tap('Import save')
    raw=json.loads((root/'src/fixtures/v2.0.0-company.json').read_text())
    raw.update(version=4)
    raw['state'].update(users=dict(free=16500000,pro=1380000,ultra=120000),cash=5_000_000_000)
    p.locator('input[type=file]').set_input_files(dict(name='v3.json',mimeType='application/json',buffer=json.dumps(raw).encode()))
    shot('import')
    tap('Import company')
    p.get_by_role('button',name='Data center',exact=True).wait_for()
    shot('advanced')
    snapshot=slot(1)
    assert snapshot['state']['users']==raw['state']['users'] and snapshot['speed']==0
    assert snapshot['state']['works']['manager']['mode']=='review'
    assert not failures,failures
    print('Passed. Menu, IndexedDB, worker, migration, recovery, panels, four rotations and heatmap.',flush=True)
    b.close()
