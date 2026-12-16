"""Optional Playwright smoke test of the actual mixer, Web Audio and all Opus files."""
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
from playwright.sync_api import sync_playwright
from score import SCORE

ROOT=Path(__file__).resolve().parents[2]
ORIGIN='https://localhost/advanced/'
APP="""
import {sound} from './src/audio'
import SoundControls from './src/sound/SoundControls'
import {createRoot} from 'react-dom/client'
import {createGame,stats} from './src/sim'
const s={...createGame(),training:null}
const m={...stats(s),net:0,temp:30,throttle:0,powerCap:50,power:68,uptime:100}
Object.assign(window,{sound,s,m})
createRoot(document.querySelector('#root')).render(
  <div className='settings-content'>
    <button id='mute' onClick={()=>sound.enable(!sound.status().enabled)}>Sound</button>
    <SoundControls/>
  </div>)
"""
HTML="""<html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="test.css"></head>
<body><div id="root"></div><script src="test.js"></script></body></html>"""
METERS="""()=>{
  const e=sound.engine
  window.meters={}
  for(const bus in e.buses){
    const a=e.ctx.createAnalyser()
    a.fftSize=4096
    const samples=new Float32Array(4096)
    e.buses[bus].connect(a)
    meters[bus]=()=>{
      a.getFloatTimeDomainData(samples)
      return Math.max(...samples.map(Math.abs))
    }
  }
  sound.observe(s,m,'works')
  sound.weather('storm')
}"""


def bundle(js):
    options={
        'stdin':{'contents':APP,'loader':'tsx','resolveDir':str(ROOT)},
        'bundle':True,'jsx':'automatic','outfile':str(js),
        'define':{'process.env.NODE_ENV':'"production"'},
    }
    subprocess.run(['node','-e',"require('esbuild').buildSync(JSON.parse(require('fs').readFileSync(0)))"],
                   input=json.dumps(options).encode(),check=True,cwd=ROOT)


def test(browser,js):
    page=browser.new_page(is_mobile=True,has_touch=True,viewport={'width':667,'height':375})
    page.set_default_timeout(15000)
    errors=[]
    requested=set()
    audio={'sound/'+q.slug+'.ogg' for q in SCORE}

    def local(route):
        url=route.request.url
        if not url.startswith(ORIGIN):
            errors.append(url)
            return route.abort()
        name=url[len(ORIGIN):]
        if not name:
            return route.fulfill(content_type='text/html',body=HTML)
        if name=='test.css':
            return route.fulfill(content_type='text/css',path=js.with_suffix('.css'))
        if name=='test.js':
            return route.fulfill(content_type='application/javascript',path=js)
        if name in audio:
            requested.add(name)
            return route.fulfill(content_type='audio/ogg',path=ROOT/'public'/name)
        route.fulfill(status=404)

    page.route('**/*',local)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.context.set_offline(True)
    page.goto(ORIGIN)
    page.wait_for_selector('#mute')
    assert not requested
    page.tap('#mute')
    page.wait_for_function('sound.status().title.length>0')
    page.evaluate(METERS)
    page.wait_for_function('meters.music()>0.0005 && meters.environment()>0.0005')
    page.evaluate("sound.milestone(); sound.click(); sound.focus('plant',0.2)")
    page.wait_for_function('meters.effects()>0.001')
    page.evaluate('sound.configure({music:0})')
    assert page.evaluate('sound.player.decks.every(d=>d.media.paused)')
    page.evaluate("sound.configure({music:65,preset:'auto'})")
    page.evaluate("sound.observe({...s,cash:-200},m,'works')")
    page.wait_for_function("sound.status().title.length>0 && sound.status().mood==='risk'")
    for mode in ('calm','lab','build','risk'):
        page.select_option('select',mode)
        titles=set()
        for i in range(sum(q.mode==mode for q in SCORE)):
            if i:
                page.tap('[aria-label="Next track"]')
            page.wait_for_function('sound.status().title.length>0 && sound.player.current.media.currentTime>0.04')
            state=page.evaluate('sound.status()')
            assert state['mood']==mode
            titles.add(state['title'])
        assert titles=={q.title for q in SCORE if q.mode==mode}
        print(mode,sorted(titles))
        page.evaluate("sound.focus('vehicle',-0.8);sound.weather('rain')")
    assert requested==audio
    page.wait_for_function('sound.player.decks.filter(d=>d.media.src).length===1')
    for _ in range(8):
        page.evaluate("sound.focus('crew',1); for(let i=0;i<20;i++)sound.milestone()")
        assert page.evaluate('sound.engine.voices.size<=28')
    page.evaluate('sound.setHidden(true)')
    page.wait_for_function("sound.engine.ctx.state==='suspended'")
    assert page.evaluate('!sound.engine.voices.size && sound.player.decks.every(d=>d.media.paused)')
    page.evaluate('sound.setHidden(false)')
    page.wait_for_function("sound.engine.ctx.state==='running' && !sound.player.current.media.paused")
    page.tap('#mute')
    assert page.evaluate('sound.player.decks.every(d=>d.media.paused)')
    page.reload()
    page.wait_for_selector('#mute')
    assert page.evaluate('sound.status().mix.music===65 && sound.status().mix.preset==="risk"')
    assert not errors,errors
    print('Passed offline playback, crisis response, all playlists, suspension, voice cap, settings recovery.')


if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
        js=Path(tmp)/'test.js'
        bundle(js)
        browser=p.chromium.launch(executable_path=shutil.which('chromium'),headless=True,
                                  args=['--autoplay-policy=user-gesture-required'])
        try:
            print('Chromium',browser.version)
            test(browser,js)
        finally:
            browser.close()
