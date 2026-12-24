import {noticeLink} from '../lead/links'
import {Previous} from '../lead/Trail'
import {lazy, useMemo, useState} from 'react'
import {Activity,ArrowRight,BookOpen,Check,ChevronRight,Compass,HardHat,Inbox,Settings,Users,X} from 'lucide-react'
import type {GameState,Stats,Action} from '../sim/types'
import {money,dateLabel} from '../ui/shared'
import {allowedRelaxed,chooseLevel,explanation,levelName,levels,monthly,optIn,type Level} from './state'
import {debut,lessons,lessonDone,nextGoal,reviewDay,routes,startTutorial,type Route45} from './year'
import {health} from './health'
import {peak} from '../progression'
import AriaFace from '../aria/AriaFace'
import './guide.css'

const Executives=lazy(()=>import('./ExecutivesPanel'))
const Engineer=lazy(()=>import('./EngineerPanel'))
const Quick=lazy(()=>import('./Quick'))
type Props={
  s:GameState,m:Stats,go:(dest:string,detail?:string)=>void,close:()=>void,guide:(topic:string)=>void,
  apply:(actions:Action[])=>void,update:(change:(draft:GameState)=>void)=>void,
  practice:boolean,togglePractice:()=>void,page:Route45,site?:number
}
const groups={
  office45:[['health','Company health','Check all six departments'],['executives','Executives','Give your team a budget'],['team','Staff','Hire or reward people'],['brand','Brand studio','Design your company'],['company','Office','Founder and workplace'],['tower','Executive tower','Visit a department'],['operations','Departments','Manage policies'],['tour','CEO walk','Walk the campus']],
  ai45:[['quick','Quick create','Name a model and pick a budget'],['models','Models','Train, compare or launch'],['lab','GPU Lab','Install a training rig'],['playground','Playground','Test your work'],['global','Capacity','Balance training and customers'],['discovery','Discovery','Research new technology'],['institute','University','Fund advanced science'],['frontier','AGI research','Long-term experiments']],
  business45:[['finance','Finance','Prices and monthly profit'],['commissions','Commissions','Earn your first payment'],['social','Social','Post a launch update'],['network','Social desk','Read feedback across platforms'],['marketing','Marketing','Plan a campaign'],['enterprise','Enterprise','Bid for larger deals'],['products','Products','Build apps and robots'],['factory','Manufacturing','Make your own GPU']],
  world45:[['race','AI rivals','Compare launches, market share and competitors'],['awards','Industry awards','Annual results and fair competition'],['global','Global operations','Energy, capacity and sites'],['fleet','Regional sites','Compare new locations'],['world','World map','Open offices abroad'],['economy','Markets','Compare prices and loans'],['rank','Rankings','Meet the competition'],['projects','Frontier projects','Build at global scale'],['news','Industry news','Follow events'],['infra','Dispatch','Take on outside workloads']],
} as const
const tabs=[
  ['coach',Compass],['health',Activity],['engineer',HardHat],['quick',ArrowRight],['executives',Users],['inbox',Inbox],['assistance',Settings]
] as const
function PlayStyle({s,update,go,practice,togglePractice}:Props){
  const [level,pick]=useState<Level|null>(null)
  const g=s.guidance
  return <div className="guide45-copy">
    <div className="guide45-sub"><div><h2>{g?levelName[g.level]:'Your existing setup'}</h2><p>Choose a preset to change guidance, executive authority and construction. Existing budgets, departments, unlocks and equipment stay in place.</p></div></div>
    <div className="guide45-tabs">{levels.map(l=><button key={l} aria-pressed={(level??g?.level)===l} onClick={()=>pick(l)}>{levelName[l]}</button>)}</div>
    {level&&<section className="guide45-callout"><b>{levelName[level]}</b><p>{explanation[level]} Land, new campuses and loans require your approval. Your other department and council policies remain active.</p>
      <button className="guide45-main" onClick={()=>{update(d=>chooseLevel(d,level));pick(null)}}>Apply {levelName[level]}</button> <button onClick={()=>pick(null)}>Cancel</button></section>}
    <h3>Adjust just one thing</h3>
    {([
      ['compact','Compact campus','Five main areas with the full directory under Menu.'],
      ['tutorial','First year','Follow twelve check-ins and your first service launch.'],
      ['plain','Plain English','Simpler explanations from ARIA and clearer campus labels.'],
      ['relaxed','Relaxed','If cash falls below zero at day’s end, a grant restores $2,500. Grants stay in the record.']
    ] as const).map(([key,title,copy])=>key==='relaxed'&&!allowedRelaxed(s)?null:
    <button key={key} className="guide45-line" aria-pressed={!!g?.[key]} onClick={()=>update(d=>{
      const opts=optIn(d)
      if(key==='tutorial'&&!opts.tutorial)startTutorial(d)
      else opts[key]=!opts[key]
    })}><span><b>{title}</b><small>{copy}</small></span><strong>{g?.[key]?'On':'Off'}</strong></button>)}
    {!allowedRelaxed(s)&&<p>Relaxed is available in Career and Endless. Sandbox and Challenges keep their own cash rules.</p>}
    {g?.support?<p>Grants received · {money(g.support)}</p>:null}
    <div className="guide45-callout"><h3>Practice copy</h3>
      <p>{practice?'Only the temporary copy is changing. Return to discard your experiments.':'Save your company paused, then try anything on a temporary copy. Leaving or reloading discards the copy. Device preferences are shared.'}</p>
      <button className="guide45-main" onClick={togglePractice}>{practice?'Discard practice':'Start practice'}</button>
    </div>
    <button onClick={()=>go('settings')}>Settings and backups</button>
  </div>
}
function Year({s,m,update,go,apply,guide}:Props){
  const goal=nextGoal(s,m),age=reviewDay(s),active=s.guidance?.tutorial
  const yearly=!!s.liveId&&age>=365
  const count=lessons.filter((_,i)=>lessonDone(s,m,i)).length
  return <div className="guide45-copy">
    <small>{active?'DAY '+Math.min(365,age+1)+' OF 365':'OPTIONAL COACHING'} · {count}/12 CHECK-INS</small>
    <h2>{goal.heading}</h2>
    <p>{goal.detail}</p>
    <div className="guide45-tabs"><button className="guide45-main" onClick={()=>goal.dest==='debut'?apply(debut(s)):go(goal.dest)}>{goal.label}<ArrowRight/></button>
      {goal.dest==='debut'&&<button onClick={()=>go('models')}>Customize launch</button>}
      <button onClick={()=>guide(goal.chapter)}>Show me how</button>
      <button onClick={()=>update(d=>{if(active)optIn(d).tutorial=false;else startTutorial(d)})}>{active?yearly?'Finish year':'Skip tutorial':'Start coaching'}</button>
    </div>
    <p>{yearly?'You reached your first anniversary. Review any lesson or keep playing.':'The first four steps follow your business. Later check-ins open every 30 days. Visit a suggested screen when it is due. No purchase is required.'}</p>
    {lessons.map(([name,dest,detail],i)=><button key={name} className="guide45-line" onClick={()=>go(dest)}>
      <strong>{lessonDone(s,m,i)?<Check/>:i+1}</strong><span><b>{name}{i>3?' · Day '+(1+(i-3)*30):''}</b><small>{detail}</small></span><ChevronRight/>
    </button>)}
    <button onClick={()=>go('milestones')}>Next unlocks · {peak(s).toLocaleString('en-US')} peak users</button>
  </div>
}
function Digest({s,m,go,update}:Props){
  const {areas}=useMemo(()=>health(s,m),[s,m])
  const urgent=areas.filter(a=>a.urgency==='critical')
  const tabs=['Critical','Recommended','Info','Reports']
  const [tab,select]=useState(urgent.length?0:s.guidance?.reports.length?3:1)
  const recommendations=areas.filter(a=>a.urgency==='recommended')
  const items=tab===0?urgent:recommendations
  const reports=s.guidance?.reports??[]
  const current=monthly(s,m),last=reports[0]
  const change=last?current.cash-last.cash:0
  return <section className="guide45-copy">
    <button className="guide45-line" onClick={()=>go('social','rivals')}><span><b>Launch radar</b><small>See rival releases and compare models</small></span><ChevronRight/></button>
    <div className="guide45-tabs">{tabs.map((label,i)=><button key={label} aria-pressed={tab===i} onClick={()=>select(i)}>{label}{i===0?' · '+urgent.length:''}</button>)}</div>
    {tab<2?<>{!items.length&&<p>{tab===0?'No active department emergencies.':'No outstanding department recommendations.'}</p>}
      {items.map(a=><button key={a.title} className="guide45-line" onClick={()=>go(a.dest)}><span><b>{a.title} · {a.action}</b><small>{a.why}</small></span><ChevronRight/></button>)}
      {tab===0&&s.discovery?.crisis&&<button onClick={()=>go('events')}>Review incident</button>}
      {tab===1&&<><button onClick={()=>go('coach')}>Next step</button> <button onClick={()=>go('executives')}>Executive proposals</button></>}
    </>:tab===2?<>{s.news.map(n=>{const link=noticeLink(n.title);return <p className="guide45-item" key={n.id}><b>Day {n.day} · {n.kind==='bad'?'Warning':n.kind==='good'?'Progress':'News'}</b><br/>{n.title}{link&&<button onClick={()=>go(link[1],link[2])}>{link[0]}</button>}</p>})}</>:
      <><h2>{money(current.cash)} in cash</h2>
        <p>{last?'Since day '+last.day+' · '+(change>0?'+':'')+money(change)+' cash · '+(current.users-last.users).toLocaleString('en-US')+' net users. ':''}
          At today’s rate, cash in 30 days would be {money(current.cash+m.net)} before purchases, grants and market changes.</p>
        <p>Every 30 days we keep a snapshot of your monthly rates and team. The latest twelve are kept here.</p>
        {!s.guidance?<button onClick={()=>update(d=>{optIn(d)})}>Start monthly reports</button>:null}
        {[current,...reports].map((r,i)=><div className="guide45-item" key={i}>
          <b>{i?dateLabel(r.day):'Today'} · {money(r.cash)}</b>
          <p>Monthly revenue {money(r.revenue)} · Profit {money(r.net)} · {r.users.toLocaleString('en-US')} users · {r.uptime.toFixed(1)}% uptime</p>
          <small>{r.team} staff · {r.models} models · {money(r.support)} total grants</small>
        </div>)}
        <button onClick={()=>go('campaign')}>Full statements</button></>}
  </section>
}
export default function Guide(props:Props){
  const {s,m,go,guide,close,page,site,apply,update}=props
  const [name,chapter]=routes[page]
  const group=Object.hasOwn(groups,page)?groups[page as keyof typeof groups]:null
  return <section className="guide45" role="dialog" aria-modal="true" aria-label={name}>
    <header><Previous/><button onClick={close} aria-label="Close assistant panel"><X/></button><h1>{name}</h1><b>{money(s.cash)}</b><button onClick={()=>guide(chapter)} aria-label="Read chapter"><BookOpen/> Guide</button></header>
    <div className="guide45-body">
      <nav><button onClick={()=>go('aria')}><AriaFace/> Ask ARIA</button>
        {tabs.map(([key,Icon])=><button key={key} aria-pressed={page===key} onClick={()=>go(key)}><Icon/>{routes[key][0]}</button>)}
        <button onClick={()=>go('menu')}>Full menu <ChevronRight/></button></nav>
      <div className="guide45-scroll" key={page}>
        {group?<div className="guide45-copy guide45-group">{group.map(([dest,title,detail])=>
          <button key={dest} className="guide45-line" onClick={()=>go(dest)}><span><b>{title}</b><small>{detail}</small></span><ChevronRight/></button>)}
          <button className="guide45-main" onClick={()=>go('menu')}>See all departments <ArrowRight/></button></div>
        :page==='assistance'?<PlayStyle {...props}/>:page==='coach'?<Year {...props}/>:page==='inbox'?<Digest {...props}/>:
         page==='executives'?<Executives {...{s,m,update,go}}/>:page==='engineer'?<Engineer {...{s,m,go,apply}} initialSite={site}/>:<Quick {...{s,m,go,apply}}/>}
      </div>
    </div>
  </section>
}
