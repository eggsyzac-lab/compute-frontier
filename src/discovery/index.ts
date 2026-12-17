import {locked} from '../progression'
import type { GameState, Stats } from '../sim/types'
import { news } from '../sim/world'
import { worksEffects } from '../works/grid'
import { projects, type Project, type Benefit } from './catalog'
import { incidents, type Metric } from './events'
import {
  advanceTeam,
  clamp,
  contribution,
  cultures,
  newTeam,
  productivity,
  retention,
  roles,
  salary,
  teamLimit,
  type Team,
} from './people'

interface Experiment {
  id: number
  progress: number
  budget: number
  risk: number
  review: 'pending' | 'setback' | 'passed'
}
interface Briefing {
  id: number
  day: number
  cost: number
  site: string
}
interface Outcome {
  id: number
  day: number
  answer: number
  spent: number
  impact: number
  until: number
}
export interface DiscoveryState {
  rng: number
  completed: number[]
  patents: number[]
  licensed: number[]
  project: Experiment | null
  teams: Team[]
  culture: number
  cultureUntil: number
  crisis: Briefing | null
  nextEvent: number
  history: Outcome[]
}
export function newDiscovery(s: GameState): DiscoveryState {
  return {
    rng: (s.seed ^ 0x54e1bf25) >>> 0,
    completed: s.campaign?.unlocked
      ? projects.filter((p) => p.field !== 9 && p.position < 3).map((p) => p.id)
      : [],
    patents: [],
    licensed: [],
    project: null,
    teams: roles.map(newTeam),
    culture: 0,
    cultureUntil: 0,
    crisis: null,
    nextEvent: s.day + 40,
    history: [],
  }
}
function roll(d: DiscoveryState) {
  d.rng = (Math.imul(1664525, d.rng) + 1013904223) >>> 0
  return d.rng / 4294967296
}
export const budgets = [
  { name: 'Lean', cost: 0.65, speed: 0.72, risk: 9 },
  { name: 'Standard', cost: 1, speed: 1, risk: 0 },
  { name: 'Priority', cost: 1.65, speed: 1.45, risk: -5 },
]
export const fee = (p: Project) => Math.round(p.cost * 0.25)
export const royalty = (p: Project, bonus: number) => Math.round(p.cost * 0.024 * (1 + bonus / 100))

export function bonuses(d: DiscoveryState) {
  const out: Record<Benefit, number> = {
    training: 0,
    inference: 0,
    growth: 0,
    cooling: 0,
    reliability: 0,
    power: 0,
    pace: 0,
    licensing: 0,
    retention: 0,
    skill: 0,
    resilience: 0,
    productivity: 0,
  }
  const licensed = d.licensed.length ? new Set(d.licensed) : null
  for (const id of d.completed) {
    const p = projects[id]
    out[p.benefit] += p.boost * (licensed?.has(id) ? 0.5 : 1)
  }
  out.productivity += contribution(d, 9)
  for (let i = 0; i < 9; i++) out[roles[i].benefit] += contribution(d, i) * (1 + out.productivity / 100)
  return out
}
export function discoveryEffects(s: GameState) {
  const d = s.discovery
  const effects = {
    income: 0,
    expenses: 0,
    training: 1,
    inference: 1,
    growth: 1,
    cooling: 1,
    power: 1,
    reliability: 1,
  }
  if (!d) return effects
  const bonus = bonuses(d)
  for (const id of d.licensed) effects.income += royalty(projects[id], bonus.licensing)
  for (let i = 0; i < d.teams.length; i++) effects.expenses += salary(d, i)
  for (const field of ['training', 'inference', 'growth', 'cooling', 'power', 'reliability'] as Metric[]) {
    effects[field] += bonus[field] / (field === 'power' ? -100 : 100)
  }
  // The cooldown exceeds every possible effect, so only the newest can be live.
  const recent = d.history[0]
  if (recent && recent.until > s.day) effects[incidents[recent.id].metric] *= 1 + recent.impact / 100
  effects.power = Math.max(0.35, effects.power)
  return effects
}

export function availableLabs(s: GameState) {
  return worksEffects(s).lab
}
export function estimate(s: GameState, p: Project, budget: number, labs = availableLabs(s)) {
  const d = s.discovery!
  const staff = s.staff.filter((person) => person.role === 'research')
  const researchers = d.teams[3].count + staff.length
  const bonus = bonuses(d)
  const experience = researchers
    ? (d.teams[3].skill * d.teams[3].count + staff.reduce((n, r) => n + r.skill, 0)) / researchers
    : 0
  const speed = budgets[budget].speed * (1 + bonus.pace / 100 + Math.min(0.2, staff.length * 0.04))
  const risk = clamp(
    Math.round(p.risk + budgets[budget].risk - experience * 0.07 - Math.min(5, Math.max(0, labs - p.labs))),
    2,
    60,
  )
  const cost = Math.round(p.cost * budgets[budget].cost)
  const needs = p.needs.filter((id) => !d.completed.includes(id))
  const blocked = p.position>=5 && locked(s,'advanced') ? locked(s,'advanced')! : needs.length
    ? 'Complete ' + needs.map((id) => projects[id].name).join(' and ') + '.'
    : p.position > 0 && !researchers
      ? 'Hire an AI researcher in Workforce.'
      : labs < p.labs
        ? 'Need ' + p.labs + ' lab capacity. Connect a science bench or build a research center.'
        : ''
  return { cost, speed, risk, needs, blocked, researchers }
}
export function launch(s: GameState, id: number, budget: number) {
  const d = s.discovery
  if (!d || !Number.isInteger(id) || !projects[id] || !Number.isInteger(budget) || !budgets[budget])
    return 'Choose a valid experiment.'
  if (d.project || d.completed.includes(id))
    return 'Complete the current project or choose an undiscovered technology.'
  const { blocked, cost, risk } = estimate(s, projects[id], budget)
  if (blocked) return blocked
  if (s.cash < cost) return 'Insufficient research funds.'
  s.cash -= cost
  d.project = { id, progress: 0, budget, risk, review: 'pending' }
}
export function revise(s: GameState, id: number, rapid: boolean) {
  const d = s.discovery
  const run = d?.project
  if (!d || !run || run.id !== id || run.review !== 'setback') return 'No setback to review.'
  const fee = Math.ceil(projects[id].cost * 0.22)
  if (rapid && s.cash < fee) return 'Insufficient funds for replication.'
  if (rapid) s.cash -= fee
  else run.progress = projects[id].days * 0.2
  run.review = 'passed'
}
export function patent(s: GameState, id: number, action: 'file' | 'license' | 'withdraw') {
  const d = s.discovery
  const p = projects[id]
  if (!d || !p || !d.completed.includes(id)) return 'Complete the project first.'
  if (action === 'file') {
    if (d.patents.includes(id)) return 'Patent already filed.'
    if (s.cash < fee(p)) return 'Insufficient filing funds.'
    s.cash -= fee(p)
    d.patents.push(id)
  } else if (!d.patents.includes(id)) return 'File a patent first.'
  else if (action === 'license') {
    if (!d.licensed.includes(id)) d.licensed.push(id)
  } else if (action === 'withdraw') d.licensed = d.licensed.filter((item) => item !== id)
}
function runExperiment(s: GameState, d: DiscoveryState) {
  const run = d.project
  if (!run || run.review === 'setback') return
  const p = projects[run.id]
  const info = estimate(s, p, run.budget)
  if (info.blocked) return
  run.progress += info.speed
  if (run.review === 'pending' && run.progress >= p.days * 0.6) {
    if (roll(d) < run.risk / 100) {
      run.review = 'setback'
      run.progress = p.days * 0.6
      news(s, p.name + ' failed validation. Review the experiment in Research.', 'bad')
      return
    }
    run.review = 'passed'
  }
  if (run.progress >= p.days) {
    d.completed.push(p.id)
    d.project = null
    news(s, 'Research complete • ' + p.name + ' is in use. Patent it in Research to earn royalties.', 'good')
  }
}

export const decisionDays = 7
export function outcomes(s: GameState) {
  const d = s.discovery!
  const c = d.crisis!
  const event = incidents[c.id]
  const team = d.teams[event.role]
  const knowledge = d.completed.filter((id) => projects[id].field === event.field).length
  const reduction = clamp(0.27 + 0.4 * productivity(d, team) + 0.035 * knowledge, 0.25, 0.96)
  const impact = event.severity * (event.metric === 'power' ? 1 : -1)
  const available = team.count && team.fatigue <= 75
  return [
    {
      name: event.contract,
      spent: c.cost,
      duration: event.duration,
      impact: event.opportunity ? event.severity * 2 : 0,
      rep: 2,
      fatigue: 0,
      blocked: s.cash < c.cost ? 'Insufficient funds' : '',
    },
    {
      name: event.dispatch,
      spent: 0,
      duration: event.opportunity ? event.duration : Math.ceil(event.duration * 0.6),
      impact: event.opportunity
        ? Math.round(event.severity * (1 + reduction))
        : Math.round(impact * (1 - reduction)),
      rep: 1,
      fatigue: 25,
      blocked: available
        ? ''
        : team.count
          ? 'Team too tired'
          : 'Requires ' + roles[event.role].name.toLowerCase(),
    },
    {
      name: event.fallback,
      spent: 0,
      duration: event.duration,
      impact: event.opportunity ? 0 : impact,
      rep: 0,
      fatigue: 0,
      blocked: '',
    },
  ]
}
export function respond(s: GameState, id: number, answer: number) {
  const d = s.discovery
  if (!d || !d.crisis || d.crisis.id !== id) return 'No open decision.'
  const outcome = outcomes(s)[answer]
  if (!Number.isInteger(answer) || !outcome) return 'Choose a response.'
  if (outcome.blocked) return outcome.blocked
  const { spent, duration, impact, rep, fatigue } = outcome
  s.cash -= spent
  s.social.reputation = clamp(s.social.reputation + rep)
  const event = incidents[id]
  d.teams[event.role].fatigue += fatigue
  d.history.unshift({ id, day: s.day, answer, spent, impact, until: s.day + (impact ? duration : 0) })
  d.history.length = Math.min(d.history.length, 18)
  d.crisis = null
  d.nextEvent = s.day + 36 + Math.floor(roll(d) * 28)
  news(
    s,
    event.title + ' • ' + outcome.name + (impact ? ' for ' + duration + ' days.' : '.'),
    answer === 2 && impact ? 'bad' : 'info',
  )
}
function drawEvent(s: GameState, d: DiscoveryState, m: Stats) {
  const exclude = new Set(d.history.map((item) => item.id))
  const fields = d.history.slice(0, 2).map((item) => incidents[item.id].field)
  const options = incidents.filter((event) => !exclude.has(event.id) && !fields.includes(event.field))
  const e = options[Math.floor(roll(d) * options.length)]
  const sites = s.fleet?.sites ?? []
  const site = sites.length ? sites[Math.floor(roll(d) * sites.length)].name : 'Headquarters'
  const base = clamp(1200 + Math.max(0, m.mrr) * (0.015 + e.severity * 0.002), 1200, 1e10)
  const cost = Math.round(base / (1 + bonuses(d).resilience / 100))
  d.crisis = { id: e.id, site, day: s.day, cost }
  news(s, e.title + ' • ' + site + ' needs a decision within seven days.', e.opportunity ? 'good' : 'bad')
}
export function dailyDiscovery(s: GameState, m: Stats) {
  const d = s.discovery
  if (!d) return
  for (const team of d.teams) advanceTeam(d, team)
  if (s.day % 30 === 0) {
    const bonus = bonuses(d).retention
    for (let i = 0; i < d.teams.length; i++) {
      const t = d.teams[i]
      if (t.count && roll(d) * 100 >= retention(t, bonus)) {
        t.count--
        news(
          s,
          roles[i].department + ' lost a team member to burnout. Adjust their shifts in Workforce.',
          'bad',
        )
        if (!t.count) d.teams[i] = newTeam()
      }
    }
  }
  runExperiment(s, d)
  if (d.crisis) {
    if (s.day >= d.crisis.day + decisionDays) respond(s, d.crisis.id, 2)
  } else if (s.day >= d.nextEvent && s.day > (s.campaign?.importedUntil ?? 0)) drawEvent(s, d, m)
}

export function validDiscovery(x: unknown, s: GameState): boolean {
  const d = x as DiscoveryState
  const range = (n: number, max: number, min = 0) => Number.isFinite(n) && n >= min && n <= max
  const int = (n: number, max: number, min = 0) => Number.isInteger(n) && range(n, max, min)
  const catalog = (ids: number[]) =>
    Array.isArray(ids) &&
    ids.length <= projects.length &&
    ids.every((id) => int(id, projects.length - 1)) &&
    new Set(ids).size === ids.length
  if (
    !d ||
    !int(d.rng, 0xffffffff) ||
    !int(d.culture, cultures.length - 1) ||
    !int(d.cultureUntil, s.day + 30) ||
    !int(d.nextEvent, 10000100, 1) ||
    !catalog(d.completed) ||
    !catalog(d.patents) ||
    !catalog(d.licensed) ||
    !d.completed.every((id, i) =>
      projects[id].needs.every((dep) => d.completed.indexOf(dep) >= 0 && d.completed.indexOf(dep) < i),
    ) ||
    !d.patents.every((id) => d.completed.includes(id)) ||
    !d.licensed.every((id) => d.patents.includes(id))
  )
    return false
  if (
    !Array.isArray(d.teams) ||
    d.teams.length !== roles.length ||
    !d.teams.every(
      (t) =>
        t &&
        int(t.count, teamLimit) &&
        range(t.days, 10000001) &&
        range(t.skill, 100) &&
        range(t.morale, 100) &&
        range(t.fatigue, 100) &&
        int(t.shift, t.lead ? 3 : 2) &&
        typeof t.lead === 'boolean' &&
        (t.count > 0 || !t.lead) &&
        int(t.trained, s.day + 21),
    )
  )
    return false
  const p = d.project
  if (
    p !== null &&
    (!p ||
      !int(p.id, projects.length - 1) ||
      d.completed.includes(p.id) ||
      !projects[p.id].needs.every((dep) => d.completed.includes(dep)) ||
      !range(p.progress, projects[p.id].days) ||
      p.progress === projects[p.id].days ||
      (p.review === 'setback' && p.progress !== projects[p.id].days * 0.6) ||
      !int(p.risk, 60, 2) ||
      !int(p.budget, budgets.length - 1) ||
      !['pending', 'passed', 'setback'].includes(p.review))
  )
    return false
  const c = d.crisis
  if (
    c !== null &&
    (!c ||
      !int(c.id, incidents.length - 1) ||
      !int(c.day, s.day, Math.max(1, s.day - decisionDays + 1)) ||
      !int(c.cost, 1e10, 1) ||
      typeof c.site !== 'string' ||
      c.site.length > 160)
  )
    return false
  return (
    Array.isArray(d.history) &&
    d.history.length <= 18 &&
    d.history.every(
      (h) =>
        h &&
        int(h.id, incidents.length - 1) &&
        int(h.day, s.day, 1) &&
        int(h.answer, 2) &&
        int(h.spent, 1e10) &&
        int(h.until, h.day + 16, h.day) &&
        int(h.impact, 26, -13),
    )
  )
}
