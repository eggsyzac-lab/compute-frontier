import { useMemo, useState } from 'react'
import { CircleCheck, LocateFixed, Server, Wrench, Zap } from 'lucide-react'
import type { Action, GameState, Stats } from '../sim/types'
import { summarize } from '../works/grid'
import { siteExists, siteName } from '../works/site'
import { Forecast } from './Quick'
import { parseBudget } from './trainingPlan'
import { engineeringPlan, rackBudget } from './engineer'
import './engineer.css'

const usd = (n:number) => '$' + n.toLocaleString('en-US',{maximumFractionDigits:0})
const units = (n:number) => n.toLocaleString('en-US',{maximumFractionDigits:1}) + ' CU'
const watts = (mw:number) => (mw < 1 ? +(mw*1000).toFixed(2)+' kW' : +mw.toFixed(3)+' MW')
const change = (from:string,to:string) => from===to ? from : from+' → '+to

function firstSite(s:GameState, selected?:number) {
  if (selected!==undefined && siteExists(s,selected)) return selected
  for (const site of s.works?.sites??[]) {
    const report = summarize(s,site)
    if (report.off || report.hot || report.lost) return site.id
  }
  return 0
}

type Props = {
  s:GameState
  m:Stats
  initialSite?:number
  apply:(actions:Action[])=>void
  go:(dest:string,detail?:string)=>void
}

export default function Engineer({s,m,initialSite,apply,go}:Props) {
  const [target,select] = useState(()=>firstSite(s,initialSite))
  const site = siteExists(s,target) ? target : 0
  const job = s.commissions?.order
  const [expand,changeTask] = useState(!s.effects.outage && !s.works?.sites.length &&
    (m.compute===0 || (job?.client===0 && job.status==='live')))
  const [ceiling,edit] = useState(()=>String(rackBudget(s)))
  const [submitted,setSubmitted] = useState<GameState>()
  const plan = useMemo(()=>engineeringPlan(s,expand,site,parseBudget(ceiling)),[s,expand,site,ceiling])
  const {before,after,actions,focus,steps} = plan
  const ready = actions.length>0
  const Icon = focus==='outage'?Zap:expand?Server:focus==='clear'?CircleCheck:Wrench
  const approve = expand?'Build rack':focus==='outage'?'Install backup':'Approve fix'
  const pending = s.works?.proposal?.order.site===site
  return <section className="q45 e45" aria-label="Smart engineering">
    <div className="e45-choices">
      <button aria-pressed={!expand} onClick={()=>changeTask(false)}><Wrench size={15}/>Fix a problem</button>
      <button aria-pressed={expand} onClick={()=>changeTask(true)}><Server size={15}/>Add a rack</button>
      <select aria-label="Engineering campus" value={site} onChange={ev=>select(Number(ev.currentTarget.value))}>
        {[0,...(s.fleet?.sites.map(v=>v.id)??[])].map(id=><option key={id} value={id}>{siteName(s,id)}</option>)}
      </select>
    </div>
    {expand && <label className="e45-limit">One-time limit ($)
      <input inputMode="numeric" value={ceiling} onFocus={ev=>ev.currentTarget.select()}
        maxLength={14} onChange={ev=>edit(ev.currentTarget.value)}/>
    </label>}
    <div className="q45-plan">
      <div className="q45-heading">
        <Icon size={19}/>
        <strong>{plan.heading}</strong>
        <span>{plan.location}</span>
      </div>
      <p>{plan.detail}</p>
      {steps.length>1 && <ol className="e45-order">{steps.map((line,i)=>
        <li key={i}>{line.name}<b>{usd(line.cost)}</b></li>)}</ol>}
      {plan.blocked && <p className="q45-alert">Estimate {usd(plan.cost)}. {plan.blocked}</p>}
      {ready && <Forecast s={s} m={m} actions={actions}/>}
      {ready && pending && <p className="q45-alert">This replaces the pending proposal at this campus.</p>}
      {ready && s.cash-plan.cost<(s.works?.manager.reserve??0) &&
        <p className="q45-alert">This owner order goes below your construction manager’s reserve.</p>}
      <div className="q45-actions">
        {ready && <button className="q45-start" disabled={submitted===s} onClick={()=>{setSubmitted(s);apply(actions)}}>
          {approve} · {usd(plan.cost)}
        </button>}
        {focus==='clear' && !expand && <button className="q45-start" onClick={()=>changeTask(true)}>Plan a rack</button>}
        <button onClick={()=>go('works',plan.inspect)}><LocateFixed size={16}/>Inspect manually</button>
        {focus==='outage' && <button onClick={()=>go('council')}>Backup options</button>}
        {s.works?.crisis && <button onClick={()=>go('manager')}>Review incident</button>}
      </div>
    </div>
    <details>
      <summary>Campus readings{plan.cost>0?' · current and projected':''}</summary>
      <dl className="e45-readings">
        <dt>Equipment load</dt><dd>{change(watts(before.load),watts(after.load))}</dd>
        <dt>Campus supply</dt><dd>{change(watts(before.cap),watts(after.cap))}</dd>
        <dt>Peak temperature</dt><dd>{change(before.peak+'°C',after.peak+'°C')}</dd>
        <dt>Hall output</dt><dd>{change(units(before.compute),units(after.compute))}</dd>
        <dt>Monthly costs</dt><dd>{change(usd(before.expenses),usd(after.expenses))}</dd>
      </dl>
      <p>One job at a time. The plan keeps every rack in place and uses land you own.
        Hall output counts racks you built here. Linked racks are counted in Lab or Fleet.</p>
    </details>
  </section>
}
