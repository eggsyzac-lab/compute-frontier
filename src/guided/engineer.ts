import { yard } from '../campus/route'
import { availableHardware, productById } from '../infra/catalog'
import type { Action, GameState } from '../sim/types'
import { analyze, circuits, type Bay } from '../works/grid'
import { isSocket, quote } from '../works/orders'
import {
  W, H, CW, CH, bits, estateOf, getWorks, names, neighbors, siteExists,
  type Estate, type Kind, type Link, type Order, type Room,
} from '../works/site'

type Report = ReturnType<typeof analyze>
type Summary = Pick<Report, 'compute' | 'expenses' | 'load' | 'cap' | 'peak' | 'racks' | 'memory'>
type Work = Extract<Action, {type:'engineering'}>
export type EngineeringPlan = {
  heading: string
  detail: string
  focus: 'clear' | 'manual' | 'repair' | 'expand' | 'outage'
  cost: number
  actions: Action[]
  steps: { name: string; cost: number }[]
  before: Summary
  after: Summary
  inspect: string
  location: string
  blocked?: string
}

const money = (n:number) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 })
const coord = (i:number, width:number) =>
  String.fromCharCode(65 + i % width) + (1 + Math.floor(i / width))
const summary = ({compute,expenses,load,cap,peak,racks,memory}:Report):Summary =>
  ({compute,expenses,load,cap,peak,racks,memory})
const near = Array.from({length:W*H}, (_,i) => neighbors(i,W,H))
const streets = Array.from({length:CW*CH}, (_,i) => neighbors(i,CW,CH))
const utility = {cable:'power', fiber:'switch', pipe:'liquid'} as const

// A line can go under any machine without moving it. Reuse installed segments
// first, then minimize distance. This still finds a path when a player has
// stripped every line, including the ones under the original service units.
function route(room:Room, link:Link, start:number, targets:number[]) {
  const cost = (i:number) => (room.lines[i] & bits[link] ? 0 : W*H) + 1
  const best = room.lines.map(() => Infinity)
  const previous = room.lines.map(() => -1)
  const pending = new Set([start])
  best[start] = cost(start)
  while (pending.size) {
    let i = -1
    for (const cell of pending) if (i < 0 || best[cell] < best[i]) i = cell
    pending.delete(i)
    if (targets.includes(i)) {
      const path = []
      for (let j = i; j >= 0; j = previous[j]) path.push(j)
      return path
    }
    for (const j of near[i]) {
      const value = best[i] + cost(j)
      if (value >= best[j]) continue
      best[j] = value
      previous[j] = i
      pending.add(j)
    }
  }
  return []
}

// Sequential quotes use private, copy-on-write estates. Neither forecasting
// nor a failed proposal changes the live ledger, budget or revision.
class Draft {
  orders:Work[] = []
  cost = 0
  constructor(readonly s:GameState, public e:Estate) {}
  fork() {
    const next = new Draft(this.s,this.e)
    next.cost = this.cost
    next.orders = [...this.orders]
    return next
  }
  add(kind:Kind, room:number|null, indices:number[], options:{sku?:string;dir?:number} = {}) {
    const order:Order = {site:this.e.id, room, indices, kind, dir:0, ...options}
    const result = quote({...this.s, works:{...getWorks(this.s),sites:[this.e]}}, order)
    if (typeof result === 'string' || result.amount <= 0) return false
    this.orders.push({type:'engineering', order, revision:this.e.edits, day:this.s.day, amount:result.amount})
    this.cost += result.amount
    this.e = result.after
    this.e.edits++
    return true
  }
  connect(at:number, i:number, link:Link) {
    const room = this.e.rooms.find(r=>r.at===at)!
    const sources = room.cells.filter(t=>t.kind===utility[link]).map(t=>t.i)
    const path = route(room,link,i,sources)
    if (!path.length) return
    if (path.some(j=>!(room.lines[j]&bits[link]))) this.add(link,at,path)
    if (link !== 'cable') this.connect(at,path[0],'cable')
  }
  services(at:number, i:number, kind:string) {
    this.connect(at,i,'cable')
    if (kind==='rack' || kind==='lab') this.connect(at,i,'fiber')
    if (kind==='rack') this.connect(at,i,'pipe')
    if (kind==='switch' || kind==='liquid') {
      const link = kind==='switch' ? 'fiber' : 'pipe'
      const room = this.e.rooms.find(r=>r.at===at)!
      if (!(room.lines[i]&bits[link])) this.add(link,at,[i])
    }
  }
}

// Connect a landlocked hall to an existing HQ road without buying any land.
function roadPath(report:Report, at:number) {
  const queue = [[at]]
  const seen = new Set([at])
  for (const path of queue) {
    for (const i of streets[path[path.length-1]]) {
      if (seen.has(i)) continue
      seen.add(i)
      const cell = report.cells[i]
      if ((cell.kind==='road' || cell.kind==='office') && cell.reachable) return path.slice(1)
      if (cell.kind==='grass' || cell.kind==='road') queue.push([...path,i])
    }
  }
  return []
}
function vacant(room:Room, cells:Bay[], i:number) {
  return !isSocket(room.at,i) && cells[i].kind==='floor' && cells[i].access
}
function safe(before:Report,after:Report) {
  return after.off <= before.off && after.hot <= before.hot &&
    after.lost <= before.lost+1e-6 && after.compute+1e-6 >= before.compute &&
    after.lab >= before.lab && before.rooms.every((room,n)=>room.cells.every((c,i)=>{
      if (c.kind==='floor') return true
      const next = after.rooms[n].cells[i]
      return !(c.access && !next.access) && !(next.disabled && !c.disabled) &&
        (next.delivery ?? 0)+1e-6 >= (c.delivery ?? 0)
    }))
}

// Leave most capital available for training. A 2 CU rack can complete
// Hillcrest's introductory job within 40 days when the founder can afford it.
export function rackBudget(s:GameState) {
  const job=s.commissions?.order
  if (job?.client===0 && job.status==='live' && !job.number && !job.stage)
    return Math.max(0,Math.min(1000,Math.floor(s.cash)))
  return Math.max(0,Math.min(40000,Math.floor(s.cash*.4),Math.max(2500,Math.floor(s.cash*.08))))
}

export function engineeringPlan(s:GameState, expand=false, site=0, ceiling=rackBudget(s)):EngineeringPlan {
  const e = estateOf(s,site)
  const a = analyze(s,e,false)
  const before = summary(a)
  function plan(focus:EngineeringPlan['focus'], heading:string, detail:string,
                room:number|null=null, i?:number, draft?:Draft, result?:Report):EngineeringPlan {
    const location = room === null ? 'Campus' : 'Hall '+String(e.rooms.findIndex(r=>r.at===room)+1).padStart(2,'0')
    const cost = draft?.cost ?? 0
    const blocked = cost > 0 && cost > s.cash ? 'You need '+money(Math.ceil(cost-s.cash))+' more cash.' : undefined
    const steps = (draft?.orders??[]).map(({order,amount}) => ({
      name: (order.sku ? productById.get(order.sku)!.name : names[order.kind]) +
        (order.indices.length===1 ? ' · '+coord(order.indices[0],order.room===null?CW:W) : ''),
      cost:amount,
    }))
    return {
      focus,heading,detail,cost,steps,blocked,before,
      after:result ? summary(result) : before,
      actions:blocked ? [] : draft?.orders??[],
      inspect:yard(site,room,i),
      location:location+(i===undefined ? '' : ' · '+coord(i,room===null?CW:W)),
    }
  }
  if (!siteExists(s,site)) return plan('manual','This campus has closed','Choose a campus you still own.')
  const outage = s.effects.outage
  const shortage = a.cap < Math.max(.001,a.load)
  if (outage && (shortage || expand)) {
    const days = Math.max(1,outage-s.day)
    const heading = 'Grid outage · '+days+' '+(days===1?'day':'days')+' left'
    const wait = 'Keep your servers. Resume the clock and the grid will return for free.'
    if (expand || !a.rooms.some(r=>r.cells.some(c=>(c.kind==='rack'||c.kind==='lab') && c.issue?.includes('power'))))
      return plan('outage',heading,wait+' Recheck the hall after power returns.')
    const plot = a.cells.findIndex((c,i)=>c.kind==='grass' && streets[i].some(j=>a.cells[j].kind==='road' && a.cells[j].reachable))
    const d = new Draft(s,e)
    if (plot!==-1 && d.add('generator',null,[plot])) {
      const b = analyze(s,d.e,false)
      if (safe(a,b) && b.cap>a.cap && b.rooms.some((r,n)=>r.cells.some((c,i)=>
        (c.kind==='rack'||c.kind==='lab') && c.issue!==a.rooms[n].cells[i].issue && !c.disabled)))
        return plan('outage',heading,wait+' For immediate backup, add a roadside 2 MW generator.'+
          (b.cap < b.load ? ' More backup will still be needed.' : ''),null,plot,d,b)
    }
    return plan('outage',heading,wait+' A UPS on the affected power cable can cover a small load.')
  }
  if (shortage && !expand) {
    const i = a.cells.findIndex((c,j)=>c.kind==='grass' && streets[j].some(k=>a.cells[k].kind==='road' && a.cells[k].reachable))
    const d = new Draft(s,e)
    if (i>=0 && d.add('substation',null,[i])) {
      const b = analyze(s,d.e,false)
      if (safe(a,b) && b.cap>a.cap)
        return plan('repair','The campus needs more electricity','Add 6 MW with one roadside substation.'+
          (b.cap<b.load?' More supply will still be needed.':''),null,i,d,b)
    }
    return plan('manual','The campus needs more electricity','Connect a substation to a road. Check cooling before restoring full power.')
  }
  if (expand) {
    if (!Number.isSafeInteger(ceiling) || ceiling<0)
      return plan('manual','Check the spending limit','Use whole dollars with digits only.')
    const limit = Number.isSafeInteger(ceiling) ? Math.max(0,Math.min(ceiling,s.cash)) : 0
    const models = availableHardware(s).filter(p=>p.compute>0 && p.kind!=='quantum')
      .sort((x,y)=>y.compute-x.compute || y.memory-x.memory || x.cost-y.cost)
    const minimum = Math.min(...models.map(p=>p.cost))
    if (limit<minimum) return plan('manual','A rack starts at '+money(minimum),
      s.cash<minimum?'Build a cash cushion before you expand.':'Raise the one-time limit to see a rack that fits.')
    if (shortage) return plan('manual','Restore power first','Open Fix a problem to review the campus supply limit.')
    // Probe a bounded set of accessible bays. Prefer preconnected rows and
    // clear service aisles. Trial orders must leave all prior racks at least
    // as productive as before and deliver the new unit at full speed.
    const bays = e.rooms.flatMap((room,n) => {
      if (!a.cells[room.at].reachable) return []
      const live = (key:Link)=>{
        const graph = circuits(room.lines,bits[key])
        const ids = new Set(room.cells.filter(t=>t.kind===utility[key] && !a.rooms[n].cells[t.i].disabled)
          .map(t=>graph[t.i]).filter(Boolean))
        return (i:number)=>ids.has(graph[i])
      }
      const powered = live('cable'), online = live('fiber'), cooled = live('pipe')
      return room.lines.flatMap((_,i)=>{
        if (!vacant(room,a.rooms[n].cells,i)) return []
        const ready = powered(i)&&online(i)&&cooled(i)
        const score = (ready?0:20) + near[i].filter(j=>a.rooms[n].cells[j].kind==='rack').length
        return [{room,n,i,score,ready}]
      })
    }).sort((x,y)=>x.score-y.score)
    const options = models.filter(p=>p.cost<=limit && p.power+a.load<=a.cap)
    for (const {room,n,i,ready} of bays.slice(0,8)) {
      const lines = new Draft(s,e)
      if (!ready) lines.services(room.at,i,'rack')
      const candidates = options.filter(p=>p.cost+lines.cost<=limit)
      const tries = [...new Set([candidates[0],candidates.find(p=>p.network<=100),candidates.at(-1)])]
      for (const p of tries) {
        if (!p) continue
        const d = lines.fork()
        if (!d.add('rack',room.at,[i],{sku:p.id}) || d.cost > limit) continue
        const b = analyze(s,d.e,false)
        const placed = b.rooms[n].cells[i]
        if (!safe(a,b) || placed.issue || !placed.access || placed.delivery!==1 || (placed.temperature??80)>48) continue
        return plan('expand','Install '+p.name,
          (ready?'Already wired and cooled.':'Power, network and cooling lines included.')+
          ' Gain '+p.compute+' compute unit'+(p.compute===1?'':'s')+' and '+p.memory.toLocaleString('en-US')+' GB of memory.',
          room.at,i,d,b)
      }
    }
    return plan('manual','No safe rack fits yet',bays.length ?
      'Check power, switch capacity and service access. Try a higher limit for utility lines or another campus.' :
      'Connect an existing hall to a road or build a hall beside a connected road on the campus.')
  }
  return diagnose()

  function diagnose() {
    const targets = a.rooms.flatMap((r,n)=>r.cells.flatMap((c,i)=>{
      const worn = c.kind==='rack' && (c.health??100)<55
      const issue = c.issue
      if (!issue && !worn) return []
      const score = (c.kind==='rack'?0:c.kind==='lab'?2:4) + (c.disabled?0:1)
      return [{n,c,i,issue,worn,score}]
    })).sort((x,y)=>x.score-y.score)
    let manual:EngineeringPlan | undefined
    for (const {n,c,i,issue,worn} of targets.slice(0,12)) {
      const room = e.rooms[n], at = room.at
      const fallback = (title:string,help:string) => {
        manual ??= plan('manual',title,help,at,i)
      }
      const repair = (d:Draft,title:string,advice:string) => {
        if (!d.cost) return
        const b = analyze(s,d.e,false)
        const next = b.rooms[n].cells[i]
        if (!safe(a,b) || next.disabled || (next.temperature ?? 0) >= 64) return
        if (next.issue===issue && (next.delivery??0)<=(c.delivery??0)) return
        return plan('repair',title,advice+(next.issue?' Next check · '+next.issue+'.':''),at,i,d,b)
      }
      const d = new Draft(s,e)
      if (!a.cells[at].reachable) {
        const path = roadPath(a,at)
        if (path.length && d.add('road',null,path)) {
          const b = analyze(s,d.e,false)
          if (safe(a,b) && b.cells[at].reachable)
            return plan('repair','The hall is isolated','Extend the service road from HQ. The hall can then run at full speed if its utilities are connected.',null,at,d,b)
        }
        fallback('The hall needs a road','Draw a service road on owned land from HQ to a tile beside the hall.')
        continue
      }
      if (worn && !c.access) {
        fallback('Technicians cannot reach this rack','Leave a walkable path from the entrance to a bay next to the rack, then request a repair.')
        continue
      }
      if (worn) d.add('repair',at,[i])
      d.services(at,i,c.kind)
      if (d.cost) {
        const description = worn ? 'Restore the rack to full health.' : 'Join only the missing utility lines to the existing equipment.'
        const fix = repair(d,worn ? 'Service the damaged rack' : !c.cable || issue?.includes('panel') ?
          'The power cable is disconnected' : issue?.includes('fiber') ? 'The network is disconnected' :
          issue?.includes('coolant') || issue==='Thermal throttling' ? 'Reconnect the cooling pipe' : 'Reconnect the equipment',
          description+' Keep all your installed equipment.')
        if (fix) return fix
      }
      const remaining = d.cost ? analyze(s,d.e,false).rooms[n].cells[i].issue : issue
      const part = remaining==='Needs adjacent powered immersion' ? 'immersion' :
        issue==='Power panel at capacity' ? 'power' : issue==='Switch congested' ? 'switch' :
        issue==='Thermal throttling' ? 'air' : undefined
      if (part) {
        const adjacent = part==='immersion' || part==='air'
        const positions = (adjacent?near[i]:room.lines.map((_,j)=>j))
          .filter(j=>vacant(room,a.rooms[n].cells,j))
          .sort((j,k)=>Number(room.lines[k]===7)-Number(room.lines[j]===7))
        for (const j of positions.slice(0,6)) {
          const add = d.fork()
          const dir = adjacent ? nearDirection(j,i) : 0
          if (!add.add(part,at,[j],{dir})) continue
          add.services(at,j,part)
          const fix = repair(add,remaining!,'Install '+(adjacent?'an ':'a ')+names[part].toLowerCase()+' at '+coord(j,W)+' and connect it to the hall.')
          if (fix) return fix
          // Restoring power can increase heat enough to reduce output. When
          // a panel alone fails the safety check, test it with a chiller.
          if (part==='power' && !shortage) {
            const k = positions.find(cell=>cell!==j && room.lines[cell]===7)
            if (k!==undefined && add.add('liquid',at,[k])) {
              const balanced = repair(add,'Balance power and cooling',
                'A second panel alone could overheat this hall. Pair it with a wired chiller at '+coord(k,W)+'.')
              if (balanced) return balanced
            }
          }
        }
      }
      const help = issue==='Clear a maintenance path' ? 'Keep a continuous walkable route from the entrance to the equipment.' :
        part==='immersion' ? 'Place an immersion bath beside this quantum rack and power it with a cable.' :
        part==='switch' ? 'Add a powered switch to this fiber line.' :
        part==='power' ? 'Add a powered panel on the same line or split the load.' :
        part==='air' ? 'Aim an air handler at the rack, or build a cooling tower near a road.' :
        'Inspect power, networking, cooling and access at the highlighted bay before changing the layout.'
      fallback(issue ?? 'Review the damaged equipment',help)
    }
    return manual ?? plan('clear','No urgent hall repairs', 'The hall check covers racks and utilities. Lab rigs and dispatch jobs have their own controls.')
  }
}

function nearDirection(from:number,to:number) {
  return [-W,1,W,-1].indexOf(to-from)
}
