import { describe, it, expect } from 'vitest'
import { createGame, stats, tick, type GameState } from '../sim'
import { parseSave, exportSave } from '../saves'
import { active, programs, service, ventureLedger, appKeys } from './platform'
import { startApp, invest, expansion, dailyVenture, adjustApp, validVenture } from '.'
import { standard } from '../devices/parts'
import { build, quote, availability, buyers } from '../devices'
import { deviceDemand, type Draft } from '../devices/load'
import { siliconAction, customChips, type Blueprint } from '../silicon'

function lab() {
  const s = createGame()
  s.cash = 1e11
  return s
}
const restore = (state: GameState) => parseSave(exportSave({ state, speed: 0, audio: false }))?.state
const phone = (s: GameState): Draft => ({
  kind: 'phone',
  name: 'Quartz',
  parts: standard(s),
  price: 549,
  model: s.liveId,
  local: false,
})

describe('Advanced factory', () => {
  it('does not touch previous saves and rejects corrupt options', () => {
    const s = lab(),
      before = structuredClone(s)
    dailyVenture(s, stats(s))
    expect(s).toEqual(before)
    expect(restore(s)).toEqual(s)
    const d = phone(s)
    d.parts!.cpu = 3
    expect(build(s, d, 1, 0)).toBeTruthy()
    expect(s).toEqual(before)
  })
  it('applies discounted assembly only after construction and protects a paid batch', () => {
    const s = lab(),
      d = phone(s)
    const q = quote(s, d, 200000)
    expect(invest(s, 'assembly', 0)).toBeTruthy()
    expect(invest(s, 'assembly', expansion(s, 'assembly').cost)).toBeUndefined()
    expect(invest(s, 'retail', expansion(s, 'retail').cost)).toBeTruthy()
    expect(quote(s, d, 200000)).toEqual(q)
    expect(restore(s)).toEqual(s)
    const next = tick(s, 16)
    const after = quote(next, d, 200000)
    expect(after.days).toBeLessThan(q.days)
    expect(after.unit).toBeLessThan(q.unit)
    expect(build(next, d, 200000, after.cost)).toBeUndefined()
    const units = next.devices!.lines[0]
    d.parts!.memory = 2
    expect(units.parts!.memory).toEqual(1)
    expect(availability(next, d, 1)).toContain('inventory')
    expect(restore(next)).toEqual(next)
  })
  it('retools after a sellout and ties demand to the price and specification', () => {
    const s = lab(),
      d = phone(s)
    expect(build(s, d, 1, quote(s, d, 1).cost)).toBeUndefined()
    const next = tick(s, 16),
      m = stats(next)
    const count = buyers(next, m, d)
    expect(next.devices!.lines[0].stock).toBe(0)
    d.parts!.memory = 2
    expect(buyers(next, m, d)).toBeGreaterThan(count)
    expect(quote(next, d, 1).setup).toBe(360000)
    expect(build(next, d, 1, quote(next, d, 1).cost)).toBeUndefined()
    expect(restore(next)).toEqual(next)
  })
  it('charges for software and simulates subscribers, churn, operating costs and requests', () => {
    const s = lab()
    expect(startApp(s, 'store', 'Arc', 2)).toContain('OS')
    for (const k of appKeys.filter((k) => k !== 'store'))
      expect(startApp(s, k, k, programs[k][4])).toBeUndefined()
    expect(restore(s)).toEqual(s)
    const next = tick(s, 40)
    expect(active(next, 'mobile')).toBe(true)
    expect(startApp(next, 'store', 'Arc', 2)).toBeUndefined()
    const m = { ...stats(next), users: 1e7, uptime: 100 }
    for (let i = 0; i < 20; i++) {
      next.day++
      dailyVenture(next, m)
    }
    const a = service(next, 'store')!,
      cost = ventureLedger(next)
    expect(a.users).toBeGreaterThan(0)
    expect(cost.income).toBeGreaterThan(0)
    expect(cost.expenses).toBeGreaterThan(0)
    expect(cost.load).toBe(deviceDemand(next))
    const n = a.users
    expect(adjustApp(next, 'store', 4, false)).toBeUndefined()
    expect(a.users).toBeLessThanOrEqual(n / 2)
    expect(adjustApp(next, 'store', 4, true)).toBeUndefined()
    expect(deviceDemand(next)).toBeLessThan(cost.load)
    expect(validVenture(next)).toBe(true)
    a.users = -1
    expect(validVenture(next)).toBe(false)
  })
  it('puts a completed GPU in the real design library and preserves the signature finish', () => {
    const s = lab()
    const spec: Blueprint = {
      name: 'Tensor Pro',
      mode: 1,
      node: 0,
      memory: 2048,
      cores: 98,
      architecture: 1,
      cooling: 2,
      color: '#68dfc9',
    }
    expect(siliconAction(s, { type: 'hire' })).toBeUndefined()
    expect(siliconAction(s, { type: 'design', spec: { ...spec, cooling: 8 } })).toBeTruthy()
    expect(siliconAction(s, { type: 'design', spec })).toBeUndefined()
    const next = tick(s, 20)
    expect(customChips(next)[0].compute).toBeGreaterThan(1000)
    expect(next.venture?.chip).toEqual(spec)
    expect(restore(next)).toEqual(next)
  })
})
