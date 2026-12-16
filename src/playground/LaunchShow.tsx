import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { Eye, Heart, Radio, UsersRound, X, type LucideIcon } from 'lucide-react'
import { stats, type GameState } from '../sim'
import { readGraphics } from '../graphics'
import { Logo } from '../ui/Identity'
import { dateLabel } from '../ui/shared'
import './launch.css'

const displayCount=new Intl.NumberFormat('en-US').format

function Measure({icon:Icon,label,value,suffix=''}:{icon:LucideIcon;label:string;value:number;suffix?:string}) {
  return <div><span><Icon size={15}/>{label}</span><strong>{displayCount(value)}{suffix}</strong></div>
}

export function audienceNotes(s:GameState) {
  const p=s.lastLaunch
  if(!p)return []
  const model=s.models.find(m=>m.id===p.id)
  if (!model)return []
  const internal=p.access==='private'
  if(!p.viewers)return [['Campaign','No viewers joined. Try promoting your next release.']]
  const m=stats(s)
  const focus={
    Science:'a star map',Robotics:'a warehouse simulation',
    Language:'some writing samples',Coding:'more code examples',Reasoning:'a math problem',Image:'a gallery',
    Video:'some animated clips',Audio:'a music sample',Agents:'a multi-step task',Multimodal:'a combined text and image test',
  }[model.specialty??'Language']
  return [
    [internal?'Research':'@teagan',p.sentiment>=60?'This is going straight into my workflow.':'I need to see more tests on real examples.'],
    [internal?'QA':'@atlas',m.uptime<99&&!internal?'The queue is long. Can we get more capacity?':
      model.specialty==='Coding'&&model.scores.swe>50?'The coding results look great. Can it handle my tests?':'I’d like to see '+focus+' in the demo.'],
    [internal?'Product':'@jun',internal?'Let’s run the playground tests before opening access.':
      p.access==='open'?'Open weights! I can try this on my own setup.':
      p.price>35?'I’d love a lower price for Pro.':p.signups?'I’m signing up for the hosted version.':'When can I try this?'],
  ]
}

export function LaunchShow({state,close}:{state:GameState;close:()=>void}) {
  const p=state.lastLaunch
  const model=state.models.find(m=>m.id===p?.id)
  const m=useMemo(()=>stats(state),[state])
  const notes=useMemo(()=>audienceNotes(state),[state])
  const [progress,setProgress]=useState(0)
  useEffect(()=>{
    const start=performance.now()
    const {quality,fps,battery}=readGraphics()
    const interval=1000/(battery||quality==='low'?15:Math.min(30,fps))
    let frame=0, previous=0
    function next(t:number) {
      const elapsed=Math.min(1,Math.max(0,(t-start)/3800))
      if(t-previous>=interval-1||elapsed>=1) {
        previous=t
        setProgress(1-Math.pow(1-elapsed,2))
      }
      if(elapsed<1)frame=requestAnimationFrame(next)
    }
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)setProgress(1)
    else frame=requestAnimationFrame(next)
    return ()=>cancelAnimationFrame(frame)
  },[p?.day,p?.id])
  if(!p||!model)return <button onClick={close}>Return to lab</button>
  const {founder}=state,internal=p.access==='private'
  const label=internal?'Private demo':p.access==='open'?'Open weights':'Commercial launch'
  return <section className="cf-show" role="dialog" aria-label="Launch event" style={{'--brand':founder.color} as CSSProperties}>
    <header><span><Radio size={17}/>{label}</span>{dateLabel(p.day)}
      <button aria-label="Close launch" onClick={close}><X size={20}/></button>
    </header>
    <div className="cf-show-body">
      <section className="cf-show-stage">
        <div className="cf-stage-inner">
          <div className="cf-stage-logo"><Logo logo={founder.logo} color={founder.color} size={48}/>{founder.name}</div>
          <h2>{model.name}</h2>
          <span>{model.specialty??'Language'} · {model.size} · {model.scores.elo} Elo</span>
          <p>{p.pitch || founder.mission}</p>
        </div>
      </section>
      <aside>
        <div className="cf-show-metrics">
          <Measure icon={Eye} label={internal?'Team':'Viewers'} value={p.viewers*progress}/>
          <Measure icon={Heart} label="Positive" value={p.sentiment*progress} suffix="%"/>
          <Measure icon={UsersRound} label="Signups" value={p.signups*progress}/>
        </div>
        <div className="cf-traffic">
          <span>{internal?'Internal preview':m.uptime<99?'Capacity alert':'Serving traffic'}</span>
          <b>{internal?'Invite only':m.uptime.toFixed(1)+'% uptime'}</b>
        </div>
        <div className="cf-show-comments">
          {notes.map(([name,line],i)=>progress>(i*.29+.03)&&<p key={name}><b>{name}</b> {line}</p>)}
        </div>
        <button onClick={close}>Return to lab</button>
      </aside>
    </div>
  </section>
}
