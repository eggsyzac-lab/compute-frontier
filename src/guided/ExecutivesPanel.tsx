import { useMemo, useState } from 'react'
import { ArrowUpRight, BookOpenCheck, BriefcaseBusiness, CalendarDays, Check, CircleDollarSign, History, Power, UserRoundPlus } from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { modes } from '../operations'
import { money } from '../ui/shared'
import { optIn } from './state'
import {
  actionKey, applicants, appoint, appointmentKey, approve, assessment, canAutomate, executives, interim,
  leader, limit, mandates, protectedCash, remaining, type Executive,
} from './executives'
import './executives.css'

const usd=(n:number)=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:0})
const responsibilities={
  coo:'Chief Operating Officer',hr:'Chief Human Resources Officer',cfo:'Chief Financial Officer',
  cmo:'Chief Marketing Officer',cto:'Chief Technology Officer',scientist:'Chief Scientist',engineer:'Chief Engineer',
}
const titles={manual:'Manual',review:'Recommend',auto:'Auto'}
const tools={
  coo:'Models',cto:'Dispatch',hr:'Specialists',cfo:'Economy',cmo:'Marketing',
  scientist:'Models',engineer:'Construction manager',
}
type Props={s:GameState,m:Stats,update:(change:(draft:GameState)=>void)=>void,go:(dest:string)=>void}

function Limits({s,id,update}:Pick<Props,'s'|'update'> & {id:Executive}) {
  const c=s.guidance!.cabinet, p=c.seats[id]
  const [budget,setBudget]=useState(String(p.budget))
  const [reserve,setReserve]=useState(String(c.reserve))
  const valid=[budget,reserve].every(v=>/^\d{1,14}$/.test(v) && Number(v)<=limit)
  const dirty=Number(budget)!==p.budget || Number(reserve)!==c.reserve
  return <div className="ex45-pane">
    <p><CalendarDays size={15}/> {usd(remaining(s,id))} available through day {Math.ceil(s.day/30)*30}. Changing a limit keeps spending already charged.</p>
    <div className="ex45-fields">
      <label>{mandates[id].name} limit ($)
        <input value={budget} inputMode="numeric" maxLength={14} onChange={e=>setBudget(e.target.value)} onFocus={e=>e.target.select()}/>
      </label>
      <label>All seats’ cash reserve ($)
        <input value={reserve} inputMode="numeric" maxLength={14} onChange={e=>setReserve(e.target.value)} onFocus={e=>e.target.select()}/>
      </label>
      <button className="ex45-highlight" disabled={!valid||!dirty} onClick={()=>update(draft=>{
        const settings=draft.guidance!.cabinet
        settings.reserve=Number(reserve)
        settings.seats[id].budget=Number(budget)
      })}><Check size={15}/>{dirty?'Apply':'Saved'}</button>
    </div>
    {!valid && <p role="alert">Enter whole dollars from 0 to 10 trillion.</p>}
    <p>The higher of the executive and department reserves applies, currently {usd(protectedCash(s))}. These limits cover decisions and hiring fees here. Ongoing salaries, other managers and your own purchases have separate rules.</p>
  </div>
}

function Roster({s,id,update,go}:Omit<Props,'m'> & {id:Executive}) {
  const current=leader(s,id)
  const options=applicants(s,id)
  const auto=s.guidance!.cabinet.seats[id].mode==='auto'
  return <div className="ex45-pane">
    <p>One executive seat per person. Replacing or releasing a leader keeps them on payroll.
      {auto && ' Appointing someone enables Auto for this role when Autopilot is on.'}</p>
    {current && <div className="ex45-option"><span><b>{current.name}</b> · {usd(current.salary)}/mo</span>
      <button onClick={()=>update(d=>appoint(d,id,'release'))}>Release seat</button></div>}
    {options.map(a=><div className="ex45-option" key={a.id}>
      <div><b>{a.name}</b><p>{a.title} · {usd(a.salary)}/mo</p>
        <p>{a.hiring?(a.cost?usd(a.cost)+' up front, then monthly pay.':'Salary begins immediately.'):'Already on payroll. No extra fee.'}</p>
        {a.blocked && <p className="ex45-notice">{a.blocked}</p>}</div>
      <button disabled={!!a.blocked} onClick={()=>update(d=>appoint(d,id,appointmentKey(a)))}>
        {a.hiring?'Hire & appoint':'Appoint'}</button>
    </div>)}
    <button onClick={()=>go(id==='cmo'?'marketing':'team')}>Manage staff <ArrowUpRight size={15}/></button>
  </div>
}

export default function Executives({s,m,update,go}:Props) {
  const [id,select]=useState<Executive>('coo')
  const [panel,open]=useState<'actions'|'limits'|'team'|'history'>('actions')
  const c=s.guidance?.cabinet
  const queue=useMemo(()=>executives.map(seat=>({seat,...assessment(s,seat,m)})),[s,m])
  const {item,status}=queue.find(q=>q.seat===id)!
  const ready=queue.filter(q=>q.item && !q.status)
  const next=ready[(ready.findIndex(q=>q.seat===id)+1)%Math.max(ready.length,1)]?.seat
  if (!c) return <div className="ex45">
    <strong>Executive team</strong><p>Set up seven Manual seats. Existing managers keep their current authority.</p>
    <button className="ex45-highlight" onClick={()=>update(d=>{optIn(d)})}>Set up executives</button>
  </div>

  const person=leader(s,id), policy=c.seats[id], role=mandates[id]
  const automatic=executives.filter(key=>canAutomate(s,key))
  const mode=policy.mode
  const manualApproval=mode==='auto' && (id==='hr' && s.poach?.id===policy.lead ||
    item?.order.kind==='wiring' && s.works?.manager.mode!=='auto')
  return <div className="ex45">
    <div className="ex45-row">
      <button className="ex45-power" role="switch" aria-label="Executive autopilot" aria-checked={c.autopilot}
        onClick={()=>update(d=>{d.guidance!.cabinet.autopilot=!c.autopilot})}>
        <Power size={16}/>Autopilot {c.autopilot?'on':'off'}
      </button>
      <span>{automatic.length} automatic · {money(protectedCash(s))} reserve</span>
      <button aria-pressed={panel==='history'} onClick={()=>open(panel==='history'?'actions':'history')}>
        <History size={16}/>History</button>
    </div>
    {panel==='history'?<div className="ex45-pane">
      <strong>Recent decisions</strong>
      {!c.history.length?<p>Approved actions and appointments will appear here.</p>:c.history.map((e,i)=>
        <div className="ex45-option" key={i}><div><p>Day {e.day} · {mandates[e.seat].name} · {e.automatic?'Automatic':'CEO'}</p>{e.note}</div>
          <b>{e.cost?usd(e.cost):'Free'}</b></div>)}
    </div>:<div className="ex45-work">
      <div className="ex45-role">
      <label className="ex45-seat">
        <BriefcaseBusiness size={17}/>
        <select aria-label="Executive seat" value={id} onChange={e=>{select(e.target.value as Executive);open('actions')}}>
          {executives.map(key=><option key={key} value={key}>
            {mandates[key].name} · {titles[c.seats[key].mode]}{ready.some(q=>q.seat===key)?' · Ready':''}
          </option>)}
        </select>
      </label>
      <div className="ex45-modes" role="group" aria-label={role.name+' authority'}>
        {modes.map(key=><button key={key} aria-pressed={mode===key}
          onClick={()=>{update(d=>{d.guidance!.cabinet.seats[id].mode=key});open('actions')}}>{titles[key]}</button>)}
      </div>
      <div className="ex45-info"><strong>{person?.name??'ARIA'}</strong> <p>{responsibilities[id]}</p>
        <p>{role.duty}</p>
        {mode==='auto' && (!policy.lead && !interim(id)?<p className="ex45-notice">Appoint a specialist to run automatically. ARIA can recommend until then.</p>:
          !c.autopilot?<p className="ex45-notice">Turn on Autopilot for this task to run automatically.</p>:
          manualApproval?<p className="ex45-notice">This decision requires your approval.</p>:
          (s.campaign?.importedUntil??0)>s.day?<p className="ex45-notice">Automatic actions resume after transfer protection.</p>:null)}
      </div>
      </div>
      <div className="ex45-task">
      <div className="ex45-modes">
        <button aria-pressed={panel==='actions'} onClick={()=>open('actions')}><BookOpenCheck size={15}/>Task</button>
        <button aria-pressed={panel==='team'} onClick={()=>open('team')}><UserRoundPlus size={15}/>Appoint</button>
        <button aria-pressed={panel==='limits'} onClick={()=>open('limits')}><CircleDollarSign size={15}/>Limits</button>
      </div>
      {panel==='limits'?<Limits key={id} s={s} id={id} update={update}/>:panel==='team'?<Roster s={s} id={id} update={update} go={go}/>:
        <div className="ex45-pane" aria-live="polite">
          {item && <><b>{item.title}</b><p>{item.reason}</p>
            {item.cost>0 && <p>{usd(item.cost)} once · {usd(s.cash-item.cost)} left</p>}</>}
          {status && <p className={item?'ex45-notice':''}>{status}</p>}
          <div className="ex45-row">
            {item && !status && <button className="ex45-highlight" onClick={()=>update(d=>approve(d,id,actionKey(s,id,item)))}>
              Approve {item.cost?usd(item.cost):'now'}</button>}
            <button onClick={()=>go(role.page)}>{tools[id]} <ArrowUpRight size={15}/></button>
          </div>
        </div>}
      {panel==='actions' && next && next!==id &&
        <button className="ex45-next" onClick={()=>select(next)}>Review {mandates[next].name} proposal <ArrowUpRight size={15}/></button>}
      </div>
      </div>}
    <details><summary>What does Autopilot control?</summary>
      <p>Only executive seats set to Auto. Manual leaves decisions to you. Recommend waits for your approval. ARIA can run the COO and Chief Engineer seats until you appoint staff. Other Auto roles require appointments. Decisions and hiring fees count against the seat’s 30-day limit.</p>
      <p>Existing department and Marketing schedules take priority. Automatic HQ repairs also need the construction manager’s Auto permission and budget. Your other managers keep working independently, even with Autopilot off. Loans, land and new campuses always need you.</p>
      <button onClick={()=>go('operations')}>Departments <ArrowUpRight size={15}/></button>
    </details>
  </div>
}
