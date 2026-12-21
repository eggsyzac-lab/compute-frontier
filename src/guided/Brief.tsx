import { Activity, ArrowRight, ChevronRight, Compass, Inbox, X } from 'lucide-react'
import { useMemo } from 'react'
import type { GameState, Stats } from '../sim/types'
import AriaFace from '../aria/AriaFace'
import { health } from './health'
import { nextGoal, reviewDay } from './year'
import './guide.css'

type Props={s:GameState,m:Stats,go:(dest:string)=>void,hide:()=>void,speed:number}
export default function Brief({s,m,go,hide,speed}:Props){
  const check=useMemo(()=>health(s,m),[s,m])
  const goal=nextGoal(s,m,check)
  const running=!!speed&&goal.dest==='clock'
  const g=s.guidance
  const critical=check.areas.filter(x=>x.urgency==='critical').length
  return <aside className="yard-desk easy-brief">
    <div className="yard-label"><button onClick={()=>go('aria')}><AriaFace/>Ask ARIA<ChevronRight/></button><button onClick={hide} aria-label="Hide shift panel"><X/></button></div>
    <div className="easy-flow">
      <div className="brief-goal">
        <button className="brief-stage" onClick={()=>go(g?.tutorial?'coach':'milestones')}><Compass/>{g?.tutorial?'First year · '+Math.min(365,reviewDay(s)+1)+'/365':'Next step'}<ChevronRight/></button>
        <h2>{goal.heading}</h2>
        <p>{goal.detail}</p>
        {s.training&&<progress value={s.training.progress} max={100}/>}
        <button className="brief-cta" onClick={()=>go(running?'pause':goal.dest==='debut'?'coach':goal.dest)}>{running?'Pause':goal.dest==='debut'?'Review launch':goal.label}<ArrowRight/></button>
      </div>
      <button onClick={()=>go('health')}><Activity/>Health <b>{check.score}%</b><ChevronRight/></button>
      <button onClick={()=>go('inbox')}><Inbox/>Inbox <b>{critical?critical+' urgent':g?.reports.length?'Reports':'Briefing'}</b><ChevronRight/></button>
      <button onClick={()=>go('engineer')}>Smart build <ChevronRight/></button>
      <button onClick={()=>go('assistance')}>Play style <ChevronRight/></button>
    </div>
  </aside>
}
