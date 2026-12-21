// Seven narrow, auditable mandates. Never serialize a candidate action.
// Suggestions are regenerated against the same guards used by normal gameplay.
import type { Action, GameState, Role, Stats } from '../sim/types'
import { applyAction, reason } from '../sim/commands'
import { autoAllocation, counterCost, repairCost, stats } from '../sim/metrics'
import { catalog, roleNames, technologies } from '../sim/data'
import { forkSimulation, protectSandbox } from '../sim/world'
import { month, modes, type Department, type Mode } from '../operations'
import { service, serviceFee } from '../infra'
import { productById } from '../infra/catalog'
import { order } from '../economy/finance'
import { channels, manage, recruit } from '../marketing'
import { publish, subjects, type Network } from '../social'
import { locked } from '../progression'
import { engineeringPlan } from './engineer'

export const executives = ['coo','engineer','scientist','hr','cto','cfo','cmo'] as const
export type Executive = typeof executives[number]
type Level = 'beginner' | 'standard' | 'expert'
type Mandate = {
  name: string
  role: Role | 'cmo'
  duty: string
  budget: number
  page: string
  department?: Department
}
export const mandates: Record<Executive,Mandate> = {
  coo: {name:'COO',role:'tech',duty:'Shift spare training capacity to customers when demand spikes.',budget:20000,page:'models',department:'finance'},
  engineer: {name:'Chief Engineer',role:'tech',duty:'Repair lab hardware and reconnect equipment at headquarters.',budget:30000,page:'manager',department:'infrastructure'},
  scientist: {name:'Chief Scientist',role:'research',duty:'Steady risky training and unlock model efficiency upgrades.',budget:100000,page:'models',department:'research'},
  hr: {name:'CHRO',role:'safety',duty:'Retain a teammate facing a rival offer with a one-time bonus.',budget:30000,page:'team',department:'hr'},
  cto: {name:'CTO',role:'cuda',duty:'Refurbish worn batches of Dispatch hardware.',budget:50000,page:'infra'},
  cfo: {name:'CFO',role:'sales',duty:'Pay off an existing loan early when cash is plentiful.',budget:100000,page:'economy'},
  cmo: {name:'CMO',role:'cmo',duty:'Post a free weekly update on an enabled, in-game social account.',budget:0,page:'marketing'},
}

interface Seat {
  lead: number
  mode: Mode
  budget: number
  spent: number
  last: number
}
interface Entry {
  day: number
  seat: Executive
  automatic: boolean
  note: string
  cost: number
}
export type Cabinet = {
  seats: Record<Executive, Seat>
  reserve: number
  autopilot: boolean
  period: number
  lastDay: number
  history: Entry[]
}

export const interim = (seat: Executive) => seat==='engineer'||seat==='coo'
const defaultMode = (level: Level,seat:Executive): Mode =>
  level==='expert'?'manual':level==='beginner' && (interim(seat)||seat==='hr'||seat==='scientist')?'auto':'review'

// An acting seat provides advice. Only two narrowly scoped jobs may run unattended
// without an appointee. Never infer consent from the age of a save.
export function createCabinet(level: Level): Cabinet {
  const seats = {} as Record<Executive, Seat>
  for (const id of executives)
    seats[id] = { lead:0, mode:defaultMode(level,id), budget:mandates[id].budget, spent:0,last:0 }
  return { seats,reserve:500,autopilot:level!=='expert',period:0,lastDay:0,history:[] }
}
export function setAuthority(s: GameState, level: Level) {
  const c = s.guidance?.cabinet
  if (!c) return
  c.autopilot = level!=='expert'
  for (const id of executives) c.seats[id].mode = defaultMode(level,id)
}

const count = (v:number,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max
export const limit = 1e13
const historyLength = 24
export function validCabinet(v:unknown): v is Cabinet {
  const c = v as Cabinet
  if (!c || !c.seats || typeof c.autopilot!=='boolean' || !count(c.reserve,limit) ||
      !count(c.lastDay) || !count(c.period) || !Array.isArray(c.history) || c.history.length>historyLength) return false
  const assigned = new Set<number>()
  for (const id of executives) {
    const p = c.seats[id]
    if (!p || !modes.includes(p.mode) || !count(p.lead) || assigned.has(p.lead) ||
        !count(p.budget,limit) || !count(p.spent,limit) || !count(p.last)) return false
    if (p.lead) assigned.add(p.lead)
  }
  return c.history.every(e=>!!e && count(e.day) && executives.includes(e.seat) &&
    typeof e.note==='string' && e.note.length<=200 && count(e.cost,limit) && typeof e.automatic==='boolean')
}

export function remaining(s:GameState, id:Executive) {
  const c = s.guidance!.cabinet, p = c.seats[id]
  return Math.max(0, p.budget - (month(s.day)===c.period ? p.spent : 0))
}
function record(c:Cabinet,entry:Entry) {
  c.history.unshift(entry)
  c.history.length=Math.min(historyLength,c.history.length)
}
export function leader(s:GameState, id:Executive) {
  const lead = s.guidance?.cabinet.seats[id].lead
  if (!lead) return
  return id==='cmo'?s.marketing?.staff.find(p=>p.id===lead && p.role==='cmo')
    :s.staff.find(p=>p.id===lead && p.role===mandates[id].role)
}
function reconcile(s:GameState,c:Cabinet) {
  if (c.period!==month(s.day)) {
    c.period=month(s.day)
    for (const id of executives) c.seats[id].spent=0
  }
  for (const id of executives) {
    const p = c.seats[id]
    if (p.lead && !leader(s,id)) {
      p.lead=0
      p.mode='manual'
      record(c,{day:s.day,seat:id,note:'Appointee left. Seat switched to Manual.',cost:0,automatic:false})
    }
  }
}

type Appointment = {id:number,name:string,title:string,salary:number,cost:number,hiring:boolean,blocked:string}
export function applicants(s:GameState,id:Executive):Appointment[] {
  const c=s.guidance?.cabinet
  if (!c) return []
  const role=mandates[id].role
  const lock = role==='cmo'?locked(s,'marketing'):''
  const pool = role==='cmo'?s.marketing?.staff.filter(p=>p.role==='cmo')??[]:s.staff.filter(p=>p.role===role)
  const market = role==='cmo'?(pool.length?[]:[recruit(s,'cmo')]):s.candidates.filter(p=>p.role===role)
  const options:Appointment[]=[]
  for (const p of [...pool,...market]) {
    if (executives.some(key=>c.seats[key].lead===p.id)) continue
    const hiring=market.some(member=>member.id===p.id)
    const cost=hiring && role!=='cmo'?p.salary:0
    const blocked = lock || (s.business.removed?'Return to the CEO role to appoint staff.':
      hiring && role!=='cmo' && s.staff.length>=24?'Your team is full.':
      cost>remaining(s,id)?'Increase this seat’s 30-day limit for the hiring fee.':
      hiring && s.cash<protectedCash(s)+cost+p.salary?'Keep a month of pay above the reserve.':'')
    options.push({id:p.id,name:p.name,title:role==='cmo'?'Chief Marketing Officer':roleNames[role],
      salary:p.salary,hiring,cost,blocked})
  }
  return options
}
export const appointmentKey = (item:Appointment)=>JSON.stringify(item)
export function appoint(s:GameState,id:Executive,key:string) {
  const c=s.guidance?.cabinet
  if (!c || s.business.removed) return
  reconcile(s,c)
  const p=c.seats[id]
  if (key==='release' && p.lead) {
    p.lead=0
    p.mode='manual'
    record(c,{day:s.day,seat:id,note:'Seat released. Employee remains on payroll.',cost:0,automatic:false})
    return
  }
  const a=applicants(s,id).find(item=>appointmentKey(item)===key)
  if (!a || a.blocked) return
  if (a.hiring) {
    if (id==='cmo') {
      manage(s,{type:'hire',role:'cmo'})
      if (!s.marketing?.staff.some(x=>x.id===a.id && x.role==='cmo')) return
    } else if (applyAction(s,{type:'hire',id:a.id})) return
  }
  p.lead=a.id
  p.spent+=a.cost
  record(c,{day:s.day,seat:id,note:(a.hiring?'Hired and appointed ':'Appointed ')+a.name,cost:a.cost,automatic:false})
}

export function protectedCash(s:GameState) {
  return Math.max(s.guidance?.cabinet.reserve??0,s.operations?.reserve??0)
}

type Order =
  | {kind:'regular',action: Action}
  | {kind:'wiring',actions: Action[]}
  | {kind:'service',lot:string}
  | {kind:'repay'}
  | {kind:'post',network:Network,text:string}
type Advice = {title:string,reason:string,cost:number,order:Order}
type Assessment = {item?:Advice, status:string}

function proposal(s:GameState,id:Executive,m:Stats): Advice|string {
  const seat=s.guidance!.cabinet.seats[id]
  const dept=mandates[id].department
  if (dept && s.operations && s.operations.plans[dept].mode!=='manual')
    return 'Your existing '+(dept==='hr'?'HR':dept)+' manager has priority in Departments.'
  switch (id) {
    case 'coo': {
      if (s.frontier?.auto) return 'Auto split already manages these GPUs.'
      if (!s.liveId || !m.demand) return 'Waiting for live customer demand.'
      if (m.tokens>=m.demand*1.1) return 'Enough spare capacity to handle another 10% of demand.'
      // autoAllocation intentionally gives an idle lab zero training. Keep
      // enough idle share to start the next run without moving the slider.
      const value=Math.max(5, autoAllocation(s.training?s:{...s,training: {
        ...m.live,progress:0,loss:[],spikes:0,
      }}))
      if (value>=s.allocation) return 'Keep at least 5% for training. Add more racks for customers.'
      const projected=stats({...s,allocation:value})
      if (projected.tokens<=m.tokens) return 'Add working racks to serve more customers.'
      if ((projected.temp>47 && projected.temp>m.temp) ||
          (projected.power>projected.powerCap && projected.power>m.power))
        return 'Improve cooling and power before shifting compute.'
      return {title:'Give customers '+(100-value)+'% of shared compute',
        reason:'Raise service capacity from '+m.tokens.toLocaleString('en-US')+' to '+projected.tokens.toLocaleString('en-US')+' tokens/s. Training retains '+value+'%.',
        cost:0,order:{kind:'regular',action:{type:'allocate',value}}}
    }
    case 'engineer': {
      const target=s.hardware.filter(h=>h.fault!=='fried' && (h.fault || h.health<60))
        .sort((a,b)=>Number(!!b.fault)-Number(!!a.fault) || catalog[b.kind].cooling-catalog[a.kind].cooling || a.health-b.health)[0]
      if (target) {
        const next=stats({...s,hardware:s.hardware.map(h=>h.id===target.id?{...h,fault:null,health:100}:h)})
        if ((next.temp>47 && next.temp>m.temp) || (next.power>next.powerCap && next.power>m.power))
          return 'More cooling or power is needed before safely restoring this bay.'
        return {title:'Repair '+catalog[target.kind].name+' in bay '+(target.slot+1),cost:repairCost(target),
          reason:(target.fault?'Equipment offline. ':'')+'Restore lab hardware from '+Math.floor(target.health)+'% to full health.',
          order:{kind:'regular',action:{type:'repair',id:target.id}}}
      }
      if (s.works?.sites.some(site=>site.id===0)) {
        if (s.works.proposal || s.works.crisis || s.works.manager.snooze>s.day)
          return 'Resolve the construction review or crisis, or wait until the manager resumes.'
        const q=engineeringPlan(s,false,0)
        if (q.blocked) return q.blocked
        if (q.focus==='repair' && q.actions.length) {
          // Infrastructure jobs may reconnect an owned HQ. Never buy land,
          // relocate assets or place a new rack on the CEO's behalf.
          if (!q.actions.every(a=>a.type==='engineering' && a.order.site===0 && a.order.pattern===undefined &&
            ['repair','power','pipe','cable','fiber','switch','air','liquid'].includes(a.order.kind)))
            return 'Review this larger repair in Data Center.'
          return {title:q.heading,reason:q.detail,cost:q.cost,order:{kind:'wiring',actions:q.actions}}
        }
        if (q.focus==='manual'||q.focus==='outage') return q.detail
      }
      return s.hardware.some(h=>h.fault==='fried')?'Destroyed lab hardware requires your decision.':'No lab or HQ repairs needed.'
    }
    case 'scientist': {
      if (s.training && s.training.lr>1.2)
        return {title:'Reduce training speed to 1.2×',reason:'Slower learning lowers the risk of a loss spike.',
          cost:0,order:{kind:'regular',action:{type:'lr',value:1.2}}}
      const tech=(['fp8','int4','speculative'] as const).find(x=>!s.research.includes(x))
      if (!tech) return 'All efficiency upgrades unlocked. Monitoring training.'
      const t=technologies[tech]
      return {title:'Unlock '+t.name,reason:t.description,cost:t.cost,order:{kind:'regular',action:{type:'research',tech}}}
    }
    case 'hr': {
      const target = s.staff.find(p=>p.id===s.poach?.id)
      if (!target) return 'No rival offers. Watching the team.'
      return {title:'Keep '+target.name,reason:'Match the rival offer with a bonus of two months’ pay.',
        cost:counterCost(s,'bonus'),order:{kind:'regular',action:{type:'counter',offer:'bonus'}}}
    }
    case 'cto': {
      const lot=s.infra?.units.filter(l=>l.health<=60).sort((a,b)=>a.health-b.health)[0]
      if (!lot) return 'No Dispatch batches at or below 60% health.'
      return {title:'Service '+lot.count+' × '+(productById.get(lot.id)?.name??lot.id),
        reason:'Reset age and restore the batch from '+Math.floor(lot.health)+'% to full health.',
        cost:serviceFee(lot),order:{kind:'service',lot:lot.id}}
    }
    case 'cfo': {
      const loan = s.economy?.loan
      if (!loan) return 'No outstanding loan to repay.'
      if (m.net<=0 || s.cash-protectedCash(s)<loan.principal*3) return 'Wait for profit and three times the loan balance above reserve.'
      return {title:'Repay loan early',reason:'Eliminate the remaining interest at '+loan.apr+'% APR.',
        cost:loan.principal,order:{kind:'repay'}}
    }
    case 'cmo': {
      const lock=locked(s,'marketing')
      if (lock) return lock
      const team=s.marketing
      if (!team?.staff.length) return 'Hire a marketer or appoint the CMO to start.'
      if (team.mode!=='manual' || team.drafts.length) return 'Your Marketing schedule and drafts take priority.'
      if (!s.liveId || !m.tokens || m.uptime<99) return 'Waiting for a public model with reliable service.'
      if (seat.last && seat.last+7>s.day) return 'Next update on day '+(seat.last+7)+'.'
      const enabled=channels(s,team).filter(a=>s.social.channels[a].lastPost<s.day)
      if (!enabled.length) return 'Connect a social profile or wait for a new posting day.'
      const week=Math.floor((s.day-1)/7)
      const network=enabled[week%enabled.length]
      const prompt=['What would you build first?', 'Show us what you made.', 'Which feature would help you most?', 'Share a prompt we should try.'][week%4]
      const text=m.live.name+' from '+s.founder.name+' is live. '+prompt
      return {title:'Post to '+network,reason:text,cost:0,order:{kind:'post',network,text}}
    }
  }
}

export function assessment(s:GameState,id:Executive,m:Stats=stats(s)):Assessment {
  const c=s.guidance?.cabinet
  if (!c) return {status:'Enable executive assistance to begin.'}
  if (s.business.removed) return {status:'Return to the CEO role first.'}
  const p=c.seats[id]
  if (p.mode==='manual') return {status:'You direct this work in the full controls.'}
  if (p.lead && !leader(s,id)) return {status:'Appointee left. Choose a replacement.'}
  if (p.last>=s.day) return {status:'Completed today’s task.'}
  const item=proposal(s,id,m)
  if (typeof item==='string') return {status:item}
  const cost=item.cost
  if (!count(cost,limit) || (cost>remaining(s,id))) return {item,status:'Above the remaining 30-day limit.'}
  if (cost>0 && s.cash-cost<protectedCash(s)) return {item,status:'This would use protected cash.'}
  if (item.order.kind==='regular') {
    const issue=reason(s,item.order.action)
    if (issue) return {item,status:issue}
  }
  if (item.order.kind==='wiring') {
    const policy=s.works!.manager
    if (cost+policy.spent>policy.budget || s.cash-cost<policy.reserve)
      return {item,status:'Outside the construction budget or reserve.'}
  }
  return {item,status:''}
}

export function canAutomate(s:GameState,id:Executive) {
  const c=s.guidance?.cabinet, seat=c?.seats[id]
  return !!c && c.autopilot && seat?.mode==='auto' && (seat.lead?!!leader(s,id):interim(id))
}
export function actionKey(s:GameState,id:Executive,item:Advice) {
  return JSON.stringify([s.day,s.guidance?.cabinet.seats[id].lead,item])
}
function execute(s:GameState,id:Executive,item:Advice,auto:boolean) {
  const job=item.order
  switch(job.kind) {
    case 'regular':
      if (applyAction(s,job.action)) return
      break
    case 'service':
      if (service(s,job.lot)) return
      break
    case 'post': {
      publish(s,job.network,job.text,['Frame','Loop','Streamly'].includes(job.network)?subjects[s.day%subjects.length]:null)
      if (s.social.channels[job.network].lastPost!==s.day) return
      if (s.marketing) s.marketing.totals.posts++
      break
    }
    case 'repay':
      if (order(s,{kind:'repay'})) return
      break
    case 'wiring': {
      // Requote the entire chain on a disposable draft. A stale route may fail
      // halfway through, and must not commit either the cash or any tiles.
      if (!s.works || (auto && s.works.manager.mode!=='auto')) return
      const trial=forkSimulation(s)
      let actual=0
      for (const action of job.actions) {
        if (action.type!=='engineering' || !count(action.amount) || applyAction(trial,action)) return
        const entry=trial.works?.history[0]
        if (entry && auto) entry.text=entry.text.replace(/^Owner · /,'Chief Engineer · ')
        actual+=action.amount
      }
      if (actual!==item.cost || !trial.works) return
      trial.works.manager.spent+=actual
      s.cash=trial.cash
      s.works=trial.works
      break
    }
  }
  const c=s.guidance!.cabinet
  c.seats[id].spent+=item.cost
  c.seats[id].last=s.day
  record(c,{day:s.day,seat:id,note:item.title.slice(0,200),cost:item.cost,automatic:auto})
  protectSandbox(s)
}

export function approve(s:GameState,id:Executive,key:string) {
  const c=s.guidance?.cabinet
  if (!c) return
  reconcile(s,c)
  const {item,status}=assessment(s,id)
  if (item && !status && key===actionKey(s,id,item)) execute(s,id,item,false)
}

export function runCabinet(s:GameState):void {
  const c=s.guidance?.cabinet
  if (!c || c.lastDay>=s.day) return
  c.lastDay=s.day
  reconcile(s,c)
  if (s.business.removed || !c.autopilot || (s.campaign?.importedUntil??0)>s.day) return
  let metrics:Stats|undefined
  for (const id of executives) {
    if (!canAutomate(s,id)) continue
    if (id==='hr' && c.seats.hr.lead===s.poach?.id) continue // Never authorize a personal bonus.
    // Avoid daily layout searches on healthy large campuses.
    if (id==='engineer' && s.day%3!==0 && !s.hardware.some(h=>h.fault||h.health<60)) continue
    if (id==='coo' && !s.liveId) continue
    const {item,status}=assessment(s,id,metrics??=stats(s))
    if (!item || status) continue
    execute(s,id,item,true)
    metrics=undefined
  }
}
