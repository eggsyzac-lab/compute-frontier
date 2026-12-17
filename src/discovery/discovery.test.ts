import { describe, it, expect } from 'vitest'
import { defaultMode, startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { parseSave, exportSave } from '../saves'
import { stats } from '../sim/metrics'
import { tick } from '../sim/timeline'
import { createGame } from '../sim/world'
import type { GameState } from '../sim/types'
import { campus, tile } from '../works/site'
import { projects, fields } from './catalog'
import { incidents } from './events'
import { advanceTeam, manageTeam, retention, roles, setCulture } from './people'
import {
  availableLabs,
  bonuses,
  dailyDiscovery,
  discoveryEffects,
  estimate,
  fee,
  launch,
  newDiscovery,
  outcomes,
  patent,
  respond,
  revise,
  validDiscovery,
} from '.'

const founder = { ...legacyFounder, legacy: false }
function game() {
  const s = startCompany(founder)
  s.cash = 1e9
  return s
}
function advance(s: GameState, n: number) {
  const m = stats(s)
  for (let i = 0; i < n; i++) {
    s.day++
    dailyDiscovery(s, m)
  }
}
function addLabs(s: GameState) {
  const site = campus(0)
  site.map.push(tile(34, 'research'), tile(35, 'research'))
  s.works!.sites.push(site)
}
describe('Discovery research programs', () => {
  it('keeps old companies neutral and initializes unlocked sandbox foundations', () => {
    const classic = createGame()
    const seed = classic.seed
    expect(stateless(classic)).toEqual({
      income: 0,
      expenses: 0,
      training: 1,
      inference: 1,
      growth: 1,
      power: 1,
      cooling: 1,
      reliability: 1,
    })
    function stateless(s: GameState) {
      const d = newDiscovery(s)
      expect(s.seed).toBe(seed)
      expect(s.discovery).toBeUndefined()
      expect(discoveryEffects({ ...s, discovery: d })).toEqual(discoveryEffects(s))
      return discoveryEffects(s)
    }
    const sandbox = startCompany(founder, { ...defaultMode, mode: 'sandbox', unlock: true })
    expect(sandbox.discovery!.completed).toHaveLength(33)
    expect(validDiscovery(sandbox.discovery, sandbox)).toBe(true)
  })
  it('rejects insufficient funds, locks, repeated starts, and missing lab or science staff', () => {
    const s = game()
    const d = s.discovery!
    s.cash = 0
    expect(launch(s, 0, 1)).toMatch(/funds/)
    expect(launch(s, 1, 1)).toMatch(/Complete/)
    s.cash = projects[0].cost
    expect(launch(s, 0, 1)).toBeUndefined()
    expect(s.cash).toBe(0)
    expect(launch(s, 0, 1)).toMatch(/current/)
    d.project!.review = 'passed'
    advance(s, 6)
    expect(d.completed).toEqual([0])
    expect(launch(s, 1, 1)).toMatch(/researcher/)
    s.cash = 1e7
    manageTeam(s, 3, 'hire')
    d.completed.push(1)
    expect(launch(s, 3, 1)).toMatch(/lab/)
    addLabs(s)
    expect(availableLabs(s)).toBe(4)
    expect(launch(s, 3, 1)).toBeUndefined()
    s.works!.sites.length = 0
    advance(s, 10)
    expect(d.project!.progress).toBe(0)
  })
  it('resolves validation failure once by paying for replication or spending time', () => {
    const s = game()
    const d = s.discovery!
    launch(s, 0, 0)
    d.rng = 1972 // First LCG output under 1%
    advance(s, 10)
    expect(d.project!.review).toBe('setback')
    const paid = structuredClone(s)
    expect(revise(paid, 0, true)).toBeUndefined()
    expect(paid.cash).toBeLessThan(s.cash)
    const remaining = s.cash
    expect(revise(s, 0, false)).toBeUndefined()
    expect(d.project!.progress).toBeCloseTo(1.2)
    expect(revise(s, 0, true)).toBeTruthy()
    expect(s.cash).toBe(remaining)
    advance(s, 10)
    expect(d.completed).toEqual([0])
  })
  it('makes every branch attainable and every unlock effective', () => {
    const s = game()
    s.users.free=100000 // Advanced nodes become available at this audience in a new Career.
    const d = s.discovery!
    addLabs(s)
    manageTeam(s, 3, 'hire')
    expect(fields.length).toBe(12)
    expect(new Set(projects.map((p) => p.name)).size).toBe(108)
    const m = stats(s)
    // Choose any currently available node rather than assuming a field order.
    for (let n = 0; n < projects.length; n++) {
      const next = projects.find((p) => !d.completed.includes(p.id) && !estimate(s, p, 2, 4).blocked)!
      expect(launch(s, next.id, 2)).toBeUndefined()
      for (let day = 0; day < 250 && d.project; day++) {
        if (d.project.review === 'setback') revise(s, next.id, false)
        s.day++
        dailyDiscovery(s, m)
      }
      expect(d.completed.at(-1)).toEqual(next.id)
      expect(bonuses(d)[next.benefit]).toBeGreaterThan(0)
      expect(validDiscovery(d, s)).toBe(true)
    }
    expect(discoveryEffects(s).power).toBeGreaterThan(0.35)
    expect(d.completed.length).toBe(108)
  })
  it('charges once for a patent and trades proprietary benefit for monthly royalties', () => {
    const s = game()
    const d = s.discovery!
    d.completed = [0]
    const before = s.cash
    const full = discoveryEffects(s).reliability
    expect(patent(s, 0, 'license')).toBeTruthy()
    expect(patent(s, 0, 'file')).toBeUndefined()
    expect(patent(s, 0, 'file')).toBeTruthy()
    const revenue = stats(s).otherRevenue
    patent(s, 0, 'license')
    patent(s, 0, 'license')
    expect(s.cash).toBe(before - fee(projects[0]))
    expect(d.licensed).toEqual([0])
    expect(stats(s).otherRevenue).toBeGreaterThan(revenue)
    expect(discoveryEffects(s).reliability).toBeLessThan(full)
    patent(s, 0, 'withdraw')
    expect(discoveryEffects(s).reliability).toEqual(full)
    expect(stats(s).otherRevenue).toBe(revenue)
  })
})
describe('Department management and incident response', () => {
  it('charges payroll for all departments and allows training, promotion, and automatic shifts', () => {
    const s = game()
    const d = s.discovery!
    const before = stats(s).expansionExpenses
    expect(manageTeam(s, 3, 'shift', 3)).toBeTruthy()
    for (const i of roles.keys()) manageTeam(s, i, 'hire')
    expect(stats(s).expansionExpenses - before).toBe(roles.reduce((n, r) => n + r.salary, 0))
    expect(manageTeam(s, 3, 'promote')).toBeTruthy()
    expect(manageTeam(s, 3, 'train')).toBeUndefined()
    expect(manageTeam(s, 3, 'train')).toBeTruthy()
    advance(s, 30)
    manageTeam(s, 3, 'train')
    expect(manageTeam(s, 3, 'promote')).toBeUndefined()
    const team = d.teams[3]
    expect(team.shift).toBe(3)
    manageTeam(s, 3, 'shift', 1)
    for (let i = 0; i < 90; i++) advanceTeam(d, team)
    const chance = retention(team, 0)
    expect(chance).toBeLessThan(90)
    manageTeam(s, 3, 'shift', 3)
    for (let i = 0; i < 60; i++) advanceTeam(d, team)
    expect(retention(team, 0)).toBeGreaterThan(chance)
    expect(manageTeam(s, 3, 'release')).toBeUndefined()
    expect(d.teams[3].lead).toBe(false)
    expect(discoveryEffects(s).expenses).toBeLessThan(roles.reduce((n, r) => n + r.salary, 0))
  })
  it('prevents culture switching immediately before and after a workshop', () => {
    const s = game()
    expect(setCulture(s, 1)).toBeUndefined()
    expect(setCulture(s, 3)).toBeTruthy()
    advance(s, 29)
    expect(setCulture(s, 3)).toBeTruthy()
    advance(s, 1)
    expect(setCulture(s, 3)).toBeUndefined()
    expect(s.discovery!.culture).toBe(3)
  })
  it('offers distinct choices for all 108 incidents with bounded temporary effects', () => {
    expect(new Set(incidents.map((e) => e.title)).size).toBe(108)
    for (const event of incidents) {
      const s = game()
      const d = s.discovery!
      d.crisis = { id: event.id, day: s.day, cost: 1500, site: 'HQ' }
      s.cash = 0
      expect(respond(s, event.id, 0)).toMatch(/Insufficient/)
      expect(respond(s, event.id, 1)).toMatch(/Requires/)
      s.cash = 100000
      manageTeam(s, event.role, 'hire')
      const choices = outcomes(s)
      expect(new Set(choices.map((o) => o.name)).size).toBe(3)
      const before = s.cash
      const external = structuredClone(s)
      expect(respond(external, event.id, 0)).toBeUndefined()
      expect(external.cash).toBe(before - 1500)
      const internal = structuredClone(s)
      expect(respond(internal, event.id, 1)).toBeUndefined()
      expect(internal.discovery!.teams[event.role].fatigue).toBe(d.teams[event.role].fatigue + 25)
      expect(respond(s, event.id, 2)).toBeUndefined()
      expect(respond(s, event.id, 0)).toBeTruthy()
      expect(s.cash).toBe(before)
      expect(validDiscovery(d, s)).toBe(true)
      const during = discoveryEffects(s)[event.metric]
      s.day += event.duration
      if (!event.opportunity) expect(discoveryEffects(s)[event.metric]).not.toEqual(during)
    }
  })
  it('respects grace, prevents recent repeats and bounds the event log over 30 years', () => {
    const s = game()
    const d = s.discovery!
    const m = stats(s)
    s.campaign!.importedUntil = 100
    d.nextEvent = 2
    let events = 0
    const titles = new Set<number>()
    for (let i = 0; i < 365 * 30; i++) {
      s.day++
      dailyDiscovery(s, m)
      const c = d.crisis
      if (!c || c.day !== s.day) continue
      expect(c.day).toBeGreaterThan(100)
      expect(d.history.find((h) => h.id === c.id)).toBeUndefined()
      expect(d.history.slice(0, 2).some((h) => incidents[h.id].field === incidents[c.id].field)).toBe(false)
      if (d.history.length) expect(s.day - d.history[0].day).toBeGreaterThanOrEqual(36)
      if (events % 2 === 0) respond(s, c.id, 2)
      titles.add(c.id)
      events++
    }
    expect(titles.size).toBeGreaterThan(75)
    expect(events).toBeGreaterThan(160)
    expect(d.history).toHaveLength(18)
    expect(validDiscovery(d, s)).toBe(true)
  })
  it('round trips an active project, department, and crisis through the game save reader', () => {
    const s = game()
    manageTeam(s, 0, 'hire')
    launch(s, 0, 1)
    const d = s.discovery!
    d.nextEvent = s.day + 1
    const after = tick(s, 2)
    expect(after.discovery!.crisis).toBeTruthy()
    expect(after.discovery!.project!.progress).toBeGreaterThan(0)
    const copy = parseSave(exportSave({ state: after, audio: false, speed: 0 }))!.state
    expect(copy.discovery).toEqual(after.discovery)
    expect(tick(copy, 50).discovery).toEqual(tick(after, 50).discovery)
    for (const invalid of [
      { completed: [-1] },
      { completed: [8] },
      { patents: [0] },
      { licensed: [0] },
      { teams: [] },
      { project: { ...d.project, progress: Infinity } },
      { crisis: { ...after.discovery!.crisis, id: 500 } },
      { history: [null] },
    ]) {
      expect(validDiscovery({ ...d, ...invalid }, s)).toBe(false)
    }
  })
})
