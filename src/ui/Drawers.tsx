import {noticeLink} from '../lead/links'
import { quickDraft } from '../guided/trainingPlan'
import { experimentalGate } from '../research'
import { design, standard, voices, contexts, memories, agents, eligibleTeacher, type Profile } from '../research/model'
import { operating } from '../sim/metrics'
import type { GlobalPage } from './Global'
import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  AlertTriangle, BrainCircuit, BriefcaseBusiness, ChevronsUpDown, HardHat,
  ChartNoAxesCombined, Check, ChevronRight, CircleAlert, CircleCheck, Cpu,
  FlaskConical, Gauge, GraduationCap, Handshake, Heart, MapPin, Megaphone, MemoryStick,
  Newspaper, PackagePlus, RefreshCw, Server, ShieldCheck,
  Rocket, Pencil, TrendingUp, Trophy, UsersRound, Wrench, Zap, type LucideIcon,
} from 'lucide-react'
import {
  buildCost, catalog, contracts, counterCost, leaderboard, memoryNeed, planPrices, workloads, specialties, bayLimit, buildingStarter, rescueOffer, reason, repairCost,
  roleNames, science, sellValue, sizes, parameters, stats, technologies, trainCost, trainDays, traitEffect,
  type Action, type GameState, type HardwareKind, type Mix, type Launch, type Model, type Specialization, type ModelConfig, type Research,
  type Role, type Staff, type Stats, type Tier,
} from '../sim'
import { drawPerson } from '../game/people'
import { drawEquipment } from '../game/equipment'
import { dateLabel, LossChart, money } from './shared'
import { audienceNotes } from '../playground/LaunchShow'
import './drawers.css'

export type Panel = 'build' | 'models' | 'team' | 'finance' | 'news' | 'asset' | 'staff'
interface Props {
  jump:(key:string,detail?:string)=>void
  institute?: (initial?:string)=>void
  global: (page:GlobalPage,initial?:string)=>void
  panel: Panel
  state: GameState
  dispatch: (action: Action) => void
  selectedId: number
  open: (panel: Panel, id?: number) => void
  place: (kind: HardwareKind) => void
  playground: ()=>void
  marketing: ()=>void
  operations: ()=>void
  metrics: Stats
}
const Lab = createContext<(Props & { metrics: Stats }) | null>(null)
const useLab = () => useContext(Lab)!
const count = (n:number) => Math.round(n).toLocaleString('en-US')
const duration = (days:number) => Number.isFinite(days) && days > 0 ? Math.ceil(days) + 'd' : 'Paused'
const pct = (n:number) => Math.round(n) + '%'
const healthPct = (n:number) => Number(n.toFixed(2)) + '%'
const mw = (n:number) => Number(n.toFixed(3)) + ' MW'
type Tone = 'mint' | 'sky' | 'gold' | 'coral' | 'purple'
const accent = (tone:Tone) => ({ '--accent': 'var(--' + tone + ')' }) as CSSProperties

function Mark({ icon: Icon, tone = 'mint' }: {icon:LucideIcon; tone?:Tone}) {
  return <span className="cf-icon" style={accent(tone)}><Icon size={20} strokeWidth={1.8}/></span>
}
function Tag({ children, tone = 'mint' }: {children:ReactNode; tone?:Tone}) {
  return <span className="cf-tag" style={accent(tone)}>{children}</span>
}
function Meter({ value, tone = 'mint' }: {value:number; tone?:Tone}) {
  return <div className="cf-progress" style={accent(tone)}>
    <span style={{width: Math.max(0,Math.min(100,value))+'%'}}/>
  </div>
}
function Row({ label, children }: {label:ReactNode; children:ReactNode}) {
  return <div className="cf-pair"><span className="cf-dim">{label}</span><b>{children}</b></div>
}
function Metrics({ items }: {items:[string,ReactNode][]}) {
  return <div className="cf-stats">{items.map(([label,value])=>
    <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
}
function Range({ label, value, onChange, suffix = '%', tone = 'mint', min = 0, max = 100, step = 1 }: {
  label:string; value:number; onChange:(n:number)=>void; suffix?:string; tone?:Tone; min?:number; max?:number; step?:number
}) {
  return <label style={accent(tone)}>
    <span className="cf-pair"><span>{label}</span><b className="cf-accent">{value}{suffix}</b></span>
    <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
      onChange={e=>onChange(e.currentTarget.valueAsNumber)}
      style={{'--stop': (value-min)/(max-min)*100 + '%'} as CSSProperties}/>
  </label>
}
function Switch({ on, label, hint, change }: {on:boolean; label:string; hint:string; change:()=>void}) {
  return <button className="cf-switch" role="switch" aria-checked={on} onClick={change}>
    <span>{label}<small>{hint}</small></span><i/>
  </button>
}
function Options<T extends string>({ label, choices, value, change }: {
  label:string; choices:readonly T[]; value:T; change:(v:T)=>void
}) {
  return <div className="cf-options" role="group" aria-label={label}>
    {choices.map(choice=><button key={choice} aria-pressed={value === choice}
      onClick={()=>change(choice)}>{choice}</button>)}
  </div>
}
function Tabs({ items, initial=0, preserve, runActive }: {
  items:[string,ReactNode][]; initial?:number; preserve?:number; runActive?:boolean
}) {
  const [active,setActive] = useState(initial)
  const top = useRef<HTMLDivElement>(null)
  const previous = useRef(runActive)
  useLayoutEffect(()=>{
    if (previous.current!==runActive && active===0) top.current?.scrollIntoView({block:'start'})
    previous.current=runActive
  },[runActive,active])
  return <>
    <div ref={top}/>
    <div className="cf-tabs" role="group" aria-label="Sections">
      {items.map(([label],i)=><button key={label} aria-pressed={i===active}
        onClick={()=>{setActive(i);top.current?.scrollIntoView({block:'start'})}}>{label}</button>)}
    </div>
    <div className="cf-panes">{items.map(([label,element],i)=>
      (active===i || preserve===i) && <div key={label} className={active===i?'cf-stack':''} hidden={i!==active}>{element}</div>)}</div>
  </>
}

// Spend, dismiss or switch off an item only when eligibility still holds at tap time.
function Command({ action, children, confirm, variant = 'primary', after }: {
  action:Action; children:ReactNode; confirm?:string; variant?:'primary'|'danger'|''; after?:()=>void
}) {
  const { state, dispatch } = useLab()
  const [review,setReview] = useState(false)
  const error = reason(state,action)
  function commit() {
    if (error) return
    if (confirm && !review) return setReview(true)
    setReview(false)
    dispatch(action)
    after?.()
  }
  return <div className="cf-stack cf-gap">
    {review && <p className="cf-alert">{confirm}</p>}
    <div className="cf-actions">
      {review && <button onClick={()=>setReview(false)}>Go back</button>}
      <button className={variant} disabled={!!error} onClick={commit}>{review?'Confirm':children}</button>
    </div>
    {error && <p>{error}</p>}
  </div>
}

// Reuse the exact cabinet and uniform art from the lab. Only repaint the
// thumbnail when the machine or staff member changes, never on each game day.
function Machine({kind}:{kind:HardwareKind}) {
  const ref=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const brush=ref.current?.getContext('2d')
    if(!brush)return
    brush.setTransform(1,0,0,1,0,0)
    brush.clearRect(0,0,176,176)
    const tall=kind==='rig'||kind==='h100'||kind==='b200'||kind==='switch'
    brush.translate(88,tall?133:kind==='solar'||kind==='backup'?113:124)
    if(!tall)brush.scale(1.12,1.12)
    drawEquipment(brush,kind,'idle')
  },[kind])
  return <span className="cf-machine" aria-hidden="true"><canvas ref={ref} width={176} height={176}/></span>
}
function StaffPhoto({person,size}:{person:Staff;size:number}){
  const ref=useRef<HTMLCanvasElement>(null)
  const {id,role}=person
  useLayoutEffect(()=>{
    const brush=ref.current?.getContext('2d')
    if(!brush)return
    brush.setTransform(1,0,0,1,0,0)
    brush.clearRect(0,0,120,120)
    brush.setTransform(3.5,0,0,3.5,58,207)
    drawPerson(brush,role,id%6,0,false)
  },[role,id])
  return <canvas aria-hidden="true" ref={ref} width={120} height={120} style={{width:size,height:size,flexShrink:0}}/>
}
function Shop({ kinds, links }: {kinds:HardwareKind[]; links?:ReactNode}) {
  const { state, metrics, dispatch, place, open } = useLab()
  return <>
    <Metrics items={[
      ['Open bays', bayLimit(state) - state.hardware.length],
      ['Power left', mw(metrics.powerCap-metrics.power)],
      ['Temperature', metrics.temp.toFixed(1)+' °C'],
    ]}/>
    {kinds.includes('rig')&&metrics.compute>0&&!state.models.length&&!state.training&&
      <button className="primary" onClick={()=>open('models')}><BrainCircuit size={17}/>Train your first model</button>}
    {kinds.map((kind,i)=>{
      const starter=kind==='rig'&&buildingStarter(state)
      const item = starter?{...catalog[kind],power:.003}:catalog[kind]
      const action:Action = {type:'build',kind}
      const error = reason(state,action)
      const projected = error ? null : stats({
        ...state,
        hardware: [...state.hardware,{id:state.nextId,slot:0,kind,starter,health:100,fault:null}],
      })
      return <div key={kind} className="cf-stack">
        <section className="cf-card cf-product">
          <div className="cf-equipment">
            <Machine kind={kind}/>
            <div>
              <div className="cf-pair"><h4>{item.name}</h4>
                <b className="cf-price">{money(buildCost(state,kind))}</b>
              </div>
              <p>{starter?'Founder grant · 48 GB':item.description}</p>
              <div className="cf-row flex-wrap">
                {item.compute>0 && <Tag>{item.compute} CU</Tag>}
                {item.cooling>0 && <Tag tone="sky">{mw(item.cooling)} cooling</Tag>}
                {item.capacity>0 && <Tag tone="gold">+{mw(item.capacity)}</Tag>}
                {item.power>0 && <Tag tone="gold"><Zap size={12}/>{mw(item.power)}</Tag>}
              </div>
            </div>
          </div>
          {projected && projected.temp > 47 && projected.temp > metrics.temp &&
            <p className="cf-alert">Projected {projected.temp.toFixed(1)} °C. Add cooling first to avoid throttling{projected.temp>68?' and GPU damage':''}.</p>}
          {projected && projected.power > projected.powerCap && projected.power > metrics.power &&
            <p className="cf-alert">This would exceed power capacity by {mw(projected.power-projected.powerCap)}.</p>}
          <div className="cf-actions">
            <button className="primary" disabled={!!error} onClick={()=>dispatch(action)}><PackagePlus size={16}/>Install</button>
            <button disabled={!!error} onClick={()=>place(kind)}><MapPin size={15}/>Place</button>
          </div>
          {error && <p>{error}</p>}
        </section>
        {i===0&&links}
      </div>
    })}
  </>
}
function Inventory(){
  const { state, open, metrics } = useLab()
  return <>
    <Metrics items={[['Power use',mw(metrics.power)],['Capacity',mw(metrics.powerCap)],['PUE',metrics.pue.toFixed(2)]]}/>
    <p>Inspect a bay to check its condition, repair equipment or sell it.</p>
    {!state.hardware.length&&<p>{metrics.fleetRacks?'This lab has no equipment. Manage remote racks and compute hall layouts in Data center.':'Install a lab GPU in Compute to get started.'}</p>}
    {metrics.fleetRacks>0&&<Gateway page="works" title="Data center" caption="Manage campus halls and remote racks"/>}
    {state.hardware.slice().sort((a,b)=>a.health-b.health || a.slot-b.slot).map(h=>{
      return <button className="cf-list" key={h.id} onClick={()=>open('asset',h.id)}>
        <span className="cf-row"><Machine kind={h.kind}/>
          <span>{catalog[h.kind].name}<small>Bay {h.slot+1} · {h.fault || 'Online'}</small></span>
        </span>
        <span className="cf-row"><Tag tone={h.fault?'coral':h.health<80?'gold':'mint'}>{pct(h.health)}</Tag><ChevronRight size={16}/></span>
      </button>
    })}
  </>
}
function Asset(){
  const { state, open, selectedId, metrics } = useLab()
  const h = state.hardware.find(h=>h.id===selectedId)
  if (!h) return <button onClick={()=>open('build')}>Back to equipment</button>
  const item = h.starter?{...catalog[h.kind],power:.003}:catalog[h.kind]
  const id = h.id
  return <>
    <section className="cf-card">
      <div className="cf-row">
        <Machine kind={h.kind}/>
        <div><h3>{item.name}</h3><small>Bay {h.slot+1}</small></div>
      </div>
      <p>{item.description}</p>
      <div className="cf-pair"><b>Condition · {healthPct(h.health)}</b>
        <Tag tone={h.fault?'coral':'mint'}>{h.fault || 'Online'}</Tag></div>
      <Meter value={h.health} tone={h.fault?'coral':h.health<80?'gold':'mint'}/>
      {!!item.compute && <Row label="Base compute">{item.compute} CU</Row>}
      {!!item.capacity && <Row label="Power capacity">{mw(item.capacity)}</Row>}
      {!!item.cooling && <Row label="Cooling capacity">{mw(item.cooling)}</Row>}
      {!!item.power && <Row label="Rated power">{mw(item.power)}</Row>}
      <div className="cf-rule"/>
      <Metrics items={[['Facility load',mw(metrics.power)],['Temperature',metrics.temp.toFixed(1)+' °C'],['PUE',metrics.pue.toFixed(2)]]}/>
    </section>
    {h.fault==='fried' ? <p className="cf-loss">The GPU nodes are permanently damaged. Sell the rack to free this bay.</p> :
      (h.health<100 || h.fault) && <Command action={{type:'repair',id}}><Wrench size={16}/>Repair · {money(repairCost(h))}</Command>}
    <Command action={{type:'sell',id}} confirm={'Remove this unit and receive '+money(sellValue(h))+'?'}
      variant="danger" after={()=>open('build')}>Sell · {money(sellValue(h))}</Command>
    <button onClick={()=>open('build')}>Build equipment</button>
  </>
}
const links:Partial<Record<GlobalPage,LucideIcon>>={enterprise:Handshake,fleet:Server,works:HardHat,infra:Zap}
function Gateway({page,title,caption,initial}:{page:GlobalPage;title:string;caption:string;initial?:string}){
  const lab=useLab()
  return <button className="cf-list cf-link" onClick={()=>lab.global(page,initial)}><Mark icon={links[page]??BrainCircuit}/><span><b>{title}</b><small>{caption}</small></span><ChevronRight size={17}/></button>
}

function Build(){
  return <Tabs items={[
    ['Compute',<Shop kinds={['rig','h100','b200','switch']} links={<div className="cf-destinations">
      <Gateway page="works" title="Data center" caption="Add a hall rack" initial="rack"/>
      <Gateway page="fleet" title="Global data centers" caption="Bulk GPU orders"/>
    </div>}/>],
    ['Cooling',<Shop kinds={['crac','chiller']}/>],
    ['Power',<Shop kinds={['transformer','solar','backup']} links={<Gateway page="infra" title="Dispatch power" caption="Storage · Renewable contracts · Utilities" initial="power"/>}/>],
    ['Installed',<Inventory/>],
  ]}/>
}

function LearningRate({ value, change }: {value:number; change:(n:number)=>void}) {
  const risk = value > 1.2
  return <div>
    <Range label="Learning rate" min={.5} max={2} step={.1} suffix="×"
      value={value} onChange={change} tone={risk?'gold':'mint'}/>
    <p className={risk?'cf-alert':''}>{risk
      ? 'High risk. Loss spikes can erase progress and waste compute.'
      : 'Rates up to 1.2× keep training stable.'}</p>
  </div>
}

const mixFields:[keyof Mix,string,Tone][] = [
  ['web','Web crawl','sky'],['code','Curated code & math','mint'],
  ['books','Licensed books','purple'],['synthetic','Synthetic data','gold'],
]
// Preserve the ratio of the other sources and distribute integer rounding
// remainders by largest fraction. Changing a slider always gives a total of 100%.
function rebalance(mix:Mix, active:keyof Mix, value:number) {
  const next = {...mix,[active]:value}
  const remaining = 100 - value
  const sum = 100 - mix[active]
  const shares = mixFields.filter(([key])=>key!==active).map(([key])=>{
    const raw = remaining * (sum ? mix[key]/sum : 1/3)
    next[key] = Math.floor(raw)
    return {key,remainder:raw-next[key]}
  })
  const extra = 100 - Object.values(next).reduce((a,b)=>a+b,0)
  shares.sort((a,b)=>b.remainder-a.remainder).slice(0,extra).forEach(({key})=>next[key]++)
  return next
}

const releaseChoices=['Commercial','Open weights','Private'] as const
const launchKeys: Launch['access'][]=['commercial','open','private']
const pricingCopy=[
  'Host this model on your subscription tiers. A higher price reduces paid demand.',
  'Release the weights and offer paid hosting. More people will try it, but fewer choose a paid plan.',
  'Invite your team to a private demo. Public access, pricing and rankings stay unchanged.',
]
function ScheduleLaunch({model,done}:{model:Model;done:()=>void}){
  const {state,metrics,dispatch}=useLab()
  const [access,setAccess]=useState<Launch['access']>('commercial')
  const [price,setPrice]=useState(planPrices(state).pro)
  const [budget,buy]=useState('0')
  const [pitch,write]=useState('')
  const [delay,defer]=useState(0)
  const index=launchKeys.indexOf(access)
  const hidden=access==='private'
  const day=state.day+delay
  const plan:Launch={id:model.id,access,day,price,pitch:pitch.trim(),budget:hidden?0:Number(budget)}
  const preview=stats({...state, liveId:model.id})
  const ref=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{ref.current?.scrollIntoView({block:'start'})},[])
  const prompt=delay?'Schedule for '+dateLabel(day):hidden?'Start private demo':'Launch now'
  return <section className="cf-card cf-focus cf-launch" ref={ref}>
    <div className="cf-pair">
      <div><small>Launch plan</small><h3>{model.name}</h3></div>
      <button onClick={done}>Cancel</button>
    </div>
    <Options label="Access" choices={releaseChoices} value={releaseChoices[index]}
      change={label=>setAccess(launchKeys[releaseChoices.indexOf(label)])}/>
    <p>{pricingCopy[index]}</p>
    <label className="cf-stack cf-gap">Launch pitch
      <textarea maxLength={120} rows={2} value={pitch} placeholder={state.founder.mission || 'Introduce your model'} onChange={e=>write(e.currentTarget.value)}/>
    </label>
    <Range min={0} max={30} value={delay} onChange={defer} label="Days until launch" suffix="d"/>
    {!hidden&&<>
      <Range min={5} max={100} value={price} onChange={setPrice} label="Pro price per month" suffix=" USD" tone="gold"/>
      <Row label="Ultra price per month">{money(price*10)}</Row>
      <label className="cf-stack cf-gap">Marketing budget in USD
        <input type="text" inputMode="numeric" value={budget} onFocus={e=>e.currentTarget.select()} onChange={e=>buy(e.currentTarget.value.replace(/[^0-9]/g,'').slice(0,7))}/>
      </label>
      <p>Pay now. Spend up to $1M. {model.release?'A repeat launch needs paid promotion to attract viewers.':'Your first launch earns some organic reach even at $0.'}</p>
      {model.release&&!plan.budget&&<p className="cf-alert">This relaunch has no advertising reach.</p>}
      {!!state.liveId&&state.liveId!==model.id&&<p>Replaces {metrics.live.name} as the live model.</p>}
      <Metrics items={[['New capacity',count(preview.tokens)+' t/s'],['New demand',count(preview.demand)+' t/s'],['New uptime',pct(preview.uptime)]]}/>
      {preview.tokens<preview.demand&&<p className="cf-alert">This model cannot meet current demand with the selected capacity.</p>}
      <Range label="Inference" value={100-state.allocation} tone="sky" onChange={value=>dispatch({type:'allocate',value:100-value})}/>
    </>}
    <Command action={{type:'launch',plan}} after={done}><Rocket size={16}/>{prompt}</Command>
  </section>
}

function LaunchStatus(){
  const {state,marketing}=useLab()
  const next=state.launch, last=state.lastLaunch
  const model=state.models.find(m=>m.id===(next??last)?.id)
  if(next)return <section className="cf-card cf-focus">
    <h4>{next.access==='private'?'Private demo':'Scheduled launch'} · {model?.name}</h4>
    <Row label={dateLabel(next.day)}>{next.day-state.day}d left</Row>
    <p>{releaseChoices[launchKeys.indexOf(next.access)]} · {money(next.budget)} campaign</p>
    {next.pitch&&<p>{next.pitch}</p>}
    <Command action={{type:'cancelLaunch'}} variant="danger" confirm="Cancel and recover 75% of the marketing budget?">Cancel launch</Command>
  </section>
  if(!last||last.access==='private')return null
  const active=state.day-last.day<3
  return <section className="cf-card">
    <div className="cf-pair"><h4>{model?.name}</h4><Tag tone={active?'mint':'sky'}>{active?'Launch day '+(state.day-last.day+1)+' / 3':'Launch report'}</Tag></div>
    <Metrics items={[['Viewers',count(last.viewers)],['Signups',count(last.signups)],['Positive',pct(last.sentiment)]]}/>
    <details><summary>Audience reviews</summary>
      {audienceNotes(state).map(([name,review])=><p key={name}><b>{name}</b> {review}</p>)}
    </details>
  </section>
}

function ReleaseAction({model}:{model:Model}){
  const {state}=useLab()
  const [show,offer]=useState(false)
  if(state.launch)return null
  return show?<ScheduleLaunch model={model} done={()=>offer(false)}/>:
    <button className={model.id===state.liveId?'':'primary'} onClick={()=>offer(true)}><Rocket size={16}/>{model.release?'Plan relaunch':'Plan launch'}</button>
}

function PlaygroundLink(){
  const {playground,marketing}=useLab()
  return <><button onClick={playground}><FlaskConical size={16}/>Open playground</button>
    <button onClick={marketing}><Megaphone size={16}/>Marketing campaigns</button></>
}

const bySpecialty:Record<Specialization,string>={
  Language:'General knowledge and writing',
  Reasoning:'Hard science and math',
  Coding:'Programming and debugging',
  Image:'Visual art and design',
  Video:'Short films and motion',
  Audio:'Sound and music',
  Multimodal:'Combined text and media',
  Science:'Scientific discovery and simulation',
  Robotics:'Planning and machine perception',
  Agents:'Multi-step work and tools',
}
function NewRun(){
  const {state,metrics,open,global,institute}=useLab()
  const latest=state.models[state.models.length-1]
  const families=[...new Set(state.models.map(m=>m.family||m.name))]
  const [config, setConfig] = useState<ModelConfig>(()=>quickDraft.get(state)??({
    name:'', architecture:'Dense', size:'7B', specialty:'Language', family:'', version:'1.0',
    mix:{web:35,code:35,books:20,synthetic:10}, rlhf:true, lr:1,
  }))
  useLayoutEffect(()=>{quickDraft.delete(state)},[state])
  const original = useRef(config.mix)
  function edit(changes:Partial<ModelConfig>){
    setConfig(last=>{
      const next={...last,...changes}
      if(next.profile?.teacher && !state.models.some(m=>m.id===next.profile?.teacher&&eligibleTeacher(m,next))){
        next.profile={...next.profile,teacher:undefined}
      }
      return next
    })
  }
  const profile=config.profile??standard
  const designStats=design(config)
  const teachers=state.models.filter(m=>eligibleTeacher(m,config))
  const updateDesign=(values:Partial<Profile>)=>edit({profile:{...profile,...values}})
  const needsNetwork=(config.size!=='7B'||config.architecture==='MoE')&&!operating(state,'switch')&&!metrics.fleetRacks
  const needsStudy=config.size==='100T'&&(state.frontier?.stage??0)<3
  const trial=experimentalGate(state,config.size)
  const memoryFloor=parameters[config.size]>=5000?parameters[config.size]:0
  const missingSkill=Math.max(0,science[config.size]-metrics.skill.research)
  const factor=(n:number)=>Number(n.toFixed(2))+'×'
  const cost = money(trainCost(config,state))
  const estimate=trainDays(state,config)
  const days = duration(estimate)
  const need = memoryNeed(state,config)
  const specialty=config.specialty??'Language'
  const workload=workloads[specialty]
  const ready=latest&&latest.id!==state.liveId&&!latest.release
  const action:Action={type:'train',config:{...config,name:config.name.trim(),family:(config.family?.trim()||config.name.trim()).slice(0,24),version:config.version?.trim()}}
  return <>
    {ready&&!state.launch&&<section className="cf-card cf-focus">
      <div className="cf-row">
        <Mark icon={CircleCheck}/>
        <div><h4>{latest.name} · {latest.size}</h4><small>Ready for testing · {latest.scores.elo} Elo</small></div>
      </div>
      <PlaygroundLink/>
      <ReleaseAction model={latest}/>
    </section>}
    <LaunchStatus/>
    {!metrics.compute&&<section className="cf-card cf-warning">
      <h4>Compute required</h4>
      <p>{metrics.reservedCompute>0?'Dispatch is using the shared GPU pool. Reduce the reservation or add capacity.':'Install a rig here or connect a rack in a compute hall.'}</p>
      <div className="cf-actions">
        <button onClick={()=>open('build')}><Server size={16}/>Build equipment</button>
        {metrics.reservedCompute>0?<button onClick={()=>global('infra')}>Dispatch</button>:
          <button onClick={()=>global('works','rack')}><HardHat size={16}/>Add hall rack</button>}
      </div>
    </section>}
    <section className="cf-card">
      <div className="cf-pair"><h3>New training run</h3><Tag tone="gold">{config.size} · {config.architecture}</Tag></div>
      <button onClick={()=>{quickDraft.set(state,config);window.dispatchEvent(new Event('cf:quick'))}}><Zap size={15}/>Quick create</button>
      <div className="cf-model-fields">
        <label className="cf-stack cf-gap">Model name
          <input type="text" value={config.name} maxLength={32} autoComplete="off"
            onChange={e=>edit({name:e.currentTarget.value})} placeholder="Name your model"/>
        </label>
        <label className="cf-stack cf-gap">Specialization
          <select value={specialty} onChange={e=>edit({specialty:e.currentTarget.value as Specialization})}>
            {specialties.map(sp=><option key={sp} value={sp}>{sp}</option>)}
          </select>
        </label>
      </div>
      <Command action={action}><BrainCircuit size={17}/>Start training · {cost}{days==='Paused'?'':' · '+days}</Command>
      <div className="cf-training-spec">
        <Metrics items={[['Reach',factor(workload.reach*designStats.reach)],['Serving VRAM',count(need)+' GB'],['Demand',factor(workload.demand*designStats.load)]]} />
        {need>metrics.memory && <p className="cf-alert">Serving this model will exceed available VRAM and reduce throughput.</p>}
      </div>
      {!state.models.length && config.size==='7B' && <p className="cf-strong">Discounted first 7B run. No staff required.</p>}
      {!Number.isFinite(estimate)&&metrics.compute>0&&<p className="cf-alert">Check the training allocation below.</p>}
      <p>{bySpecialty[specialty]} · {config.rlhf?'RLHF on':'RLHF off'}</p>
    </section>
    <details className="cf-tune">
      <summary><ChevronsUpDown size={16}/>Family &amp; architecture <b>{config.size}</b></summary>
      <section className="cf-card">
        <div className="cf-family">
          <label>Family<input type="text" maxLength={24} value={config.family} placeholder={config.name||'Model name'} onChange={e=>edit({family:e.currentTarget.value})}/></label>
          <label>Version<input type="text" maxLength={12} value={config.version} onChange={e=>edit({version:e.currentTarget.value})}/></label>
        </div>
        {families.length>0&&<label className="cf-stack cf-gap">Continue a model family
          <select value={families.includes(config.family||'')?config.family:''} onChange={e=>edit({family:e.currentTarget.value.slice(0,24)})}>
            <option value="">New family</option>
            {families.map(f=><option key={f}>{f}</option>)}
          </select>
          <p>Playground feedback from this family helps the next version.</p>
        </label>}
        <b>Parameters</b>
        <Options label="Parameter count" choices={sizes} value={config.size}
          change={size=>edit(parameters[size]>=1800?{size,architecture:'MoE'}:{size})}/>
        <p className={science[config.size]>metrics.skill.research?'cf-alert':''}>
          {science[config.size] ? 'Research skill '+metrics.skill.research+' / '+science[config.size]+' required' : '7B is available at any research skill level.'}
        </p>
        {missingSkill>0&&<div className="cf-actions">
          <button onClick={()=>open('team')}>Hire scientists · +{count(missingSkill)} needed</button>
          {institute&&<button onClick={()=>institute()}>University</button>}
        </div>}
        {needsNetwork&&<button onClick={()=>open('build')}>Install an InfiniBand switch</button>}
        {memoryFloor>0&&<p className={metrics.memory<memoryFloor?'cf-alert':''}>Training memory · {count(metrics.memory)} / {count(memoryFloor)} GB</p>}
        {metrics.memory<memoryFloor&&<button onClick={()=>global('fleet')}>Add capacity · {count(memoryFloor-metrics.memory)} GB needed</button>}
        {needsStudy&&<button onClick={()=>global('frontier')}>Complete independent safety trials</button>}
        {trial&&institute&&<button onClick={()=>institute('trials')}>{trial}</button>}
        <b>Architecture</b>
        {parameters[config.size]>=1800?<p>Mixture of experts (MoE) required for {config.size}.</p>:
          <Options label="Architecture" choices={['Dense','MoE'] as const} value={config.architecture}
            change={architecture=>edit({architecture})}/>}
        <p>Mixture of experts uses a subset of parameters per token. MoE and models above 7B need an InfiniBand switch or a global rack.</p>
      </section>
    </details>
    <details className="cf-tune">
      <summary><ChevronsUpDown size={16}/>Personality &amp; distillation <b>{profile.context}K</b></summary>
      <section className="cf-card">
        <div className="cf-model-fields">
          <label className="cf-stack cf-gap">Personality
            <select aria-label="Personality" value={profile.voice} onChange={e=>updateDesign({voice:e.currentTarget.value as Profile['voice']})}>
              {voices.map(v=><option key={v}>{v}</option>)}
            </select>
          </label>
          <label className="cf-stack cf-gap">Memory
            <select aria-label="Memory" value={profile.memory} onChange={e=>updateDesign({memory:e.currentTarget.value as Profile['memory']})}>
              {memories.map(v=><option key={v}>{v}</option>)}
            </select>
          </label>
          <label className="cf-stack cf-gap">Context window
            <select aria-label="Context window" value={profile.context} onChange={e=>updateDesign({context:Number(e.currentTarget.value) as Profile['context']})}>
              {contexts.map(v=><option key={v} value={v}>{v}K tokens</option>)}
            </select>
          </label>
          <label className="cf-stack cf-gap">Agents
            <select aria-label="Agents" value={profile.agents} onChange={e=>updateDesign({agents:Number(e.currentTarget.value) as Profile['agents']})}>
              {agents.map(v=><option key={v} value={v}>{v||'Off'}</option>)}
            </select>
          </label>
        </div>
        <p>{({Neutral:'A balanced voice for any specialty.',Concise:'Short answers reduce serving demand. Best for code, robots and agents.',Socratic:'Guided questions improve reasoning. Best for language, reasoning and science.',Creative:'Imaginative answers cost more to serve. Best for media and multimodal models.'})[profile.voice]}</p>
        <p>Memory boosts signups. Longer context improves reasoning and agents help coding. All three cost more GPU time and VRAM. Recall is simulated in the Playground.</p>
        <label className="cf-stack cf-gap">Distillation teacher
          <select aria-label="Distillation teacher" value={profile.teacher??''} onChange={e=>updateDesign({teacher:Number(e.currentTarget.value)||undefined})}>
            <option value="">Train independently</option>
            {teachers.map(m=><option key={m.id} value={m.id}>{m.name} · {m.size}</option>)}
          </select>
        </label>
        <p>{teachers.length?'Transfer skills from a larger model for 40% less training time and a higher upfront fee.':'Train a larger model in this specialty to teach smaller versions.'}</p>
        <Metrics items={[['Data fee',factor(designStats.cost)],['Run time',factor(designStats.duration)],['VRAM',factor(designStats.ram)]]}/>
      </section>
    </details>
    <details className="cf-tune">
      <summary><ChevronsUpDown size={16}/>Dataset mix &amp; learning rate <b>{config.lr}×</b></summary>
      <section className="cf-card">
        <div className="cf-mix">{mixFields.map(([key,,tone])=>
          <span key={key} style={{...accent(tone),width:config.mix[key]+'%'}}/>)}</div>
        <div className="cf-stack cf-gap" onPointerDown={()=>{original.current=config.mix}} onKeyDown={()=>{original.current=config.mix}}>
          {mixFields.map(([key,label,tone])=>
          <Range key={key} label={label} tone={tone} value={config.mix[key]}
            onChange={value=>edit({mix:rebalance(original.current,key,value)})}/>)}</div>
        <p>Code improves programming scores. Licensed text limits copyright risk. Too much synthetic data can cause model collapse.</p>
        {config.mix.synthetic>40 && <p className="cf-alert">Model collapse risk. Lower synthetic data to 40% or less.</p>}
        <div className="cf-rule"/>
        <Switch label="Post-training RLHF" hint="Fine-tune with human feedback to improve safety."
          on={config.rlhf} change={()=>edit({rlhf:!config.rlhf})}/>
      </section>
      <section className="cf-card">
        <LearningRate value={config.lr} change={lr=>edit({lr})}/>
      </section>
    </details>
  </>
}
function Allocation(){
  const {state,metrics,dispatch}=useLab()
  return <section className="cf-card">
    <h4>Compute allocation</h4>
    {state.frontier?.auto&&<p>Global auto split is on. Moving the slider switches to manual control.</p>}
    {metrics.fleetSites>0&&<p>The slider controls shared GPUs. Dedicated campuses keep their assigned workload.</p>}
    <Range label="Training" value={state.allocation} tone="purple"
      onChange={value=>dispatch({type:'allocate',value})}/>
    <Row label="Inference">{100-state.allocation}%</Row>
    <Metrics items={[['Training',count(metrics.trainingCompute)+' CU'],['Inference',count(metrics.tokens)+' t/s'],['Demand',count(metrics.demand)+' t/s']]}/>
    {metrics.tokens < metrics.demand && <p className="cf-alert">Allocate more to inference to meet demand.</p>}
  </section>
}
function Training(){
  const {state,metrics,dispatch}=useLab()
  const job=state.training
  if (!job) return <><NewRun/><Allocation/></>
  return <>
    <LaunchStatus/>
    <section className="cf-card">
      <div className="cf-pair">
        <div><h3>{job.name} · {job.size}</h3><small>{job.specialty??'Language'} · {job.architecture} {job.rlhf?'· RLHF':''}</small></div>
        <Tag tone="purple">{duration(metrics.daysLeft)}{Number.isFinite(metrics.daysLeft) && metrics.daysLeft>0?' left':''}</Tag>
      </div>
      <Row label="Training progress">{Math.floor(job.progress)}%</Row>
      <Meter value={job.progress} tone="purple"/>
      <Row label="Training loss">{job.loss[job.loss.length-1]?.toFixed(3) ?? '—'}</Row>
      <LossChart data={job.loss}/>
      {job.spikes>0 && <p className="cf-alert">Loss spikes during this run · {job.spikes}</p>}
      <LearningRate value={job.lr} change={value=>dispatch({type:'lr',value})}/>
    </section>
    <Allocation/>
    <section className="cf-card">
      <h4>Dataset mix</h4>
      {mixFields.map(([key,label,tone])=><Row key={key} label={label}>
        <span className="cf-accent" style={accent(tone)}>{job.mix[key]}%</span>
      </Row>)}
    </section>
    <Command action={{type:'cancelTraining'}} variant="danger"
      confirm="Stop training and lose all progress? The data cost is nonrefundable.">Cancel training</Command>
  </>
}
function ModelCard({model}:{model:Model}){
  const {state,metrics}=useLab()
  const [edit,editing]=useState(false)
  const [name,rename]=useState(model.name)
  const live=model.id===state.liveId
  const mem=memoryNeed(state,model)
  const s=model.scores
  return <section className={'cf-card'+(live?' cf-focus':'')}>
    <div className="cf-pair">
      <div><h4>{model.name} · {model.size}</h4>
        <small>{model.specialty??'Language'} · {model.architecture}{model.rlhf?' · RLHF':''}</small></div>
      {live?<Tag><Check size={12}/>Live</Tag>:<Tag tone="purple">Trained</Tag>}
    </div>
    <p>{model.family||model.name} {model.version} · {dateLabel(model.day)}</p>
    {model.profile&&<p>{model.profile.voice} · {model.profile.memory} memory · {model.profile.context}K context · {model.profile.agents} agents{model.profile.teacher?' · Taught by '+state.models.find(m=>m.id===model.profile?.teacher)?.name:''}</p>}
    <Metrics items={[['MMLU',s.mmlu],['SWE',s.swe],['GPQA',s.gpqa],['Arena Elo',s.elo]]}/>
    <p className={mem>metrics.memory?'cf-alert':''}>{count(mem)} GB required · {count(metrics.memory)} GB available</p>
    {mem>metrics.memory&&<p className="cf-alert">Insufficient VRAM will slow inference.</p>}
    {model.feedback&&<p>Tests · {model.feedback.helpful} helpful / {model.feedback.flagged} flagged</p>}
    {model.release&&<p>{model.release.access==='open'?'Open weights':'Commercial'} · {money(model.release.price)} Pro · {count(model.release.signups)} launch signups</p>}
    {edit?<div className="cf-stack">
      <label>New model name<input type="text" maxLength={32} value={name} onChange={e=>rename(e.currentTarget.value)}/></label>
      <Command action={{type:'rename',id:model.id,name}} after={()=>editing(false)}>Save name</Command>
      <button onClick={()=>editing(false)}>Cancel</button>
    </div>:<button onClick={()=>{editing(true);rename(model.name)}}><Pencil size={15}/>Rename</button>}
    <ReleaseAction model={model}/>
  </section>
}

function Library(){
  const {state}=useLab()
  if(!state.models.length)return <section className="cf-card">
    <div className="cf-row"><Mark icon={BrainCircuit}/><h4>No trained models yet</h4></div>
    <p>Finish a training run and test your model here before you launch it.</p>
  </section>
  return <>
    <PlaygroundLink/>
    <LaunchStatus/>
    <p>A public launch sets the live model and enters it in the Arena rankings.</p>
    {state.models.slice().reverse().map(model=><ModelCard key={model.id} model={model}/>)}
  </>
}
function ResearchLab(){
  const {state,metrics}=useLab()
  return <>
    <Metrics items={[['CUDA skill',Math.floor(metrics.skill.cuda)],['VRAM used',count(metrics.requiredMemory)+' GB'],['Throughput',count(metrics.tokens)+' t/s']]}/>
    <p>Hire CUDA engineers to unlock optimizations. Research improves inference for every model.</p>
    {(Object.keys(technologies) as Research[]).map(tech=>{
      const { name,description,cost }=technologies[tech]
      const unlocked=state.research.includes(tech)
      return <section className="cf-card" key={tech}>
        <div className="cf-pair">
          <div className="cf-row"><Mark icon={tech==='speculative'?Gauge:MemoryStick} tone="purple"/><h4>{name}</h4></div>
          {unlocked && <Tag><Check size={12}/>Active</Tag>}
        </div>
        <p>{description}</p>
        {!unlocked && <Command action={{type:'research',tech}}><FlaskConical size={16}/>Research · {money(cost)}</Command>}
      </section>
    })}
  </>
}
function Ranking(){
  const {state,metrics}=useLab()
  return <>
    <section className="cf-card cf-focus">
      <div className="cf-row"><Mark icon={Trophy} tone="gold"/>
        {state.liveId?<div><h3>#{metrics.rank} · {metrics.live.name}</h3><small>{metrics.live.scores.elo} Arena Elo</small></div>:<div><h3>Unranked</h3><small>Launch a public model to enter Arena.</small></div>}
      </div>
      <p>{state.won?'You reached #1 and earned a wave of new subscribers. Keep your lead as rivals release new models.':'Take the #1 spot in Arena Elo to attract a wave of new subscribers.'}</p>
    </section>
    <table className="cf-table">
      <thead><tr><th>Lab / model</th><th>MMLU</th><th>SWE</th><th>GPQA</th><th>Elo</th></tr></thead>
      <tbody>{leaderboard(state).map(({name,model,scores:s,offices,price},i)=><tr className={s===metrics.live.scores?'mine':''} key={i}>
        <td><b>{name}</b><br/><small>{model}</small>{!!price&&<small className="cf-market">{money(price)} · {offices} {offices===1?'office':'offices'}</small>}</td>
        <td>{s.mmlu}</td><td>{s.swe}</td><td>{s.gpqa}</td><td><b>{s.elo}</b></td>
      </tr>)}</tbody>
    </table>
    <section className="cf-card">
      <h4>Benchmark guide</h4>
      <Row label="MMLU">General reasoning</Row>
      <Row label="SWE-Bench">Coding</Row>
      <Row label="GPQA">Science</Row>
      <Row label="Arena Elo">Overall ranking</Row>
    </section>
  </>
}
function Models(){
  const {state,institute}=useLab()
  return <Tabs preserve={0} runActive={!!state.training} items={[
    ['Training',<Training/>],['Library',<Library/>],['Research',<><Gateway page="frontier" title="AGI research" caption="Five trillion to 100T parameters"/>
      {institute&&<button className="cf-list cf-link" onClick={()=>institute()}><Mark icon={GraduationCap} tone="sky"/><span><b>AI university</b><small>Hire research teams · 250T to 1Q trials</small></span><ChevronRight size={17}/></button>}
      <ResearchLab/></>],['Rankings',<Ranking/>],
  ]}/>
}

const roles: Record<Role,[LucideIcon,Tone,string]> = {
  research:[GraduationCap,'purple','Improves training speed and benchmark scores. Unlocks larger models.'],
  cuda:[Cpu,'sky','Raises token throughput, reduces memory overhead and unlocks research.'],
  tech:[Wrench,'gold','Repairs equipment, prevents failures and lowers cooling costs.'],
  safety:[ShieldCheck,'mint','Limits jailbreaks, hallucinations and regulatory risk.'],
  sales:[Handshake,'mint','Unlocks enterprise API contracts and reduces churn.'],
}
function Person({ person, candidate=false }: {person:Staff; candidate?:boolean}){
  const {state,metrics,open}=useLab()
  const {id,name,role,skill,salary,trait,resume,morale}=person
  const [icon,tone,description]=roles[role]
  const grant = state.computeGrants[id]
  return <section className="cf-card">
    <div className="cf-pair cf-applicant">
      <div className="cf-row">
        <StaffPhoto person={person} size={50}/>
        <div><h4>{name}</h4><small>{roleNames[role]}</small></div>
      </div>
      <div className="cf-ability" style={accent(tone)}>
        <small>Skill</small><b>{skill}</b>
        <Meter tone={tone} value={skill}/>
      </div>
    </div>
    <p>{resume}</p>
    <div className="cf-row"><Tag tone={tone}>{trait}</Tag><small>{traitEffect[trait]}</small></div>
    <p className="cf-role"><Mark icon={icon} tone={tone}/>{description}</p>
    <Metrics items={[['Salary / mo',money(salary)],['Morale',pct(morale)],['Team skill',metrics.skill[role]]]}/>
    {grant>state.day && <p className="cf-strong">5% compute grant until {dateLabel(grant)}</p>}
    {candidate?
      <Command action={{type:'hire',id}}>Hire · {money(salary)} signing fee</Command>
    : <>
      <Command action={{type:'raise',id}}>Raise salary 15% · +20 morale</Command>
      <Command variant="danger" action={{type:'fire',id}} confirm={'Dismiss '+name+' from the team?'}
        after={()=>open('team')}>Dismiss</Command>
    </>}
  </section>
}

function Offer(){
  const { state }=useLab()
  const {poach}=state
  const person = state.staff.find(p=>p.id===poach?.id)
  if (!poach || !person) return null
  return <section className="cf-card cf-warning">
    <div className="cf-row"><Mark icon={AlertTriangle} tone="gold"/>
      <div><h4>Competing offer</h4><small>Respond before {dateLabel(poach.deadline)}</small></div>
    </div>
    <p>{poach.rival} is recruiting {person.name}, your {roleNames[person.role]} with skill {person.skill}. Make a counteroffer to keep them.</p>
    <Command action={{type:'counter',offer:'raise'}}>Raise salary 25% · {money(person.salary*1.25)}/mo</Command>
    <Command variant="" action={{type:'counter',offer:'bonus'}}>Pay bonus · {money(counterCost(state,'bonus'))}</Command>
    <Command variant="" action={{type:'counter',offer:'compute'}}>Reserve 5% compute for 60 days</Command>
    <Command variant="danger" action={{type:'counter',offer:'decline'}}
      confirm={'Let '+person.name+' join '+poach.rival+'?'}>Decline</Command>
  </section>
}
function Recruit(){
  const { state,marketing }=useLab()
  const [role,setRole]=useState<Role|''>('')
  const market=state.candidates.filter(p=>!role || p.role===role)
  return <>
    <label className="cf-row">
      <select value={role} onChange={e=>setRole(e.currentTarget.value as Role|'')} aria-label="Filter by specialty">
        <option value="">All specialties</option>
        {(Object.keys(roleNames) as Role[]).map(key=><option key={key} value={key}>{roleNames[key]}</option>)}
      </select>
    </label>
    <button className="cf-marketing" onClick={marketing}><Megaphone size={16}/>Hire marketing team<ChevronRight size={16}/></button>
    {market.map(person=><Person key={person.id} person={person} candidate/>)}
    {!market.length && <p>No candidates available for this selection. Refresh the market to see new résumés.</p>}
    <Command variant="" action={{type:'refresh'}}><RefreshCw size={15}/>Refresh market · $8K</Command>
  </>
}
function Roster(){
  const { state,metrics,open,marketing,operations }=useLab()
  const morale=state.staff.reduce((n,p)=>n+p.morale,0)/state.staff.length
  return <>
    <Metrics items={[['People',state.staff.length+(state.marketing?.staff.length??0)],['Avg. morale',state.staff.length?pct(morale):'—'],['Payroll / mo',money(metrics.payroll)]]}/>
    <button onClick={operations}><BriefcaseBusiness size={16}/>Departments &amp; promotions</button>
    <button onClick={marketing}><Megaphone size={16}/>Marketing team · {state.marketing?.staff.length??0}</button>
    <p>Select a specialist to manage pay. Higher morale boosts effective skill.</p>
    {state.staff.map(person=>{
      return <button className="cf-list" key={person.id} onClick={()=>open('staff',person.id)}>
        <span className="cf-row"><StaffPhoto person={person} size={38}/>
          <span>{person.name}<small>{roleNames[person.role]} · {person.skill}</small></span>
        </span>
        <span className="cf-row"><Tag tone={person.morale<60?'gold':'mint'}><Heart size={12}/>{pct(person.morale)}</Tag><ChevronRight size={16}/></span>
      </button>
    })}
  </>
}
function Team(){
  const {state}=useLab()
  return <Tabs items={[
    ['Recruit',<Recruit/>],['Team',<Roster/>],
    [state.poach?'Offers (1)':'Offers',state.poach?<Offer/>:<section className="cf-card">
      <div className="cf-row"><Mark icon={BriefcaseBusiness}/><h4>No competing offers</h4></div>
      <p>Rivals may approach your specialists. Check the news feed and counter their offers before the deadline.</p>
    </section>],
  ]} initial={state.poach?2:0}/>
}
function StaffProfile(){
  const {state,selectedId,open}=useLab()
  const person=state.staff.find(p=>p.id===selectedId)
  return <>
    {state.poach?.id===selectedId && <Offer/>}
    {person?<Person person={person}/>:<p>This person has left your lab.</p>}
    <button onClick={()=>open('team')}><UsersRound size={16}/>Manage specialists</button>
  </>
}

const tiers:Record<Tier,[string,string,Tone]>={
  free:['Free','Ad-supported discovery and viral growth.','sky'],
  pro:['Pro','Paid subscriptions for everyday users.','mint'],
  ultra:['Ultra','High-demand subscribers with heavier usage.','purple'],
}
function Subscriptions(){
  const { state,metrics }=useLab()
  const prices=planPrices(state)
  return <>
    <p>{state.liveId?'Set new prices through a model launch.':'Choose tiers now. Subscriptions start with your first public launch.'}</p>
    <Metrics items={[['Subscribers',count(metrics.users)],['Uptime',metrics.uptime.toFixed(2)+'%'],['Consumer MRR',money(metrics.mrr-metrics.enterprise-metrics.otherRevenue)]]}/>
    {(Object.keys(tiers) as Tier[]).map(tier=>{
      const [label,hint,tone]=tiers[tier]
      const active=state.tiers[tier]
      return <section className="cf-card" key={tier}>
        <div className="cf-pair">
          <div className="cf-row"><Mark tone={tone} icon={tier==='free'?Megaphone:UsersRound}/>
            <div><h4>{label}</h4><small>{tier==='free'?'$0.36 ad revenue / user':money(prices[tier])+' / month'}</small></div>
          </div>
          <Tag tone={active?'mint':'gold'}>{active?'Open':'Closed'}</Tag>
        </div>
        <p>{hint}</p>
        <Row label={count(state.users[tier])+' users'}>{money(metrics.revenue[tier])}/mo</Row>
        <Command action={{type:'tier',tier,enabled:!active}} variant={active?'':'primary'}
          confirm={active?'Closing this tier will remove all '+count(state.users[tier])+' '+label+' users.':undefined}>
          {active?'Close':'Open'} {label} tier
        </Command>
      </section>
    })}
  </>
}

function ApiContracts(){
  const { state,metrics }=useLab()
  return <>
    <Gateway page="enterprise" title="Enterprise partnerships" caption="Phone makers · Major brands · Public sector" initial="phones"/>
    <Metrics items={[['API revenue',money(metrics.enterprise)],['Uptime',metrics.uptime.toFixed(2)+'%'],['Sales skill',metrics.skill.sales]]}/>
    <p>Hire sales specialists to qualify. Each day below a contract’s uptime target costs 1/30 of its monthly penalty.</p>
    {contracts.map(c=>{
      const active=state.contracts.includes(c.id)
      const demand=metrics.demand+(active?0:c.demand)
      const breach=100*metrics.tokens/demand<c.sla
      return <section className={'cf-card'+(active?(breach?' cf-warning':' cf-focus'):'')} key={c.id}>
        <div className="cf-pair">
          <div className="cf-row"><Mark icon={Handshake} tone={active?'mint':'sky'}/><h4>{c.name}</h4></div>
          <b className="cf-strong">{money(c.fee)}/mo</b>
        </div>
        <Metrics items={[['API demand',count(c.demand)+' t/s'],['SLA',c.sla+'%'],['Penalty / mo',money(c.penalty)]]}/>
        {breach?<p className="cf-alert">{active?'SLA breach.':'Signing will exceed capacity.'} Increase inference by {count(Math.ceil(c.sla*demand/100-metrics.tokens))} tokens/s to meet this SLA.</p>
        :active?<p className="cf-strong">Live · SLA met</p>:null}
        {active?<Command variant="danger" action={{type:'cancelContract',id:c.id}}
          confirm={'Give up '+money(c.fee)+' in monthly revenue?'}>End contract</Command>
        :<Command action={{type:'sign',id:c.id}} confirm={breach?'Sign despite the expected penalty?':undefined}>Sign contract</Command>}
      </section>
    })}
    <Allocation/>
  </>
}

function CashTrend(){
  const {state:s}=useLab()
  const snapshots=s.campaign?.history.filter(row=>row.day<s.day).slice(-12)??[]
  const history=[...snapshots,{cash:s.cash,day:s.day}]
  const low=Math.min(...history.map(r=>r.cash)),high=Math.max(...history.map(r=>r.cash))
  const first=history[0]
  const span=high-low
  if(!snapshots.length)return null
  // Use actual day offsets: the last interval may cover less than a full week.
  const points=history.map(r=>[4+272*(r.day-first.day)/(s.day-first.day),span?5+51*(high-r.cash)/span:30])
  const gain=s.cash-first.cash
  return <section className="cf-card cf-history">
    <div className="cf-pair"><h4>Cash history</h4><b className={gain<0?'cf-loss':'cf-strong'}>{gain>0?'+':''}{money(gain)}</b></div>
    <svg viewBox="0 0 280 61" role="img" aria-label={'Cash from '+money(first.cash)+' to '+money(s.cash)} style={accent(gain<0?'coral':'mint')}>
      {[5,30,56].map(y=><path d={'M4 '+y+'h272'} key={y} stroke="#42535b" strokeDasharray="3 4"/>)}
      <polyline fill="none" stroke="currentColor" strokeWidth="2" points={points.join(' ')}/>
      {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i===points.length-1?3.5:2} fill="currentColor"/>)}
    </svg>
    <div className="cf-pair"><small>{dateLabel(first.day)} · {money(first.cash)}</small><small>Now · {money(s.cash)}</small></div>
  </section>
}
function Overview(){
  const { state,metrics:m }=useLab()
  const rescue=rescueOffer(state)
  const revenue:[string,number,Tone][]=[
    ['Free ads',m.revenue.free,'sky'],['Pro',m.revenue.pro,'mint'],
    ['Ultra',m.revenue.ultra,'purple'],['Enterprise',m.enterprise,'gold'],['Global operations',m.otherRevenue,'mint'],
  ]
  return <>
    <section className="cf-card cf-focus">
      <div className="cf-row"><Mark icon={ChartNoAxesCombined}/>
        <div><h4>Monthly forecast</h4><small>Based on current capacity and demand</small></div>
      </div>
      <Metrics items={[['Cash',money(state.cash)],['Revenue',money(m.mrr)],['Net income',
        <span className={m.net<0?'cf-loss':'cf-strong'}>{m.net>0?'+':''}{money(m.net)}</span>]]}/>
      {!state.campaign?.unlimited&&<>
        <div className="cf-rule"/>
        <Row label="Cash in 30 days"><span className={state.cash+m.net<0?'cf-loss':''}>{money(state.cash+m.net)}</span></Row>
        {m.net<0 && <p className="cf-alert">Cash runway · {count(Math.max(0,Math.floor(30*state.cash/-m.net)))} days</p>}
        <p>Excludes one-time payments.</p>
      </>}
    </section>
    {state.cash<rescue.threshold && <section className="cf-card cf-warning">
      <h4>Emergency funding</h4>
      <p>Clear debt and receive {money(rescue.amount)} in exchange for losing 20% of subscribers. Available once every 30 days.</p>
      <Command action={{type:'rescue'}} confirm="Proceed with restructuring?">Restructure lab</Command>
    </section>}
    <CashTrend/>
    <section className="cf-card">
      <h4>Recurring revenue</h4>
      {m.mrr>0 && <div className="cf-mix">{revenue.map(([name,value,tone])=>
        <span key={name} style={{...accent(tone),width:(100*value/m.mrr)+'%'}}/>)}</div>}
      {revenue.map(([name,value,tone])=><Row label={<span className="cf-accent" style={accent(tone)}>{name}</span>} key={name}>{money(value)}</Row>)}
      <div className="cf-rule"/>
      <Row label="Total MRR">{money(m.mrr)}</Row>
    </section>
    <section className="cf-card">
      <h4>Operating expenses</h4>
      <Row label="Salaries incl. CEO">{money(m.payroll)}</Row>
      {!!m.distribution&&<Row label="Distribution & service">{money(m.distribution)}</Row>}
      <Row label="Tax">{money(m.tax)}</Row>
      <Row label="Grid power & fuel">{money(m.utility)}</Row>
      <Row label="Equipment upkeep">{money(m.upkeep)}</Row>
      <Row label="Global operations">{money(m.expansionExpenses)}</Row>
      <Row label="SLA penalties">{money(m.penalties)}</Row>
      <div className="cf-rule"/>
      <Row label="Total / month">{money(m.mrr-m.net)}</Row>
    </section>
    <Allocation/>
  </>
}
function Finance(){
  return <Tabs items={[
    ['Overview',<Overview/>],['Subscriptions',<Subscriptions/>],['Enterprise',<ApiContracts/>],
  ]}/>
}
const effectLabels = {
  shortage:'GPU shortage',heatwave:'Heatwave',viral:'Viral traffic',outage:'Grid outage',open:'Open-source breakthrough',
}
function Feed(){
  const { state,open,jump }=useLab()
  const [filter,setFilter] = useState<'All'|'Alerts'|'Good news'>('All')
  const news = state.news.filter(n=>filter==='All'||n.kind===(filter==='Alerts'?'bad':'good'))
  const active = (Object.keys(effectLabels) as (keyof typeof effectLabels)[]).filter(k=>(state.effects[k]??0)>state.day)
  return <>
    {state.poach && <button className="cf-list" onClick={()=>open('team')}>
      <span className="cf-row"><Mark icon={AlertTriangle} tone="gold"/>
        <span>Competing offer<small>Respond by {dateLabel(state.poach.deadline)}</small></span>
      </span><ChevronRight size={16}/>
    </button>}
    {active.length>0 && <section className="cf-card">
      <div className="cf-row"><Zap size={16} className="cf-alert"/><h4>Market conditions</h4></div>
      {active.map(k=><Row key={k} label={effectLabels[k]}>{state.effects[k]!-state.day}d left</Row>)}
    </section>}
    <div className="cf-pair cf-bulletin"><h3>Daily brief</h3><small>{dateLabel(state.day)}</small></div>
    <Options label="News filter" choices={['All','Alerts','Good news'] as const} value={filter} change={setFilter}/>
    {news.length===0 && <p>No updates in this category yet.</p>}
    {news.map(n=>{const link=noticeLink(n.title);return <article className="cf-news" key={n.id} data-tone={n.kind}>
      <Mark icon={n.kind==='bad'?CircleAlert:n.kind==='good'?TrendingUp:Newspaper}
        tone={n.kind==='bad'?'gold':n.kind==='good'?'mint':'sky'}/>
      <div className="cf-stack cf-gap"><small>{n.kind==='good'?'Good news':n.kind==='bad'?'Alert':'Update'} · {n.day===state.day?'Today':dateLabel(n.day)}</small><p>{n.title}</p>{link&&<button className="cf-list" onClick={()=>jump(link[1],link[2])}>{link[0]}<ChevronRight size={16}/></button>}</div>
    </article>})}
  </>
}

const pages = {build:Build, models:Models, team:Team, finance:Finance, news:Feed, asset:Asset, staff:StaffProfile}
export function Drawers(props:Props){
  const Section = pages[props.panel]
  const solo = props.panel==='asset' || props.panel==='staff' || props.panel==='news'
  return <Lab.Provider value={props}>
    <div className="cf-drawers">
      <div className={solo?'cf-panes':''}><Section key={props.panel+props.selectedId}/></div>
    </div>
  </Lab.Provider>
}
