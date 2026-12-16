import { describe, it, expect } from 'vitest'
import { newEconomy } from '../economy/state'
import { createGame } from '../sim/world'
import type { Stats } from '../sim/types'
import { install, openSite } from '../fleet'
import {
  W,
  CW,
  build,
  rollback,
  quote,
  estateOf,
  analyze,
  worksOccupied,
  worksAssets,
  starterAt,
  newWorks,
  worksEffects,
  validWorks,
  setManager,
  dailyWorks,
  savePattern,
  serviceRoute,
  connected,
  type Order,
  type Kind,
  type Rollback,
} from './index'

const game = () => {
  const s = createGame()
  s.cash = 4e8
  s.works = newWorks(s)
  return s
}
const demand = { demand: 1e6, tokens: 100, inferenceCompute: 2000, skill: { tech: 0 } } as Stats
const bay = W + 4
function order(kind: Kind, i = bay, room: number | null = starterAt, site = 0): Order {
  return { kind, room, indices: [i], site, dir: 0, ...(kind === 'rack' ? { sku: 'vista-1' } : {}) }
}
describe('Modular construction', () => {
  it('lazily links real inventory while never billing or computing it twice', () => {
    const s = game()
    s.cash = 1e11
    expect(openSite(s, 'us', 3)).toBeUndefined()
    install(s, 1, 'b200', 2000)
    expect(s.works!.sites).toHaveLength(0)
    const linked = analyze(s, estateOf(s, 1))
    expect(linked.rooms[0].cells.reduce((n, c) => n + (c.quantity ?? 0), 0)).toBe(2001)
    expect(linked.compute).toBe(0)
    expect(linked.expenses).toBe(0)
    expect(typeof build(s, order('rack', W + 1, starterAt, 1))).toBe('string')
    build(s, order('strip', W + 1, starterAt, 1))
    expect(worksEffects(s).efficiency).toBeLessThan(1)
    build(s, order('wire', W + 1, starterAt, 1))
    expect(worksEffects(s).efficiency).toBe(1)
    build(s, order('rack', bay, starterAt, 1))
    expect(worksEffects(s).compute).toBe(32)
    expect(worksOccupied(s, 1)).toBe(true)
  })
  it('traces utility circuits, service access, thermals and upgrade economics', () => {
    const s = game(),
      start = s.cash
    const first = build(s, order('rack')) as Rollback
    expect(first.delta).toBe(39800)
    expect(worksEffects(s)).toMatchObject({ compute: 32, memory: 128, racks: 1 })
    expect(worksEffects(s).mw).toBeGreaterThan(0)
    expect(worksEffects(s).expenses).toBeGreaterThan(0)
    expect(worksAssets(s)).toBe(9950)
    expect(typeof build(s, order('rack'))).toBe('string')
    expect(typeof build(s, order('strip'))).toBe('object')
    expect(worksEffects(s).compute).toBe(0)
    build(s, order('cable'))
    build(s, order('fiber'))
    const warm = analyze(s, estateOf(s, 0)).rooms[0].cells[bay]
    expect(warm.temperature).toBeGreaterThan(49)
    expect(warm.usage).toBeLessThan(100)
    build(s, order('pipe'))
    expect(worksEffects(s).compute).toBe(32)
    build(s, order('upgrade'))
    expect(worksEffects(s).compute).toBeGreaterThan(32)
    expect(typeof rollback(s, first)).toBe('string')
    build(s, order('erase'))
    expect(s.cash).toBeLessThan(start)
    expect(worksAssets(s)).toEqual(0)
    expect(validWorks(s.works, s)).toBe(true)
  })
  it('guides a disconnected rack to live utility sources, billing just missing lines', () => {
    const s = game()
    build(s, order('rack', bay + W))
    const path = serviceRoute(estateOf(s, 0).rooms[0], bay + W)
    expect(path).toHaveLength(2)
    expect(worksEffects(s).compute).toEqual(0)
    const result = build(s, { ...order('wire'), indices: path }) as Rollback
    expect(result.delta).toEqual(106)
    expect(worksEffects(s).compute).toEqual(32)
    expect(serviceRoute(estateOf(s, 0).rooms[0], bay + W)).toEqual([])
  })
  it('preserves historical purchase and retrofit prices after market shocks expire', () => {
    const s = game()
    s.economy = { ...newEconomy(s), foundry: 1.6, index: 1.8, shortage: 2 }
    s.effects.shortage = 3
    const receipt = build(s, order('rack')) as Rollback
    expect(receipt.delta).toBe(Math.round(39800 * 1.27 * 1.6 * 1.8 * 1.23))
    build(s, order('upgrade'))
    build(s, order('upgrade'))
    delete s.effects.shortage
    s.economy.foundry = 0.7
    s.economy.index = 0.7
    s.economy.shortage = 0
    expect(validWorks(JSON.parse(JSON.stringify(s.works)), s)).toBe(true)
  })
  it('backs a wired rack through a blackout and differentiates local from bulk inventory', () => {
    const s = game()
    build(s, order('rack'))
    expect(worksEffects(s).compute).toEqual(32)
    s.effects.outage = 2
    expect(worksEffects(s).compute).toEqual(0)
    build(s, order('battery', bay + 1))
    expect(worksEffects(s).compute).toEqual(32)
    build(s, order('erase', bay + 1))
    expect(worksEffects(s).compute).toEqual(0)
    build(s, order('generator', CW * 4 + 2, null))
    expect(worksEffects(s).compute).toEqual(32)
  })
  it('isolates purchases, roads and labs, then restores one same-day action without replay', () => {
    const s = game(),
      start = s.cash
    expect(typeof build(s, order('land', 0, null))).toBe('string')
    const undo = build(s, order('land', 1, null)) as Rollback
    expect(estateOf(s, 0).land).toContain(1)
    expect(rollback(s, undo)).toBeUndefined()
    expect(s.cash).toBe(start)
    expect(typeof rollback(s, undo)).toBe('string')
    build(s, order('research', CW + 4, null))
    expect(worksEffects(s).lab).toBe(1)
    build(s, order('road', CW * 2 + 4, null))
    expect(worksEffects(s).lab).toBe(2)
    build(s, order('lab'))
    expect(worksEffects(s).lab).toBe(3)
    expect(validWorks(s.works, s)).toBe(true)
  })
  it('applies a paid blueprint atomically and moves a furnished hall', () => {
    const s = game(),
      at = CW * 4 + 2
    build(s, order('rack'))
    build(s, order('upgrade'))
    expect(savePattern(s, 0, starterAt, 'Science')).toBeUndefined()
    const o = { ...order('inspect', 0, at), pattern: 0 }
    expect(typeof quote(s, o)).toBe('string')
    build(s, order('hall', at, null))
    expect((build(s, o) as Rollback).delta).toBe(39800)
    const before = s.cash
    expect(typeof build(s, o)).toBe('string')
    expect(typeof build(s, order('erase', at, null))).toBe('string')
    expect(s.cash).toBe(before)
    expect(typeof build(s, { ...order('move', at + 1, null), from: at })).toBe('object')
    expect(
      estateOf(s, 0)
        .rooms.find((r) => r.at === at + 1)
        ?.cells.at(-1)?.grade,
    ).toBe(1)
    expect(validWorks(JSON.parse(JSON.stringify(s.works)), s)).toBe(true)
  })
  it('drops unaffordable, out-of-bounds and corrupt placements without partial billing', () => {
    const s = game()
    expect(connected([1, 4, 28], W, 10)).toEqual([1, 2, 3, 4, 16, 28])
    expect(connected([20, -1], W, 10)).toEqual([])
    const before = JSON.stringify(s)
    expect(typeof build(s, { ...order('corridor'), indices: [bay, W] })).toBe('string')
    expect(typeof build(s, order('rack', 999))).toBe('string')
    expect(JSON.stringify(s)).toEqual(before)
    build(s, order('rack'))
    const bad = JSON.parse(JSON.stringify(s.works))
    bad.sites[0].rooms[0].cells.at(-1).paid = 999999999
    expect(validWorks(bad, s)).toBe(false)
    s.cash = 0
    expect(typeof build(s, order('rack', bay + 1))).toBe('string')
    expect(s.cash).toBe(0)
  })
})
describe('Delegated construction', () => {
  it('obeys the cash reserve, budget, and manual-only property boundaries', () => {
    const s = game()
    setManager(s, 'auto', 2e6, s.cash)
    s.day = 3
    const start = s.cash
    dailyWorks(s, demand)
    expect(s.cash).toBe(start)
    expect(s.works!.proposal).toBeTruthy()
    setManager(s, 'auto', 2400, 0)
    s.day = 6
    dailyWorks(s, demand)
    expect(s.cash).toBeLessThan(start)
    const once = s.cash
    dailyWorks(s, demand)
    expect(s.cash).toBe(once)
    for (s.day = 7; s.day <= 30; s.day++) dailyWorks(s, demand)
    expect(start - s.cash).toBeLessThanOrEqual(2400)
    expect(typeof build(s, order('land', 1, null), true)).toBe('string')
    expect(typeof build(s, order('rack', bay + 1, starterAt, 44), true)).toBe('string')
    expect(estateOf(s, 0).land).toHaveLength(30)
    expect(validWorks(s.works, s)).toBe(true)
  })
  it('surfaces thermal failure, preserves manual authority, and supports repairs', () => {
    const s = game()
    setManager(s, 'manual', 100000, 0)
    build(s, order('rack'))
    build(s, order('strip'))
    build(s, order('cable'))
    build(s, order('fiber'))
    const t = estateOf(s, 0).rooms[0].cells.at(-1)!
    t.health = 0.01
    dailyWorks(s, demand)
    expect(s.works!.crisis).toBeTruthy()
    expect(t.health).toBe(0)
    expect(s.works!.proposal).toBeNull()
    expect(typeof build(s, order('repair'))).toBe('object')
    expect(estateOf(s, 0).rooms[0].cells.at(-1)!.health).toBe(100)
  })
})
