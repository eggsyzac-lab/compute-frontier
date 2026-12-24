import { describe, expect, it } from 'vitest'
import { createGame } from '../sim/world'
import { exportSave, parseSave } from '../saves'
import { stats } from '../sim/metrics'
import type { GameState } from '../sim/types'
import {
  bid,
  consumeChips,
  createSilicon,
  customChips,
  dailySilicon,
  engineers,
  fabDays,
  fabOverhead,
  nodes,
  orderQuote,
  rating,
  siliconAction,
  siliconEffects,
  validSilicon,
} from './index'

const spec = { name: 'Aster X', node: 0, mode: 2, cores: 100, memory: 2048 }
function days(s: GameState, n: number) {
  const m = stats(s)
  for (let i = 0; i < n; i++) {
    s.day++
    dailySilicon(s, m)
    expect(validSilicon(s.silicon)).toBe(true)
  }
}
function act(s: GameState, a: Parameters<typeof siliconAction>[1]) {
  expect(siliconAction(s, a)).toBeUndefined()
  expect(validSilicon(s.silicon)).toBe(true)
}
function lab() {
  const s = createGame()
  s.cash = 1e12
  act(s, { type: 'hire' })
  return s
}
function factory() {
  const s = lab()
  act(s, { type: 'design', spec })
  act(s, { type: 'partner', line: 0 })
  days(s, rating(spec).work)
  return s
}
describe('Silicon lab', () => {
  it('does not touch old saves or charge for an unaffordable hire', () => {
    const s = createGame()
    s.cash = 500
    expect(siliconAction(s, { type: 'hire' })).toBeTruthy()
    expect(s.cash).toEqual(500)
    expect(s.silicon).toBeUndefined()
    expect(customChips(s)).toEqual([])
    expect(siliconEffects(s)).toEqual({ income: 0, expenses: 0 })
  })
  it('requires design validation, protects the last engineer and bills only accepted projects', () => {
    const s = lab()
    expect(siliconEffects(s).expenses).toBe(engineers[0].salary)
    const cash = s.cash
    for (const bad of [{ name: ' ' }, { node: 1 }, { mode: -1 }, { memory: 0 }, { cores: 101 }]) {
      expect(siliconAction(s, { type: 'design', spec: { ...spec, ...bad } })).toBeTruthy()
    }
    act(s, { type: 'design', spec })
    expect(siliconAction(s, { type: 'release' })).toBeTruthy()
    days(s, rating(spec).work - 1)
    expect(customChips(s)).toHaveLength(0)
    days(s, 1)
    expect(customChips(s)[0]).toMatchObject({ id: 'silicon-1', name: 'Aster X', stock: 0, compute: 1000 })
    expect(siliconAction(s, { type: 'design', spec: { ...spec, name: ' Aster x ' } })).toBeTruthy()
    expect(s.cash).toBe(cash - rating(spec).fee)
  })
  it('unlocks faster, cheaper production and wafer-scale designs', () => {
    const s = factory()
    const z = s.silicon!
    expect(siliconAction(s, { type: 'partner', line: 2 })).toBeTruthy()
    act(s, { type: 'hire' })
    act(s, { type: 'hire' })
    const old = orderQuote(z, spec, 0, 1)
    for (const node of nodes.slice(1)) {
      act(s, { type: 'research' })
      days(s, Math.ceil(node.work / 3))
    }
    expect(orderQuote(z, spec, 0, 1).unit).toBeLessThan(old.unit)
    act(s, { type: 'partner', line: 2 })
    const flagship = { ...spec, name: 'Aster XL', node: 3, memory: 32768 }
    act(s, { type: 'design', spec: flagship })
    days(s, fabDays)
    expect(customChips(s)[1]).toMatchObject({ compute: 14500, memory: 32768 })
    expect(rating({ ...flagship, mode: 0 }).power).toBeLessThan(rating(flagship).power)
    expect(siliconEffects(s).expenses).toBe(fabOverhead + engineers.reduce((n, e) => n + e.salary, 0))
    const own = orderQuote(z, flagship, 2, 1000)
    expect(own.unit).toBeLessThan(orderQuote(z, flagship, 0, 1000).unit)
    act(s, { type: 'order', line: 2, count: 1000, design: 1 })
    act(s, { type: 'order', line: 0, count: 5, design: 1 })
    days(s, own.days)
    expect(customChips(s)[1].stock).toBe(1000)
    days(s, 7)
    expect(customChips(s)[1].stock).toBe(1005)
  })
  it('persists prepaid production, shares inventory with fleets and enforces weekly rival limits', () => {
    let s = factory()
    const purchase = { type: 'order', line: 0, count: 100, design: 0 } as const
    const quote = orderQuote(s.silicon!, spec, 0, 100)
    const cash = s.cash
    act(s, purchase)
    expect(siliconAction(s, purchase)).toBeTruthy()
    expect(s.cash).toBe(cash - quote.price)
    days(s, quote.days - 1)
    expect(consumeChips(s, 'silicon-1', 1)).toBeTruthy()
    const restored = parseSave(exportSave({ state: s, speed: 1, audio: false }))
    expect(restored?.state.silicon).toEqual(s.silicon)
    s = restored!.state
    days(s, 1)
    expect(consumeChips(s, 'silicon-1', 10)).toBeUndefined()
    expect(consumeChips(s, 'silicon-1', -20)).toBeTruthy()
    expect(consumeChips(s, 'silicon-1', 91)).toBeTruthy()
    expect(consumeChips(s, 'silicon-01', 1)).toBeTruthy()
    const offer = bid(s, spec, 0),
      elo = s.rivals[0].scores.elo
    const sale = { type: 'sale', rival: 0, design: 0, count: 1 } as const
    act(s, sale)
    act(s, { ...sale, count: offer.remaining - 1 })
    expect(s.rivals[0].scores.elo).toEqual(elo + offer.elo)
    expect(siliconAction(s, sale)).toBeTruthy()
    expect(s.cash).toBe(cash - quote.price + offer.remaining * offer.unit)
    expect(customChips(s)[0].stock).toBe(90 - offer.remaining)
    days(s, 7)
    act(s, sale)
    expect(parseSave(exportSave({ state: s, speed: 1, audio: false }))?.state.silicon).toEqual(s.silicon)
  })
  it('rejects malformed manufacturing saves', () => {
    const z = createSilicon()
    expect(validSilicon(z)).toBe(true)
    expect(validSilicon({ ...z, designs: [null] })).toBe(false)
    expect(validSilicon({ ...z, project: { spec, left: 1, total: 7 } })).toBe(false)
    expect(validSilicon({ ...z, orders: [{ design: 5, line: 0, count: 1, left: 1, total: 1 }] })).toBe(false)
    expect(validSilicon({ ...z, designs: [{ ...spec, made: 2, stock: 1, sold: 2 }] })).toBe(false)
  })
})

it('accepts a trading week with all 26 active lab buyers and rejects overflow',()=>{
  const z=createSilicon()
  z.buyers=Array.from({length:26},(_,i)=>({name:'Studio '+i,week:1,units:1}))
  expect(validSilicon(z)).toBe(true)
  z.buyers.push({name:'Overflow',week:1,units:2})
  expect(validSilicon(z)).toBe(false)
})
