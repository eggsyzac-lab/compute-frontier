'use strict'
const app=document.getElementById('app')
const embedded=window.parent!==window && new URLSearchParams(location.search).has('embed')
const fmt=value=>value.toLocaleString('en-US',{maximumFractionDigits:2})
const digits=n=>String(n).padStart(2,'0')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key='compute-frontier.academy.v1'
const byId=id=>document.getElementById(id)
const link=(id,title)=>`<a href="#${id}">${escape(title)} <span aria-hidden="true">›</span></a>`
const categories=[[1,'Your first customers'],[9,'Revenue and models'],[15,'Facilities and people'],[21,'Sales and growth'],[27,'Products and leadership'],[33,'Goals and recovery'],[36,'Corporate Empire'],[37,'Brand studio'],[44,'Social desk'],[50,'AI university'],[56,'Devices and manufacturing'],[62,'Headquarters and personal life'],[68,'Rack design and diagnosis'],[73,'Executive council'],[79,'Valuation and protection']]
// One current entry point per chapter, kept alongside the archived screenshot path.
const shortcuts = [
  'Infrastructure → Data center', 'New game → Career', 'Business → Commissions', 'Infrastructure → Data center',
  'Business → Commissions', 'Infrastructure → GPU Lab', 'AI laboratory → Models', 'AI laboratory → Models',
  'Finance → Finance', 'Finance → Finance', 'AI laboratory → Compute allocation', 'AI laboratory → Models',
  'AI laboratory → Models', 'AI laboratory → Models', 'Infrastructure → Data center',
  'Infrastructure → Construction manager', 'Infrastructure → GPU Lab', 'Headquarters → Staff',
  'Headquarters → Departments', 'Research → Discovery', 'Marketing → Social', 'Marketing → Marketing team',
  'Infrastructure → Dispatch', 'Business → Enterprise', 'Infrastructure → Regional sites',
  'Finance → World markets', 'Business → Products', 'Research → Silicon', 'Headquarters → Founder life',
  'Finance → Investors', 'Finance → Boardroom', 'Research → AGI research', 'Academy → Career',
  'Global → Global operations', 'Academy → Settings and backups',
  'Academy → What’s new in 4.4',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Headquarters → Brand studio',
  'Marketing → Social desk',
  'Marketing → Social desk',
  'Marketing → Social desk',
  'Marketing → Social desk',
  'Marketing → Developer conference',
  'Marketing → Developer conference',
  'AI laboratory → University',
  'AI laboratory → University',
  'AI laboratory → Models',
  'AI laboratory → Models',
  'AI laboratory → Models',
  'AI laboratory → University → Trials',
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
  'Global → Valuation ranking',
  'Academy → Settings and backups'
]
const notes=[
  [1,'Open Menu → Academy → Career to see your next objective. The office handles business. Your racks are in the Data center.'],
  [2,'Coaching controls the help you see. Use Guided for a first company. Change it in Menu whenever you like.'],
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
let read=[],levels=[],last=1,storageOK=true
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
  return `<a class="chapter-link" href="#${chapter}"><span class="index">${digits(chapter)}</span><span><b>${escape(title)}</b><small>${escape(path)}</small></span>${read.includes(chapter)?'<i aria-label="Read">✓</i>':'<span aria-hidden="true">›</span>'}</a>`
}
function guide(){
  app.innerHTML=`<section class="hero">
    <div><small>PLAYER’S GUIDE &nbsp; / &nbsp; ${read.length} OF 80 READ</small>
      <h1>Run your first AI lab</h1>
      <p>Find the server hall, get your first customer and turn a model into a business.</p>
      <div class="actions">${link(last,last===1?'Start the guide':'Resume chapter '+digits(last))}${link('updates','4.4 changes')}</div>
    </div>
    <a class="cover" href="#1" aria-label="Find the data center"><img src="./screens/home.png" width="1060" height="570" alt="Campus showing the orange Data center sign"></a>
  </section>
  <div class="jump">
    <h2>All 80 chapters</h2><input type="search" id="search" placeholder="Search chapters, e.g. salary" aria-label="Search chapters">
  </div>
  <div class="shortcuts">${link(6,'Install a GPU')}${link(8,'Launch my AI')}${link(11,'Improve uptime')}${link(36,'New in 4.4')}${link(71,'No power?')}${link(80,'Recover saves')}</div>
  <div id="list" class="list"></div>${completion()}`
  const refresh=()=>{
    const q=byId('search').value
    const groups=categories.map(([id,title],i)=>{
      const end=categories[i+1]?.[0]??81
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
  app.innerHTML=`<div class="chapter-nav">${link('guide','All chapters')}<span>${digits(n)} / 80</span><button id="mark"></button></div>
    <div class="article">
      <header><h1>${escape(title)}</h1><p class="route">${n===2?'':'Menu → '}${shortcuts[n-1]}</p></header>
      <div class="screen">
        <button class="preview" aria-label="Enlarge screenshot"><img src="./screens/${pic}.${pic.startsWith('44-')?'webp':'png'}" alt="${escape(path)}" width="1060" height="570"><span>＋ Enlarge</span></button>
        <small>${n>35?'4.4':'4.2 example'} · ${escape(path)} · ${link('updates','See 4.4 changes')}</small>
        ${message?`<aside><b>Since 4.3</b> ${escape(message)}</aside>`:''}
      </div>
      <div class="copy">${parts.map(([label,copy])=>`<section><h2>${escape(label)}</h2><p>${escape(copy)}</p></section>`).join('')}
      <div class="actions">${n<80?link(n+1,'Next · '+chapters[n][1]):link('courses','Try the courses')}${n>1?link(n-1,'Previous'):' '}</div>${completion()}</div>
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
const zoom=byId('zoom')
function enlarge(pic,alt){
  const photo=byId('photo')
  const img=new Image()
  img.src='./screens/'+pic+'.png'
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
  'M5 5h14v14H5zM9 9h6v6H9zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3'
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
  app.innerHTML=heading('01 / PRACTICE','Build your skills','Practice real business decisions in seven short courses. You can retry any question without risking company cash.')+`
  <div class="summary"><b>${count===7?'Frontier Academy graduate':'Your badges'}</b> <progress max="7" value="${count}"></progress> ${count} / 7</div>
  <div class="courses">${courses.map(([name,task,award],i)=>`
  <a href="#course-${i+1}" class="course">${badge(i,levels[i]===3)}<div><small>${levels[i]===3?'✓ '+award:digits(i+1)+' / '+(levels[i]||0)+' of 3 solved'}</small>
  <h3>${name}</h3><p>${task}</p></div><span aria-hidden="true">›</span></a>`).join('')}</div>${completion()}`
}
function practice(i,index=levels[i]||0){
  const [name,task,award,chaptersToRead,questions]=courses[i]
  const earned=levels[i]===3
  app.innerHTML=`<div class="chapter-nav">${link('courses','All courses')}<span>Course ${i+1} of 7</span></div>
    <div class="practice">
      <div><div class="achievement">${badge(i,earned)}<div><small>${earned?'✓ Earned':'Badge'} · ${award}</small><h1>${name}</h1></div></div>
        <h3>Read the lessons</h3>${chaptersToRead.map(chapterRow).join('')}
      </div>
      <article id="work"></article>
    </div>${completion()}`
  const work=byId('work')
  if(index===3){
    work.innerHTML=`<small>COURSE COMPLETE</small><h2>You earned the ${award} badge</h2>
      <p>All three decisions solved. You’ve earned ${levels.filter(l=>l===3).length} of seven badges.</p>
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
  app.innerHTML=heading('ADVANCED 4.4','Corporate Empire','Keep your company and learn what changed. Chapters 1–35 cover the fundamentals. Chapters 36–80 walk through the new tools.')+`
    <div class="list">
      <article><h2>Returning to your company?</h2>
        <p>Export a backup file in Settings before updating Android. Keep the old app installed. Check your balance, model and audience before resuming. The title screen’s Load game menu holds recovery points.</p>
        <div class="actions">${link(36,'Start here')}${link(80,'Protect my company')}</div></article>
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
        <p>Choose Guided for help with a new Career, Experienced for lighter help or Expert for independent play. Change Coaching in Menu at any time. Use Menu → Ask ARIA for advice on your company. Read aloud uses an installed English voice where available.</p>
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
        <p>Open Menu → Global → Valuation ranking to compare your company with the other labs and work toward a $100 trillion valuation. A high valuation can still coincide with cash shortages. Keep checking Finance.</p>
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
  const course=/^course-([1-7])$/.exec(page)
  let tab=page
  if(course){tab='courses';practice(Number(course[1])-1)}
  else if(page==='courses')curriculum()
  else if(page==='wiki')wiki()
  else if(page==='updates')updates()
  else if(page==='calculator')calculator()
  else {
    tab='guide'
    if(/^\d{1,2}$/.test(page)&&chapters[Number(page)-1])chapter(Number(page))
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
