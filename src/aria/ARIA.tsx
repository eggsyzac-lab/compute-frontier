import {Previous} from '../lead/Trail'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, ArrowRight, BookOpen, ChevronDown, ChevronRight, CircleHelp, Send, Square, Volume2, X,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { health, type Urgency } from '../guided/health'
import { answer, glossary, matchQuestion, topics, type Topic } from './advice'
import AriaFace from './AriaFace'
import { readAloud } from './voice'
import './aria.css'

type Props = {
  s:GameState; m:Stats; close:()=>void; go:(dest:string)=>void; guide:(topic:string)=>void; initialHealth?:boolean
}
export const groups: {name:string,keys:Topic[]}[]=[
  {name:'Start here',keys:['today','coach','engineer','quick','executives','inbox']},
  {name:'Data centers',keys:['facilities','outage','heat','buy','site','manager','dispatch','tour']},
  {name:'AI models',keys:['training','points','capacity','research','trials','production']},
  {name:'Company',keys:['money','team','salary','identity','stage','rank','funding','investment']},
  {name:'Sales & marketing',keys:['growth','jobs','contracts','media','devices']},
  {name:'Help & saves',keys:['assistance','relaxed','practice','recovery','help']},
]
const format = new Intl.NumberFormat('en-US',{ notation:'compact', maximumFractionDigits:1 })
const compact = (n:number) => format.format(n)
const priority: Record<Urgency,string> = {critical:'Critical',recommended:'Recommended',info:'Information'}

// Only explain technical vocabulary present in this answer. Company, model and employee
// names are never rewritten. The full definitions stay available in the glossary.
const hints: [RegExp, string][]=[
  [/\bCU\b/,'CU measures processing power.'],
  [/\bt\/s\b/,'Tokens per second measure how fast your model answers.'],
  [/\bMRR\b/,'MRR is monthly revenue before expenses.'],
  [/\bMoE\b/,'MoE uses part of a large model for each answer.'],
  [/\b\d+(\.\d+)?T\b/,'T means trillion model parameters.'],
  [/\b\d+B\b/,'B means billion model parameters.'],
  [/\bRLHF\b/,'RLHF uses human feedback to improve safety.'],
  [/\bElo\b/,'Elo is a score for comparing models.'],
  [/\bCUDA\b/,'CUDA engineers help models answer faster.'],
  [/\bAPI\b/,'An API lets other apps use your model.'],
  [/\bIPO\b/,'An IPO sells shares to the public.'],
  [/\bInference\b/i,'Inference is answering requests with a trained model.'],
  [/\bGPU(s)?\b/,'GPUs are processors that run your AI.'],
]
export const plainHint=(message:string)=>hints.filter(([rule])=>rule.test(message)).slice(0,2).map(([,text])=>text).join(' ')

function Checkup({report, go, guide}:{report:ReturnType<typeof health>,go:Props['go'],guide:Props['guide']}){
  const {areas,score}=report
  const active=areas.filter(a=>a.active).length
  const attention=areas.filter(a=>a.urgency!=='info').length
  return <section className="af-health" aria-label="Company health">
    <div className="af-score">
      <span style={{background:'conic-gradient(var(--af-hi) '+score+'%, #435660 0)'}}><b>{score}%</b></span>
      <div><h2>Company health</h2>
        <p>{attention ? 'I’d start with '+areas[0].title.toLowerCase()+'.' : 'No urgent issues in these areas.'} {active} of 6 rated.</p>
      </div>
      <button className="af-guide" onClick={()=>guide('86')} aria-label="Health guide"><BookOpen/><span>Guide</span></button>
    </div>
    {areas.map(a => <button key={a.title} className="af-area" onClick={()=>go(a.dest)} data-level={a.urgency}>
      <span className="af-area-text">
        <span className="af-area-title">{a.title} <small>{priority[a.urgency]}</small></span>
        <span className="af-area-reason">{a.why}</span>
        <span className="af-area-action">{a.action}<ArrowRight/></span>
      </span>
      <b>{a.active?a.score+'%':'Later'}</b>
    </button>)}
    <p className="af-method">I average the active scores. “Later” means I’m waiting for that department to start. Check the guide for each calculation.</p>
  </section>
}

export default function ARIA({s,m,close,go,guide,initialHealth=false}:Props) {
  const [topic,pick] = useState<Topic>(initialHealth?'health':'today')
  const [section,expand] = useState(0)
  const [question,write] = useState('')
  const [term,select] = useState(0)
  const [details,explain] = useState(false)
  const [speaking,talking] = useState(false)
  const [message,report] = useState('')
  const stopVoice = useRef<(()=>void)|null>(null)
  const column = useRef<HTMLDivElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const info = useMemo(()=>answer(s,m,topic),[s,m,topic])
  const diagnosis = useMemo(()=>topic==='health' ? health(s,m) : null,[s,m,topic])
  const dictionary = topic==='glossary'
  const [word,definition,chapter]=glossary[term]
  const hint=s.guidance?.plain ? plainHint(info.advice+(details?' '+info.why:'')) : ''
  const founder=s.founder.ceo.trim().split(/\s+/)[0]
  const greeting=topic==='today'&&!info.warning ? (s.day===1?'Welcome':'Hello')+(founder?', '+founder:'') : ''
  const choose=(key:Topic,index=0)=>{
    stop()
    write('')
    explain(false)
    pick(key)
    // The parent logs a completed first-year visit only once the lesson is due.
    if(key==='health')go('health')
    select(index)
    const group=groups.findIndex(g=>g.keys.includes(key))
    if(group>=0)expand(group)
    column.current?.scrollTo(0,0)
  }
  function follow(){
    if(info.action.dest==='health')choose('health')
    else go(info.action.dest)
  }
  function stop(){
    stopVoice.current?.()
    stopVoice.current=null
    talking(false)
    report('')
  }
  useEffect(()=>{
    const d=modal.current
    d?.showModal()
    try { window.speechSynthesis?.getVoices() } catch {}
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      d?.close()
      document.removeEventListener('visibilitychange',hide)
      stopVoice.current?.()
    }
  },[])
  useEffect(()=>{
    const nav=modal.current?.querySelector('nav')
    const selected=nav?.querySelector('[aria-current="true"]')
    if(selected)selected.scrollIntoView({block:'nearest',inline:'nearest'})
    else nav?.scrollTo(0,0)
  },[topic,term])
  function speak(){
    if(speaking){stop();return}
    talking(true)
    report('')
    const spoken=dictionary?word+'. '+definition:diagnosis?info.heading+'. '+info.advice:
      (greeting?greeting+'. ':'')+info.heading+'. '+info.advice+' '+hint+' '+info.why
    stopVoice.current=readAloud(spoken,(error)=>{
      talking(false)
      if(error)report(error)
    })
  }
  const guideKey=dictionary?String(chapter):String(info.chapter)
  const risk=info.warning&&!dictionary
  return <dialog ref={modal} className="af-dialog" aria-labelledby="af-title" onCancel={e=>{e.preventDefault();close()}}>
    <div className="af-frame">
      <header><Previous/>
        <div className="af-symbol"><AriaFace talking={speaking}/></div>
        <h1 id="af-title">ARIA <span>CEO assistant</span></h1>
        <button aria-pressed={!!diagnosis} onClick={()=>choose(diagnosis?'today':'health')}><Activity/>Health</button>
        <button className="af-index" aria-pressed={dictionary} onClick={()=>choose(dictionary?'today':'glossary')}><BookOpen/>Glossary</button>
        <button className="af-speak" onClick={speak} aria-pressed={speaking} aria-label={speaking?'Stop reading':'Read aloud'}>
          {speaking?<Square/>:<Volume2/>}<span>{speaking?'Stop':'Read aloud'}</span>
        </button>
        <button className="af-close" aria-label="Close ARIA" onClick={close}><X/></button>
      </header>
      <aside>
        <div className="af-profile">
          <div className="af-bust"><AriaFace talking={speaking}/></div>
          <div><strong>{s.founder.name}</strong><small>Day {s.day} · Offline</small></div>
        </div>
        <nav aria-label={dictionary?'Glossary terms':'Ask ARIA'}>
          {dictionary?glossary.map(([name],i)=><button key={name} aria-current={term===i} onClick={()=>choose('glossary',i)}>{name}<ChevronRight/></button>):
            groups.map(({name,keys},i)=><div className="af-group" key={name}>
              <button className="af-group-label" aria-expanded={i===section} onClick={e=>{
                expand(i===section?-1:i)
                const control=e.currentTarget
                requestAnimationFrame(()=>control.scrollIntoView({block:'start',inline:'start'}))
              }}>{name}<ChevronDown/></button>
              {i===section&&keys.map(key=><button key={key} aria-current={key===topic} onClick={()=>choose(key)}>{topics[key]}<ChevronRight/></button>)}
            </div>)}
        </nav>
      </aside>
      <main>
        <div ref={column} className="af-advice">
          {message&&<div className="af-message" role="status">{message}</div>}
          {diagnosis?<Checkup report={diagnosis} go={go} guide={id=>{stop();guide(id)}}/>:<>
            <div className="af-numbers">
              <div><small>Cash</small><b data-loss={s.cash<0}>{s.cash<0?'−':''}${compact(Math.abs(s.cash))}</b></div>
              <div><small>Monthly net</small><b data-loss={m.net<0}>{m.net<0?'−':''}${compact(Math.abs(m.net))}</b></div>
              <div><small>Core users</small><b>{compact(m.users)}</b></div>
              <div><small>Uptime</small><b data-loss={m.tokens<m.demand}>{m.live.id&&m.demand?(Math.floor(m.uptime*100)/100)+'%':'—'}</b></div>
            </div>
            <article data-warning={risk} aria-live="polite">
              <span className="af-label">{dictionary?'Glossary':topic==='today'?(risk?'Needs attention':greeting):topics[topic]}</span>
              <h2>{dictionary?word:info.heading}</h2>
              <p>{dictionary?definition:info.advice}</p>
              <div className="af-acts">
                {dictionary?<button className="af-action" onClick={()=>choose('today')}>Back to briefing</button>:
                  <button className="af-action" onClick={follow}>{info.action.label}<ArrowRight/></button>}
                <button className="af-guide" onClick={()=>{stop();guide(guideKey)}}><BookOpen/>Guide {guideKey}</button>
              </div>
              {!dictionary&&<>
                <button className="af-detail" aria-expanded={details} onClick={()=>explain(!details)}>
                  <CircleHelp/>{details?'Hide explanation':'Why this advice?'}<ChevronDown/>
                </button>
                {details&&<p className="af-why">{info.why}</p>}
                {hint&&<p className="af-hint"><b>In plain English</b> {hint}</p>}
              </>}
            </article>
          </>}
        </div>
        <form onSubmit={e=>{
          e.preventDefault()
          const q=matchQuestion(question)
          choose(q.key,q.term)
          if(document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
        }}>
          <input aria-label="Ask ARIA" placeholder="Ask about your company…" maxLength={130} autoComplete="off"
            value={question} onChange={e=>write(e.target.value)}/>
          <button aria-label="Ask" type="submit" disabled={!question.trim()}><Send/></button>
        </form>
      </main>
    </div>
  </dialog>
}
