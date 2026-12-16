import { describe, expect, it } from 'vitest'
import { createGame, stats, tick, type GameState } from '../sim'
import { exportSave, parseSave } from '../saves'
import { manualLease } from '../fleet'
import { customers, buyers } from './catalog'
import {
  accept,
  cancel,
  emptyEnterprise,
  dailyEnterprise,
  defaultOffer,
  enterpriseEffects,
  equivalent,
  qualify,
  submit,
  terms,
  toggleRenew,
  validEnterprise,
  withdraw,
} from './index'

function advance(s: GameState, days = 1, uptime = 100) {
  for (let i = 0; i < days; i++) {
    const m = stats(s)
    s.day++
    dailyEnterprise(s, { ...m, uptime })
  }
}
function proposal(s: GameState, id = 'tecno') {
  return defaultOffer(buyers.get(id)!, s.liveId)
}
function pilot(price = 100) {
  const s = createGame()
  expect(submit(s, { ...proposal(s), price })).toBeUndefined()
  advance(s)
  return s
}

describe('Enterprise program', () => {
  it('routes a small phone pilot through the game clock and finance ledger', () => {
    const s = createGame()
    const p = proposal(s)
    const t = terms(p)
    expect(submit(s, p)).toBeUndefined()
    expect(submit(s, p)).toMatch(/already/)
    expect(enterpriseEffects(s, 100).income).toBe(0)
    const signed = tick(s)
    const control = tick(createGame())
    expect(signed.enterprise?.wins).toBe(1)
    expect(s.enterprise?.bids).toHaveLength(1)
    expect(signed.cash).toBeCloseTo(control.cash - t.setup)
    const after = stats(signed),
      before = stats(control)
    expect(after.demand - before.demand).toBe(t.demand)
    expect(after.mrr - before.mrr).toBe(t.fee)
    expect(after.expansionExpenses - before.expansionExpenses).toBe(t.expenses)
    const parsed = parseSave(exportSave({ state: signed, speed: 1, audio: false }))
    expect(parsed?.state.enterprise).toEqual(signed.enterprise)
  })
  it('invites a near miss to counter, enforces reply deadlines and resolves losing quotes', () => {
    const s = pilot(115)
    const b = s.enterprise!.bids[0]
    expect(b?.counter).toBe(true)
    expect(b.price).toBeLessThan(115)
    const expiry = structuredClone(s)
    advance(expiry, 5)
    expect(accept(expiry, b.client)).toBeTruthy()
    expect(accept(s, b.client)).toBeUndefined()
    expect(s.enterprise!.deals[0].price).toBe(b.price)
    expect(accept(s, b.client)).toBeTruthy()
    const lost = createGame()
    lost.enterprise = { ...emptyEnterprise(), trust: 20 }
    expect(submit(lost, { ...proposal(lost), price: 125 })).toBeUndefined()
    advance(lost)
    expect(lost.enterprise!.deals).toHaveLength(0)
    expect(lost.enterprise!.bids).toHaveLength(0)
  })
  it('reserves spare throughput against concurrent bids, then rechecks on decision day', () => {
    const s = createGame()
    const p = proposal(s)
    const spare = qualify(s, proposal(s, 'itel')).available
    submit(s, p)
    expect(qualify(s, proposal(s, 'itel')).available).toBe(spare - terms(p).demand)
    expect(withdraw(s, p.client)).toBeUndefined()
    expect(qualify(s, proposal(s, 'itel')).available).toBe(spare)
    submit(s, p)
    s.allocation = 100
    advance(s)
    expect(s.enterprise?.wins).toBe(0)
    expect(s.enterprise!.log[0].text).toContain('tokens/s')
  })
  it('earns trust on successful renewal and charges for early termination', () => {
    const s = pilot()
    toggleRenew(s, 'tecno')
    advance(s, 30)
    expect(s.enterprise!.trust).toBe(54)
    expect(s.enterprise!.deals[0].start).toBe(s.day)
    const before = s.cash
    expect(cancel(s, 'tecno')).toBeUndefined()
    expect(s.cash).toBe(before - Math.ceil(terms(proposal(s)).fee / 4))
    expect(s.enterprise!.trust).toBe(50)
    expect(enterpriseEffects(s, 0).penalties).toBe(0)
  })
  it('bills outage penalties, clears short streaks and terminates on the fifth consecutive breach', () => {
    const s = pilot()
    const t = terms(proposal(s))
    expect(enterpriseEffects(s, t.sla).penalties).toBe(0)
    expect(enterpriseEffects(s, t.sla - 0.01).penalties).toBe(t.penalty)
    advance(s, 4, 0)
    advance(s)
    advance(s, 4, 0)
    expect(s.enterprise!.deals[0]).toMatchObject({ misses: 8, streak: 4 })
    advance(s, 1, 0)
    expect(s.enterprise!.deals).toHaveLength(0)
    expect(s.enterprise!.trust).toBe(41)
  })
  it('normalizes demand for a licensed model distinct from the primary, and gates local delivery', () => {
    const s = createGame()
    const p = proposal(s)
    const device = { ...p, route: 2 as const }
    expect(qualify(s, device).errors.join()).toContain('INT4')
    s.research.push('int4')
    expect(qualify(s, device).errors).toEqual([])
    expect(terms(device).demand).toBeLessThan(terms(p).demand)
    s.models.push({ ...s.models[0], id: s.nextId++, size: '400B' })
    const other = { ...p, model: s.models[1].id }
    expect(equivalent(s, other)).toBeGreaterThan(equivalent(s, p))
    expect(qualify(s, { ...device, model: other.model }).errors.join()).toContain('70B')
  })
  it('handles all sectors and prices premium global deployments into the billions', () => {
    const s = createGame()
    expect(buyers.size).toBe(customers.length)
    expect(new Set(customers.map((c) => c.sector)).size).toBe(8)
    for (const c of customers) {
      const p = defaultOffer(c, s.liveId)
      expect(terms({ ...p, stage: 2 }).seats).toBeGreaterThan(terms(p).seats)
    }
    const big = { ...proposal(s, 'apple'), stage: 2 as const }
    expect(terms(big).fee * 12).toBeGreaterThan(1e9)
    expect(qualify(s, big).errors.join()).toMatch(/trust/)
    expect(qualify(s, proposal(s, 'accra')).errors.join()).toMatch(/safety/)
  })
  it('supports a full simulated iPhone rollout alongside 18 million consumer users', () => {
    const s = createGame()
    s.users = { free: 18_000_000, pro: 0, ultra: 0 }
    s.cash = 3_000_000_000
    s.enterprise = { ...emptyEnterprise(), trust: 78 }
    s.models[0].scores.elo = 1400
    for (const role of ['sales', 'sales', 'safety'] as const) {
      s.staff.push({ ...s.staff[0], id: s.nextId++, role, morale: 100, skill: 90 })
    }
    const offer = { ...proposal(s, 'apple'), stage: 2 as const }
    expect(submit(s, offer)).toContain('tokens/s')
    expect(manualLease(s, 100_000)).toBeUndefined()
    expect(submit(s, offer)).toBeUndefined()
    advance(s, 3)
    expect(stats(s).uptime).toBe(100)
    expect(stats(s).enterprise).toBe(terms(offer).fee)
    expect(stats(s).users).toBe(18_000_000)
    expect(parseSave(exportSave({ state: s, speed: 1, audio: false }))?.state.enterprise).toEqual(s.enterprise)
  })
  it('leaves a recovery route open after major losses', () => {
    const s = createGame()
    s.enterprise = { ...emptyEnterprise(), trust: 0 }
    expect(submit(s, { ...proposal(s), price: 80 })).toBeUndefined()
    advance(s, 31)
    expect(s.enterprise.trust).toBe(4)
  })
  it('rejects duplicate clients, dangling model references and invalid durations', () => {
    const s = pilot()
    const e = s.enterprise!
    const d = e.deals[0]
    expect(validEnterprise(e, s)).toBe(true)
    for (const deals of [[d, d], [{ ...d, model: 1000 }], [{ ...d, start: s.day + 1 }], [null]]) {
      expect(validEnterprise({ ...e, deals }, s)).toBe(false)
    }
  })
})
