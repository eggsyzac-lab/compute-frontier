import type { GameState, Stats } from '../sim/types'
import { discoveryEffects } from '../discovery'
import { news } from '../sim/world'
import { productById, unitPrice, type Work } from './catalog'
import { briefs, compliance, int, offer, tasks, tiers, type Priority } from './contracts'
import { clamp, dispatch, rate, record } from './dispatch'
import { maxUnits, newInfra, plantKeys, tariffs, utilities, type Lot, type Plant, type Tariff } from './state'
export * from './state'

const ensure = (s: GameState) => (s.infra ??= newInfra())
export function infraEffects(s: GameState) {
  const f = s.infra
  if (!f) return { income: 0, expenses: 0, reserved: 0 }
  const upkeep =
    f.units.reduce((n, l) => {
      const p = productById.get(l.id)!
      return (
        n +
        p.maintenance * l.count * (1 + 0.01 * (100 - l.health) + Math.min(1, Math.max(0, l.age / p.life - 1)))
      )
    }, 0) + plantKeys.reduce((n, k) => n + utilities[k].upkeep * f.plant[k], 0)
  return { income: 0, expenses: Math.round(upkeep), reserved: f.jobs.length ? f.reserve : 0 }
}
// Recovery values always use list prices below even the oldest generation's maximum discount.
export const salvage = (lot: Lot) => Math.floor((productById.get(lot.id)!.cost * 0.25 * lot.health) / 100)
export const serviceFee = (lot: Lot) =>
  Math.ceil(lot.count * productById.get(lot.id)!.cost * (0.06 + 0.33 * (1 - lot.health / 100)))
export const utilityResale = (k: Plant) => Math.floor(utilities[k].cost * 0.25)
export function infraAssets(s: GameState) {
  const f = s.infra
  if (!f) return 0
  return (
    f.units.reduce((n, l) => n + l.count * salvage(l), 0) +
    plantKeys.reduce((n, k) => n + utilityResale(k) * f.plant[k], 0)
  )
}
export function purchase(s: GameState, id: string, quantity: number) {
  const p = productById.get(id)
  if (!p || !int(quantity, 1, maxUnits)) return 'Check product and quantity.'
  if (!s.campaign?.unlocked && s.day < p.releaseDay) return 'This generation has not shipped yet.'
  const existing = s.infra?.units.find((l) => l.id === id)
  const count = (existing?.count ?? 0) + quantity
  if (count > maxUnits) return 'Product inventory limit reached.'
  const cost = unitPrice(s, p) * quantity
  if (s.cash < cost) return 'Insufficient cash for this order.'
  s.cash -= cost
  if (existing) {
    existing.age *= existing.count / count
    existing.health = clamp((existing.health * existing.count + 100 * quantity) / count, 0, 100)
    existing.count = count
  } else ensure(s).units.push({ id, count: quantity, age: 0, health: 100 })
}
export function retire(s: GameState, id: string, quantity: number) {
  const lot = s.infra?.units.find((l) => l.id === id)
  if (!s.infra || !lot || !int(quantity, 1, lot.count))
    return 'Reduce the quantity to match installed equipment.'
  s.cash += salvage(lot) * quantity
  lot.count -= quantity
  if (!lot.count) s.infra.units = s.infra.units.filter((l) => l.id !== id)
}
export function service(s: GameState, id: string) {
  const lot = s.infra?.units.find((l) => l.id === id)
  if (!lot || (lot.health >= 100 && lot.age === 0)) return 'No service required.'
  const cost = serviceFee(lot)
  if (s.cash < cost) return 'Insufficient cash for refurbishment.'
  s.cash -= cost
  lot.age = 0
  lot.health = 100
}
export function buildPlant(s: GameState, k: Plant, quantity: number) {
  if (!plantKeys.includes(k) || !Number.isSafeInteger(quantity) || !quantity)
    return 'Check project and quantity.'
  if (k === 'fusion' && s.day < 1801 && !s.campaign?.unlocked) return 'Fusion pilot opens on day 1801.'
  const current = s.infra?.plant[k] ?? 0
  if (!int(current + quantity, 0, maxUnits)) return 'Check the installed quantity.'
  const cost = quantity * (quantity > 0 ? utilities[k].cost : utilityResale(k))
  if (cost > 0 && s.cash < cost) return 'Insufficient cash for this project.'
  const f = ensure(s)
  s.cash -= cost
  f.plant[k] += quantity
  if (quantity < 0 && (k === 'ups' || k === 'battery')) {
    const old =
      current * utilities[k].capacity +
      (k === 'ups' ? f.plant.battery * utilities.battery.capacity : f.plant.ups * utilities.ups.capacity)
    const fraction = clamp(1 + (quantity * utilities[k].capacity) / old)
    f.charge *= fraction
    f.cleanCharge *= fraction
  }
}
export function contractPower(s: GameState, tariff: Tariff) {
  if (!Object.hasOwn(tariffs, tariff) || tariff === 'spot') return 'Choose a 30-day supply contract.'
  if ((s.infra?.ppaUntil ?? 0) > s.day) return 'The power purchase agreement is still binding.'
  const f = ensure(s)
  f.price = rate(s, s.day, tariff)
  f.ppaUntil = s.day + 30
  f.tariff = tariff
}
export function togglePeak(s: GameState) {
  const f = ensure(s)
  f.peak = !f.peak
}
export function reserve(s: GameState, amount: number) {
  if (!int(amount, 0, 1e9)) return 'Enter whole compute units.'
  ensure(s).reserve = amount
}
export function bid(
  s: GameState,
  kind: Work,
  tier: number,
  quote: number,
  priority: Priority = 1,
  offPeak = false,
  pinned = false,
) {
  if (
    !tasks.includes(kind) ||
    !int(tier, 0, tiers.length - 1) ||
    !int(quote, 80, 120) ||
    !int(priority, 0, 2) ||
    typeof offPeak !== 'boolean' ||
    typeof pinned !== 'boolean'
  )
    return 'Check bid settings.'
  if (offPeak && briefs[kind].live) return 'A live service cannot be deferred.'
  if (s.infra?.jobs.some((j) => j.kind === kind) || (s.infra?.claimed[kind] ?? 0) >= s.day)
    return 'This tender has already closed.'
  if (!s.infra?.reserve && !s.infra?.units.some((l) => l.health > 0 && productById.get(l.id)!.compute))
    return 'Install a processor or reserve shared compute first.'
  const terms = offer(s, kind, tier, quote)
  const f = ensure(s)
  f.claimed[kind] = terms.expires
  if (quote > terms.limit) {
    record(f, {
      day: s.day,
      kind,
      customer: terms.customer,
      cost: 0,
      compliance: 0,
      result: 'Outbid',
      paid: 0,
    })
    news(s, terms.rival + ' won the ' + terms.customer + ' contract on price.')
    return
  }
  f.jobs.push({
    ...terms,
    id: f.next++,
    priority,
    offPeak,
    pinned,
    progress: 0,
    served: 0,
    eligible: 0,
    delay: 0,
    cost: 0,
    cleanHours: 0,
    bottleneck: 'Queued',
  })
  news(s, terms.customer + ' accepted your bid. ' + briefs[kind].task + ' by day ' + terms.due + '.', 'good')
}
export function policy(s: GameState, id: number, priority: Priority, offPeak: boolean, pinned: boolean) {
  const j = s.infra?.jobs.find((j) => j.id === id)
  if (!j || !int(priority, 0, 2) || typeof offPeak !== 'boolean' || typeof pinned !== 'boolean')
    return 'Check job settings.'
  if (offPeak && briefs[j.kind].live) return 'A live service cannot be deferred.'
  Object.assign(j, { priority, offPeak, pinned })
}
export function withdraw(s: GameState, id: number) {
  const f = s.infra
  const j = f?.jobs.find((j) => j.id === id)
  if (!j || !f) return 'This job has already closed.'
  s.cash -= j.penalty
  f.trust = Math.max(0, f.trust - 6)
  f.failed++
  record(f, {
    day: s.day,
    kind: j.kind,
    customer: j.customer,
    cost: j.cost,
    compliance: compliance(j),
    result: 'Withdrawn',
    paid: -j.penalty,
  })
  f.jobs = f.jobs.filter((j) => j.id !== id)
}
export function dailyInfra(s: GameState, m: Stats): void {
  const f = s.infra
  const day = s.day - 1
  if (!f || day < 1 || (f.last?.day ?? 0) >= day) return
  const wins = f.wins,
    failed = f.failed
  f.last = dispatch(s, m, f, day, discoveryEffects(s))
  // Only metered power, fuel and water are charged here. Monthly maintenance is
  // included in the main accounts via infraEffects. Jobs are one-off settlements.
  s.cash += f.last.payments - f.last.cost
  if (f.failed > failed) news(s, 'Dispatch missed a service target. Review the settlement log.', 'bad')
  else if (f.wins > wins)
    news(
      s,
      'Dispatch delivered ' + (f.wins - wins) + ' contract' + (f.wins - wins === 1 ? '' : 's') + ' on time.',
      'good',
    )
  if (f.last.shortage > 0 && (day % 5 === 1 || s.effects.outage))
    news(s, 'Power limited dispatch for ' + f.last.shortage + ' h. Check reserve storage.', 'bad')
}
