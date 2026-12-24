"""Run python scripts/academy-test.py with Playwright and local Chromium.

Exercises the actual standalone handbook and the embedded protocol in an isolated
browser profile. All HTTP requests resolve solely from the local release folder.
"""
import os
import subprocess
from pathlib import Path
from mimetypes import guess_type
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1] / 'public' / 'academy'
out = os.environ.get('CF_QA_DIR')
base = 'https://localhost/academy/'
failures, images = [], []

# Render the React component above a pre-existing modal, as when ARIA opens a chapter.
host = subprocess.check_output(['node','-e',"""
const {outputFiles}=require('esbuild').buildSync({
  stdin: {loader:'tsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client'
    import Academy from './src/academy/Academy'
    document.querySelector('dialog').showModal()
    const root=createRoot(document.getElementById('root'))
    root.render(<Academy topic="15" close={()=>{root.unmount();document.title='Closed'}} />)
  `},bundle:true,write:false,jsx:'automatic',minify:true
})
process.stdout.write(outputFiles[0].text)
"""],cwd=root.parents[1])

def serve(route):
    url = urlparse(route.request.url)
    assert url.hostname == 'localhost', url
    if url.path == '/host':
        route.fulfill(body='''<!doctype html>
            <body style="margin:0"><dialog>Previous</dialog><div id="root"></div>
              <script src="/host.js"></script></body>''',content_type='text/html')
        return
    if url.path == '/host.js':
        route.fulfill(body=host,content_type='application/javascript')
        return
    f = (root / url.path.removeprefix('/academy/')).resolve()
    if not f.is_relative_to(root) or not f.is_file():
        failures.append(str(url.path))
        route.abort()
        return
    if f.suffix in ('.png','.webp'):
        images.append(f.name)
    route.fulfill(path=f,content_type=guess_type(f.name)[0] or 'application/octet-stream')

def screenshot(name):
    if out:
        Path(out).mkdir(parents=True,exist_ok=True)
        p.screenshot(path=Path(out)/(name+'.png'))

def check_layout(target):
    assert target.evaluate('document.documentElement.scrollWidth<=innerWidth'), target.url

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
                                args=['--disable-gpu','--no-sandbox'])
    p=browser.new_page(viewport={'width':844,'height':390},has_touch=True)
    p.route('**/*',serve)
    p.on('pageerror',lambda e:failures.append(str(e)))
    p.set_default_timeout(4200)
    p.goto(base+'index.html')
    assert p.locator('.chapter-link').count()==106
    assert images==['45-home.png'],images
    p.get_by_role('link',name='Start here').tap()
    p.get_by_role('heading',name='Your first five minutes').wait_for()
    p.locator('.shortcuts a[href="#87"]').tap()
    p.get_by_role('heading',name='Fix an offline rack without demolition').wait_for()
    p.locator('.chapter-nav a[href="#guide"]').tap()
    p.locator('#search').fill('Relaxed')
    assert p.locator('.chapter-link[href="#83"]').count()==1
    p.locator('#search').fill('Bluewake')
    assert p.locator('.chapter-link').count()==1
    p.locator('.chapter-link').tap()
    p.locator('#mark').tap()
    p.get_by_label('Enlarge screenshot').tap()
    p.wait_for_function("document.querySelector('#photo img').naturalWidth>500")
    p.locator('#plus').tap()
    assert p.locator('#scale').inner_text()=='1.5×'
    p.locator('#dismiss').tap()
    for width,height in [(320,568),(568,320),(640,320),(844,390),(1366,768)]:
        p.set_viewport_size({'width':width,'height':height})
        for part in ['guide','3','36','37','44','50','59','62','68','73','80','81','83','87','89','91','96','97','99','101','102','104','106','courses','course-8','course-4','calculator','wiki','updates']:
            p.evaluate("part=>{history.replaceState(null,'','#'+part);openRoute()}",part)
            check_layout(p)
            if width in (568,844,1366):
                screenshot(str(width)+'-'+part)
    for n in range(1,107):
        p.evaluate('n=>chapter(n)',n)
        p.wait_for_function("document.querySelector('.preview img').naturalWidth>500")
        assert p.locator('.copy section').count()>=3
        assert 'undefined' not in p.locator('body').inner_text()
        if n in [37,71,80,81,88,96,102,106]:
            p.get_by_label('Enlarge screenshot').tap()
            p.wait_for_function("document.querySelector('#photo img').naturalWidth>500")
            assert p.locator('#photo img').get_attribute('src')==p.locator('.preview img').get_attribute('src')
            p.locator('#dismiss').tap()
    print('106 chapters, zoom, lazy images and five layouts passed',flush=True)
    p.locator('nav a[href="#wiki"]').tap()
    p.locator('#search').fill('B200')
    assert p.locator('details').count()>=2
    p.locator('#search').fill('')
    p.locator('#filter').select_option('Hardware')
    assert p.locator('#hits').inner_text().startswith('96 ')
    p.locator('nav a[href="#calculator"]').tap()
    p.locator('[name="supply"]').fill('8000')
    p.locator('[name="demand"]').fill('10000')
    p.locator('[name="mrr"]').fill('40000000')
    for label in ['80%','3,000 t/s','$26,700','$5,000,000','$3,360']:
        assert label in p.locator('#planning').inner_text(),label
    p.locator('[name="net"]').fill('-3000')
    assert '$16,000' in p.locator('#forecast').inner_text()
    p.locator('[name="purchase"]').fill('26000')
    assert 'Insufficient cash now' in p.locator('#forecast').inner_text()
    p.locator('[name="purchase"]').fill('23000')
    assert 'Expected shortfall' in p.locator('#forecast').inner_text()
    p.locator('nav a[href="#courses"]').tap()
    answers=[[1,0,80],[2,0,3],[1,2,8000],[0,2,41],[200,1,0],[120,15000,1],[10000,1,2],[1,16000,0]]
    for course,courseAnswers in enumerate(answers):
        p.locator('.course').nth(course).tap()
        if course==0:
            p.locator('input').first.check()
            p.locator('#quiz button').tap()
            assert 'Try again' in p.locator('#verdict').inner_text()
        for answer in courseAnswers:
            p.locator("#quiz").wait_for()
            if p.locator('input[type="number"]').count():
                p.locator('input').fill(str(answer))
            else:
                p.locator('input').nth(answer).check()
            p.locator('#quiz button').tap()
            p.locator('#choice button').tap()
        p.get_by_text('View badges',exact=False).tap()
    p.reload()
    p.get_by_text('Frontier Academy graduate').wait_for()
    assert p.locator('.earned').count()==8
    assert p.evaluate('Object.keys(localStorage)')==['compute-frontier.academy.v1']
    print('Wiki, calculators, feedback and 24 decisions across eight persisting badges passed')
    # Import an earlier Academy-only record without turning reading progress into company data.
    p.evaluate("""localStorage.setItem('compute-frontier.academy.v1',
                   JSON.stringify({read:[1,33,44,80],last:80,levels:[3,3,3,3,3,3,3]}))""")
    p.reload()
    assert p.locator('.earned').count()==7
    p.locator('nav a[href="#guide"]').tap()
    p.locator('#search').wait_for()
    assert p.locator('.chapter-link i').count()==4
    p.locator('.actions a[href="#80"]').tap()
    assert p.locator('#mark').get_attribute('aria-pressed')=='true'
    print('4.4 reading history and badges retained')
    p.goto('https://localhost/host')
    frame=p.frame_locator('iframe')
    frame.get_by_role('heading',name='Design a server room').wait_for()
    frame.locator('nav a[href="#updates"]').tap()
    frame.get_by_role('heading',name='The AI Arms Race').wait_for()
    frame.get_by_label('Close Academy').tap()
    p.wait_for_function("document.title==='Closed'")
    assert p.locator('dialog:modal').inner_text()=='Previous'
    assert not failures, failures
    print('Embedded direct chapter and close protocol passed')
    browser.close()
