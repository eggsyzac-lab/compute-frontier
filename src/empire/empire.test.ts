import { describe, it, expect } from 'vitest'
import { businessEffects, countries, decide } from '../business'
import { land } from '../business/atlas'
import { legacyFounder } from '../expansion'
import { createGame, foundCompany, stats, tick } from '../sim'
import { profile, validSocial } from '../social'
import { exportSave, parseSave } from '../saves'
import { dailyEmpire, empireEffects, manage, newEmpire, targetPrice, tender, validEmpire, votes } from '.'
import { market } from './market'

function late() {
  const s = createGame()
  s.cash = 5e10
  s.users.free = 18e6
  return s
}
describe('Global company governance', () => {
  it('supports the full map without changing early private play', () => {
    expect(countries.length).toBe(28)
    for (const c of countries) {
      expect(land[c.id]).toBeTruthy()
      const s = foundCompany({ ...legacyFounder, country: c.id })
      expect(businessEffects(s).power).toBe(c.power)
      expect(validEmpire(undefined, s)).toBe(true)
      expect(market(s).active).toBe(false)
      expect(empireEffects(s)).toEqual({ income: 0, expenses: 0 })
    }
  })
  it('makes executive and regional decisions affect bills, growth and market risk', () => {
    const s = late()
    s.day = 99
    s.business.offices = ['ke']
    const before = businessEffects(s)
    expect(market(s).name).toBe('Recession')
    expect(manage(s, { type: 'director', id: 'jp' })).toBeTruthy()
    expect(manage(s, { type: 'director', id: 'ke' })).toBeUndefined()
    expect(decide(s, { type: 'site', kind: 'office', country: 'ke', exit: true })).toBeTruthy()
    expect(manage(s, { type: 'exec', role: 'CFO' })).toBeUndefined()
    expect(market(s).demand).toBe(-0.11)
    expect(businessEffects(s).growth).toBeGreaterThan(before.growth)
    expect(empireEffects(s).expenses).toBeGreaterThan(90000)
    manage(s, { type: 'director', id: 'ke' })
    expect(decide(s, { type: 'site', kind: 'office', country: 'ke', exit: true })).toBe('')
    expect(validEmpire(s.empire, s)).toBe(true)
  })
  it('quotes, charges and persists acquisitions while retaining a full competitive field', () => {
    const s = late(),
      r = s.rivals[0],
      n = s.rivals.length
    const { cost } = targetPrice(s, r)
    const before = s.cash
    expect(manage(s, { type: 'acquire', target: r.name, max: cost - 1 })).toBeTruthy()
    expect(s.cash).toBe(before)
    expect(manage(s, { type: 'acquire', target: r.name, max: cost })).toBeUndefined()
    expect(s.cash).toBe(before - cost)
    expect(s.rivals.some((x) => x.name === r.name)).toBe(false)
    expect(s.rivals).toHaveLength(n)
    expect(empireEffects(s).income).toBeGreaterThan(0)
    const saved = exportSave({ state: s, audio: false, speed: 1 })
    expect(parseSave(saved)?.state.empire).toEqual(s.empire)
  })
  it('defends a public company with buybacks or a proxy vote', () => {
    const s = late()
    s.day = 100
    Object.assign(s.business, { equity: 41, listingDay: 10, confidence: 45 })
    dailyEmpire(s, stats(s))
    expect(s.empire?.bid?.deadline).toBe(114)
    expect(manage(s, { type: 'defend', by: 'vote' })).toBeTruthy()
    const { cost } = tender(s)
    expect(manage(s, { type: 'tender', max: cost })).toBeUndefined()
    expect(s.business.equity).toBeGreaterThan(41)
    manage(s, { type: 'exec', role: 'COO' })
    expect(votes(s)).toBeGreaterThanOrEqual(51)
    expect(manage(s, { type: 'defend', by: 'vote' })).toBeUndefined()
    expect(s.empire?.bid).toBeNull()
    s.day = 220
    dailyEmpire(s, stats(s))
    s.day = 234
    dailyEmpire(s, stats(s))
    expect(s.business.removed).toBe(true)
    expect(manage(s, { type: 'exec', role: 'COO' })).toBeTruthy()
  })
  it('runs live broadcasts and supports media responses without polluting earlier saves', () => {
    const s = late()
    profile(s, 'Pulse', { handle: 'frontierlab', bio: '', logo: 0 })
    expect(manage(s, { type: 'conference', format: 'press' })).toBeUndefined()
    manage(s, { type: 'stage', mode: 'qa' })
    const next = tick(s, 3)
    expect(s.empire?.event?.viewers).toBe(2500)
    expect(next.empire?.event).toBeNull()
    expect(next.social.channels.Pulse.posts.some((p) => p.tag === 'FounderLive')).toBe(true)
    expect(validSocial(next.social)).toBe(true)
    s.day = 67
    dailyEmpire(s, stats(s))
    expect(s.empire?.leakUntil).toBe(77)
    expect(manage(s, { type: 'respond' })).toBeUndefined()
    expect(validEmpire(s.empire, s)).toBe(true)
  })
  it('keeps two years of reports and rejects malformed data', () => {
    const s = late()
    const m = stats(s)
    for (let day = 2; day <= 1440; day++) {
      s.day = day
      dailyEmpire(s, m)
    }
    expect(s.empire?.history).toHaveLength(24)
    expect(s.empire?.journal.length).toBeLessThanOrEqual(48)
    expect(validEmpire(s.empire, s)).toBe(true)
    expect(validEmpire({ ...newEmpire(), team: ['CFO', 'CFO'] }, s)).toBe(false)
    expect(validEmpire({ ...newEmpire(), event: { mode: 'invalid' } }, s)).toBe(false)
    expect(validEmpire(null, s)).toBe(false)
  })
})
