import { describe, expect, it } from 'vitest'
import { createGame, copy } from '../sim/world'
import { applyAction, reason } from '../sim/commands'
import { openSite } from '../fleet'
import { startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { sign } from '../commissions'
import { constructionTarget } from '../campus/route'
import { analyze, build, estateOf, starterAt, validWorks, W, CW, type Order } from '../works'
import { engineeringPlan, rackBudget, type EngineeringPlan } from './engineer'

const game = () => {
  const s = createGame()
  s.cash = 1e8
  return s
}
const bay = W + 4
function at(kind:Order['kind'],i=bay,site=0,room:number|null=starterAt,sku='vista-1'):Order {
  return {kind,site,room,indices:[i],dir:0,...(kind==='rack'?{sku}:{})}
}
function approve(s:ReturnType<typeof game>,plan:EngineeringPlan) {
  const old = s.cash
  expect(plan.actions.length).toBeGreaterThan(0)
  for (const action of plan.actions) expect(applyAction(s,action)).toBeNull()
  expect(s.cash).toEqual(old-plan.cost)
  expect(validWorks(s.works,s)).toBe(true)
}

describe('Engineering recommendations',()=>{
  it('keeps the first Bluewake plan under $1,000 even for well-funded beginners',()=>{
    const s=startCompany({...legacyFounder,difficulty:'easy'})
    expect(sign(s,0)).toBeUndefined()
    expect(rackBudget(s)).toBe(1000)
    const plan=engineeringPlan(s,true)
    expect(plan.cost).toBe(890)
    expect(plan.after.compute).toBe(1)
  })
  it('restores isolated equipment even with no surviving wire or panel connection',()=>{
    const s=game()
    build(s,at('rack',bay+W))
    const room=estateOf(s,0).rooms[0]
    room.lines.fill(0)
    const before=copy(s)
    const p=engineeringPlan(s)
    expect(s).toEqual(before)
    expect(p.focus).toBe('repair')
    expect(p.before.compute).toBe(0)
    // The first repair may be a linked rack in this inherited HQ.
    approve(s,p)
    for(let i=0;i<12;i++){
      const next=engineeringPlan(s)
      if(next.focus==='clear') break
      approve(s,next)
    }
    const current=analyze(s,estateOf(s,0))
    expect(current.compute).toBe(32)
    expect(current.rooms[0].cells[bay+W].delivery).toBe(1)
    expect(estateOf(s,0).rooms[0].cells).toEqual(room.cells)
    expect(engineeringPlan(s).focus).toBe('clear')
  })
  it('keeps working cables and fiber and buys just the missing pipe',()=>{
    const s=game()
    build(s,at('rack'))
    build(s,at('strip'))
    build(s,at('cable'))
    build(s,at('fiber'))
    const p=engineeringPlan(s)
    expect(p.cost).toBe(58)
    expect(p.after.peak).toBeLessThan(p.before.peak)
    expect(p.actions).toHaveLength(1)
    approve(s,p)
    expect(estateOf(s,0).rooms[0].lines[bay]).toBe(7)
  })
  it('checks on-site rack prices, rejects a changed revision and quotes no demolition',()=>{
    const s=game()
    const first=engineeringPlan(s,true,0,890)
    expect(first.cost).toBe(890)
    const action=first.actions[0]
    if(action.type!=='engineering') throw Error('Expected rack quote')
    expect(constructionTarget(s,first.inspect).path).toEqual(action.order.indices)
    expect(reason(s,{...action,amount:1})).toMatch(/cost/)
    expect(reason(s,{...action,order:at('erase')})).toMatch(/editor/)
    expect(reason(s,{...action,order:at('land',1,0,null)})).toMatch(/editor/)
    approve(s,first)
    expect(applyAction(s,action)).toMatch(/changed/)
    expect(analyze(s,estateOf(s,0)).compute).toBe(1)
    expect(engineeringPlan(s,true,0,889).actions).toEqual([])
  })
  it('defaults to a working contained rack for the least-funded founder',()=>{
    const s=game()
    s.cash=2500
    s.hardware=[]
    const p=engineeringPlan(s,true)
    expect(p.cost).toBeLessThanOrEqual(1000)
    approve(s,p)
    expect(estateOf(s,0).land).toHaveLength(30)
    expect(analysisOf(s).compute).toBeGreaterThan(0)
  })
  it('avoids purchasing a backup for a fully protected campus and always explains the free alternative',()=>{
    const s=game()
    build(s,at('rack'))
    s.effects.outage=s.day+4
    const p=engineeringPlan(s)
    expect(p.focus).toBe('outage')
    expect(p.heading).toContain('4 days')
    expect(p.detail).toContain('free')
    expect(p.cost).toBe(112000)
    approve(s,p)
    expect(analysisOf(s).compute).toBe(32)
    expect(engineeringPlan(s).cost).toBe(0)
  })
  it('repairs broken hardware and links in the selected remote hall only',()=>{
    const s=game()
    expect(openSite(s,'us',0)).toBeUndefined()
    build(s,at('rack',bay+W,1))
    estateOf(s,1).rooms[0].cells.at(-1)!.health=0
    const p=engineeringPlan(s,false,1)
    expect(p.focus).toBe('repair')
    expect(p.after.compute).toBe(32)
    expect(constructionTarget(s,p.inspect)).toEqual({site:1,hall:starterAt,path:[bay+W]})
    const original=estateOf(s,0)
    approve(s,p)
    expect(estateOf(s,0)).toEqual(original)
    expect(estateOf(s,1).rooms[0].cells.at(-1)!.health).toBe(100)
  })
  it('will not offer a repair above available cash or when the aisle is blocked',()=>{
    const s=game()
    build(s,at('rack'))
    estateOf(s,0).rooms[0].cells.at(-1)!.health=0
    s.cash=50
    const p=engineeringPlan(s)
    expect(p.actions).toEqual([])
    expect(p.blocked).toContain('more cash')
    s.cash=1e8
    for (const i of [bay-W,bay+W,bay+1]) build(s,at('air',i))
    const t=engineeringPlan(s)
    expect(t.actions.every(a=>a.type==='engineering'&&a.order.kind!=='repair')).toBe(true)
  })
  it('routes a service road to an isolated hall without acquiring new land',()=>{
    const s=game()
    const lot=CW+5
    build(s,at('hall',lot,0,null))
    build(s,at('rack',bay,0,lot))
    const original=estateOf(s,0).land
    const p=engineeringPlan(s)
    expect(p.cost).toBe(1200)
    expect(p.after.compute).toBe(32)
    approve(s,p)
    expect(estateOf(s,0).land).toEqual(original)
  })
  it('adds an adjacent powered immersion bath when an experimental rack needs one',()=>{
    const s=game()
    s.day=1081
    build(s,at('rack',bay+W,0,starterAt,'orbit-1'))
    const p=engineeringPlan(s)
    expect(p.focus).toBe('repair')
    expect(p.actions.some(a=>a.type==='engineering' && a.order.kind==='immersion')).toBe(true)
    approve(s,p)
    expect(analysisOf(s).rooms[0].cells[bay+W].delivery).toBe(1)
  })
  it('finds campus, panel and switch bottlenecks under successive loads',()=>{
    const s=game()
    for (const i of [4,5,6,7,8]) build(s,at('rack',W+i,0,starterAt,'trellis-1'))
    expect(analysisOf(s).load).toBeGreaterThan(analysisOf(s).cap)
    const p=engineeringPlan(s)
    expect(p.steps[0].name).toContain('Substation')
    approve(s,p)
    const panel=engineeringPlan(s)
    expect(panel.steps[0].name).toContain('Power panel')
    approve(s,panel)
    const links=engineeringPlan(s)
    expect(links.steps[0].name).toContain('Network switch')
    approve(s,links)
    expect(analysisOf(s).compute).toBeGreaterThan(p.before.compute)
  })
  it('can wire a new rack in an entirely stripped hall and counts its connections against the limit',()=>{
    const s=game()
    s.hardware=[]
    build(s,at('strip'))
    estateOf(s,0).rooms[0].lines.fill(0)
    expect(engineeringPlan(s,true,0,890).actions).toHaveLength(0)
    const p=engineeringPlan(s,true,0,2000)
    expect(p.actions.length).toBeGreaterThan(1)
    expect(p.cost).toBeLessThanOrEqual(2000)
    approve(s,p)
    expect(analysisOf(s).compute).toBe(p.after.compute)
    expect(analysisOf(s).off).toBe(0)
  })
})
function analysisOf(s:ReturnType<typeof game>) { return analyze(s,estateOf(s,0)) }
