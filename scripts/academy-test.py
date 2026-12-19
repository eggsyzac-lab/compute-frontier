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
    if f.suffix == '.png':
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
    assert p.locator('.chapter-link').count()==80
    assert images==['home.png'],images
    p.locator('#search').fill('Bluewake')
    assert p.locator('.chapter-link').count()==1
    p.locator('.chapter-link').tap()
    p.locator('#mark').tap()
    p.get_by_label('Enlarge screenshot').tap()
    p.locator('#plus').tap()
    assert p.locator('#scale').inner_text()=='1.5×'
    p.locator('#dismiss').tap()
    for width,height in [(320,568),(568,320),(640,320),(844,390),(1366,768)]:
        p.set_viewport_size({'width':width,'height':height})
        for part in ['guide','3','36','37','44','50','59','62','68','73','80','courses','course-4','calculator','wiki','updates']:
            p.evaluate("part=>{history.replaceState(null,'','#'+part);openRoute()}",part)
            check_layout(p)
            if width in (568,844,1366):
                screenshot(str(width)+'-'+part)
    for n in range(1,81):
        p.evaluate('n=>chapter(n)',n)
        p.wait_for_function("document.querySelector('.preview img').naturalWidth>500")
        assert p.locator('.copy section').count()>=3
    print('80 chapters, lazy images and five layouts passed',flush=True)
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
    p.locator('nav a[href="#courses"]').tap()
    answers=[[1,0,80],[2,0,3],[1,2,8000],[0,2,41],[200,1,0],[120,15000,1],[10000,1,2]]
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
    assert p.locator('.earned').count()==7
    assert p.evaluate('Object.keys(localStorage)')==['compute-frontier.academy.v1']
    print('Wiki, calculators, feedback and 21 decisions across seven persisting badges passed')
    p.goto('https://localhost/host')
    frame=p.frame_locator('iframe')
    frame.get_by_role('heading',name='Design a server room').wait_for()
    frame.locator('nav a[href="#updates"]').tap()
    frame.get_by_role('heading',name='Corporate Empire').wait_for()
    frame.get_by_label('Close Academy').tap()
    p.wait_for_function("document.title==='Closed'")
    assert p.locator('dialog:modal').inner_text()=='Previous'
    assert not failures, failures
    print('Embedded direct chapter and close protocol passed')
    browser.close()
