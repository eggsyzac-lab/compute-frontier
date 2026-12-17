import { it, describe, expect } from 'vitest'
import { startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { act, stats, tick, type ModelConfig, type GameState } from '../sim'
import { build, W, starterAt } from '../works'
import { exportSave, parseSave } from '../saves'
import { sign, fileReport, withdraw, commissionSummary, offer, record } from './index'
import { terms } from './terms'

const start = () => startCompany({ ...legacyFounder, difficulty: 'founder', country: 'ng' })
const restored = (s: GameState) => parseSave(exportSave({ state: s, speed: 0, audio: false }))?.state
const config: ModelConfig = {
  name: 'Vista',
  size: '7B',
  architecture: 'Dense',
  lr: 1,
  rlhf: true,
  specialty: 'Language',
  mix: { web: 35, code: 35, books: 20, synthetic: 10 },
}
function prototype(s: GameState) {
  return tick(act(act(s, { type: 'build', kind: 'rig' }), { type: 'train', config }), 12)
}
const live = (s: GameState) =>
  act(s, {
    type: 'launch',
    plan: { id: s.models[0].id, day: s.day, budget: 0, access: 'commercial', price: 20, pitch: 'Vista' },
  })
describe('Local commissions', () => {
  it('leaves earlier companies untouched until accepted and rejects overlapping or unaffordable jobs', () => {
    const s = start()
    expect(commissionSummary(s).offers).toBe(3)
    expect(tick(s, 41).commissions).toBeUndefined()
    expect(restored(s)).toEqual(s)
    expect(sign({ ...s, cash: 1 }, 0)).toMatch(/funds/)
    const quote = terms(offer(s, 0))
    expect(sign(s, 0)).toBeUndefined()
    expect(sign(s, 1)).toBeTruthy()
    expect(fileReport(s)).toBeTruthy()
    expect(s.cash).toBe(2500 - quote.setup)
  })
  it('proves a connected Finch in a $2500 startup, suspends on loss of fiber and pays exactly once', () => {
    const s = start()
    sign(s, 0)
    const order = { indices: [W + 4], site: 0, room: starterAt, dir: 0 }
    expect(build(s, { ...order, kind: 'rack', sku: 'finch-1' })).toBeTypeOf('object')
    const p = tick(s, 2)
    expect(commissionSummary(p).progress).toBe(2)
    expect(commissionSummary(s).progress).toBe(0)
    build(p, { ...order, kind: 'strip' })
    const stalled = tick(p, 2)
    expect(commissionSummary(stalled).progress).toBe(2)
    build(stalled, { ...order, kind: 'wire' })
    const a = tick(restored(stalled)!, 2)
    expect(commissionSummary(a).pending).toBe(true)
    expect(a.cash).toBeGreaterThan(2500)
    expect(restored(a)).toEqual(a)
    expect(record(a, 0).trust).toBe(1)
    const paid = a.cash
    expect(fileReport(a)).toBeUndefined()
    expect(fileReport(a)).toBeTruthy()
    expect(sign(a, 0)).toBeTruthy()
    expect(a.cash).toBe(paid)
    const next = tick(a, 7)
    const followup = terms(offer(next, 0))
    expect(followup.amount).toBeGreaterThan(terms(offer(s, 0)).amount)
    expect(sign(next, 0)).toBeUndefined()
    expect(tick(next, 10).commissions!.order!.days).toBe(0)
  })
  it('counts only a newly finished model, even if it remains private', () => {
    const s = start()
    sign(s, 1)
    const done = prototype(s)
    expect(done.commissions!.order!.status).toBe('paid')
    expect(done.liveId).toBe(0)
    expect(done.cash).toBeGreaterThan(2500)
    const prior = prototype(start())
    prior.cash = 80_000
    expect(sign(prior, 1)).toBeUndefined()
    expect(tick(prior, 3).commissions!.order!.days).toBe(0)
  })
  it('reserves paid radio traffic, blocks days with inadequate inference and removes demand after settlement', () => {
    const s = start()
    sign(s, 2)
    let now = live(prototype(s))
    expect(stats(now).demand - stats({ ...now, commissions: undefined }).demand).toBe(120)
    now = tick(act(now, { type: 'allocate', value: 100 }), 2)
    expect(commissionSummary(now).progress).toBe(0)
    now = tick(act(now, { type: 'allocate', value: 0 }), 7)
    expect(now.commissions!.order!.status).toBe('paid')
    expect(stats(now).demand).toBe(stats({ ...now, commissions: undefined }).demand)
    expect(restored(now)).toEqual(now)
  })
  it('closes failed and cancelled contracts without issuing duplicate revenue', () => {
    const s = start()
    sign(s, 0)
    const later = tick(s, 18)
    expect(later.commissions!.order!.status).toBe('expired')
    expect(restored(later)).toEqual(later)
    expect(withdraw(later)).toBeTruthy()
    fileReport(later)
    sign(later, 1)
    const cash = later.cash
    expect(withdraw(later)).toBeUndefined()
    expect(later.cash).toBe(cash)
    expect(restored(later)).toEqual(later)
  })
  it('settles on the inclusive deadline, keeps the receipt when reloaded, then resets the inbox', () => {
    const s = start()
    const q = terms(offer(s, 0))
    sign(s, 0)
    const later = tick(s, q.duration - q.goal)
    build(later, { indices: [W + 4], site: 0, room: starterAt, dir: 0, kind: 'rack', sku: 'finch-1' })
    const paid = tick(later, q.goal)
    expect(paid.day).toBe(q.due)
    expect(paid.commissions!.order!.status).toBe('paid')
    const next = tick(restored(paid)!, 15)
    expect(next.commissions!.order!.end).toBe(q.due)
    expect(record(next, 0).wins).toBe(1)
    fileReport(next)
    expect(commissionSummary(next).offers).toBe(3)
  })
  it('does not credit an unrelated specialty and releases radio demand immediately on withdrawal', () => {
    const s = start()
    sign(s, 1)
    const training = act(act(s, { type: 'build', kind: 'rig' }), {
      type: 'train',
      config: { ...config, specialty: 'Video' },
    })
    const later = tick(training, 14)
    expect(later.models[0].specialty).toBe('Video')
    expect(commissionSummary(later).progress).toBe(0)
    withdraw(later)
    fileReport(later)
    const publicModel = live(later)
    const original = stats(publicModel).demand
    sign(publicModel, 2)
    expect(stats(publicModel).demand).toBeGreaterThan(original)
    withdraw(publicModel)
    expect(stats(publicModel).demand).toBe(original)
    expect(restored(publicModel)).toEqual(publicModel)
  })
  it('locks prices at acceptance and validates saved job identity, status, counts and window', () => {
    const s = start()
    sign(s, 0)
    s.campaign!.stage = 8
    expect(terms(s.commissions!.order!).setup).toBe(83)
    expect(restored(s)).toEqual(s)
    for (const bad of [
      { stage: 9 },
      { client: -1 },
      { baseline: null },
      { trust: 80 },
      { number: 3 },
      { days: 1 },
      { status: 'paid' },
      { signed: 0 },
    ]) {
      const invalid = structuredClone(s)
      Object.assign(invalid.commissions!.order!, bad)
      expect(restored(invalid)).toBeUndefined()
    }
  })
})
