import { describe,expect,it } from 'vitest'
import { defaultMode,startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { assign,begin,mode } from '../operations'
import { createGame,stats,tick,type GameState } from '../sim'
import { applyAction } from '../sim/commands'
import { repairCost } from '../sim/metrics'
import { build,estateOf,starterAt,W } from '../works'
import { purchase,serviceFee } from '../infra'
import { manage } from '../marketing'
import { exportSave,parseSave } from '../saves'
import {
  actionKey,applicants,appoint,appointmentKey,approve,assessment,canAutomate,
  executives,leader,remaining,runCabinet,setAuthority,validCabinet,type Executive,
} from './executives'
import { createGuidance,optIn } from './state'

function fixture(level:'beginner'|'standard'|'expert'='beginner') {
  const s=createGame()
  s.guidance=createGuidance(s,level)
  s.cash=10e6
  return s
}
const cabinet=(s:GameState)=>s.guidance!.cabinet
function install(s:GameState,id:Executive) {
  const a=applicants(s,id)[0]
  expect(a).toBeTruthy()
  expect(a.blocked).toBe('')
  appoint(s,id,appointmentKey(a))
  expect(leader(s,id)?.id).toBe(a.id)
  return a
}
const safeRoundTrip=(state:GameState)=>parseSave(exportSave({state,audio:false,speed:0}))?.state.guidance?.cabinet

describe('Guided executive team',()=>{
  it('leaves established firms and their approvals untouched until explicitly configured',()=>{
    const s=createGame()
    const prior=structuredClone(s)
    runCabinet(s)
    expect(s).toEqual(prior)
    optIn(s)
    expect(cabinet(s).autopilot).toBe(false)
    expect(executives.every(id=>cabinet(s).seats[id].mode==='manual')).toBe(true)
    expect(safeRoundTrip(s)).toEqual(cabinet(s))
  })
  it('uses a starter seat to fix a fault once and respects limits, pausing and monthly reset',()=>{
    const s=fixture(), c=cabinet(s), p=c.seats.engineer
    const bay=s.hardware[0]
    bay.health=50
    const fee=repairCost(bay)
    c.autopilot=false
    runCabinet(s)
    expect(bay.health).toBe(50)
    s.day++; c.autopilot=true; p.budget=fee-1
    runCabinet(s)
    expect(bay.health).toBe(50)
    s.day++; p.budget=fee; c.reserve=s.cash
    runCabinet(s)
    expect(bay.health).toBe(50)
    s.day++; c.reserve=1
    const cash=s.cash
    runCabinet(s)
    runCabinet(s)
    expect(bay.health).toBe(100)
    expect(s.cash).toBe(cash-fee)
    expect(c.history.filter(h=>h.seat==='engineer')).toHaveLength(1)
    bay.health=50; s.day=30
    setAuthority(s,'expert');setAuthority(s,'beginner')
    runCabinet(s)
    expect(p.spent).toBe(fee)
    expect(p.budget).toBe(fee)
    expect(remaining(s,'engineer')).toBe(0)
    expect(bay.health).toBe(50)
    s.day=31
    runCabinet(s)
    expect(bay.health).toBe(100)
    expect(p.spent).toBe(fee)
    expect(safeRoundTrip(s)).toEqual(c)
  })
  it('rechecks stale approvals and gives active Departments priority',()=>{
    const s=fixture('standard')
    const h=s.hardware[0]
    h.health=50
    const proposal=assessment(s,'engineer').item!
    const key=actionKey(s,'engineer',proposal)
    h.health=45
    approve(s,'engineer',key)
    expect(h.health).toBe(45)
    h.health=50
    begin(s).reserve=s.cash
    approve(s,'engineer',key)
    expect(h.health).toBe(50)
    begin(s).reserve=0
    assign(s,'infrastructure',s.staff[0].id)
    mode(s,'infrastructure','review')
    approve(s,'engineer',key)
    expect(h.health).toBe(50)
    mode(s,'infrastructure','manual')
    approve(s,'engineer',key)
    approve(s,'engineer',key)
    expect(h.health).toBe(100)
    expect(cabinet(s).history).toHaveLength(1)
    expect(cabinet(s).history[0].automatic).toBe(false)
  })
  it('lets COO help an overloaded model, respecting original auto split and retaining training capacity',()=>{
    const s=fixture()
    s.users.free=1e7
    s.allocation=90
    s.frontier={auto:true,stage:0,remaining:0}
    runCabinet(s)
    expect(s.allocation).toBe(90)
    s.frontier.auto=false; s.day++
    const old=stats(s).tokens
    runCabinet(s)
    expect(s.allocation).toBe(5)
    expect(stats(s).tokens).toBeGreaterThan(old)
  })
  it('reconnects only an existing hall under both budgets, without buying land or touching proposals',()=>{
    const s=startCompany(legacyFounder,{...defaultMode,assistance:'beginner'})
    const rack={kind:'rack',site:0,room:starterAt,indices:[W+4],dir:0,sku:'vista-1'} as const
    build(s,{...rack,indices:[W+4]})
    build(s,{kind:'strip',site:0,room:starterAt,indices:[W+4],dir:0})
    const policy=s.works!.manager
    const cash=s.cash
    const land=[...estateOf(s,0).land]
    s.day=3; policy.budget=1
    runCabinet(s)
    expect(s.cash).toBe(cash)
    s.day=6; policy.budget=5000; policy.mode='review'
    runCabinet(s)
    expect(s.cash).toBe(cash)
    s.day=9; policy.mode='auto'; s.works!.crisis='Pending'
    runCabinet(s)
    expect(s.cash).toBe(cash)
    s.day=12; s.works!.crisis=null
    runCabinet(s)
    expect(estateOf(s,0).rooms[0].lines[W+4]).toBe(7)
    expect(estateOf(s,0).land).toEqual(land)
    expect(s.cash).toBeLessThan(cash)
    expect(s.works!.manager.spent).toBe(cash-s.cash)
    expect(cabinet(s).seats.engineer.spent).toBe(cash-s.cash)
    expect(safeRoundTrip(s)).toEqual(cabinet(s))
  })
  it('requires a staffed scientist for auto adjustments, charges actual efficiency costs, pauses a vacated role',()=>{
    const s=fixture()
    s.training!.lr=1.9
    runCabinet(s)
    expect(s.training!.lr).toBe(1.9)
    const person=install(s,'scientist')
    expect(person.hiring).toBe(false)
    s.day++
    runCabinet(s)
    expect(s.training!.lr).toBe(1.2)
    const cuda=s.candidates.find(p=>p.role==='cuda')!
    cuda.skill=100
    applyAction(s,{type:'hire',id:cuda.id})
    const cash=s.cash
    s.day++
    runCabinet(s)
    expect(s.research).toContain('fp8')
    expect(s.cash).toBe(cash-95000)
    applyAction(s,{type:'fire',id:person.id})
    s.day++
    runCabinet(s)
    expect(cabinet(s).seats.scientist).toMatchObject({lead:0,mode:'manual'})
  })
  it('can hire a single staff member into an executive role, rechecking signing cost and pay',()=>{
    const s=fixture()
    const candidate=applicants(s,'hr')[0], key=appointmentKey(candidate)
    const p=cabinet(s).seats.hr
    expect(candidate.hiring).toBe(true)
    const cash=s.cash
    const before=stats(s).payroll
    p.budget=1
    appoint(s,'hr',key)
    expect(s.cash).toBe(cash)
    p.budget=100000
    appoint(s,'hr',key)
    expect(stats(s).payroll).toBeGreaterThan(before)
    expect(s.cash).toBe(cash-candidate.salary)
    const target=s.staff[0]
    s.poach={id:target.id,rival:s.rivals[0].name,deadline:s.day+5}
    runCabinet(s)
    expect(s.poach).toBeNull()
    expect(p.spent).toBe(candidate.salary+target.salary*2)
    s.day++
    s.poach={id:candidate.id,rival:s.rivals[0].name,deadline:s.day+5}
    runCabinet(s)
    expect(s.poach).not.toBeNull()
    appoint(s,'hr','release')
    expect(s.staff.some(p=>p.id===candidate.id)).toBe(true)
    expect(p.mode).toBe('manual')
  })
  it('never double-books a staff member across executive seats',()=>{
    const s=fixture()
    const a=install(s,'coo')
    expect(applicants(s,'engineer').some(p=>p.id===a.id)).toBe(false)
    const seat=install(s,'engineer')
    expect(a.id).not.toBe(seat.id)
    expect(validCabinet(cabinet(s))).toBe(true)
    cabinet(s).seats.cfo.lead=seat.id
    expect(validCabinet(cabinet(s))).toBe(false)
  })
  it('services an actual Dispatch lot while respecting technology spending caps',()=>{
    const s=fixture('standard')
    const p=cabinet(s).seats.cto
    install(s,'cto')
    purchase(s,'vista-1',2)
    const lot=s.infra!.units[0]
    lot.health=30
    lot.age=700
    const cash=s.cash, fee=serviceFee(lot)
    p.mode='auto'
    runCabinet(s)
    expect(lot.health).toBe(100)
    expect(lot.age).toBe(0)
    expect(s.cash).toBe(cash-fee)
  })
  it('CFO can repay a small loan with surplus, never issue new debt or shares',()=>{
    const s=startCompany(legacyFounder,{...defaultMode,assistance:'standard',mode:'challenge',scenario:3})
    s.economy!.loan={original:25000,term:180,principal:25000,apr:8,days:180}
    install(s,'cfo')
    cabinet(s).seats.cfo.mode='auto'
    const cash=s.cash, stake=s.business.equity
    runCabinet(s)
    expect(s.economy!.loan).toBeNull()
    expect(s.cash).toBe(cash-25000)
    s.day++
    runCabinet(s)
    expect(s.economy!.loan).toBeNull()
    expect(s.business.equity).toBe(stake)
  })
  it('CMO respects marketing schedules and posts on a connected in-game profile once per week',()=>{
    const s=fixture('standard')
    s.users={free:100,pro:0,ultra:0}
    install(s,'cmo')
    manage(s,{type:'connect'})
    const c=cabinet(s)
    c.seats.cmo.mode='auto'
    const initial=s.cash
    manage(s,{type:'mode',mode:'review'})
    runCabinet(s)
    expect(s.marketing!.totals.posts).toBe(0)
    manage(s,{type:'mode',mode:'manual'})
    for (let i=0;i<7;i++) {s.day++; runCabinet(s)}
    expect(s.marketing!.totals.posts).toBe(1)
    expect(s.social.channels.Pulse.posts.some(p=>p.text.includes(s.models[0].name))).toBe(true)
    s.day++
    runCabinet(s)
    expect(s.marketing!.totals.posts).toBe(2)
    expect(s.cash).toBe(initial)
    expect(safeRoundTrip(s)).toEqual(c)
  })
  it('keeps decisions bounded and rejects malformed settings',()=>{
    const s=fixture()
    cabinet(s).seats.engineer.budget=1e6
    for(let i=1;i<=45;i++) {
      s.day=i
      s.hardware[0].health=50
      runCabinet(s)
    }
    const c=cabinet(s)
    expect(c.history).toHaveLength(24)
    expect(validCabinet(c)).toBe(true)
    expect(validCabinet({...c,reserve:-1})).toBe(false)
    expect(validCabinet({...c,history:[...c.history,c.history[0]]})).toBe(false)
    expect(validCabinet({...c,seats:{...c.seats,coo:null}})).toBe(false)
    expect(validCabinet({...c,autopilot:'on'})).toBe(false)
  })
  it('integrates with the daily simulation and preserves legacy autonomy during transfers',()=>{
    const s=fixture('standard')
    expect(executives.every(id=>!canAutomate(s,id))).toBe(true)
    setAuthority(s,'beginner')
    s.users.free=1e6
    const before=structuredClone(s)
    const next=tick(s)
    expect(s).toEqual(before)
    expect(cabinet(next).lastDay).toBe(next.day)
    expect(safeRoundTrip(next)).toEqual(cabinet(next))
    const transfer=startCompany(legacyFounder,{...defaultMode,assistance:'beginner'})
    transfer.campaign!.importedUntil=10
    transfer.hardware=[{id:100,kind:'rig',health:50,slot:0,fault:null}]
    runCabinet(transfer)
    expect(transfer.hardware[0].health).toBe(50)
  })
})
