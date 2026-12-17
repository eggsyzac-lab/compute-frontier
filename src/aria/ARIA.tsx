import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, BookOpen, ChevronDown, ChevronRight, CircleHelp, Send, Square, Volume2, X } from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { answer, glossary, matchQuestion, topics, type Topic } from './advice'
import AriaFace from './AriaFace'
import { readAloud } from './voice'
import './aria.css'

type Props = { s:GameState; m:Stats; close:()=>void; go:(dest:string)=>void; guide:(topic:string)=>void }
const menu = (Object.keys(topics) as Topic[]).filter(key=>key!=='help' && key!=='glossary')
const format = new Intl.NumberFormat('en-US',{ notation:'compact', maximumFractionDigits:1 })
const compact = (n:number) => format.format(n)

export default function ARIA({s,m,close,go,guide}:Props) {
  const [topic,pick] = useState<Topic>('today')
  const [question,write] = useState('')
  const [term,select] = useState(0)
  const [details,explain] = useState(false)
  const [speaking,talking] = useState(false)
  const [message,report] = useState('')
  const stopVoice = useRef<(()=>void)|null>(null)
  const column = useRef<HTMLDivElement>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const info = useMemo(()=>answer(s,m,topic),[s,m,topic])
  const dictionary = topic==='glossary'
  const [word,definition,chapter]=glossary[term]
  const choose=(key:Topic,index=0)=>{
    stop()
    write('')
    explain(false)
    pick(key)
    select(index)
    column.current?.scrollTo(0,0)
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
    // Kick asynchronous browser voice discovery without playing or recording anything.
    try { window.speechSynthesis?.getVoices() } catch {}
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      d?.close()
      document.removeEventListener('visibilitychange',hide)
      stopVoice.current?.()
    }
  },[])
  function speak(){
    if(speaking){stop();return}
    talking(true)
    report('')
    stopVoice.current=readAloud(dictionary?word+'. '+definition:info.heading+'. '+info.advice+' '+info.why,(error)=>{
      talking(false)
      if(error)report(error)
    })
  }
  const guideKey=dictionary?String(chapter):String(info.chapter)
  const risk=info.warning&&!dictionary
  return <dialog ref={modal} className="af-dialog" aria-labelledby="af-title" onCancel={e=>{e.preventDefault();close()}}>
    <div className="af-frame">
      <header>
        <div className="af-symbol"><AriaFace talking={speaking}/></div>
        <h1 id="af-title">ARIA <span>CEO assistant</span></h1>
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
            menu.map(key=><button key={key} aria-current={key===topic} onClick={()=>choose(key)}>{topics[key]}<ChevronRight/></button>)}
        </nav>
      </aside>
      <main>
        <div ref={column} className="af-advice">
          <div className="af-numbers">
            <div><small>Cash</small><b>${compact(s.cash)}</b></div>
            <div><small>Monthly net</small><b data-loss={m.net<0}>{m.net<0?'−':''}${compact(Math.abs(m.net))}</b></div>
            <div><small>Core users</small><b>{compact(m.users)}</b></div>
            <div><small>Uptime</small><b data-loss={m.tokens<m.demand}>{m.live.id?(Math.floor(m.uptime*100)/100)+'%':'—'}</b></div>
          </div>
          <article data-warning={risk} aria-live="polite">
            <span className="af-label">{dictionary?'Glossary':topic==='today'?(risk?'Needs attention':'Today’s briefing'):topics[topic]}</span>
            <h2>{dictionary?word:info.heading}</h2>
            <p>{dictionary?definition:info.advice}</p>
            {message&&<div className="af-message" role="status">{message}</div>}
            {!dictionary&&<>
              <button className="af-detail" aria-expanded={details} onClick={()=>explain(!details)}>
                <CircleHelp/>{details?'Hide explanation':'Why this advice?'}<ChevronDown/>
              </button>
              {details&&<p className="af-why">{info.why}</p>}
            </>}
            <div className="af-acts">
              {dictionary?<button className="af-action" onClick={()=>choose('today')}>Back to briefing</button>:
                <button className="af-action" onClick={()=>go(info.action.dest)}>{info.action.label}<ArrowRight/></button>}
              <button className="af-guide" onClick={()=>guide(guideKey)}><BookOpen/>Guide {guideKey}</button>
            </div>
          </article>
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
