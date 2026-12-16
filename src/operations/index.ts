import type { Action, GameState, Research, Role, Staff, Stats } from '../sim/types'
import { catalog, contracts, roleNames, roles, technologies } from '../sim/data'
import { counterCost, repairCost, round, stats } from '../sim/metrics'
import { morale, news, protectSandbox } from '../sim/world'
import { applyAction, reason } from '../sim/commands'
import { totalFollowers } from '../social'

export const departments = ['hr', 'finance', 'research', 'infrastructure'] as const
export type Department = (typeof departments)[number]
export const labels = { hr: 'HR', finance: 'Finance', research: 'Research', infrastructure: 'Infrastructure' }
export const modes = ['manual', 'review', 'auto'] as const
export type Mode = (typeof modes)[number]
export const titles = ['Specialist', 'Senior', 'Principal'] as const

type Policy = {
  mode: Mode
  lead: number
  budget: number
  spent: number
  last: number
  snooze: number
  alerted: string
}
interface Entry {
  day: number
  department: Department
  description: string
  amount: number
  auto: boolean
}
export interface Report {
  day: number
  cash: number
  mrr: number
  net: number
  payroll: number
  users: number
  followers: number
  reputation: number
  uptime: number
  team: number
  actions: number
  spent: number
  concerns: string[]
}
export interface OperationsState {
  plans: Record<Department, Policy>
  reserve: number
  period: number
  lastDay: number
  role: Role
  target: number
  retain: boolean
  sales: boolean
  cushion: number
  service: number
  ranks: Record<number, 1 | 2>
  history: Entry[]
  reports: Report[]
  weekSpend: number
  weekActions: number
}
const plan = (budget: number): Policy => ({
  mode: 'manual',
  lead: 0,
  budget,
  spent: 0,
  last: 0,
  snooze: 0,
  alerted: '',
})
export function createOperations(): OperationsState {
  return {
    plans: { hr: plan(30000), finance: plan(0), research: plan(100000), infrastructure: plan(30000) },
    reserve: 0,
    period: 0,
    lastDay: 0,
    role: 'research',
    target: 1,
    retain: true,
    sales: false,
    cushion: 25,
    service: 65,
    ranks: {},
    history: [],
    reports: [],
    weekSpend: 0,
    weekActions: 0,
  }
}

// The ledger and snapshots stay bounded. Save files contain no executable orders.
// Recalculate every recommendation against current staff, hardware and prices.
const ledgerSize = 16,
  reportLimit = 8
const record = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
const number = (v: number, limit = 1e50) => Number.isFinite(v) && v >= 0 && v <= limit
const count = (v: number, limit = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && number(v, limit)
const text = (v: string) => typeof v === 'string' && v.length <= 360
export const limit = 999999999
export function validOperations(value: unknown): value is OperationsState {
  if (!record(value)) return false
  const o = value as OperationsState
  if (
    !record(o.plans) ||
    !count(o.reserve, limit) ||
    !count(o.period) ||
    !count(o.lastDay) ||
    !roles.includes(o.role) ||
    !count(o.target, 6) ||
    typeof o.retain !== 'boolean' ||
    typeof o.sales !== 'boolean' ||
    ![25, 50, 100].includes(o.cushion) ||
    ![0, 50, 65, 80, 90].includes(o.service) ||
    !record(o.ranks) ||
    !count(o.weekActions) ||
    !number(o.weekSpend)
  )
    return false
  const assigned = new Set<number>()
  for (const dept of departments) {
    const p = o.plans[dept]
    if (
      !record(p) ||
      !modes.includes(p.mode) ||
      !count(p.lead) ||
      assigned.has(p.lead) ||
      !count(p.budget, limit) ||
      !number(p.spent, limit) ||
      !count(p.last) ||
      !count(p.snooze) ||
      !text(p.alerted)
    )
      return false
    if (p.lead) assigned.add(p.lead)
  }
  const keys = Object.keys(o.ranks)
  return (
    keys.length <= 24 &&
    keys.every((k) => String(+k) === k && +k > 0 && count(+k) && [1, 2].includes(o.ranks[+k])) &&
    Array.isArray(o.history) &&
    o.history.length <= ledgerSize &&
    o.history.every(
      (e) =>
        record(e) &&
        count(e.day) &&
        departments.includes(e.department) &&
        text(e.description) &&
        number(e.amount) &&
        typeof e.auto === 'boolean',
    ) &&
    Array.isArray(o.reports) &&
    o.reports.length <= reportLimit &&
    o.reports.every(
      (r) =>
        record(r) &&
        count(r.day) &&
        Number.isFinite(r.cash) &&
        Number.isFinite(r.net) &&
        number(r.mrr) &&
        number(r.payroll) &&
        number(r.users) &&
        number(r.followers) &&
        number(r.reputation, 100) &&
        number(r.uptime, 100) &&
        count(r.team) &&
        count(r.actions) &&
        number(r.spent) &&
        Array.isArray(r.concerns) &&
        r.concerns.length <= 4 &&
        r.concerns.every(text),
    )
  )
}

export const month = (day: number) => Math.floor((day - 1) / 30)
export const begin = (s: GameState) => (s.operations ??= createOperations())
const positions: Record<Department, Role[]> = {
  hr: roles,
  finance: ['sales'],
  research: ['research', 'cuda'],
  infrastructure: ['tech'],
}
export const suitable = (d: Department, p: Staff) => positions[d].includes(p.role)
export const leading = (o: OperationsState, id: number) => departments.find((d) => o.plans[d].lead === id)
export function manager(s: GameState, d: Department) {
  const id = s.operations?.plans[d].lead
  return id ? s.staff.find((p) => p.id === id && suitable(d, p)) : undefined
}
function reconcile(s: GameState, o: OperationsState) {
  for (const k of Object.keys(o.ranks)) {
    if (!s.staff.some((p) => p.id === +k)) delete o.ranks[+k]
  }
  if (o.period !== month(s.day)) {
    o.period = month(s.day)
    for (const d of departments) o.plans[d].spent = 0
  }
  for (const d of departments) {
    const p = o.plans[d]
    if (p.lead && !manager(s, d)) {
      p.lead = 0
      p.alerted = ''
      if (p.mode !== 'manual') {
        p.mode = 'manual'
        news(s, labels[d] + ' needs a new manager. Delegation paused.')
      }
    }
  }
}
export function assign(s: GameState, d: Department, id: number) {
  const o = begin(s)
  if (id && (leading(o, id) || !s.staff.some((p) => p.id === id && suitable(d, p)))) return
  const p = o.plans[d]
  p.lead = id
  p.alerted = ''
  p.snooze = 0
  p.mode = 'manual'
}
export function mode(s: GameState, d: Department, m: Mode) {
  if (m !== 'manual' && !manager(s, d)) return
  const p = begin(s).plans[d]
  p.mode = m
  p.alerted = ''
  p.snooze = 0
}
export function snooze(s: GameState, d: Department) {
  const p = begin(s).plans[d]
  if (p.mode === 'review') p.snooze = s.day + 7
}
function recordAction(s: GameState, entry: Entry) {
  const o = begin(s)
  o.history.unshift(entry)
  if (o.history.length > ledgerSize) o.history.pop()
  o.weekActions++
  o.weekSpend += entry.amount
}
export function promotion(s: GameState, p: Staff) {
  const rank = s.operations?.ranks[p.id] ?? 0
  const salary = Math.min(1e50, round(p.salary * 1.12))
  const bonus = round(p.salary * 0.25)
  const title = titles[Math.min(2, rank + 1)]
  const blocked =
    rank === 2
      ? 'Highest level'
      : s.cash < bonus + (s.operations?.reserve ?? 0)
        ? 'Insufficient available cash'
        : ''
  return { salary, bonus, title, rank, blocked }
}
export function promote(s: GameState, id: number, expectedRank: number) {
  const p = s.staff.find((p) => p.id === id)
  if (!p) return
  const o = begin(s)
  reconcile(s, o)
  const next = promotion(s, p)
  if (next.blocked || expectedRank !== next.rank) return
  s.cash -= next.bonus
  o.ranks[id] = next.rank === 0 ? 1 : 2
  p.salary = next.salary
  p.skill = Math.min(100, p.skill + 8)
  morale(p, 15)
  const description = p.name + ' promoted to ' + next.title
  news(s, description + '.', 'good')
  recordAction(s, { day: s.day, department: 'hr', description, amount: next.bonus, auto: false })
  protectSandbox(s)
}

export interface Proposal {
  action: Action
  title: string
  reason: string
  amount: number
  exposure?: number
}
type Assessment = { item?: Proposal; status: string }
export const keyFor = (item: Proposal) => JSON.stringify(item.action) + '|' + item.title + '|' + item.amount
function option(s: GameState, o: OperationsState, d: Department, m: Stats): Proposal | string {
  switch (d) {
    case 'hr': {
      const target = s.staff.find((p) => p.id === s.poach?.id)
      if (o.retain && target)
        return {
          action: { type: 'counter', offer: 'bonus' },
          title: 'Retain ' + target.name,
          reason: 'Match the rival offer with a one-time bonus equal to two months of pay.',
          amount: counterCost(s, 'bonus'),
        }
      if (!o.target)
        return o.retain
          ? 'Hiring disabled. Waiting for a competing offer.'
          : 'Hiring and retention offers are off.'
      if (s.staff.filter((p) => p.role === o.role).length >= o.target) return 'Your staffing target is met.'
      const p = s.candidates.find((p) => p.role === o.role)
      if (!p) return 'Waiting for a suitable candidate.'
      return {
        action: { type: 'hire', id: p.id },
        title: 'Hire ' + p.name,
        amount: p.salary,
        reason:
          roleNames[p.role] +
          ' · Skill ' +
          p.skill +
          ' · $' +
          p.salary.toLocaleString('en-US') +
          '/mo plus one month up front.',
      }
    }
    case 'finance': {
      if (!s.liveId) return 'Launch a model to start monitoring capacity.'
      const factor = 1 + o.cushion / 100
      if (!s.frontier?.auto && m.tokens < m.demand * factor && s.allocation > 5 && m.compute > 0) {
        const full = stats({ ...s, allocation: 0 }).tokens
        if (full <= m.tokens) return 'Add inference capacity to protect uptime.'
        const value = Math.max(5, Math.floor(100 * (1 - (m.demand * factor) / full)))
        const projected = stats({ ...s, allocation: value })
        if (
          (projected.temp > 47 && projected.temp > m.temp) ||
          (projected.power > m.powerCap && projected.power > m.power)
        )
          return 'Expand power and cooling before increasing inference.'
        if (value < s.allocation && projected.tokens > m.tokens)
          return {
            action: { type: 'allocate', value },
            title: 'Increase inference to ' + (100 - value) + '%',
            reason: 'Keep API capacity ahead of demand. Training will use ' + value + '% of compute.',
            amount: 0,
          }
      }
      if (!o.sales) return 'Monitoring inference capacity. Contract signing is off.'
      if (s.launch || m.throttle > 0 || m.temp >= 47 || m.uptime < 100)
        return 'Waiting for stable service and no scheduled launch.'
      const next = contracts.find(
        (c) =>
          !s.contracts.includes(c.id) &&
          c.skill <= m.skill.sales &&
          m.tokens >= (m.demand + c.demand) * factor,
      )
      if (!next) return 'No new contract fits your sales team and available capacity.'
      return {
        action: { type: 'sign', id: next.id },
        title: 'Sign ' + next.name,
        amount: 0,
        exposure: next.penalty,
        reason:
          'Earn $' +
          next.fee.toLocaleString('en-US') +
          '/mo at ' +
          next.sla +
          '% uptime. A breach risks $' +
          next.penalty.toLocaleString('en-US') +
          '/mo in penalties.',
      }
    }
    case 'research': {
      if (s.training && s.training.lr > 1.2)
        return {
          action: { type: 'lr', value: 1.2 },
          title: 'Stabilize ' + s.training.name,
          reason: 'Reduce learning rate to 1.2× to avoid loss spikes.',
          amount: 0,
        }
      const order: Research[] = ['fp8', 'int4', 'speculative']
      const tech = order.find((k) => !s.research.includes(k))
      if (!tech) return 'All efficiency research is complete. Monitoring training stability.'
      const t = technologies[tech]
      return {
        action: { type: 'research', tech },
        title: 'Unlock ' + t.name,
        reason: t.description,
        amount: t.cost,
      }
    }
    case 'infrastructure': {
      // Restore cooling first. Do not restart a rack when it would overheat the lab.
      const order = s.hardware.filter((h) => h.fault !== 'fried' && (h.fault || h.health < o.service))
      const score = (h: (typeof order)[number]) =>
        (h.fault ? 0 : 500) + (catalog[h.kind].compute > 0 ? 100 : 0) + h.health
      order.sort((a, b) => score(a) - score(b))
      const h = order[0]
      if (!h)
        return s.hardware.some((h) => h.fault === 'fried')
          ? 'A destroyed GPU requires manual replacement.'
          : 'All serviceable equipment is healthy.'
      if (h.fault && catalog[h.kind].power > 0) {
        const next = stats({
          ...s,
          hardware: s.hardware.map((v) => (v.id === h.id ? { ...v, health: 100, fault: null } : v)),
        })
        if (next.temp > 47 && next.temp > m.temp) return 'Add cooling before restoring this bay.'
        if (next.power > next.powerCap && next.power > m.power)
          return 'Expand power before restoring this bay.'
      }
      return {
        action: { type: 'repair', id: h.id },
        title: 'Repair ' + catalog[h.kind].name + ' in bay ' + (h.slot + 1),
        reason:
          (h.fault === 'leak' ? 'Coolant leak' : h.fault ? 'Offline' : 'Preventive service') +
          ' · ' +
          Math.floor(h.health) +
          '% health. Restore to full capacity.',
        amount: repairCost(h),
      }
    }
  }
}

export function assess(s: GameState, d: Department, m = stats(s)): Assessment {
  const o = s.operations
  if (!o || !manager(s, d)) return { status: 'Assign a manager to delegate work.' }
  const p = o.plans[d]
  if (p.mode === 'manual') return { status: 'You make all decisions in the regular game menus.' }
  if (p.last === s.day) return { status: 'Completed today’s task. Checking again tomorrow.' }
  if (p.snooze > s.day) return { status: 'Review paused until day ' + p.snooze + '.' }
  const item = option(s, o, d, m)
  if (typeof item === 'string') return { status: item }
  const block = reason(s, item.action)
  if (block) return { item, status: block }
  const used = o.period === month(s.day) ? p.spent : 0
  const cost = item.exposure ?? item.amount
  if (cost > p.budget - used && cost > 0) return { item, status: 'Exceeds the remaining 30-day limit.' }
  if (cost > 0 && s.cash - cost < o.reserve) return { item, status: 'Would use the protected cash reserve.' }
  if (item.action.type === 'hire' && s.cash - cost * 2 < o.reserve)
    return { item, status: 'Keep one month of pay available after hiring.' }
  return { item, status: '' }
}

function execute(s: GameState, d: Department, item: Proposal, auto: boolean) {
  const p = begin(s).plans[d]
  if (applyAction(s, item.action)) return
  p.spent += item.exposure ?? item.amount
  p.last = s.day
  p.alerted = ''
  if (item.action.type === 'lr' || item.action.type === 'allocate')
    news(s, labels[d] + ' · ' + item.title + '.')
  recordAction(s, { day: s.day, department: d, description: item.title, auto, amount: item.amount })
}
export function approve(s: GameState, d: Department, key: string) {
  const o = s.operations
  if (!o) return
  reconcile(s, o)
  if (o.plans[d].mode !== 'review') return
  const { item, status } = assess(s, d)
  if (!item || status || keyFor(item) !== key) return
  execute(s, d, item, false)
}

export function snapshot(s: GameState, m = stats(s)): Report {
  const concerns: string[] = []
  if (s.poach) concerns.push('Counter the rival offer in Staff before day ' + s.poach.deadline + '.')
  if (m.temp > 47) concerns.push('Increase cooling to stop thermal throttling.')
  if (m.power > m.powerCap) concerns.push('Expand your power supply before installing more equipment.')
  if (m.uptime < 99) concerns.push('Shift more compute to inference to protect uptime.')
  if (s.cash < 0 || (m.net < 0 && s.cash < -m.net))
    concerns.push('Less than a month of cash remains. Check Finance.')
  if (s.hardware.some((h) => h.fault)) concerns.push('Check equipment faults in Build.')
  if (!s.liveId) concerns.push('Launch your first model to attract customers.')
  if (s.marketing?.drafts.length) concerns.push('Review new social posts in Marketing.')
  return {
    day: s.day,
    cash: s.cash,
    mrr: m.mrr,
    net: m.net,
    payroll: m.payroll,
    users: m.users,
    followers: totalFollowers(s.social),
    reputation: s.social.reputation,
    uptime: m.uptime,
    team: s.staff.length + (s.marketing?.staff.length ?? 0),
    actions: s.operations?.weekActions ?? 0,
    spent: s.operations?.weekSpend ?? 0,
    concerns: concerns.slice(0, 4),
  }
}
export function dailyOperations(s: GameState) {
  const o = begin(s)
  if (o.lastDay >= s.day) return
  o.lastDay = s.day
  reconcile(s, o)
  let metrics: Stats | undefined
  for (const d of departments) {
    const p = o.plans[d]
    if (p.mode === 'manual') continue
    metrics ??= stats(s)
    const { item, status } = assess(s, d, metrics)
    if (!item || status) {
      p.alerted = ''
      continue
    }
    if (p.mode === 'auto') {
      execute(s, d, item, true)
      metrics = undefined
    }
    // Wear and demand change daily. One alert per recommendation is enough.
    else if (p.alerted !== item.title) {
      p.alerted = item.title
      news(s, labels[d] + ' needs approval in Departments. ' + item.title + '.')
    }
  }
  if (s.day % 7 === 0) {
    const r = snapshot(s, metrics)
    o.reports.unshift(r)
    if (o.reports.length > reportLimit) o.reports.pop()
    o.weekActions = 0
    o.weekSpend = 0
    news(
      s,
      'Weekly CEO report ready in Departments. ' +
        r.users.toLocaleString('en-US') +
        ' users · ' +
        r.actions +
        ' decisions.',
    )
  }
}
