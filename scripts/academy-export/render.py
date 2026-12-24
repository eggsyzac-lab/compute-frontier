"""Generate a self-contained HTML handbook and linked PDF from the game's Academy.
Install the project's npm dependencies, Python playwright and PyMuPDF (>=1.24),
then run python3 scripts/academy-export/render.py [output-directory].
Set CHROMIUM to use a local Chrome/Chromium other than /usr/bin/chromium.
"""
from base64 import b64encode
from html import escape
from pathlib import Path
import json
import os
import subprocess
import sys

import fitz
from playwright.sync_api import sync_playwright


template = Path(__file__).resolve().parent
root = template.parents[1]
academy = root / 'public/academy'
version = json.loads((root/'package.json').read_text())['version']
edition = '.'.join(version.split('.')[:2])
base = Path(sys.argv[1]) if len(sys.argv)>1 else root/'test-results'
base.mkdir(exist_ok=True, parents=True)
book = base / f'Compute-Frontier-Advanced-{edition}-Players-Guide'
html_path = Path(f'{book}.html')
pdf_path = Path(f'{book}.pdf')
play = 'https://compute-frontier.eggsyzac85545.chatgpt.site/advanced/'


def load_academy():
    """Use exactly the chapter contents and navigation labels shown in the app."""
    guide = '\n;\n'.join((academy/f).read_text() for f in ['guide.js','extended.js','guided.js','race.js'])
    app = (academy/'academy.js').read_text()
    table = app[app.index('const categories'):app.index('let read=')]
    script = guide+'\n;\n'+table+'''
      process.stdout.write(JSON.stringify([chapters,categories,notes,
        chapters.map((c,i)=>[route(i+1),picture(c[0])])]))
    '''
    return json.loads(subprocess.check_output(['node'],input=script.encode()))


chapters, groups, notes, routes = load_academy()
categories = dict(groups)
notes = dict(notes)
total = len(chapters)
assert len(routes)==total==106
sheets = [(1,35),(36,59),(60,80),(81,total)]


def toc(n):
    return next('contents'+(str(i) if i else '') for i,(lo,hi) in enumerate(sheets) if lo<=n<=hi)


def data(path, mime):
    return f'data:{mime};base64,'+b64encode(path.read_bytes()).decode()


def picture(n, alt):
    path = academy / routes[n-1][1]
    return f'<img alt="{escape(alt)}" src="{data(path, "image/"+path.suffix[1:])}">'


def head(title, n):
    return f'<header><b>CF</b> ADVANCED &nbsp; / &nbsp; {version} <span>{escape(title.upper())} &nbsp; / &nbsp; {n}</span></header>'


def footer(n):
    prev = 'contents' if n==1 else 's'+str(n-1)
    nxt = 'cover' if n==total else 's'+str(n+1)
    return f'<footer><a href="#{prev}">‹ &nbsp; Previous</a><a href="#{toc(n)}">Contents</a><a href="#{nxt}">{"Cover" if n==total else "Next"} &nbsp; ›</a></footer>'


def index(a,b):
    contents = f'<section id="{toc(a)}" class="contents">'+head('Index',f'{a:02}–{b:02}')+'<h2>What do you want to do?</h2>'
    if a==1:
        contents+='<p>New to the game? Start at 81. Keeping a company? Read 106. Follow the route above each picture. Earlier chapters show the same tasks in previous layouts.</p><div class="screen"><input id="search" placeholder="Find a control, term or problem" aria-label="Search the guide"><div id="answers"></div></div>'
    contents+=' '.join(f'<a class="more" href="#{toc(lo)}">{lo:02}–{hi:02}</a>' for lo,hi in sheets)
    contents+='<div class="index">'
    split = 21 if a==1 else a+(b-a+1)//2
    for x,y in [(a,split-1),(split,b)]:
        contents+='<div>'
        for n in range(x,y+1):
            if n in categories or n==x:
                contents+='<h3>'+escape(categories[max(k for k in categories if k<=n)])+'</h3>'
            contents+=f'<a href="#s{n}"><b>{n:02}</b> {escape(chapters[n-1][1])}</a>'
        contents+='</div>'
    return contents+f'</div><footer><a href="#cover">Cover</a><a href="#s{a}">Read topic {a:02} &nbsp; ›</a></footer></section>'


def render():
    style = (template/'look.css').read_text()
    for name in ['inter','space-grotesk']:
        font = root/'node_modules/@fontsource-variable'/name/'files'/(name+'-latin-wght-normal.woff2')
        style+='/* '+(root/'public/licenses'/(name+'.txt')).read_text()+' */'
        style+=f'@font-face{{font-family:"{name}";src:url({data(font,"font/woff2")}) format("woff2");font-weight:100 900}}'
    html = f'''<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Compute Frontier · Advanced Edition {edition} • Player’s guide</title>
      <style>{style}</style><body>
      <nav class="screen"><a href="#cover">Advanced {edition}</a><a href="#contents">Contents</a><a href="#practice">Calculator</a><a href="{play}">Play</a></nav>
      <main><section class="cover" id="cover">{head('Advanced Edition guide',f'01–{total}')}
      <h1>Compute Frontier<br><em>AI Lab Tycoon</em></h1>
      <p class="intro">Take your first steps with ARIA. Build a working server hall, train a model and reach your first customers.</p>
      {picture(81,'Start a company on campus.')}
      <div class="quick">
        <a href="#s81"><b>81</b> I’m starting my first company <span>›</span></a>
        <a href="#s87"><b>87</b> My servers went offline <span>›</span></a>
        <a href="#s97"><b>97</b> I want to explore the AI race <span>›</span></a>
        <a href="#s106"><b>106</b> I’m updating an existing company <span>›</span></a>
      </div>
      <footer><a href="#contents">All {total} topics</a><a href="{play}">Play Advanced</a></footer></section>'''
    html+=''.join(index(a,b) for a,b in sheets)
    for i,(_,title,_,items) in enumerate(chapters,1):
        path=routes[i-1][0]
        name=categories[max(k for k in categories if k<=i)]
        html+=f'<section id="s{i}" class="chapter">'+head(name,f'{i:02}')+'<h2>'+escape(title)+'</h2><div class="path">'+escape(path)+'</div>'+picture(i,'Advanced game screen • '+path)+'<div class="body">'
        if i in notes:
            html+='<p class="note">'+escape(notes[i])+'</p>'
        for label,text in items:
            html+='<article><h3>'+escape(label)+'</h3><p>'+escape(text)+'</p></article>'
        html+='</div>'+footer(i)+'</section>'
    return html+(template/'practice.html').read_text().replace('@@VERSION@@',version)+'</main></body></html>'


def print_book():
    html_path.write_text(render())
    with sync_playwright() as w:
        b=w.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
        p=b.new_page(viewport={'width':390,'height':850})
        p.set_default_timeout(20000)
        p.set_content(html_path.read_text())
        p.evaluate('document.fonts.ready')
        assert p.evaluate('Array.from(document.images).every(i=>i.naturalWidth>0)')
        assert p.evaluate('document.body.scrollWidth===innerWidth')
        assert p.evaluate("Array.from(document.links).every(a=>!a.hash||document.querySelector(a.hash))")
        p.locator('#search').fill('Autopilot')
        assert p.locator('#answers a[href="#s91"]').count()==1
        p.locator('#search').fill('')
        p.locator('#supply').fill('8000')
        p.locator('#demand').fill('10000')
        assert '80%' in p.inner_text('output')
        p.locator('#mr').fill('40000000')
        assert '5,000,000' in p.inner_text('output')
        p.emulate_media(media='print')
        p.set_viewport_size({'width':640,'height':1080})
        p.evaluate('document.fonts.ready')
        check="""()=>Array.from(document.querySelectorAll('section:not(.screen)'))
          .map(s=>[s.id,Math.round(s.querySelector('footer').getBoundingClientRect().top-
              s.querySelector('footer').previousElementSibling.getBoundingClientRect().bottom),
              s.scrollWidth]).filter(x=>x[1]<7||x[2]>640)"""
        for cls in ['dense','tight']:
            for ident,_,_ in p.evaluate(check):
                p.locator('#'+ident).evaluate('(el,c)=>el.classList.add(c)',cls)
        overflow=p.evaluate(check)
        assert not overflow,overflow
        p.pdf(path=str(pdf_path),print_background=True,prefer_css_page_size=True,outline=True,tagged=True)
        b.close()


def compress():
    """Keep the mobile download small while preserving text and destinations."""
    with fitz.open(pdf_path) as pdf:
        seen=set()
        for page in pdf:
            for ref,_,width,*_ in page.get_images():
                if ref in seen or width<800:
                    continue
                seen.add(ref)
                if len(pdf.xref_stream_raw(ref))<=145000:
                    continue
                pix=fitz.Pixmap(pdf,ref)
                if not pix.alpha and pix.n==3:
                    page.replace_image(ref,stream=pix.tobytes('jpeg',jpg_quality=91))
        out=pdf_path.with_suffix('.compact.pdf')
        pdf.save(out,garbage=4,deflate=True,use_objstms=1)
    if out.stat().st_size<pdf_path.stat().st_size:
        os.replace(out,pdf_path)
    else:
        out.unlink()


def verify():
    with fitz.open(pdf_path) as pdf:
        assert len(pdf)==1+len(sheets)+total
        targets={'cover':0}
        targets.update({toc(start):i+1 for i,(start,end) in enumerate(sheets)})
        targets.update({f's{i}':len(sheets)+i for i in range(1,total+1)})
        links=internal=0
        for page in pdf:
            page.get_pixmap(matrix=fitz.Matrix(.5,.5))
            for item in page.get_links():
                links+=1
                if item['kind'] in (fitz.LINK_GOTO,fitz.LINK_NAMED):
                    assert 0<=item['page']<len(pdf),item
                    if item.get('nameddest'):
                        assert targets[item['nameddest']]==item['page'],item
                    internal+=1
                else:
                    assert item.get('uri')==play,item
        assert internal>=4*total and links-internal==1
        print(f'{total} topics, {len(pdf)} pages, {links} links ({internal} internal), {pdf_path.stat().st_size:,} bytes')


if __name__=='__main__':
    print_book()
    compress()
    verify()
