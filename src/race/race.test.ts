import { expect, it } from 'vitest'
import { upgradeSave, startCompany, defaultMode } from '../campaign'
import { legacyFounder } from '../expansion'
import { createGame, stats, tick } from '../sim'
import { parseSave, exportSave } from '../saves'
import { manage, targetPrice, empireEffects } from '../empire'
import { integrate } from './group'
import { marketShare, league, pressure, estimate, raceFeed, direct, shiftAudience, develop, active } from '.'
import type { GameState } from '../sim/types'

function scenario() {
  const s = upgradeSave(createGame())
  s.users = { free: 1e9 - 1e8, pro: 90e6, ultra: 10e6 }
  s.cash = 2e12
  s.training = null
  s.models[0].name = 'GPT-6'
  return s
}
function roundtrip(s: GameState) {
  return parseSave(exportSave({ state: s, speed: 0, audio: false }))?.state
}
it('preserves legacy results, opens a mixed simulation on the next day and caps posts', () => {
  const s = scenario(),
    original = structuredClone(s)
  const initial = raceFeed(s)
  expect(s).toEqual(original)
  expect(roundtrip(s)).toEqual(s)
  const next = tick(s)
  expect(s).toEqual(original)
  expect(next.rivals).toHaveLength(26)
  expect(next.rivals.some((r) => r.name === 'OpenAI')).toBe(true)
  expect(next.rivals.some((r) => r.name === 'Nova Intelligence')).toBe(true)
  expect(raceFeed(next).slice(-4)).toEqual(initial)
  expect(league(next).reduce((sum, x) => sum + x.share, marketShare(next))).toBeCloseTo(100, 6)
  let x = tick(next, 360)
  const events = raceFeed(x)
  expect(events.length).toBe(72)
  for (const kind of ['teaser', 'release', 'patch']) expect(events.some((e) => e.kind === kind)).toBe(true)
  expect(new Set(events.map((e) => e.id)).size).toBe(72)
  const leagues = x.race!.runs
  console.info(
    'Year 1 launches',
    leagues.map((r, i) => [r.name, r.count, estimate(x, i), r.budget]),
  )
  expect(Math.max(...leagues.map((r) => r.count))).toBeGreaterThanOrEqual(3)
  expect(Math.min(...leagues.map((r) => r.count))).toBeLessThan(2)
  expect(roundtrip(x)).toEqual(x)
  expect(tick(roundtrip(x)!, 30)).toEqual(tick(x, 30))
  x.race!.runs[0].users = -1
  expect(roundtrip(x)).toBeUndefined()
})
it('funds release speed with available research, responds to shortages and delays', () => {
  const a = tick(scenario())
  const l = a.economy!.labs[0]
  const old = l.progress
  develop(a, 0, 0)
  expect(l.progress).toBe(old)
  develop(a, 0, 10000)
  const small = a.race!.runs[0].speed
  develop(a, 0, 400000)
  const full = a.race!.runs[0].speed
  expect(full).toBeGreaterThan(small)
  a.economy!.shortage = 10
  develop(a, 0, 400000)
  expect(a.race!.runs[0].speed).toBeLessThan(full)
  l.progress = 0.995
  develop(a, 0, 10000)
  expect(a.race!.runs[0].due).toBeGreaterThan(a.day)
  a.day = a.race!.runs[0].due
  develop(a, 0, 0)
  expect(raceFeed(a)[0].kind).toBe('delay')
})
it('guards old companies, challenges and small labs and lets teams defend customers', () => {
  const s = tick(scenario()),
    m = stats(s)
  expect(pressure(s, 3)).toBeTruthy()
  expect(pressure(s, 2)).toBeUndefined()
  shiftAudience(s, m)
  expect(s.race!.switched).toBe(0)
  s.day += 200
  const quiet = structuredClone(s),
    guard = structuredClone(s)
  const users = m.users
  shiftAudience(s, m)
  expect(s.race!.switched).toBeGreaterThan(0)
  expect(users - stats(s).users).toBe(s.race!.switched)
  pressure(quiet, 0)
  shiftAudience(quiet, m)
  expect(quiet.race!.switched).toBe(0)
  expect(direct(guard, 'loyalty', 1000)).toBeTruthy()
  expect(direct(guard, 'loyalty', guard.cash)).toBeUndefined()
  expect(active(guard, 'loyalty')).toBe(true)
  expect(direct(guard, 'audit', guard.cash)).toBeTruthy()
  shiftAudience(guard, m)
  expect(guard.race!.switched).toBeLessThan(s.race!.switched * 0.26)
  guard.day += 31
  expect(active(guard, 'loyalty')).toBe(false)
  const challenge = startCompany(legacyFounder, { ...defaultMode, mode: 'challenge', scenario: 5 })
  expect(pressure(challenge, 0)).toBeTruthy()
  expect(challenge.economy!.competition).toBe(1.75)
})
it('runs acquired brands, integrates a real model and a paid researcher exactly once', () => {
  const s = tick(scenario()),
    r = s.rivals[12]
  const { cost } = targetPrice(s, r)
  expect(manage(s, { type: 'acquire', target: r.name, max: cost - 1 })).toBeTruthy()
  const cash = s.cash
  expect(manage(s, { type: 'acquire', target: r.name, max: cost })).toBeUndefined()
  expect(s.cash).toBe(cash - cost)
  expect(roundtrip(s)).toEqual(s)
  const entered = s.rivals[12].name
  expect(manage(s, { type: 'acquire', target: entered, max: s.cash })).toBeTruthy()
  const x = tick(s, 220)
  expect(x.race!.runs[12].name).toBe(entered)
  expect(x.empire!.holdings[0].model).not.toBe(r.model)
  expect(empireEffects(x).income).toBeGreaterThan(0)
  const h = x.empire!.holdings[0]
  const size = x.staff.length,
    models = x.models.length,
    live = x.liveId
  expect(integrate(x, r.name, r.model)).toBeTruthy()
  expect(integrate(x, r.name, h.model)).toBeUndefined()
  expect(integrate(x, r.name, h.model)).toBeTruthy()
  expect(x.models).toHaveLength(models + 1)
  expect(x.liveId).toBe(live)
  expect(x.staff).toHaveLength(size + 1)
  expect(roundtrip(x)).toEqual(x)
  expect(tick(x, 220).empire!.holdings[0].model).toBe(h.model)
})
it('limits total market reach and honors the player’s explicit opt-in to bankruptcy rules', () => {
  const s = tick(scenario())
  s.users.free = 7.7e9
  const legacy = structuredClone(s)
  legacy.economy!.competition = 2
  legacy.cash = -1e11
  const safe = tick(legacy, 35)
  expect(safe.business.removed).toBe(false)
  expect(safe.race?.insolvency).toBeUndefined()
  const challenger = structuredClone(legacy)
  expect(pressure(challenger, 2)).toBeUndefined()
  const out = tick(challenger, 30)
  expect(roundtrip(out)).toEqual(out)
  expect(out.business.removed).toBe(true)
  expect(out.business.confidence).toBe(35)
  expect(out.business.reviewDay).toBe(out.day + 30)
  const y = tick(s, 170)
  expect(league(y).reduce((sum, row) => sum + row.users, stats(y).users)).toBeLessThanOrEqual(8e9)
})
it('protects watched labs and player positions when funding emerging startups', () => {
  const s = tick(scenario())
  s.day = s.race!.since + 719
  const e = s.economy!
  for (const [i, l] of e.labs.entries()) {
    if (i >= 18) {
      l.accounts = []
      l.cash = 3e6
      l.profit = 0
      l.revenue = 450000
    }
    if (i === 18) {
      l.units = 5
      l.basis = 100000
    }
    if (i === 19) e.partner = { name: l.name, until: s.day + 70 }
  }
  e.labs[0].cash = 95e6
  e.labs[0].profit = 1e6
  const result = tick(s)
  expect(result.rivals).toHaveLength(26)
  expect(result.rivals[18].name).toBe(s.rivals[18].name)
  expect(result.rivals[19].name).toBe(s.rivals[19].name)
  expect(result.rivals.some((r) => r.name === 'Cedar Labs')).toBe(true)
  expect(roundtrip(result)).toEqual(result)
})

it('limits the accelerated training forecast to the approved thirty days', () => {
  const s = tick(scenario())
  s.allocation = 100
  s.training = { ...s.models[0], size: '400B', progress: 0, spikes: 0, loss: [1] }
  const days = stats(s).daysLeft
  expect(days).toBeGreaterThan(41)
  expect(direct(s, 'sprint', s.cash)).toBeUndefined()
  expect(days - stats(s).daysLeft).toBeGreaterThanOrEqual(10)
  expect(days - stats(s).daysLeft).toBeLessThanOrEqual(11)
  s.day += 30
  expect(stats(s).daysLeft).toBe(days)
})
