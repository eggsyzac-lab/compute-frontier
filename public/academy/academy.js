'use strict'
const app=document.getElementById('app')
const embedded=window.parent!==window && new URLSearchParams(location.search).has('embed')
const fmt=value=>value.toLocaleString('en-US',{maximumFractionDigits:2})
const digits=n=>String(n).padStart(2,'0')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key='compute-frontier.academy.v1'
const byId=id=>document.getElementById(id)
const link=(id,title)=>`<a href="#${id}">${escape(title)} <span aria-hidden="true">›</span></a>`
const categories=[[1,'Your first customers'],[9,'Revenue and models'],[15,'Facilities and people'],[21,'Sales and growth'],[27,'Products and leadership'],[33,'Goals and recovery'],[36,'Corporate Empire'],[37,'Brand studio'],[44,'Social desk'],[50,'AI university'],[56,'Devices and manufacturing'],[62,'Headquarters and personal life'],[68,'Rack design and diagnosis'],[73,'Executive council'],[79,'Valuation and protection'],[81,'Start with ARIA'],[86,'Understand your company'],[90,'Manage your team'],[94,'Practice and recovery'],[97,'The AI Arms Race'],[101,'Phone and company groups'],[104,'Scale and competition']]
// One current entry point per chapter, kept alongside the archived screenshot path.
const shortcuts = [
  'Infrastructure → Data center', 'New game → Career', 'Business → Commissions', 'Infrastructure → Data center',
  'Business → Commissions', 'Infrastructure → GPU Lab', 'AI lab → Models', 'AI lab → Models',
  'Business → Finance', 'Business → Finance', 'World → Global operations', 'AI lab → Models',
  'AI lab → Models', 'AI lab → Models', 'Infrastructure → Data center',
  'Infrastructure → Construction manager', 'Infrastructure → GPU Lab', 'Headquarters → Staff',
  'Headquarters → Departments', 'AI lab → Discovery', 'Social → Smartphone', 'Social → Marketing team',
  'Infrastructure → Dispatch', 'Business → Enterprise', 'Infrastructure → Regional sites',
  'Business → World markets', 'Business → Products', 'AI lab → Silicon', 'Headquarters → Founder life',
  'Business → Investors', 'Business → Boardroom', 'AI lab → AGI research', 'Academy → Career',
  'World → Global operations', 'Academy → Settings and backups',
  'Academy → Guide → 36',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Social → Social desk',
  'Social → Social desk',
  'Social → Social desk',
  'Social → Social desk',
  'Social → Developer conference',
  'Social → Developer conference',
  'AI lab → University',
  'AI lab → University',
  'AI lab → Models',
  'AI lab → Models',
  'AI lab → Models',
  'AI lab → University → Trials',
  'Business → Devices',
  'Business → Devices',
  'Business → Devices',
  'Business → Manufacturing',
  'Business → Manufacturing',
  'Business → Manufacturing',
  'Headquarters → Executive tower',
  'Headquarters → Executive tower',
  'Headquarters → Executive tower',
  'Headquarters → Personal life',
  'Headquarters → Personal life',
  'Headquarters → Personal life',
  'Infrastructure → Data center',
  'Infrastructure → Data center',
  'Infrastructure → Data center',
  'Infrastructure → Data center',
  'Infrastructure → Data center',
  'Headquarters → Executive council',
  'Headquarters → Executive council',
  'Infrastructure → Frontier projects',
  'Infrastructure → Frontier projects',
  'Infrastructure → Frontier projects',
  'Headquarters → Company history',
  'World → Valuation ranking',
  'Academy → Settings and backups',
  ...chapters.slice(80).map(c=>c[2])
]
const notes=[
  [1,'Open Menu → Academy → Career to see your next objective. The office handles business. Your racks are in the Data center.'],
  [2,'Try Beginner for your first Career. Chapter 83 explains how to change the amount of help you get.'],
  [16,'Data center and Lab both serve your models. Dispatch hardware serves external contracts.'],
  [22,'In new Career companies, the marketing team opens at 1,000 core users.'],
  [24,'New Career companies unlock Enterprise bids at 10,000 core users.'],
  [20,'Advanced Discovery opens at 100,000 core users in a new Career.'],
  [25,'New Career companies unlock international expansion at 1 million and Mega AI city at 100 million.'],
  [28,'Silicon opens at 10 million core users in a new Career.'],
  [27,'New Career companies can enter consumer electronics at 1 million core users and robotics at 20 million.'],
  [32,'Late AGI trials require 500 million core users in a new Career.'],
  [33,'New Career companies also have milestones for total core subscribers.'],
  [34,'An existing company keeps the access it had before the update.']
]
const picture=pic=>'./screens/'+pic+(pic.startsWith('44-')?'.webp':'.png')
const route=n=>(n===2 || n>=81?'':'Menu → ')+shortcuts[n-1]
let read=[],levels=courses.map(()=>0),last=81,storageOK=true
try {
  const data=JSON.parse(localStorage.getItem(key)||'{}')
  read=chapters.map((_,i)=>i+1).filter(n=>data.read?.includes(n))
  levels=courses.map((c,i)=>[0,1,2,3].includes(data.levels?.[i])?data.levels[i]:0)
  if(Number.isInteger(data.last)&&chapters[data.last-1])last=data.last
} catch { storageOK=false }
function persist(){
  try {localStorage.setItem(key,JSON.stringify({read,levels,last}));storageOK=true}
  catch {storageOK=false}
}
function heading(eyebrow,title,copy){
  return `<div class="heading"><small>${escape(eyebrow)}</small><h1>${escape(title)}</h1><p>${escape(copy)}</p></div>`
}
function completion(){
  return `<small class="footnote">${storageOK?'Reading progress and badges are saved in this browser or app, separately from companies.':'Local storage is unavailable. Progress will last for this session only.'}</small>`
}
const normalized=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu,' ').trim()
function matches(text,q){
  const content=normalized(text)
  return normalized(q).split(/ +/).every(w=>content.includes(w))
}
function chapterRow(chapter){
  const [pic,title,path]=chapters[chapter-1]
  return `<a class="chapter-link" href="#${chapter}"><span class="index">${digits(chapter)}</span><span><b>${escape(title)}</b><small>${escape(route(chapter))}</small></span>${read.includes(chapter)?'<i aria-label="Read">✓</i>':'<span aria-hidden="true">›</span>'}</a>`
}
function guide(){
  app.innerHTML=`<section class="hero">
    <div><small>PLAYER’S GUIDE &nbsp; / &nbsp; ${read.length} OF ${chapters.length} READ</small>
      <h1>What should I do first?</h1>
      <p>Let ARIA walk you through your first year. Already running a company? Check your backup before resuming.</p>
      <div class="actions">${link(81,'Start here')}${last===81?link(96,'Keep my company'):link(last,'Resume '+digits(last))}</div>
    </div>
    <a class="cover" href="#81" aria-label="Meet ARIA"><img src="./screens/45-home.png" width="1060" height="570" alt="Your first objective on campus in Advanced 4.5"></a>
  </section>
  <div class="jump">
    <h2>All ${chapters.length} chapters</h2><input type="search" id="search" placeholder="Search chapters, e.g. salary" aria-label="Search chapters">
  </div>
  <div class="shortcuts">${link(97,'New in 4.6')}${link(102,'Rival posts')}${link(1,'Find my racks')}${link(87,'No power?')}${link(89,'Train a model')}${link(8,'Launch my AI')}${link(91,'Delegate work')}${link(96,'Recover saves')}</div>
  <div id="list" class="list"></div>${completion()}`
  const refresh=()=>{
    const q=byId('search').value
    const groups=categories.map(([id,title],i)=>{
      const end=categories[i+1]?.[0]??chapters.length+1
      const rows=chapters.map((c,j)=>j+1>=id&&j+1<end&&matches([j+1,shortcuts[j],...c.slice(1)].flat(3).join(' '),q)?chapterRow(j+1):'').join('')
      return rows ? `<section class="bundle"><h3>${title}</h3>${rows}</section>`:''
    }).join('')
    byId('list').innerHTML=groups||`<article>No matching chapters. Try “GPU”, “users”, “CEO” or “profit”. ${link('wiki','Search the wiki')}</article>`
  }
  refresh()
  byId('search').oninput=refresh
}
function chapter(n){
  const [pic,title,path,parts]=chapters[n-1]
  const message=notes.find(([id])=>n===id)?.[1]
  last=n
  persist()
  app.innerHTML=`<div class="chapter-nav">${link('guide','All chapters')}<span>${digits(n)} / ${chapters.length}</span><button id="mark"></button></div>
    <div class="article">
      <header><h1>${escape(title)}</h1><p class="route">${escape(route(n))}</p></header>
      <div class="screen">
        <button class="preview" aria-label="Enlarge screenshot"><img src="${picture(pic)}" alt="${escape(path)}" width="1060" height="570"><span>＋ Enlarge</span></button>
        <small>${n>=97?'Advanced 4.6':n>=81?'Advanced 4.5':(n>35?'4.4':'4.2')+' example · '+escape(path)} · ${link('updates','4.6 changes')}</small>
        ${message?`<aside><b>Tip</b> ${escape(message)}</aside>`:''}
      </div>
      <div class="copy">${parts.map(([label,copy])=>`<section><h2>${escape(label)}</h2><p>${escape(copy)}</p></section>`).join('')}
      ${related(n)}
      <div class="actions">${n<chapters.length?link(n+1,'Next · '+chapters[n][1]):link('courses','Try the courses')}${n>1?link(n-1,'Previous'):' '}</div>${completion()}</div>
    </div>`
  const mark=byId('mark')
  const show=()=>{
    mark.setAttribute('aria-pressed',String(read.includes(n)))
    mark.textContent=read.includes(n)?'✓ Read':'Mark as read'
  }
  show()
  mark.onclick=()=>{
    read=read.includes(n)?read.filter(id=>id!==n):[...read,n]
    persist()
    show()
  }
  app.querySelector('.preview').onclick=()=>enlarge(pic,path)
}
// Keep the original chapter IDs working for old links, even as the order people
// need changes. Let readers jump to a related action without scanning the index.
const also={
  1:[84,82],2:[83],4:[87,88],7:[89],9:[92],15:[87],19:[90],33:[95],
  35:[96],36:[81],71:[87],73:[90],74:[91],80:[96],
  81:[83,87,94,96],82:[3,6,89,8],83:[90,94],84:[1,15,37],85:[86,'wiki'],
  86:[9,11,18,87],87:[71,72,73],88:[4,15,16],89:[7,8,12,14],
  90:[19,22,31,74],91:[16,92],92:[9,'calculator'],93:[33,78],
  94:['course-8'],95:[33,'updates'],96:[35,80,106],97:[98,99,101,106],98:[97,84],99:[100,102,106],100:[99,102,103],101:[44,48,102],102:[99,101],103:[31,100,105],104:[75,105],105:[104,99],106:[96,94,99]
}
function related(n){
  if(!also[n])return ''
  const name={updates:'Milestones',wiki:'Wiki',calculator:'Calculator','course-8':'Try three decisions'}
  return '<div class="shortcuts" aria-label="Related lessons">'+also[n].map(k=>link(k,name[k]??chapters[k-1][1])).join('')+'</div>'
}
const zoom=byId('zoom')
function enlarge(pic,alt){
  const photo=byId('photo')
  const img=new Image()
  img.src=picture(pic)
  img.alt=alt
  photo.replaceChildren(img)
  zoom.showModal()
  let factor=1
  const set=v=>{
    factor=Math.max(1,Math.min(5,v))
    byId('scale').textContent=factor+'×'
    byId('minus').disabled=factor<=1
    byId('plus').disabled=factor>=5
    img.style.width='calc(min(100vw, (100dvh - 56px) * 1.86) * '+factor+')'
  }
  set(1)
  byId('minus').onclick=()=>set(factor-.5)
  byId('plus').onclick=()=>set(factor+.5)
  byId('fit').onclick=()=>set(1)
  byId('dismiss').onclick=()=>zoom.close()
}
zoom.onclose=()=>byId('photo').replaceChildren()
function wiki(){
  const rows=[...glossary,...academyCatalog]
  const names=[...new Set(rows.map(r=>r[0]))]
  app.innerHTML=heading('02 / REFERENCE','Game wiki','Search equipment, facilities, model sizes, customers, research and terminology. Prices are base game values. Check the current quote before buying.')+`
  <div class="wiki-form"><input id="search" type="search" placeholder="Try B200, PUE or cooling" aria-label="Search wiki">
  <select id="filter" aria-label="Wiki category"><option value="">All categories</option>${names.map(n=>`<option>${n}</option>`).join('')}</select></div>
  <div id="hits" aria-live="polite"></div><div id="entries"></div><button id="more">Show more</button>`
  let limit=20
  function refresh(){
    const cat=byId('filter').value
    const q=byId('search').value
    const hits=rows.filter(([section,title,id,...lines])=>(!cat||section===cat)&&matches([title,section,...lines].join(' '),q))
    byId('hits').textContent=hits.length?fmt(hits.length)+' results. Open an entry to see details.':'No matches. Try another category or a shorter name.'
    byId('entries').innerHTML=hits.slice(0,limit).map(([section,title,id,...lines])=>`<details>
      <summary>${escape(title)} <small>${escape(section)}</small></summary>
      <p>${lines.map(escape).join(' · ')}</p>${link(id,chapters[id-1][1])}</details>`).join('')
    byId('more').hidden=limit>=hits.length
  }
  byId('filter').onchange=byId('search').oninput=()=>{limit=20;refresh()}
  byId('more').onclick=()=>{limit+=32;refresh()}
  refresh()
}

const badges=[
  'M3 5h18v11H3z M8 20h8M12 16v4M7 9h5M7 12h8',
  'M4 3h16v8H4zM4 13h16v8H4zM8 7h1M8 17h1M13 7h3M13 17h3',
  'M2 7h20v13H2zM8 7V4h8v3M2 11l10 3 10-3M12 12v4',
  'M12 3v4M5 10V7h14v3M5 4h-2v2h2zM3 11h4v4H3zM17 11h4v4h-4zM5 15v3h14v-3M10 3h4v3h-4zM12 18v3',
  'M3 10v5h6l10 4V5L9 10zM7 15l2 5h3l-2-5M21 9v5',
  'M2 8 12 3l10 5zM4 11v7M9 11v7M15 11v7M20 11v7M2 21h20',
  'M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
  'M3 5h18v12H3zM8 21h8M12 17v4M7 11l3 3 7-7'
]
function badge(i,earned){
  return `<svg class="badge ${earned?'earned':''}" viewBox="0 0 60 66" width="62" height="68" aria-hidden="true">
    <path stroke="currentColor" fill="none" stroke-width="2" d="M30 2 57 17v32L30 64 3 49V17Z"/>
    <path fill="currentColor" opacity=".16" d="M30 7 53 20v26L30 59 7 46V20Z"/>
    <path d="${badges[i]}" transform="translate(12 15) scale(1.5)" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`
}
function curriculum(){
  const count=levels.filter(l=>l===3).length
  app.innerHTML=heading('01 / PRACTICE','Build your skills','Practice real business decisions in eight short courses. You can retry any question without risking company cash.')+`
  <div class="summary"><b>${count===courses.length?'Frontier Academy graduate':'Your badges'}</b> <progress max="${courses.length}" value="${count}"></progress> ${count} / ${courses.length}</div>
  <div class="courses">${courses.map(([name,task,award],i)=>`
  <a href="#course-${i+1}" class="course">${badge(i,levels[i]===3)}<div><small>${levels[i]===3?'✓ '+award:digits(i+1)+' / '+(levels[i]||0)+' of 3 solved'}</small>
  <h3>${name}</h3><p>${task}</p></div><span aria-hidden="true">›</span></a>`).join('')}</div>${completion()}`
}
function practice(i,index=levels[i]||0){
  const [name,task,award,chaptersToRead,questions]=courses[i]
  const earned=levels[i]===3
  app.innerHTML=`<div class="chapter-nav">${link('courses','All courses')}<span>Course ${i+1} of ${courses.length}</span></div>
    <div class="practice">
      <div><div class="achievement">${badge(i,earned)}<div><small>${earned?'✓ Earned':'Badge'} · ${award}</small><h1>${name}</h1></div></div>
        <h3>Read the lessons</h3>${chaptersToRead.map(chapterRow).join('')}
      </div>
      <article id="work"></article>
    </div>${completion()}`
  const work=byId('work')
  if(index===3){
    work.innerHTML=`<small>COURSE COMPLETE</small><h2>You earned the ${award} badge</h2>
      <p>All three decisions solved. You’ve earned ${levels.filter(l=>l===3).length} of ${courses.length} badges.</p>
      <div class="actions">${link('courses','View badges')}<button id="again">Practice again</button></div>`
    byId('again').onclick=()=>practice(i,0)
    return
  }
  const [question,answers,right,explanation]=questions[index]
  const numeric=typeof answers==='string'
  work.innerHTML=`<small>CHALLENGE ${index+1} / 3</small>
    <h2>${escape(question)}</h2>
    <form id="quiz">${numeric?`<label>Your answer · ${answers}
      <input type="number" inputmode="numeric" name="answer" min="0" step="1" required></label>`:
      answers.map((answer,j)=>`<label class="answer"><input name="answer" type="radio" value="${j}" required>${escape(answer)}</label>`).join('')}
      <button class="primary">Check answer</button></form><p id="verdict" role="status"></p><div id="choice"></div>`
  byId('quiz').onsubmit=e=>{
    e.preventDefault()
    const form=e.currentTarget
    const ok=Number(new FormData(form).get('answer'))===right
    byId('verdict').textContent=(ok?'Correct. ':'Try again. ')+explanation
    if(ok){
      levels[i]=Math.max(index+1,levels[i]||0)
      persist()
      form.hidden=true
      byId('choice').innerHTML=`<button class="primary">${index===2?'See badge':'Next challenge'} ›</button>`
      byId('choice').firstElementChild.onclick=()=>{
        practice(i,index+1)
        byId('work').scrollIntoView({block:'nearest'})
      }
    }
    byId('verdict').scrollIntoView({block:'nearest'})
  }
}
function updates(){
  app.innerHTML=heading('ADVANCED 4.6','The AI Arms Race','Follow a rival launch, compare models and decide how to respond.')+`
    <div class="list">
      <article><h2>Find the right screen</h2><p>Search the full directory, pin your favorite screens and keep a protected copy when you upgrade.</p><div class="actions">${link(97,'What changed')}${link(98,'Shortcuts')}${link(106,'Keep my company')}</div></article>
      <article><h2>Another lab just launched</h2><p>Read simulated announcements on the phone, challenge a lab in a blind poll or fund your own release.</p><div class="actions">${link(99,'Compare models')}${link(100,'Respond')}${link(101,'Phone')}${link(102,'Lab wire')}</div></article>
      <article><h2>Spend a trillion wisely</h2><p>Run a subsidiary, invest in a global satellite network or secure an exclusive deployment.</p><div class="actions">${link(103,'Acquisitions')}${link(104,'Projects')}${link(105,'Awards and deals')}</div></article>
      <article><h2>I’m new here</h2>
        <p>Start a Beginner company, find your server room and train a model. You can try decisions in the Academy before spending company cash.</p>
        <div class="actions">${link(81,'Start here')}${link(82,'My first year')}${link('course-8','Practice')}</div></article>
      <article><h2>I’m keeping my company</h2>
        <p>Export a backup file before installing the Android update. Keep the game installed. Check your company while the clock is paused. You choose when to change your management settings.</p>
        <div class="actions">${link(96,'Upgrade safely')}${link(83,'Compare options')}</div></article>
      <article><h2>My servers stopped working</h2>
        <p>Pause first. Check whether your campus is in a temporary blackout. A disconnected line or a worn rack needs a different fix. Review ARIA’s diagnosis before replacing equipment.</p>
        <div class="actions">${link(87,'Fix a problem')}${link(88,'Add a rack')}${link(86,'Health')}</div></article>
      <article><h2>I’d like to delegate</h2>
        <p>Ask for advice, approve one task or give your team room to work. Preview the cost and check what remains for bills.</p>
        <div class="actions">${link(90,'Executives')}${link(91,'Autopilot')}${link(93,'Reports')}</div></article>
      <article><h2>Give your company an identity</h2>
        <p>Create a logo or use an image on your phone. Carry it into the public site, chatbot, executive tower and launch events. Follow customer reactions and decide which creators to sponsor.</p>
        <div class="actions">${link(37,'Brand studio')}${link(44,'Social desk')}${link(62,'Tour the tower')}</div></article>
      <article><h2>Know what you own</h2>
        <p>Recognize a rack family by its chassis. A grid outage can leave connected panels dark. Check the countdown and backup supply before changing the layout.</p>
        <div class="actions">${link(68,'Identify racks')}${link(71,'Fix power')}${link(74,'Delegate decisions')}</div></article>
      <article><h2>Build beyond a billion users</h2>
        <p>Fund university trials, manufacture GPUs and software, or choose between renting a frontier project and keeping its capacity.</p>
        <div class="actions">${link(50,'Start a university')}${link(59,'Open the factory')}${link(75,'Frontier projects')}</div></article>
      <article><h2>Find your way around</h2>
        <p>Open Menu to find departments by purpose. Start with Headquarters for the company, Infrastructure for physical facilities and AI laboratory for models. Business, Marketing, Finance, Research and Global handle expansion. Return here through Academy.</p>
        <p>Open Settings → Play style to choose Beginner, Standard or Expert. Check executive and construction permissions after changing levels. Use Menu → Ask ARIA for advice on your company. Read aloud uses an installed English voice where available.</p>
        <p>Choose Headquarters → CEO walk to tour your operations. Open Infrastructure → Data center to enter the server hall.</p>
        <div class="actions">${link(1,'See the campus')}${link(33,'Career objectives')}</div></article>
      <article><h2>New Career milestones</h2>
        <p>Menu → Milestones tracks the highest total of Free, Pro and Ultra users. Unlocks survive churn. App customers and social followers count separately. Additional skill, cost and project requirements still apply. Existing companies keep their earlier access. Sandbox and Challenge keep their own rules.</p>
        <div class="gates">${milestones.map(([threshold,label,id])=>`<a href="#${id}"><b>${threshold}</b><span>${label} ›</span></a>`).join('')}</div></article>
      <article><h2>Launch consumer devices</h2>
        <p>Open Menu → Business → Devices to design a phone, laptop, smart speaker or AI glasses. Pick a name, AI model, selling price and order size. Pay up front and wait for stock. Sales add cash separately from monthly recurring revenue.</p>
        <p>Cloud devices add inference load for 360 days. On-device models require INT4 and a 7B or 70B model. Compare output to demand before restocking or changing prices.</p>
        <div class="actions">${link(14,'Learn about INT4')}${link('calculator','Check capacity')}</div></article>
      <article><h2>Lead the valuation table</h2>
        <p>Open Menu → World → Valuation ranking to compare your company with the other labs and work toward a $100 trillion valuation. A high valuation can still coincide with cash shortages. Keep checking Finance.</p>
        <h3>Your existing company</h3>
        <p>Export a file backup before any update. On Android, update Advanced in place. Keep the installed game and its storage. Browser and Android companies remain separate.</p>
        <div class="actions">${link(35,'Protect my save')}${link(34,'18M users')}</div></article>
    </div>`
}
function exit(){
  if(window.parent!==window)window.parent.postMessage('cf.closeAcademy',location.origin)
}
if(embedded){
  document.documentElement.classList.add('embedded')
  byId('exit').textContent='Close ×'
  byId('exit').setAttribute('aria-label','Close Academy')
  byId('exit').onclick=e=>{e.preventDefault();exit()}
  byId('play').hidden=true
}
function openRoute(){
  if(zoom.open)zoom.close()
  const page=location.hash.slice(1)
  const course=/^course-([1-9]\d*)$/.exec(page)
  let tab=page
  if(course&&courses[Number(course[1])-1]){tab='courses';practice(Number(course[1])-1)}
  else if(page==='courses')curriculum()
  else if(page==='wiki')wiki()
  else if(page==='updates')updates()
  else if(page==='calculator')calculator()
  else {
    tab='guide'
    if(/^\d+$/.test(page)&&chapters[Number(page)-1])chapter(Number(page))
    else guide()
  }
  document.querySelectorAll('nav a').forEach(a=>{
    if(a.hash==='#'+tab)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  })
  document.title=(app.querySelector('h1')?.textContent||'Player’s guide')+' · Frontier Academy'
  window.scrollTo(0,0)
  app.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]')
  if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey)return
  if(embedded||a.hash===location.hash){
    // Avoid retaining a stack of iframe history after returning to the company.
    e.preventDefault()
    if(a.hash!==location.hash)history.replaceState(null,'',a.hash)
    openRoute()
  }
})
window.addEventListener('keydown',e=>{
  if(embedded&&!zoom.open&&e.key==='Escape'){e.preventDefault();exit()}
})
window.addEventListener('hashchange',openRoute)
openRoute()
