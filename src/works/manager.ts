import type { GameState, Stats } from '../sim/types'
import { news } from '../sim/world'
import { availableHardware, productById } from '../infra/catalog'
import { analyze, invalidateTotals } from './grid'
import { build, isSocket, quote, record } from './orders'
import {
  CW,
  CH,
  W,
  estateOf,
  getWorks,
  siteExists,
  siteName,
  neighbors,
  type Estate,
  type Proposal,
  type Order,
  type WorksState,
} from './site'

export const limit = 1e13
export const periodOf = (s: GameState) => Math.floor((s.day - 1) / 30)
type Mode = WorksState['manager']['mode']
export function setManager(s: GameState, mode: Mode, budget: number, reserve: number, adaptive = false) {
  if (
    ![budget, reserve].every((v) => Number.isSafeInteger(v) && v >= 0 && v <= limit) ||
    !['auto', 'review', 'manual'].includes(mode)
  )
    return 'Enter whole dollars between 0 and 10 trillion.'
  const w = (s.works ??= getWorks(s)),
    m = w.manager
  if (m.period !== periodOf(s)) {
    m.period = periodOf(s)
    m.spent = 0
  }
  const cash = Math.min(limit, Math.max(0, s.cash))
  m.enabled = adaptive
  m.budget = adaptive ? Math.floor(cash * 0.08) : budget
  m.reserve = adaptive ? Math.floor(cash * 0.4) : reserve
  m.mode = mode
  w.proposal = null
  m.snooze = 0
  record(s, 'Construction authority · ' + mode)
}
export function dismiss(s: GameState) {
  const w = (s.works ??= getWorks(s))
  w.proposal = null
  w.manager.snooze = s.day + 7
}
function proposal(s: GameState, o: Order, why: string): Proposal | null {
  const q = quote(s, o)
  if (typeof q === 'string') return null
  return { order: o, amount: q.amount, why }
}
function expand(s: GameState, m: Stats): Proposal | null {
  const w = getWorks(s),
    policy = w.manager
  const live = m.demand > 0 && m.tokens < m.demand * 1.08
  const study = s.training && (m.daysLeft > 35 || m.memory < m.requiredMemory)
  if (!live && !study) return null
  const budget = Math.min(policy.budget - policy.spent, s.cash - policy.reserve)
  const target = live
    ? Math.max(2, Math.ceil(((m.demand * 1.15 - m.tokens) * m.inferenceCompute) / Math.max(1, m.tokens)))
    : Math.max(2, m.trainingCompute * 0.5)
  const need = live ? 'API headroom below 8%' : 'Long training queue'
  const products = availableHardware(s).filter((p) => p.compute && p.kind !== 'quantum')
  const feasible = products.filter((p) => p.cost <= budget && p.compute <= Math.max(10, target * 2))
  const scale = study ? Math.max(0, m.requiredMemory - m.memory) : 0
  const utility = (p: (typeof products)[0]) => {
    const affinity = p.compatibility.includes(live ? 'inference' : 'training') ? 1.15 : 1
    const benefit = Math.min(target, p.compute) * affinity + Math.min(scale, p.memory) / 128
    return benefit / p.cost ** 0.55
  }
  const card = feasible.sort((a, b) => utility(b) - utility(a))[0] ?? products[0]
  // Distribute additions over existing sites and wired rows before proposing
  // any new footprint. No ownership, borrowing or land order is issued here.
  const sites = [0, ...(s.fleet?.sites.map((x) => x.id) ?? [])]
  let next: Proposal | null = null,
    land: Proposal | null = null
  for (let n = 0; n < Math.min(5, sites.length); n++) {
    const id = sites[(s.day + n) % sites.length],
      e = estateOf(s, id),
      a = analyze(s, e)
    for (const r of e.rooms) {
      if (!a.cells[r.at].reachable) continue
      const room = a.rooms.find((x) => x.at === r.at)!
      for (const y of [1, 4, 7]) {
        const i = r.lines.findIndex(
          (x, i) =>
            Math.floor(i / W) === y &&
            x === 7 &&
            !isSocket(r.at, i) &&
            room.cells[i].kind === 'floor' &&
            room.cells[i].access,
        )
        if (i < 0) continue
        const order: Order = { site: id, room: r.at, kind: 'rack', sku: card.id, indices: [i], dir: 0 }
        const q = quote(s, order)
        if (typeof q === 'string') continue
        const predicted = analyze(s, q.after)
        if (
          predicted.compute > a.compute + card.compute * 0.65 &&
          predicted.hot <= a.hot &&
          predicted.lost <= a.lost
        ) {
          return {
            order,
            amount: q.amount,
            why: need + '. Add ' + card.name + ' for ' + Math.round(predicted.compute - a.compute) + ' CU.',
          }
        }
      }
    }
    const lot = e.land.find(
      (i) =>
        a.cells[i].kind === 'grass' &&
        neighbors(i, CW, CH).some((j) => a.cells[j].reachable && a.cells[j].kind === 'road'),
    )
    if (lot === undefined && !land) {
      const parcel = a.cells.findIndex(
        (c, i) => c.kind === 'locked' && neighbors(i, CW, CH).some((j) => e.land.includes(j)),
      )
      if (parcel !== -1)
        land = proposal(
          s,
          { site: id, room: null, kind: 'land', indices: [parcel], dir: 0 },
          'Available frontage is full. Approve a land purchase and extend the service road.',
        )
    }
    if (lot !== undefined && !next) {
      const over = a.load + card.power > a.cap
      next = proposal(
        s,
        { site: id, room: null, kind: over ? 'substation' : 'hall', indices: [lot], dir: 0 },
        over
          ? 'Campus needs a higher power limit.'
          : 'Additional wired capacity for ' + need.toLowerCase() + '.',
      )
    }
  }
  return next ?? land
}
function service(s: GameState, m: Stats, e: Estate) {
  const a = analyze(s, e)
  let repair: Proposal | null = null,
    failed = false
  for (const r of e.rooms) {
    const report = a.rooms.find((x) => x.at === r.at)!
    for (const t of r.cells) {
      if (!t.sku) continue
      const c = report.cells[t.i],
        product = productById.get(t.sku)!
      const overheat = Math.max(0, (c.temperature ?? 0) - 49)
      const wear = (100 / product.life) * (1 + (100 - product.reliability) * 0.04) + overheat ** 2 * 0.003
      const exposure = (report.secure ? 0.86 : 1) * (c.access ? 1 : 1.6) * (c.service ? 0.78 : 1)
      const maintenance = c.access ? (a.depot ? 0.018 : 0) + Math.min(0.04, m.skill.tech * 0.0001) : 0
      const before = t.health
      if (before > 0)
        t.health = Math.max(
          0,
          Math.round((before - Math.max(0.004, wear * exposure - maintenance)) * 1000) / 1000,
        )
      if (!t.health && before > 0) failed = true
      if (!repair && t.health < 55 && c.access) {
        repair = proposal(
          s,
          { site: e.id, room: r.at, kind: 'repair', indices: [t.i], dir: 0 },
          product.name + ' down to ' + Math.round(t.health) + '% health.',
        )
      }
    }
  }
  const w = getWorks(s)
  if ((failed || a.hot) && !w.crisis && s.day - w.lastCrisis >= 10) {
    w.lastCrisis = s.day
    w.crisis =
      siteName(s, e.id) +
      (failed
        ? ' · Equipment failure. Repair the affected rack.'
        : ' · Thermal alert at ' + a.peak + '°C. Inspect cooling before resuming.')
    news(s, w.crisis, 'bad')
  }
  invalidateTotals(e)
  return repair
}
export function dailyWorks(s: GameState, m: Stats) {
  const w = (s.works ??= getWorks(s)),
    policy = w.manager
  if (policy.lastRun === s.day) return
  policy.lastRun = s.day
  if (policy.period !== periodOf(s)) {
    policy.period = periodOf(s)
    policy.spent = 0
    if (policy.enabled) {
      const cash = Math.max(0, Math.min(limit, s.cash))
      policy.budget = Math.floor(cash * 0.08)
      policy.reserve = Math.floor(cash * 0.4)
    }
  }
  let repair: Proposal | null = null
  for (const e of w.sites)
    if (siteExists(s, e.id)) {
      const task = service(s, m, e)
      if (!repair) repair = task
    }
  if (w.proposal && !siteExists(s, w.proposal.order.site)) w.proposal = null
  if (policy.mode === 'manual' || w.crisis || policy.snooze > s.day || w.proposal || s.effects.outage) return
  const task = repair ?? (s.day % 3 === 0 ? expand(s, m) : null)
  if (!task) return
  if (policy.mode === 'auto' && typeof build(s, task.order, true) !== 'string') return
  w.proposal = task
  news(s, 'Construction review requested at ' + siteName(s, task.order.site) + '. ' + task.why)
}
