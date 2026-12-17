import { describe, it, expect } from 'vitest'
import { createGame, stats, tick, type GameState } from '../sim'
import { exportSave, parseSave } from '../saves'
import { valuation } from '../business'
import { initializeEconomy } from '../economy/state'
import {
  availability,
  build,
  configure,
  buyers,
  quote,
  dailyDevices,
  validDevices,
  toggle,
  ranking,
  goal,
} from '.'
import { kinds, lineFor, deviceDemand, specs, type Kind, type Draft } from './load'

function lab() {
  const s = createGame()
  s.cash = 1e10
  return s
}
function design(s: GameState, kind: Kind = 'phone'): Draft {
  return { name: 'Arc ' + kind, kind, price: specs[kind].price, model: s.liveId, local: false }
}
function order(s: GameState, d: Draft, units = 1000) {
  const q = quote(s, d, units)
  expect(build(s, d, units, q.cost)).toBeUndefined()
  expect(validDevices(s.devices, s)).toBe(true)
  return q
}
function days(s: GameState, n: number) {
  const m = { ...stats(s), uptime: 100 }
  for (let i = 0; i < n; i++) {
    s.day++
    dailyDevices(s, m)
  }
}
function fromSave(state: GameState) {
  return parseSave(exportSave({ state, speed: 0, audio: false }))?.state
}
describe('Consumer electronics and company value', () => {
  it('keeps previous companies unchanged until they opt in, gates only new careers', () => {
    const s = lab(),
      d = design(s)
    expect(validDevices(undefined, s)).toBe(true)
    const before = structuredClone(s)
    dailyDevices(s, stats(s))
    expect(s).toEqual(before)
    expect(fromSave(s)).toEqual(s)
    expect(availability(s, d, 5000)).toBeUndefined()
    s.journey = { mode: 'Guided', career: true, peak: 0 }
    expect(availability(s, d, 5000)).toContain('one million')
    s.journey.peak = 1000000
    expect(availability(s, d, 5000)).toBeUndefined()
  })
  it('rejects changed supplier quotes, negative units, invalid models and unaffordable orders without any charge', () => {
    const s = lab(),
      d = design(s)
    for (const n of [0, -1, 1.1, Infinity, NaN, 1e7]) expect(build(s, d, n, quote(s, d, n).cost)).toBeTruthy()
    const q = quote(s, d, 1000)
    for (const bad of [{ name: ' ' }, { model: -1 }, { price: 0 }, { local: true }])
      expect(build(s, { ...d, ...bad }, 1000, q.cost)).toBeTruthy()
    s.effects.shortage = 20
    expect(build(s, d, 1000, q.cost)).toContain('changed')
    expect(s.cash).toBe(1e10)
    expect(s.devices).toBeUndefined()
    delete s.effects.shortage
    s.cash = q.cost - 1
    expect(build(s, d, 1000, q.cost)).toContain('Insufficient')
    expect(s.cash).toBe(q.cost - 1)
  })
  it('bills one-time tooling and units, delivers after lead time and sells only available inventory', () => {
    const s = lab(),
      d = design(s),
      q = order(s, d, 100)
    expect(availability(s, d, 1)).toContain('running')
    expect(s.cash).toBe(1e10 - q.cost)
    const l = lineFor(s, 'phone')!
    days(s, q.days - 1)
    expect(l.sold + l.stock).toBe(0)
    toggle(s, d.kind)
    days(s, 1)
    expect(l.stock).toBe(100)
    expect(l.sold).toBe(0)
    toggle(s, d.kind)
    const demand = stats(s).demand
    days(s, 1)
    expect(l.sold).toBe(100)
    expect(l.stock).toBe(0)
    expect(s.cash).toBe(1e10 - q.cost + 100 * Math.floor(d.price * 0.9))
    expect(deviceDemand(s)).toBe(5)
    expect(stats(s).demand).toBe(demand + 5)
    expect(quote(s, d, 100).setup).toBe(0)
    const after = s.cash
    toggle(s, d.kind)
    days(s, 359)
    expect(deviceDemand(s)).toBe(5)
    days(s, 1)
    expect(deviceDemand(s)).toBe(0)
    expect(validDevices(s.devices, s)).toBe(true)
    expect(s.cash).toBe(after)
  })
  it('prices, weighs and serves distinct products, including quantized on-device models', () => {
    const s = lab(),
      m = stats(s),
      d = design(s)
    expect(buyers(s, m, { ...d, price: 389 })).toBeGreaterThan(buyers(s, m, d))
    expect(buyers(s, { ...m, uptime: 0 }, d)).toBe(0)
    s.research = ['fp8', 'int4']
    const local = { ...d, local: true }
    const q = order(s, local, 5)
    days(s, q.days)
    expect(lineFor(s, d.kind)?.sold).toBe(5)
    expect(deviceDemand(s)).toBe(0)
    expect(buyers(s, { ...m, uptime: 0 }, local)).toBeGreaterThan(0)
    const other = { ...s.models[0], id: s.nextId++, name: 'Titan', size: '400B' as const }
    s.models.push(other)
    expect(configure(s, { ...local, model: other.id })).toContain('7B or 70B')
    const cloud = design(s, 'laptop')
    const q2 = order(s, cloud, 100)
    days(s, q2.days)
    const tokens = deviceDemand(s)
    expect(configure(s, { ...cloud, model: other.id })).toBeUndefined()
    expect(deviceDemand(s)).toBeGreaterThan(tokens)
    expect(configure(s, { ...cloud, price: 5000 })).toContain('price')
  })
  it('survives real daily ticks and restores active contracts and stock across saves', () => {
    const s = lab()
    for (const kind of kinds) order(s, design(s, kind), 20000)
    const replay = fromSave(s)!
    expect(replay).toEqual(s)
    const tomorrow = tick(replay, 16)
    expect(tomorrow.devices!.lines.every((l) => l.sold > 0)).toBe(true)
    expect(fromSave(tomorrow)).toEqual(tomorrow)
    expect(s.devices!.lines.every((l) => l.sold === 0)).toBe(true)
    const future = tick(tomorrow, 720)
    expect(future.devices!.lines.every((l) => l.activations.length === 360)).toBe(true)
    expect(fromSave(future)).toEqual(future)
  })
  it('rejects invalid references, quantities, duplicate lines and corrupted service records', () => {
    const s = lab()
    order(s, design(s))
    const d = s.devices!.lines[0]
    for (const bad of [
      { order: { units: 5, due: s.day } },
      { model: -1 },
      { stock: -1 },
      { today: 100 },
      { active: 10 },
      { activations: [-1] },
    ])
      expect(validDevices({ lines: [{ ...d, ...bad }] }, s)).toBe(false)
    expect(validDevices({ lines: [d, d] }, s)).toBe(false)
    s.devices!.lines[0].model = -1
    expect(fromSave(s)).toBeUndefined()
  })
  it('compares actual company valuations including rivals, independent of Arena score', () => {
    const s = lab()
    initializeEconomy(s)
    const m = stats(s)
    s.rivals[4].valuation = 5e11
    const rows = ranking(s, m)
    expect(rows.length).toBe(13)
    expect(rows[0].name).toBe(s.rivals[4].name)
    expect(rows.find((x) => x.self)?.value).toBe(valuation(s))
    s.cash = goal
    expect(ranking(s, stats(s))[0].self).toBe(true)
  })
})
