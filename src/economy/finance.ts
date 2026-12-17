import {locked} from '../progression'
import type { GameState, Stats } from '../sim/types'
import { countryById, valuation } from '../business'
import { market } from '../empire/market'
import { news } from '../sim/world'
import { chiefs, places } from './profiles'
import { clamp, pct, bulletin, type Lab, type Loan } from './state'

export function equipmentPrice(s: GameState) {
  const e = s.economy
  if (!e) return 1
  const i = e.partner ? e.labs.findIndex((l) => l.name === e.partner!.name) : -1
  const license = i >= 0 ? partnershipQuote(s, i).equipment : 1
  return pct(e.foundry * e.index * (e.shortage ? 1.23 : 1) * license)
}
export function localLand(s: GameState, id: string) {
  const e = s.economy,
    p = places.get(id)
  if (!p || !e) return 1
  const d = e.districts[id]
  return pct(p.land * d.fx * e.index * (1 + d.upgrade * 0.006))
}

export const owned = (s: GameState, id: string) =>
  s.founder.country === id || s.business.offices.includes(id) || localCenter(s, id)
const localCenter = (s: GameState, id: string) =>
  s.business.centers.includes(id) ||
  !!s.fleet?.sites.some((t) => t.country === id && t.health > 0 && t.lots.length > 0)

export function distance(a: string, b: string) {
  const x = countryById(a),
    y = countryById(b)
  const rad = Math.PI / 180
  const arc =
    Math.sin(((x.lat - y.lat) * rad) / 2) ** 2 +
    Math.cos(x.lat * rad) * Math.cos(y.lat * rad) * Math.sin(((x.lon - y.lon) * rad) / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(clamp(arc, 0, 1))))
}

// A subsidiary licenses the company's model in local currency. Local capacity
// and private backhaul lift its reach. Public transit remains available but
// suffers latency and currency exposure during market downturns.
export function regionalQuote(s: GameState, id: string, via?: string) {
  const e = s.economy!,
    p = places.get(id)!,
    c = countryById(id),
    d = e.districts[id]
  const branch = e.branches.find((b) => b.id === id)
  const hub = via ?? branch?.link
  const linked = !!hub && owned(s, hub) && hub !== id
  const km = distance(id, linked ? hub : s.founder.country)
  const delay = clamp(Math.ceil(2 + km / 2300 + (100 - p.grid - d.upgrade) / 9), 2, 24)
  const fiber = Math.min(100, p.fiber + d.upgrade)
  const grid = Math.min(100, p.grid + d.upgrade)
  const competition = e.labs.filter((l) => l.sites.includes(id)).length
  const center = localCenter(s, id)
  const present = owned(s, id)
  const cost = Math.round(130000 * localLand(s, id) + 2200 * delay + 50000 * c.regulation * d.policy)
  const monthly = Math.round(
    (8700 * c.salary * (1.45 - p.talent / 200) +
      2800 * c.power * e.power * (1 + p.temperature / 100) +
      2200 * d.policy * c.regulation) *
      d.fx *
      e.index +
      (linked ? 1600 + km * 0.19 : 0),
  )
  const access = center ? 1.28 : linked ? 1.22 - km / 140000 : 0.95 - km / 66000
  const model = s.models.find((m) => m.id === s.liveId)
  const quality = model ? clamp(model.scores.elo / 1180, 0.7, 1.35) : 0
  const potential = present
    ? Math.round(
        (((24400 * quality * access * d.fx * p.demand * (1 + e.demand) * (fiber + grid + 100)) / 290) *
          (1 - c.tax / 170) *
          (1 + p.stability / 100)) /
          2 /
          (1 + 0.038 * competition * e.competition),
      )
    : 0
  const remaining = branch ? Math.max(0, branch.start + branch.build - s.day) : delay
  return {
    branch,
    linked,
    km,
    delay,
    fiber,
    grid,
    competition,
    center,
    present,
    cost,
    monthly,
    potential,
    remaining,
    cable: Math.round((44000 + km * 8) * (1.5 - fiber / 180)),
    income: branch && !remaining ? potential : 0,
  }
}

export function tradeQuote(l: Lab) {
  const cap = l.history[l.history.length - 1]
  return { ask: Math.max(1, Math.ceil(cap * 0.001015)), bid: Math.floor(cap * 0.000985) }
}

export function economicAssets(s: GameState) {
  const e = s.economy
  if (!e) return 0
  return (
    e.labs.reduce((v, l) => v + l.units * tradeQuote(l).bid, 0) +
    e.branches.reduce((v, b) => v + Math.floor(0.4 * b.paid), 0) -
    (e.loan?.principal ?? 0)
  )
}

export function partnershipQuote(s: GameState, i: number) {
  const lab = s.economy!.labs[i],
    policy = chiefs[i].strategy
  const growth = policy === 'Premium' || policy === 'Scale' ? 0.15 : 0.06
  const power = policy === 'Renewable' ? 0.85 : policy === 'Efficiency' ? 0.91 : 0.98
  const equipment = policy === 'Science' ? 0.94 : 1
  const fee = Math.round(28000 + lab.reputation * 460 + lab.subscribers * 0.44)
  return { growth, power, equipment, fee }
}

export function debtService(loan: Loan) {
  const principal = loan.principal - Math.ceil((loan.original * (loan.days - 1)) / loan.term)
  const interest = (loan.principal * loan.apr) / 1200
  return { principal, interest }
}
export function economyEffects(s: GameState) {
  const e = s.economy
  let income = 0,
    expenses = 0,
    growth = 1,
    power = 1
  if (e) {
    if (e.loan) expenses += debtService(e.loan).interest
    const i = e.partner ? e.labs.findIndex((l) => l.name === e.partner!.name) : -1
    if (i >= 0) {
      const p = partnershipQuote(s, i)
      growth += p.growth
      power *= p.power
    }
    const home = places.get(s.founder.country)
    if (home) {
      const d = e.districts[home.id]
      power *= 1 + (home.temperature - 19) * 0.002 + (90 - home.grid - d.upgrade) * 0.0015
      growth += (home.fiber + home.talent + d.upgrade - 165) * 0.0005 + (home.demand - 1) * 0.05
    }
    let pressure = 0
    for (const l of e.labs) {
      income += (l.dividend * l.units) / 1000
      pressure += (l.reputation / 100) * (20 / l.price) * (l.sites.includes(s.founder.country) ? 2 : 1)
    }
    growth -= clamp(pressure * 0.004 * e.competition, 0, 0.25)
    for (const b of e.branches) {
      const q = regionalQuote(s, b.id)
      income += q.income
      expenses += q.monthly
      if (q.income) growth += q.linked ? 0.032 : 0.019
    }
  }
  return { income: Math.floor(income), expenses: Math.ceil(expenses), growth, power }
}

export function credit(s: GameState, m: Stats, amount: number, term: number) {
  const e = s.economy!
  const limit = Math.min(1e10, 75000 + Math.floor((m.mrr * 2 + Math.max(0, m.net) * 4) / 25000) * 25000)
  const apr = pct(
    Math.round(e.rate * 4) / 4 +
      (term === 180 ? 2 : 3.5) +
      (m.net < 0 ? 2 : 0) +
      (s.business.confidence < 50 ? 2 : 0),
  )
  const fee = Math.ceil(amount * 0.01)
  return { limit, apr, fee, first: Math.ceil(amount / term + (amount * apr) / 36000) }
}

export function issueQuote(s: GameState) {
  const b = s.business,
    e = s.economy!
  const amount = Math.floor(0.04 * valuation(s) * Math.min(1, market(s).price))
  const stake = pct(b.equity * 0.95)
  const wait = e.lastIssue ? Math.max(0, 180 + e.lastIssue - s.day) : 0
  const error = !b.listingDay
    ? 'List the company in Finance first.'
    : stake < 5
      ? 'Founder stake would fall below 5%.'
      : b.confidence < 60
        ? 'Reach 60% board confidence.'
        : wait
          ? 'Next issuance in ' + wait + ' days.'
          : ''
  return { amount, stake, error }
}

export type Order =
  | { kind: 'open' | 'close'; id: string }
  | { kind: 'link'; id: string; hub: string }
  | { kind: 'trade'; index: number; name: string; units: number }
  | { kind: 'partner'; index: number; name: string }
  | { kind: 'borrow'; amount: number; term: number; apr: number }
  | { kind: 'repay' | 'issue' }

// All orders reprice against the draft and verify ownership before spending.
// No part of the autonomous manager loop invokes this function.
export function order(s: GameState, a: Order, m?: Stats): void | string {
  const e = s.economy
  if (!e) return 'Enable the advanced economy first.'
  if (s.business.removed) return 'Regain the CEO seat to direct the treasury.'
  const insufficient = 'Insufficient company cash.'
  switch (a.kind) {
    case 'open': {
      if(a.id!==s.founder.country&&locked(s,'international'))return locked(s,'international')
      if (!places.has(a.id)) return 'Select a region.'
      const q = regionalQuote(s, a.id)
      if (q.branch) return 'You already own this subsidiary.'
      if (!q.present) return 'Open an office or campus in this market first.'
      if (!s.liveId) return 'Release a model to license locally.'
      if (q.cost > s.cash) return insufficient
      s.cash -= q.cost
      e.branches.push({ id: a.id, start: s.day, paid: q.cost, link: '', build: q.delay })
      bulletin(s, 'Local distribution begins in ' + countryById(a.id).city + ' in ' + q.delay + ' days.')
      break
    }
    case 'close': {
      const b = e.branches.find((x) => x.id === a.id)
      if (!b) return 'Choose an existing subsidiary.'
      s.cash += Math.floor(b.paid * 0.4)
      e.branches.splice(e.branches.indexOf(b), 1)
      break
    }
    case 'link': {
      if (!places.has(a.id) || (a.hub !== '' && (!places.has(a.hub) || a.hub === a.id || !owned(s, a.hub))))
        return 'Select a second owned market.'
      const q = regionalQuote(s, a.id, a.hub)
      if (!q.branch || q.branch.link === a.hub) return 'Select a new connection.'
      const fee = a.hub ? q.cable : 0
      if (fee > s.cash) return insufficient
      s.cash -= fee
      q.branch.link = a.hub
      break
    }
    case 'partner':
    case 'trade': {
      const i = a.index,
        l = e.labs[i]
      if (!l || l.name !== a.name || s.rivals[i].name !== a.name) return 'That company has left the exchange.'
      if (a.kind === 'trade') {
        if (!Number.isInteger(a.units) || !a.units || a.units + l.units < 0 || a.units + l.units > 25)
          return 'Hold between 0 and 25 lots.'
        const q = tradeQuote(l)
        const cost = a.units * (a.units > 0 ? q.ask : q.bid)
        if (cost > 0 && cost > s.cash) return insufficient
        s.cash -= cost
        l.basis = a.units > 0 ? l.basis + cost : Math.round((l.basis * (l.units + a.units)) / l.units)
        l.units += a.units
      } else {
        if (e.partner) return 'Allow the current agreement to expire first.'
        const q = partnershipQuote(s, i)
        if (q.fee > s.cash) return insufficient
        s.cash -= q.fee
        l.cash = Math.min(1e12, l.cash + q.fee)
        e.partner = { name: l.name, until: s.day + 90 }
        bulletin(s, l.name + ' signed a 90-day distribution agreement.')
      }
      break
    }
    case 'borrow': {
      if (e.loan) return 'Repay your existing credit first.'
      if (
        !m ||
        ![180, 360].includes(a.term) ||
        !Number.isSafeInteger(a.amount) ||
        a.amount < 25000 ||
        a.amount % 25000
      )
        return 'Choose a valid loan size and term.'
      const q = credit(s, m, a.amount, a.term)
      if (a.amount > q.limit || !Number.isFinite(a.apr) || q.apr > a.apr)
        return 'Credit terms changed. Review the latest quote.'
      s.cash += a.amount - q.fee
      e.loan = { principal: a.amount, original: a.amount, days: a.term, term: a.term, apr: q.apr }
      news(s, 'Fixed-rate loan signed at ' + q.apr + '% APR. Principal is collected daily.')
      break
    }
    case 'repay': {
      if (!e.loan) return 'No loan outstanding.'
      if (e.loan.principal > s.cash) return insufficient
      s.cash -= e.loan.principal
      e.loan = null
      break
    }
    case 'issue': {
      const q = issueQuote(s)
      if (q.error) return q.error
      s.cash += q.amount
      s.business.equity = q.stake
      e.lastIssue = s.day
      news(s, 'A follow-on offering sold 5% of the expanded share capital.')
      break
    }
  }
}

export function settle(s: GameState) {
  const e = s.economy!
  if (e.loan) {
    const l = e.loan
    const payment = debtService(l).principal
    // Billing already charged interest in m.net. Principal is a transfer
    // between assets and liabilities and never a tax-deductible expense.
    s.cash -= payment
    l.principal -= payment
    l.days--
    if (!l.days) {
      e.loan = null
      news(s, 'Loan repaid in full.', 'good')
    }
  }
  if (e.partner && (s.day >= e.partner.until || !s.rivals.some((r) => r.name === e.partner!.name))) {
    bulletin(s, 'Distribution agreement ended with ' + e.partner.name + '.')
    e.partner = null
  }
  for (const b of e.branches) {
    if (b.link && !owned(s, b.link)) b.link = ''
    if (s.day === b.start + b.build)
      news(s, countryById(b.id).city + ' subsidiary is ready for local model licensing.', 'good')
  }
}
