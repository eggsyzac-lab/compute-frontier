import { describe, it, expect } from 'vitest'
import { exportSave, parseSave } from '../saves'
import { legacyFounder } from '../expansion'
import { createGame, foundCompany, stats, tick } from '../sim'
import {
  businessEffects,
  dailyBusiness,
  decide,
  netWorth,
  offer,
  rentIncome,
  salaryLimit,
  sharePrice,
  validBusiness,
} from '.'

describe('Founder and corporate decisions', () => {
  it('starts with separate personal and company finances, earns salary, rent and resale income', () => {
    const s = createGame()
    const payroll = stats(s).payroll
    expect(s.business.wallet).toBe(0)
    expect(decide(s, { type: 'lifestyle', mode: 'buy', id: 'ev' })).toBeTruthy()
    expect(decide(s, { type: 'salary', amount: 30000 })).toBe('')
    expect(stats(s).payroll).toBe(payroll + 30000)
    const end = tick(s, 30)
    expect(end.business.wallet).toBe(30000)
    const cash = end.cash
    expect(decide(end, { type: 'lifestyle', mode: 'buy', id: 'studio' })).toBe('')
    expect(end.business.home).toBe('studio')
    expect(decide(end, { type: 'lifestyle', mode: 'buy', id: 'ev' })).toBe('')
    expect(end.business.car).toBe('ev')
    expect(end.business.wallet).toBe(7400)
    expect(decide(end, { type: 'lifestyle', mode: 'sell', id: 'ev' })).toBe('')
    expect(end.business.car).toBe('')
    expect(end.cash).toBe(cash)
    end.business.wallet = 400000
    expect(decide(end, { type: 'lifestyle', mode: 'buy', id: 'suite' })).toBe('')
    expect(rentIncome(end.business)).toBe(5100)
    expect(netWorth(end)).toBeGreaterThan(end.business.wallet)
    expect(validBusiness(end.business)).toBe(true)
  })
  it('caps whole-dollar CEO salaries at 15% of revenue or $5M per month', () => {
    const fresh = foundCompany(legacyFounder)
    expect(salaryLimit(fresh)).toBe(0)
    expect(decide(fresh, { type: 'salary', amount: 1 })).toBeTruthy()
    const s = createGame()
    const limit = Math.floor(stats(s).mrr * 0.15)
    expect(salaryLimit(s)).toBe(limit)
    expect(decide(s, { type: 'salary', amount: limit })).toBe('')
    expect(decide(s, { type: 'salary', amount: limit + 1 })).toBeTruthy()
    s.users.ultra = 200000
    expect(salaryLimit(s)).toBe(5_000_000)
    for (const amount of [-1, 1.5, NaN, Infinity, 5_000_001]) {
      expect(decide(s, { type: 'salary', amount })).toBeTruthy()
      expect(s.business.salary).toBe(limit)
      expect(validBusiness({ ...s.business, salary: amount })).toBe(false)
    }
    expect(decide(s, { type: 'salary', amount: 1 })).toBe('')
    expect(decide(s, { type: 'salary', amount: 0 })).toBe('')
    s.business.removed = true
    expect(salaryLimit(s)).toBe(0)
    expect(decide(s, { type: 'salary', amount: 1 })).toBeTruthy()
  })
  it('pays exactly $5M over 30 days and preserves pay through a mid-month restore', () => {
    const s = createGame()
    s.cash = 5e9
    s.users = { free: 16_500_000, pro: 1_380_000, ultra: 120_000 }
    const before = stats(s)
    expect(decide(s, { type: 'salary', amount: 5_000_000 })).toBe('')
    const after = stats(s)
    expect(after.payroll - before.payroll).toBe(5_000_000)
    expect(before.net + before.tax - after.net - after.tax).toBe(5_000_000)
    const first = tick(s, 1)
    expect(first.cash).toBeCloseTo(s.cash + after.net / 30, 2)
    const saved = exportSave({ state: tick(first, 10), speed: 0, audio: false })
    const restored = parseSave(saved)!.state
    expect(restored.business.salary).toBe(5_000_000)
    const end = tick(restored, 19)
    expect(end.business.wallet).toBe(5_000_000)
    expect(decide(end, { type: 'salary', amount: 0 })).toBe('')
    expect(tick(end).business.wallet).toBe(5_000_000)
  })
  it('keeps earlier salaries and large lifetime earnings loadable, rejecting over-cap imports', () => {
    const state = createGame()
    state.business.wallet = 1_800_000_000
    for (const salary of [1, 49_999, 50_000, 4_999_999, 5_000_000, 5_000_001]) {
      state.business.salary = salary
      const result = parseSave(exportSave({ state, speed: 0, audio: false }))
      if (salary > 5_000_000) expect(result).toBeNull()
      else expect(result?.state.business).toEqual(state.business)
    }
  })
  it('applies country rules, expansion costs, regional hiring and remote hardware to the simulation', () => {
    const high = foundCompany({ ...legacyFounder, country: 'de' })
    const low = foundCompany({ ...legacyFounder, country: 'ae' })
    expect(businessEffects(low).power).toBeLessThan(businessEffects(high).power)
    expect(businessEffects(low).tax).toBeLessThan(businessEffects(high).tax)
    expect(businessEffects(low).regulation).toBeLessThan(businessEffects(high).regulation)
    const s = createGame(),
      before = stats(s),
      initial = businessEffects(s)
    const office = { type: 'site', country: 'ng', kind: 'office', exit: false } as const
    expect(decide(s, office)).toBe('')
    const cash = s.cash
    expect(decide(s, office)).toBeTruthy()
    expect(s.cash).toBe(cash)
    expect(businessEffects(s).salary).toBeLessThan(initial.salary)
    expect(businessEffects(s).growth).toBeGreaterThan(1)
    expect(decide(s, { type: 'site', country: 'ca', kind: 'center', exit: false })).toBe('')
    expect(stats(s).compute).toBeCloseTo(before.compute + 140)
    expect(stats(s).upkeep).toBeGreaterThan(before.upkeep)
    expect(decide(s, { ...office, exit: true })).toBe('')
    expect(businessEffects(s).salary).toBe(initial.salary)
    expect(validBusiness(s.business)).toBe(true)
  })
  it('raises rounds with proportional dilution and trades shares against personal cash only', () => {
    const s = createGame(),
      b = s.business
    expect(decide(s, { type: 'ipo' })).toBeTruthy()
    expect(offer(s, 'lean')!.equity).toBeGreaterThan(offer(s, 'boost')!.equity)
    expect(decide(s, { type: 'round', terms: 'standard' })).toBe('')
    expect(b.equity).toBe(85)
    expect(decide(s, { type: 'round', terms: 'standard' })).toBeTruthy()
    s.day += 7
    expect(decide(s, { type: 'round', terms: 'standard' })).toBe('')
    expect(b.equity).toBeCloseTo(66.3)
    expect(decide(s, { type: 'ipo' })).toBe('')
    expect(offer(s, 'lean')).toBeNull()
    expect(b.equity).toBeCloseTo(53.04)
    const cash = s.cash,
      price = sharePrice(s)
    expect(decide(s, { type: 'trade', buy: false })).toBe('')
    expect(b.wallet).toBeCloseTo(price * 9900)
    expect(s.cash).toBe(cash)
    expect(decide(s, { type: 'trade', buy: true })).toBeTruthy()
    expect(validBusiness(b)).toBe(true)
    const end = tick(s, 45)
    expect(end.business.priceHistory.length).toBe(30)
    expect(validBusiness(end.business)).toBe(true)
  })
  it('can remove a CEO and restore their authority after a confidence vote', () => {
    const s = createGame(),
      b = s.business
    Object.assign(b, { reviewDay: s.day, target: 999999, confidence: 38, equity: 44, salary: 7100 })
    dailyBusiness(s)
    expect(b.removed).toBe(true)
    expect(b.salary).toBe(0)
    expect(decide(s, { type: 'deal', name: 'Northline' })).toBeTruthy()
    expect(decide(s, { type: 'reinstate' })).toBeTruthy()
    b.confidence = 46
    expect(decide(s, { type: 'reinstate' })).toBe('')
    expect(decide(s, { type: 'deal', name: 'Northline' })).toBe('')
    expect(businessEffects(s).growth).toBeCloseTo(1.12)
  })
  it('respects meeting cooldowns and invitation deadlines without consuming declined invitations', () => {
    const fresh = foundCompany(legacyFounder),
      snapshot = JSON.stringify(fresh)
    expect(decide(fresh, { type: 'attend', goal: 'compute' })).toBeTruthy()
    expect(JSON.stringify(fresh)).toBe(snapshot)
    expect(decide(fresh, { type: 'attend', goal: 'credits' })).toBe('')
    expect(decide(fresh, { type: 'attend', goal: 'reach' })).toBeTruthy()
    const s = createGame(),
      p = s.staff[0],
      initial = p.skill
    expect(decide(s, { type: 'meet', id: p.id, style: 'coach' })).toBe('')
    expect(p.skill).toBe(initial + 3)
    expect(decide(s, { type: 'meet', id: p.id, style: 'coach' })).toBeTruthy()
    const next = tick(s, 5)
    expect(next.business.meeting).toBeNull()
    expect(decide(next, { type: 'meet', id: p.id, style: 'listen' })).toBe('')
    expect(validBusiness({ ...s.business, assets: ['home', 'home'] })).toBe(false)
    expect(validBusiness({ ...s.business, offices: ['fake'] })).toBe(false)
    expect(validBusiness({ ...s.business, wallet: NaN })).toBe(false)
  })
})
