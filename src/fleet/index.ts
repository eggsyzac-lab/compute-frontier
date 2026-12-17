import {locked} from '../progression'
import {localLand,equipmentPrice} from '../economy/finance'
import {worksOccupied} from '../works'
import type { GameState, Stats } from '../sim/types'
import { countries, countryById } from '../business'
import { news } from '../sim/world'
import { consumeChips, customChips } from '../silicon'

// A campus stores one quantity per architecture, never one game object per rack.
// All ratings, operating costs and technology cycles are game balance values.
export const campuses = [
  { name: 'Small data center', slots: 50, cost: 5e6, efficiency: 1 },
  { name: 'Regional hub', slots: 250, cost: 50e6, efficiency: 1.06 },
  { name: 'Hyperscale campus', slots: 1000, cost: 500e6, efficiency: 1.14 },
  { name: 'Supercomputing campus', slots: 5000, cost: 5e9, efficiency: 1.25 },
  { name: 'Mega AI city', slots: 20000, cost: 25e9, efficiency: 1.4 },
]
export const racks = [
  { id: 'b200', name: 'B200 NVLink', compute: 480, memory: 1440, power: 0.31, cost: 755000 },
  { id: 'b300', name: 'B300 Ultra', compute: 725, memory: 2304, power: 0.34, cost: 1.09e6 },
  { id: 'gb300', name: 'GB300 NVL72', compute: 1740, memory: 6144, power: 0.59, cost: 2.75e6 },
  { id: 'rubin', name: 'Rubin R100', compute: 2900, memory: 8192, power: 0.7, cost: 4.2e6 },
  { id: 'ultra', name: 'Rubin Ultra', compute: 5075, memory: 16384, power: 0.87, cost: 7.5e6 },
  { id: 'feynman', name: 'Feynman', compute: 8700, memory: 24576, power: 1, cost: 14e6 },
]
export const routes = { auto: 'Shared', inference: 'Inference', training: 'Training', cloud: 'Lease out' }
export type Route = keyof typeof routes
export type Site = {
  id: number
  country: string
  name: string
  tier: number
  route: Route
  lots: { id: string; count: number }[]
  health: number
  crews: number
  substation: number
  cooling: number
  solar: number
  wind: number
  fusion: number
}
export type FleetState = {
  sites: Site[]
  next: number
  lease: number
  burst: number
  burstCap: number
  capex: number
  reserve: number
  spent: number
  period: number
  demand: number
  trend: number
  lastAlert: number
}
export type Card = (typeof racks)[number] & { stock?: number }
type Table = Map<string, Card>
export const leaseRate = 230 // monthly price in dollars per unit of rented inference
export const rentalMax = 1e9
export const orderLimit = 1e13
const period = (day: number) => Math.floor((day - 1) / 30)
export function newFleet(day = 1): FleetState {
  return {
    sites: [],
    next: 1,
    lease: 0,
    burst: 0,
    burstCap: 0,
    capex: 0,
    reserve: 0,
    spent: 0,
    period: period(day),
    demand: 0,
    trend: 0,
    lastAlert: 0,
  }
}
const isCount = (n: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max
const inRange = (n: number, max = 1e20) => Number.isFinite(n) && n >= 0 && n <= max
const hardwareIds = new Set(racks.map((x) => x.id))
export function validFleet(input: unknown): input is FleetState {
  if (!input || typeof input !== 'object') return false
  const f = input as FleetState
  if (
    !Array.isArray(f.sites) ||
    !isCount(f.next) ||
    f.next < 1 ||
    !isCount(f.period) ||
    !isCount(f.lastAlert) ||
    !isCount(f.lease, rentalMax) ||
    !isCount(f.burst, rentalMax) ||
    !isCount(f.spent, orderLimit) ||
    ![f.burstCap, f.capex, f.reserve].every((n) => isCount(n, orderLimit)) ||
    f.burst * leaseRate > f.burstCap ||
    !inRange(f.demand, 1e50) ||
    !Number.isFinite(f.trend) ||
    Math.abs(f.trend) > 1e50
  )
    return false
  const ids = new Set<number>()
  for (const site of f.sites) {
    if (
      !site ||
      !isCount(site.id, f.next - 1) ||
      !site.id ||
      ids.has(site.id) ||
      typeof site.name !== 'string' ||
      !site.name.trim() ||
      site.name.length > 32 ||
      !countries.some((c) => c.id === site.country) ||
      !isCount(site.tier, campuses.length - 1) ||
      typeof site.route !== 'string' ||
      !Object.prototype.hasOwnProperty.call(routes, site.route) ||
      !inRange(site.health, 100) ||
      ![site.crews, site.substation, site.cooling, site.solar, site.wind, site.fusion].every((n) =>
        isCount(n, 100000),
      ) ||
      !site.crews ||
      !Array.isArray(site.lots) ||
      site.lots.length > hardwareIds.size + 96
    )
      return false
    ids.add(site.id)
    let count = 0
    const known = new Set<string>()
    for (const lot of site.lots) {
      if (
        !lot ||
        !isCount(lot.count, 20000) ||
        !lot.count ||
        typeof lot.id !== 'string' ||
        known.has(lot.id) ||
        (!hardwareIds.has(lot.id) && !/^silicon-[1-9][0-9]?$/.test(lot.id))
      )
        return false
      count += lot.count
      known.add(lot.id)
    }
    if (count > campuses[site.tier].slots) return false
  }
  return true
}
export function inventory(s: GameState): Table {
  return new Map<string, Card>([...racks, ...customChips(s)].map((c) => [c.id, c]))
}
// A new generation reduces previous-generation prices, never below 55% of list.
export function rackPrice(s: GameState, c: Card) {
  const age = Math.floor((s.day - 1) / 365)
  const old = Math.max(0, racks.length - 1 - racks.findIndex((g) => g.id === c.id))
  return Math.round(c.cost * Math.max(.68,equipmentPrice(s)) * (1 - Math.min(0.45, 0.016 * age * old)) * (s.effects.shortage ? 1.35 : 1))
}
export function price(s: GameState, country: string, tier: number) {
  return Math.round(campuses[tier].cost * Math.max(.55,localLand(s,country)) * (s.business.centers.includes(country) ? 0.9 : 1))
}

export const works = {
  crews: { label: 'Operations crew', unit: '25 racks', cost: 30000 },
  substation: { label: 'Substation', unit: '25 MW', cost: 2e6 },
  cooling: { label: 'Liquid cooling', unit: '25 MW', cost: 1.5e6 },
  solar: { label: 'Solar park', unit: '5 MW', cost: 8e6 },
  wind: { label: 'Wind farm', unit: '40 MW', cost: 57e6 },
  fusion: { label: 'Fusion plant', unit: '500 MW', cost: 650e6 },
}
export type Build = keyof typeof works
export const leaseQuote = (s: GameState) => Math.round(107 + 8 * Math.sin((s.day - 1) * 0.15))
export function marketLimit(s: GameState) {
  const total = s.users.free + s.users.pro + s.users.ultra
  return 3000 + Math.floor(total / 200) + Math.floor(s.social.reputation * 45)
}

export function siteStats(s: GameState, site: Site, stock: Table = inventory(s)) {
  const specs = campuses[site.tier],
    local = countryById(site.country)
  let raw = 0,
    memory = 0,
    watts = 0,
    count = 0,
    equipment = 0,
    models = 0,
    gpu = 'No racks'
  for (const lot of site.lots) {
    const item = stock.get(lot.id)
    count += lot.count
    if (!item) continue
    if (lot.count > models) {
      models = lot.count
      gpu = item.name
    }
    raw += item.compute * lot.count
    watts += item.power * lot.count
    memory += item.memory * lot.count
    equipment += Math.max(item.cost, item.compute * 350) * lot.count
  }
  const staffed = site.crews * 25
  const staffing = Math.min(1, staffed / Math.max(1, count))
  const heatwave = !!s.effects.heatwave
  const heat = watts * (heatwave ? 1.16 : 1)
  const cooling = specs.slots * 0.4 + site.cooling * 25
  const temp =
    18 + 14 * Math.min(1, heat / cooling) + Math.max(0, heat / cooling - 1) * 39 + (heatwave ? 9 : 0)
  const pue = 1 + 0.2 / specs.efficiency + (heatwave ? 0.09 : 0)
  const grid = (specs.slots * 0.48 + site.substation * 25) * (s.effects.outage ? 0.32 : 1)
  const generated = site.solar * 5 + site.wind * 40 + site.fusion * 500
  const peak = watts * pue
  const usable = Math.min(1, (grid + generated) / Math.max(0.01, peak), cooling / Math.max(0.01, heat))
  const delivered = usable * (0.6 + 0.4 * staffing) * (0.45 + (0.55 * site.health) / 100)
  const compute = raw * specs.efficiency * delivered
  const trainFraction = site.route === 'training' ? 1 : site.route === 'auto' ? s.allocation / 100 : 0
  const mw = peak * usable * (s.training ? 1 : 1 - 0.65 * trainFraction)
  const electric = Math.max(0, mw - generated) * 720 * 105 * local.power
  const powerUpkeep = generated * 720 * 14 + (site.substation * 2e6 + site.cooling * 1.5e6) * 0.002
  const crew = site.crews * 22000 * local.salary
  const expenses = Math.round(electric + crew + powerUpkeep + equipment * 0.004 + specs.cost * 0.003)
  return {
    compute,
    memory,
    count,
    mw,
    peak,
    pue,
    generated,
    cooling,
    heat,
    staffed,
    staffing,
    temp: Math.min(110, temp),
    expenses,
    grid,
    gpu,
    delivered,
    crew: Math.round(crew),
    electric: Math.round(electric),
  }
}
export function fleetEffects(s: GameState) {
  const f = s.fleet
  const borrowed = (f?.lease ?? 0) + (f?.burst ?? 0)
  const out = {
    compute: 0,
    training: 0,
    inference: borrowed,
    memory: borrowed * 3,
    expenses: borrowed * leaseRate,
    income: 0,
    mw: 0,
    racks: 0,
    generated: 0,
    sites: f?.sites.length ?? 0,
    leased: 0,
  }
  if (!f?.sites.length) return out
  const stock = inventory(s)
  for (const site of f.sites) {
    const m = siteStats(s, site, stock)
    out.mw += m.mw
    out.racks += m.count
    out.generated += m.generated
    out.expenses += m.expenses
    if (site.route === 'cloud') out.leased += m.compute
    else {
      out.memory += m.memory
      if (site.route === 'training') out.training += m.compute
      else if (site.route === 'inference') out.inference += m.compute
      else out.compute += m.compute
    }
  }
  out.income = Math.round(Math.min(out.leased, marketLimit(s)) * leaseQuote(s))
  return out
}

export function openSite(s: GameState, country: string, tier: number, name = '', route: Route = 'auto') {
  if (
    !isCount(tier, campuses.length - 1) ||
    !countries.some((c) => c.id === country) ||
    !Object.prototype.hasOwnProperty.call(routes, route)
  )
    return 'Select a city, size and route.'
  if(country!==s.founder.country && locked(s,'international'))return locked(s,'international')
  if(tier===4 && locked(s,'mega'))return locked(s,'mega')
  const f = s.fleet ?? newFleet(s.day)
  const cost = price(s, country, tier)
  const title = name.trim() || countryById(country).city + ' ' + f.next
  if (title.length > 32) return 'Use a site name of 32 characters or fewer.'
  if (s.cash < cost) return 'Insufficient funds for construction.'
  f.sites.push({
    id: f.next++,
    country,
    tier,
    name: title,
    route,
    lots: [{ id: 'b200', count: 1 }],
    health: 100,
    crews: 1,
    substation: 0,
    cooling: 0,
    solar: 0,
    wind: 0,
    fusion: 0,
  })
  s.cash -= cost
  s.fleet = f
  news(
    s,
    title +
      ' is online in ' +
      countryById(country).city +
      ' with a B200 rack and space for ' +
      campuses[tier].slots +
      ' racks.',
    'good',
  )
}
function findSite(s: GameState, id: number) {
  return s.fleet?.sites.find((b) => b.id === id)
}
export function routeSite(s: GameState, id: number, route: Route) {
  const site = findSite(s, id)
  if (!site || !Object.prototype.hasOwnProperty.call(routes, route)) return 'Select a site and route.'
  site.route = route
}

export function quoteOrder(s: GameState, site: Site, item: Card, qty: number, support: boolean) {
  const stock = inventory(s)
  const count = siteStats(s, site, stock)
  const discount = qty >= 1000 ? 0.14 : qty >= 100 ? 0.1 : qty >= 10 ? 0.05 : 0
  const equipment = Math.round(rackPrice(s, item) * qty * (1 - discount))
  const crews = support ? Math.max(0, Math.ceil((count.count + qty - count.staffed) / 25)) : 0
  const cooling = support
    ? Math.max(
        0,
        Math.ceil((count.heat + qty * item.power * (s.effects.heatwave ? 1.16 : 1) - count.cooling) / 25),
      )
    : 0
  const normalGrid = campuses[site.tier].slots * 0.48 + site.substation * 25
  const substation = support
    ? Math.max(0, Math.ceil((count.peak + qty * item.power * count.pue - normalGrid - count.generated) / 25))
    : 0
  const extra = crews * works.crews.cost + cooling * works.cooling.cost + substation * works.substation.cost
  return { equipment, discount, crews, cooling, substation, extra, total: equipment + extra }
}
export function install(s: GameState, id: number, kind: string, qty: number, support = true) {
  const site = findSite(s, id),
    item = inventory(s).get(kind)
  if (!site || !item) return 'Choose a site and available hardware.'
  if (!isCount(qty, 20000) || !qty) return 'Set a whole number of racks.'
  const current = siteStats(s, site).count
  if (qty + current > campuses[site.tier].slots) return 'Insufficient empty bays.'
  const quote = quoteOrder(s, site, item, qty, support)
  if (s.cash < quote.total) return 'Insufficient funds for this bulk order.'
  if (item.stock !== undefined) {
    const err = consumeChips(s, kind, qty)
    if (err) return err
  }
  s.cash -= quote.total
  site.crews += quote.crews
  site.cooling += quote.cooling
  site.substation += quote.substation
  const lot = site.lots.find((l) => l.id === kind)
  if (lot) lot.count += qty
  else site.lots.push({ id: kind, count: qty })
  site.health = Math.min(100, (site.health * current + 100 * qty) / (current + qty))
  news(s, site.name + ' installed ' + qty + ' × ' + item.name + '.', 'good')
}
export function retire(s: GameState, id: number, kind: string, qty: number) {
  const site = findSite(s, id)
  const lot = site?.lots.find((l) => l.id === kind)
  if (!site || !lot || !isCount(qty, lot.count) || !qty) return 'Select installed racks to retire.'
  s.cash += resale(s, site, kind, qty)
  lot.count -= qty
  site.lots = site.lots.filter((l) => l.count > 0)
}
export function resale(s: GameState, site: Site, kind: string, qty: number) {
  const card = inventory(s).get(kind)
  return card ? Math.floor((card.cost * qty * 0.25 * site.health) / 100) : 0
}
export function addWorks(s: GameState, id: number, kind: Build, qty: number) {
  const site = findSite(s, id)
  if (
    !site ||
    !Object.prototype.hasOwnProperty.call(works, kind) ||
    !qty ||
    !isCount(qty, 100000 - site[kind])
  )
    return 'Pick a valid quantity.'
  const cost = works[kind].cost * qty
  if (s.cash < cost) return 'Insufficient construction funds.'
  site[kind] += qty
  s.cash -= cost
}
export function upgradeSite(s: GameState, id: number) {
  const site = findSite(s, id)
  if (!site || site.tier >= campuses.length - 1) return 'This campus is already at full size.'
  if(site.tier===3 && locked(s,'mega'))return locked(s,'mega')
  const cost = price(s, site.country, site.tier + 1) - price(s, site.country, site.tier)
  if (s.cash < cost) return 'Insufficient funds to expand this campus.'
  s.cash -= cost
  site.tier++
}
export function shutdown(s: GameState, id: number) {
  const site = findSite(s, id)
  if (!site || !s.fleet) return 'That campus is no longer active.'
  if (site.lots.length) return 'Retire all installed racks first.'
  if (worksOccupied(s,id)) return 'Remove installed district equipment before closing the campus.'
  if(s.works){
    s.works.sites = s.works.sites.filter(e=>e.id!==id)
    if(s.works.proposal?.order.site===id)s.works.proposal=null
  }
  s.cash += Math.round(0.35 * campuses[site.tier].cost)
  s.fleet.sites = s.fleet.sites.filter((x) => x.id !== id)
  news(s, site.name + ' closed. Recovered 35% of its base building value.')
}
export function manualLease(s: GameState, units: number) {
  if (!isCount(units, rentalMax)) return 'Choose a valid compute amount.'
  if (units > 0 && s.cash < (units * leaseRate) / 30) return 'Keep at least one day of rental costs in cash.'
  const f = (s.fleet ??= newFleet(s.day))
  f.lease = units
  f.burst = 0
}
export function setPolicy(s: GameState, burstCap: number, capex: number, reserve: number) {
  if (![burstCap, capex, reserve].every((v) => isCount(v, orderLimit)))
    return 'Enter whole-dollar budgets up to $10T.'
  const f = (s.fleet ??= newFleet(s.day))
  f.burstCap = burstCap
  f.capex = capex
  f.reserve = reserve
  f.burst = Math.min(f.burst, Math.floor(burstCap / leaseRate))
}
export function forecast(f: FleetState, m: Stats) {
  if (!m.demand) return Infinity
  if (m.demand >= m.tokens) return 0
  return f.trend > 0 ? Math.ceil((m.tokens - m.demand) / f.trend) : Infinity
}
export function needed(m: Stats, buffer = 0.1) {
  if (!m.live.id || m.demand <= 0) return 0
  if (!m.tokens) return Math.ceil((m.demand * (1 + buffer)) / 8)
  return Math.max(0, Math.ceil(((m.demand * (1 + buffer)) / m.tokens - 1) * m.inferenceCompute))
}
// Authority to expand is opt-in. A maximum of one construction order per day
// keeps payroll changes visible and prevents unbounded loops on traffic spikes.
function expand(s: GameState, f: FleetState, short: number) {
  const cash = Math.min(s.cash - f.reserve, f.capex - f.spent)
  if (!short || cash < 300000) return
  let target: Site | undefined
  let free = 0
  for (const site of f.sites) {
    if (site.route !== 'inference') continue
    const vacancies = campuses[site.tier].slots - site.lots.reduce((v, l) => v + l.count, 0)
    if (vacancies > 0) {
      target = site
      free = vacancies
      break
    }
  }
  const before = s.cash
  if (!target) {
    if (cash >= price(s, s.founder.country, 0)) openSite(s, s.founder.country, 0, '', 'inference')
  } else {
    let qty = Math.min(free, Math.ceil(short / 480), Math.floor(cash / rackPrice(s, racks[0])))
    while (qty > 0 && quoteOrder(s, target, racks[0], qty, true).total > cash) qty = Math.floor(qty * 0.9)
    if (qty > 0 && quoteOrder(s, target, racks[0], qty, true).total <= cash)
      install(s, target.id, 'b200', qty, true)
  }
  f.spent += Math.round(before - s.cash)
}
export function dailyFleet(s: GameState, m: Stats) {
  const f = s.fleet
  if (!f) return
  if (period(s.day) !== f.period) {
    f.spent = 0
    f.period = period(s.day)
  }
  const table = inventory(s)
  for (const site of f.sites) {
    const info = siteStats(s, site, table)
    const risk = 1 - info.staffing + Math.max(0, info.heat / info.cooling - 1) / 2
    site.health = Math.min(100, Math.max(15, site.health + (risk > 0 ? -risk * 0.6 : 0.45)))
  }
  f.trend = f.demand ? 0.95 * f.trend + 0.05 * (m.demand - f.demand) : 0
  f.demand = m.demand
  const time = forecast(f, m)
  if (time <= 7 && s.day - f.lastAlert >= 14) {
    news(
      s,
      time === 0
        ? 'Demand has reached serving capacity. Add inference racks or rent cloud compute.'
        : 'Demand could exhaust inference capacity within a week. Check global capacity.',
      'bad',
    )
    f.lastAlert = s.day
  }
  // Compute signed spare capacity so surplus rentals do not trigger construction.
  const delta = m.tokens ? Math.ceil(((1.1 * m.demand) / m.tokens - 1) * m.inferenceCompute) : 0
  const missing = !m.live.id || !m.demand ? 0 : m.tokens ? Math.max(0, f.burst + delta) : needed(m)
  if (f.capex && !s.works && !s.campaign) expand(s, f, missing)
  if (f.burstCap) {
    const maximum = Math.max(
      0,
      Math.min(
        rentalMax,
        Math.floor(f.burstCap / leaseRate),
        Math.floor(((s.cash - f.reserve) * 30) / leaseRate),
      ),
    )
    f.burst = Math.min(maximum, missing)
  } else f.burst = 0
}
