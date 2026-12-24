import {locked} from '../progression'
import {rivalBid,bidPressure,switchCustomer} from '../economy'
import type { GameState, Stats, Model } from '../sim/types'
import { parameters, workloads } from '../sim/data'
import { memoryNeed, stats } from '../sim/metrics'
import { news } from '../sim/world'
import { buyers, customers, sectors, stages, type Customer, type Package } from './catalog'

export type Offer = {
  client: string
  model: number
  stage: Package
  route: Package
  service: Package
  price: number
}
type Bid = Offer & {
  rival: string
  margin: number
  due: number
  counter: boolean
}
export type Deal = Offer & {
  start: number
  misses: number
  streak: number
  renew: boolean
}
export interface EnterpriseState {
  trust: number
  wins: number
  completed: number
  bids: Bid[]
  deals: Deal[]
  log: { day: number; text: string; bad: boolean }[]
}

export function emptyEnterprise(): EnterpriseState {
  return { trust: 50, wins: 0, completed: 0, deals: [], bids: [], log: [] }
}

const option = (n: number) => n === 0 || n === 1 || n === 2
const integer = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max
function validOffer(p: Offer, s: GameState) {
  return (
    !!p &&
    buyers.has(p.client) &&
    s.models.some((m) => m.id === p.model) &&
    option(p.stage) &&
    option(p.route) &&
    option(p.service) &&
    integer(p.price, 75, 125) &&
    p.price % 5 === 0 &&
    (!p.route || buyers.get(p.client)?.sector === 'phones')
  )
}
export function validEnterprise(value: unknown, s: GameState): boolean {
  const e = value as EnterpriseState
  if (
    !e ||
    !integer(e.trust, 0, 100) ||
    !integer(e.wins) ||
    !integer(e.completed) ||
    !Array.isArray(e.bids) ||
    !Array.isArray(e.deals) ||
    !Array.isArray(e.log) ||
    e.deals.length + e.bids.length > customers.length ||
    e.log.length > 24
  )
    return false
  if (
    !e.bids.every(
      (b) =>
        validOffer(b, s) &&
        integer(b.due, s.day + 1, s.day + 5) &&
        integer(b.margin, -1000, 1000) &&
        typeof b.counter === 'boolean' &&
        typeof b.rival === 'string' &&
        b.rival.length > 0 &&
        b.rival.length <= 100,
    ) ||
    !e.deals.every(
      (d) =>
        validOffer(d, s) &&
        integer(d.start, 1, s.day) &&
        s.day - d.start < termDays(d) &&
        integer(d.misses, 0, s.day - d.start) &&
        integer(d.streak, 0, Math.min(4, d.misses)) &&
        typeof d.renew === 'boolean',
    ) ||
    !e.log.every(
      (r) =>
        r &&
        integer(r.day, 1, s.day) &&
        typeof r.text === 'string' &&
        r.text.length <= 250 &&
        typeof r.bad === 'boolean',
    )
  )
    return false
  return new Set([...e.deals, ...e.bids].map((t) => t.client)).size === e.deals.length + e.bids.length
}

export const termDays = (p: Offer) => [30, 90, 360][p.stage]
const reviewDays = (p: Offer) => p.stage + 1
const needsSafety = (c: Customer) => c.sector === 'government' || c.sector === 'bank'
export const defaultOffer = (c: Customer, id: number): Offer => ({
  client: c.id,
  model: id,
  stage: 0,
  service: 0,
  price: 100,
  route: 0,
})

// Device licenses pay royalties even if most requests execute locally. The
// smaller cloud share is for synchronization, quality checks and fallback.
export function terms(p: Offer) {
  const c = buyers.get(p.client)!
  const category = sectors[c.sector]
  const seats = Math.max(1000, Math.round((c.thousands * [1, 60, 1000][p.stage]) / 1000) * 1000)
  const base = Math.round(((seats * category.rate) / 1000) * (1 + c.tier * 0.08) * [1, 0.94, 0.88][p.stage])
  const fee = Math.round(((base * p.price) / 100) * [1, 1.08, 1.16][p.service] * [1, 0.77, 0.49][p.route])
  const demand = Math.ceil(((seats * category.load) / 1000) * [1, 0.46, 0.12][p.route])
  const expenses = Math.round(base * (0.08 + p.service * 0.04 + p.route * 0.024))
  const setup = Math.round(base * (0.12 + 0.05 * p.route + 0.04 * p.stage))
  const penalty = Math.ceil(fee * [1, 1.5, 2.25][p.service])
  const sla = [
    [97.5, 99, 99.9],
    [99, 99.9, 99.95],
    [99.9, 99.95, 99.99],
  ][p.stage][p.service]
  const elo = [880, 985, 1040, 1110, 1170][c.tier] + [0, 45, 110][p.stage]
  const sales = [0, 15, 45, 60, 80][c.tier] + [0, 30, 75][p.stage]
  const safety = (needsSafety(c) ? 35 : 0) + [0, 0, 0, 20, 35][c.tier] + [0, 10, 35][p.stage]
  // Entry pilots remain open even after losing every point of trust.
  const trust = [0, 40, 58][p.stage] + 3 * c.tier
  return { base, seats, fee, demand, expenses, setup, penalty, sla, elo, sales, safety, trust }
}

function load(model: Model) {
  return (
    Math.pow(parameters[model.size] / 7, 0.48) *
    (model.architecture === 'MoE' ? 0.64 : 1) *
    workloads[model.specialty ?? 'Language'].demand
  )
}

// stats() prices demand in tokens of the primary model. Normalize a separate
// client model's workload too, so swapping the primary can't erase its cost.
export function equivalent(s: GameState, p: Offer, demand = terms(p).demand) {
  if (p.model === s.liveId) return demand
  const model = s.models.find((v) => v.id === p.model)
  const live = s.models.find((v) => v.id === s.liveId)
  const ratio = model && live ? load(model) / load(live) : 1
  return Math.ceil(demand * ratio)
}

export function enterpriseEffects(s: GameState, uptime: number) {
  let income = 0,
    demand = 0,
    expenses = 0,
    penalties = 0
  if (s.enterprise)
    for (const d of s.enterprise.deals) {
      const t = terms(d)
      demand += equivalent(s, d, t.demand)
      income += t.fee
      expenses += t.expenses
      if (uptime < t.sla) penalties += t.penalty
    }
  return { demand, income, expenses, penalties }
}

export function qualify(s: GameState, p: Offer, m: Stats = stats(s)) {
  const c = buyers.get(p.client)!
  const model = s.models.find((x) => x.id === p.model)
  const e = s.enterprise ?? emptyEnterprise()
  const t = terms(p)
  const errors: string[] = []
  if(locked(s,'enterprise'))errors.push(locked(s,'enterprise')!)
  const available =
    m.tokens - m.demand - e.bids.reduce((n, b) => n + (b.client === c.id ? 0 : equivalent(s, b)), 0)
  const required = equivalent(s, p, t.demand)
  if (!model || !s.liveId) errors.push('Launch your first model.')
  if (model && model.scores.elo < t.elo) errors.push('Choose a model with ' + t.elo + ' Elo.')
  if (m.skill.sales < t.sales) errors.push('Reach ' + t.sales + ' sales skill (' + m.skill.sales + ' now).')
  if (m.skill.safety < t.safety)
    errors.push('Reach ' + t.safety + ' safety skill (' + m.skill.safety + ' now).')
  if (e.trust < t.trust) errors.push('Earn ' + t.trust + ' trust by completing smaller contracts.')
  if (p.route === 1 && !s.research.includes('fp8')) errors.push('Research FP8 for hybrid delivery.')
  if (p.route === 2 && (!s.research.includes('int4') || (model && parameters[model.size] > 70)))
    errors.push('On-device delivery needs INT4 and a 7B or 70B model.')
  if (model && m.memory < memoryNeed(s, model, m.skill.cuda))
    errors.push('Add memory for the selected model.')
  if (required > available)
    errors.push('Add ' + Math.ceil(required - available).toLocaleString('en-US') + ' tokens/s for this bid.')
  if (s.cash < t.setup) errors.push('Reserve enough cash for integration.')
  const fit = !!model && (model.specialty ?? 'Language') === c.focus
  const quality = Math.max(0, Math.min(10, Math.floor(((model?.scores.elo ?? 0) - t.elo) / 25)))
  const pitch = Math.min(7, Math.floor(Math.max(0, m.skill.sales - t.sales) / 35))
  const score =
    50 +
    (fit ? 6 : 0) +
    quality +
    pitch +
    p.service * 5 +
    p.route * 3 +
    Math.round((e.trust - 50) / 5) +
    (100 - p.price)
  // Fixed per-client procurement rounds. Reviewing a quote or reloading an
  // earlier save never consumes RNG or redraws the strongest competing bid.
  const index = customers.indexOf(c) + Math.floor(s.day / 14)
  const rival = s.economy?.competition===0 ? undefined : rivalBid(s,c.id,p.stage) ?? s.rivals[index % s.rivals.length]
  const opponent = bidPressure(s,rival?.name) +
    46 +
    c.tier * 2 +
    p.stage * 3 +
    (index % 5) +
    Math.max(0, Math.min(6, Math.floor(((rival?.scores.elo ?? 1000) - 1100) / 65)))
  const margin = score - opponent
  return { errors, available, required, fit, score, opponent, margin, rival: rival?.name ?? 'House bidder' }
}

function record(s: GameState, text: string, bad = false) {
  const e = s.enterprise!
  e.log.unshift({ day: s.day, text, bad })
  if (e.log.length > 24) e.log.pop()
  news(s, text, bad ? 'bad' : 'good')
}

export function submit(s: GameState, p: Offer): string | void {
  if (!validOffer(p, s)) return 'Select an available model and valid terms.'
  const e = s.enterprise ?? emptyEnterprise()
  if ([...e.deals, ...e.bids].some((b) => b.client === p.client))
    return 'This client already has an agreement or bid.'
  const q = qualify(s, p)
  if (q.errors.length) return q.errors[0]
  s.enterprise = e
  e.bids.push({ ...p, margin: q.margin, due: s.day + reviewDays(p), rival: q.rival, counter: false })
}

function removeBid(s: GameState, b: Bid) {
  const list = s.enterprise!.bids
  list.splice(list.indexOf(b), 1)
}
export function withdraw(s: GameState, client: string): string | void {
  const b = s.enterprise?.bids.find((x) => x.client === client)
  if (!b) return 'Bid unavailable.'
  removeBid(s, b)
}

function award(s: GameState, b: Bid) {
  const e = s.enterprise!
  const { client, model, stage, service, price, route } = b
  const c = buyers.get(client)!
  s.cash -= terms(b).setup
  e.wins++
  e.deals.unshift({
    client,
    model,
    stage,
    service,
    price,
    route,
    start: s.day,
    misses: 0,
    streak: 0,
    renew: false,
  })
  removeBid(s, b)
  record(
    s,
    c.name +
      ' chose ' +
      s.models.find((m) => m.id === model)!.name +
      ' for its ' +
      termDays(b) +
      '-day ' +
      stages[b.stage].toLowerCase() +
      '.',
  )
}

export function accept(s: GameState, client: string): string | void {
  const b = s.enterprise?.bids.find((x) => x.client === client)
  if (!b?.counter || b.due <= s.day) return 'Offer unavailable.'
  const q = qualify(s, b)
  if (q.errors.length) return q.errors[0]
  award(s, b)
}
export function toggleRenew(s: GameState, client: string): string | void {
  const d = s.enterprise?.deals.find((x) => x.client === client)
  if (!d) return 'Contract unavailable.'
  d.renew = !d.renew
}
export function cancel(s: GameState, client: string): string | void {
  const e = s.enterprise
  const d = e?.deals.find((x) => x.client === client)
  if (!e || !d) return 'Contract unavailable.'
  const cost = Math.ceil(terms(d).fee / 4)
  if (s.cash < cost) return 'Insufficient funds for the termination fee.'
  s.cash -= cost
  e.trust = Math.max(0, e.trust - 4)
  e.deals.splice(e.deals.indexOf(d), 1)
  record(
    s,
    'Ended the ' + buyers.get(client)!.name + ' agreement early. Trust fell by up to four points.',
    true,
  )
}

export function dailyEnterprise(s: GameState, m: Stats) {
  const e = s.enterprise
  if (!e) return
  // Settle the previous service day before starting today's awarded contracts.
  for (const d of e.deals.slice()) {
    const name = buyers.get(d.client)!.name
    const t = terms(d)
    const failed = m.uptime < t.sla
    d.streak = failed ? d.streak + 1 : 0
    if (failed) {
      d.misses++
      if (d.streak === 1)
        record(
          s,
          name + ' reported an uptime breach. Five consecutive breaches terminate this contract.',
          true,
        )
    }
    if (d.streak >= 5) {
      e.trust = Math.max(0, e.trust - 9)
      e.deals.splice(e.deals.indexOf(d), 1)
      const other=switchCustomer(s,d,true)
      record(s, name + ' left after five service failures.' + (other?' The account went to '+other+'.':' Restore capacity to protect other accounts.'), true)
    } else if (s.day - d.start >= termDays(d)) {
      const healthy = d.misses <= Math.floor(termDays(d) * 0.05)
      e.completed++
      e.trust = Math.max(0, Math.min(100, e.trust + (healthy ? 4 + d.stage * 2 : -5)))
      const other=d.renew?switchCustomer(s,d,!healthy):undefined
      if (d.renew && healthy && !other) {
        d.start = s.day
        d.streak = 0
        d.misses = 0
        record(s, name + ' renewed for ' + termDays(d) + ' days on the same terms.')
      } else {
        e.deals.splice(e.deals.indexOf(d), 1)
        record(
          s,
          name +
            (other?' switched to '+other+'.':healthy
              ? ' completed its term. Pitch a larger rollout.'
              : ' finished with poor service and declined renewal.'),
          !healthy,
        )
      }
    }
  }
  for (const b of e.bids.slice()) {
    if (s.day < b.due) continue
    const name = buyers.get(b.client)!.name
    if (b.counter) {
      removeBid(s, b)
      record(s, name + ' counteroffer expired.', true)
    } else if (b.margin < 0) {
      const discount = 5 * Math.ceil(-b.margin / 5)
      if (discount <= 15 && b.price - discount >= 75) {
        b.counter = true
        b.due = s.day + 5
        b.price -= discount
        record(s, name + ' made a counteroffer. Review it in Enterprise within five days.')
      } else {
        removeBid(s, b)
        record(
          s,
          b.rival + ' won the ' + name + ' tender. Improve price, delivery or service and bid again.',
          true,
        )
      }
    } else {
      const reason = qualify(s, b).errors[0]
      if (reason) {
        removeBid(s, b)
        record(s, name + ' bid lapsed. ' + reason, true)
      } else award(s, b)
    }
  }
}
