import { countryById } from '../business'
import { fleetEffects } from '../fleet'
import type { GameState, Stats } from '../sim/types'
import { productById, type Work } from './catalog'
import { briefs, compliance, type Job, type Offer, type Receipt } from './contracts'
import { capacity, storeCapacity, type InfraState, type Report, type Tariff } from './state'

export const clamp = (x: number, low = 0, high = 1) => Math.max(low, Math.min(high, x))
const pct = (x: number) => clamp(x) * 100
export const cheap = (hour: number) => hour < 7 || hour >= 22
const peakHour = (hour: number) => hour >= 16 && hour < 21
const wave = (day: number, hour: number) => Math.sin((day * 24 + hour) * 0.091)
export const rate = (s: GameState, day: number, tariff: Tariff, hour = 12) => {
  const c = countryById(s.founder.country)
  const base =
    c.power *
    105 *
    (s.economy ? s.economy.power * s.economy.index : 1) *
    (1 + 0.13 * Math.sin(day * 0.055) + 0.05 * Math.cos(day * 0.193))
  const factor =
    tariff === 'green'
      ? 1.22
      : tariff === 'fixed'
        ? 1.04
        : (cheap(hour) ? 0.54 : peakHour(hour) ? 1.7 : 1) *
          (1 + 0.06 * wave(day, hour)) *
          (s.effects.heatwave ? 1.38 : 1)
  return Math.round(base * factor * 100) / 100
}
export function gridPrice(s: GameState, day: number, hour: number) {
  const f = s.infra
  return f && day < f.ppaUntil ? f.price : rate(s, day, 'spot', hour)
}
export function weather(s: GameState, day: number) {
  const c = countryById(s.founder.country)
  const ambient =
    31 -
    0.48 * Math.abs(c.lat) +
    Math.sin(c.lat * 0.03) * Math.cos(((day - 195) * 2 * Math.PI) / 360) * 12 +
    3 * Math.sin(day * 0.55) +
    (s.effects.heatwave ? 12 : 0)
  const humidity = clamp(55 + 21 * Math.sin(day * 0.23 + c.lon) + 12 * Math.sin(c.lat), 10, 98)
  return { ambient, humidity }
}

type Source = { remaining: number; quantity: number; kinds: Work[]; quantum: boolean }
// The remote annex has independent metering. A reservation consumes shared CU in the
// parent simulation. Its campus electricity has already been paid; only ingress is metered here.
export function resources(f: InfraState, m: Stats, borrow = m.reservedCompute) {
  const sources: Source[] = []
  let cu = 0,
    ram = 0,
    bw = 0,
    storage = 0,
    ports = 0,
    uplink = 12,
    spine = 16,
    grid = 0.15
  let idle = 0,
    dynamic = 0,
    idleHeat = 0,
    dynamicHeat = 0
  for (const l of f.units) {
    const p = productById.get(l.id)!
    const effective =
      l.count * clamp(l.health / 60) * clamp(1 - 0.1 * Math.max(0, l.age / p.life - 1), 0.2, 1)
    const base = p.compute ? 0.11 : 0.85
    idle += l.count * p.power * base
    dynamic += l.count * p.power * (1 - base)
    idleHeat += l.count * p.heat * base
    dynamicHeat += l.count * p.heat * (1 - base)
    const quantity = effective * p.compute
    if (quantity)
      sources.push({ remaining: quantity, quantity, kinds: p.compatibility, quantum: p.kind === 'quantum' })
    cu += quantity
    ram += effective * p.memory
    bw += effective * p.bandwidth
    storage += effective * p.storage
    if (p.kind === 'switch') spine += effective * p.network
    else if (p.kind === 'fiber') uplink += effective * p.network
    else ports += effective * p.network
    grid += effective * p.capacity
  }
  if (borrow > 0) {
    sources.push({ remaining: borrow, quantity: borrow, kinds: [], quantum: false })
    cu += borrow
    ram += Math.min(Math.max(0, m.memory - m.requiredMemory), borrow * 16)
    storage += borrow
    bw += borrow * 40
    ports += borrow * 5
    dynamic += borrow * 0.000005
    dynamicHeat += borrow * 0.000005
  }
  const gbps = Math.min(spine, uplink, ports)
  const portLimit = gbps === ports ? 'Device ports' : gbps === spine ? 'Switch' : 'Fiber'
  return {
    sources,
    cu,
    ram,
    bw,
    storage,
    gbps,
    grid,
    ports,
    uplink,
    spine,
    portLimit,
    idle,
    dynamic,
    idleHeat,
    dynamicHeat,
  }
}
export type Resources = ReturnType<typeof resources>
const native = (unit: Source, kind: Work) => !unit.kinds.length || unit.kinds.includes(kind)
const factor = (unit: Source, kind: Work) => (native(unit, kind) ? 1 : unit.quantum ? 0 : 0.55)
// Limit each step by the first resource exhausted. Unsupported quantum workloads cannot run.
export function allowance(pool: Resources, kind: Work, lanes: number, max = 1) {
  const b = briefs[kind]
  let portion = max,
    limit = 'On target'
  const bound = (amount: number, name: string) => {
    if (amount < portion - 1e-9) {
      portion = Math.max(0, amount)
      limit = name
    }
  }
  const compatible = pool.sources.reduce((v, src) => v + src.remaining * factor(src, kind), 0)
  bound(compatible / (b.cu * lanes), 'Compute')
  bound(pool.ram / (b.ram * lanes), 'Memory')
  bound(pool.bw / (b.bw * lanes), 'Bandwidth')
  bound(pool.storage / (b.storage * lanes), 'Storage')
  bound(pool.gbps / (b.gbps * lanes), pool.portLimit)
  return { portion, limit }
}
function serve(pool: Resources, kind: Work, lanes: number, max: number) {
  const b = briefs[kind]
  const { portion, limit } = allowance(pool, kind, lanes, max)
  let requested = b.cu * lanes * portion
  let busy = 0
  for (let pass = 0; pass < 2 && requested > 1e-10; pass++) {
    for (const src of pool.sources) {
      const speed = factor(src, kind)
      if (!speed || (pass === 0) !== (speed === 1)) continue
      const take = Math.min(requested / speed, src.remaining)
      src.remaining -= take
      requested -= speed * take
      busy += take
      if (requested < 1e-10) break
    }
  }
  pool.ram -= portion * b.ram * lanes
  pool.bw -= portion * b.bw * lanes
  pool.gbps -= portion * b.gbps * lanes
  pool.storage -= portion * b.storage * lanes
  return { portion, limit, busy }
}
export function cooling(f: InfraState, temperature: number, humidity: number, boost = 1) {
  const air = 0.035 * clamp(1 - (temperature - 22) * 0.018, 0.48, 1.3)
  const wet = capacity(f, 'tower') * (1.2 - 0.005 * humidity)
  const liquid = capacity(f, 'liquid')
  const immersion = capacity(f, 'immersion')
  const dry = capacity(f, 'exchanger') * clamp(1 - (temperature - 20) * 0.02, 0.4, 1.5)
  const total = air + wet + liquid + immersion + dry
  const pue =
    1.035 +
    ((air * 0.39 + wet * 0.135 + liquid * 0.16 + immersion * 0.058 + dry * 0.095) / total) *
      clamp(1 + (temperature - 20) * 0.02, 0.75, 1.42)
  return { cool: total * boost, wetShare: wet / total, pue }
}
export const order = (a: Job, b: Job) => b.priority - a.priority || a.due - b.due || a.id - b.id
export function record(f: InfraState, r: Receipt) {
  f.history.unshift(r)
  if (f.history.length > 24) f.history.length = 24
}
function settle(f: InfraState, j: Job, day: number) {
  const sla = compliance(j)
  const late = j.progress + 0.00001 < j.hours && !briefs[j.kind].live
  const clean = !j.green || j.cleanHours >= j.progress * 0.8
  // A live service can miss individual hours and still meet a 99% SLA. Partial payments
  // cover only the hours delivered. A late batch owes the cancellation penalty in full.
  const ok = !late && sla + 1e-6 >= j.sla && clean
  const paid = late ? -j.penalty : Math.round(j.fee * clamp(j.progress / j.hours)) - (ok ? 0 : j.penalty)
  const result = ok ? 'Delivered' : late ? 'Late' : 'SLA credit'
  record(f, { day, kind: j.kind, customer: j.customer, cost: j.cost, compliance: sla, result, paid })
  f.trust = clamp(f.trust + (ok ? 3 : -6), 0, 100)
  if (ok) f.wins++
  else f.failed++
  return paid
}
type Boosts = { power: number; cooling: number; reliability: number }
const defaults: Boosts = { power: 1, cooling: 1, reliability: 1 }
// Run exactly one day. No wall clock or per-frame randomness. This function mutates
// only the passed annex, enabling isolated projections using a copy of the state.
export function dispatch(
  s: GameState,
  m: Stats,
  f: InfraState,
  day: number,
  boosts: Boosts = defaults,
): Report {
  const { ambient, humidity } = weather(s, day)
  const report: Report = {
    day,
    hours: [],
    payments: 0,
    renewable: 0,
    water: 0,
    carbon: 0,
    cost: 0,
    energy: 0,
    fuel: 0,
    grid: 0,
    green: 0,
    ambient,
    humidity,
    maxTemp: 0,
    shortage: 0,
    curtailment: 0,
    utilization: 0,
    pue: 1,
  }
  const total = resources(f, m)
  const reserve = storeCapacity(f)
  const chargeRate = capacity(f, 'battery') / 3 + capacity(f, 'ups')
  const emergency = capacity(f, 'backup')
  const cleanPpa = f.tariff === 'green' && day < f.ppaUntil
  const baseGrid = total.grid
  const queue = [...f.jobs].sort(order)
  let clean = 0,
    heatStress = 0,
    averagePue = 0
  for (let h = 0; h < 24; h++) {
    const low = cheap(h)
    const sunlight = Math.max(0, Math.sin(((h - 6) * Math.PI) / 12))
    const outside = ambient + 8 * (sunlight - 0.45)
    const { cool, wetShare, pue } = cooling(f, outside, humidity, boosts.cooling)
    averagePue += pue
    const solar = capacity(f, 'solar') * sunlight * clamp(1.1 - humidity * 0.004, 0.5, 1)
    const wind = capacity(f, 'wind') * clamp(0.36 + 0.21 * wave(day, h) + 0.13 * Math.sin(day * 0.8), 0.02, 1)
    const generated = solar + wind + (day % 12 ? capacity(f, 'fusion') : 0)
    const fault =
      ((s.effects.outage ?? 0) > day && h >= 12 && h < 20) || (day % 113 === 42 && h >= 15 && h < 18)
    const gridLimit = fault ? 0 : baseGrid
    const price = gridPrice(s, day, h)
    const availableStorage = Math.min(f.charge, chargeRate)
    const maxInput = generated + gridLimit + availableStorage + emergency
    const powerRatio = (maxInput / (boosts.power * pue) - total.idle) / Math.max(1e-12, total.dynamic)
    const thermalRatio = ((cool * 1.35) / boosts.power - total.idleHeat) / Math.max(1e-12, total.dynamicHeat)
    const throttle = clamp(Math.min(thermalRatio, powerRatio))
    const bottleneck = thermalRatio < powerRatio ? 'Cooling' : 'Power'
    const pool = { ...total }
    for (const src of pool.sources) src.remaining = src.quantity * throttle
    const slots = queue
      .filter((j) => j.progress < j.hours - 1e-7 && (!j.offPeak || low))
      .map((j) => ({ j, amount: 0, busy: 0, limit: 'On target', wanted: Math.min(1, j.hours - j.progress) }))
    let used = 0,
      served = 0
    // First distribute each pinned reservation. Second pass is preemptive priority scheduling.
    for (let pass = 0; pass < 2; pass++) {
      for (const slot of slots) {
        const j = slot.j
        if (!pass && !j.pinned) continue
        const max = pass ? slot.wanted - slot.amount : Math.min(0.5, slot.wanted)
        if (max <= 0) continue
        const result = serve(pool, j.kind, j.lanes, max)
        slot.amount += result.portion
        slot.limit = result.limit === 'Compute' && throttle < 1 ? bottleneck : result.limit
        slot.busy += result.busy
        used += result.busy
      }
    }
    const load = total.cu ? clamp(used / total.cu) : 0
    const demand = (total.idle + total.dynamic * load) * boosts.power * pue
    const mw = Math.min(maxInput, demand)
    const heat = (total.idleHeat + total.dynamicHeat * load) * boosts.power
    const temp = clamp(
      21 + 0.28 * (outside - 20) + Math.min(1, heat / cool) * 14 + Math.max(0, heat / cool - 1) * 69,
      0,
      130,
    )
    heatStress += Math.max(0, temp - 48) / 24
    const water = heat * wetShare * 1.64
    let remaining = mw
    const local = Math.min(remaining, generated)
    remaining -= local
    const arbitrage = f.peak && peakHour(h) && f.tariff === 'spot'
    const discharge = Math.min(availableStorage, Math.max(0, remaining - (arbitrage ? 0 : gridLimit)))
    const cleanOut = f.charge ? (discharge * f.cleanCharge) / f.charge : 0
    f.charge = Math.max(0, f.charge - discharge)
    f.cleanCharge = Math.max(0, f.cleanCharge - cleanOut)
    remaining -= discharge
    const buy = Math.min(gridLimit, remaining)
    const fuel = Math.max(0, remaining - buy)
    const space = Math.min(chargeRate, Math.max(0, reserve - f.charge) / 0.92)
    const excess = Math.max(0, generated - local)
    const store = Math.min(space, excess)
    const topUp = low && !discharge ? Math.min(space - store, gridLimit - buy) : 0
    const cleanFraction = cleanPpa ? 1 : 0.23
    f.charge += (store + topUp) * 0.92
    f.cleanCharge = clamp(f.cleanCharge + (store + topUp * cleanFraction) * 0.92, 0, f.charge)
    const grid = buy + topUp
    const renewable = local + cleanOut + buy * cleanFraction
    const cost = grid * price + fuel * 350 + water * 1.25
    const cleanRatio = mw ? clamp(renewable / mw) : 0
    if ((powerRatio < 1 && slots.some((x) => x.limit === 'Power')) || demand > maxInput + 1e-9)
      report.shortage++
    report.energy += mw
    report.fuel += fuel
    report.grid += grid
    report.green += local + store
    report.maxTemp = Math.max(temp, report.maxTemp)
    report.carbon += grid * (cleanPpa ? 0 : 380) + fuel * 730
    report.curtailment += excess - store
    report.water += water
    report.cost += cost
    report.utilization += load / 24
    clean += renewable
    for (const slot of slots) {
      const j = slot.j
      const delivered = clamp(slot.amount / slot.wanted)
      j.progress = Math.min(j.hours, j.progress + slot.amount)
      j.served += delivered
      j.cleanHours += slot.amount * cleanRatio
      j.eligible++
      if (slot.amount < 1e-7) j.delay++
      j.bottleneck = slot.limit
      // Memorandum cost only. Actual energy is settled once from the meter below.
      if (used > 0) j.cost += cost * (slot.busy / used)
      served += delivered
    }
    report.hours.push({
      price,
      mw,
      generated,
      grid,
      load: pct(load),
      temp,
      served: slots.length ? pct(served / slots.length) : 100,
    })
  }
  report.renewable = report.energy ? pct(clean / report.energy) : 0
  report.utilization = pct(report.utilization)
  report.pue = averagePue / 24
  for (const lot of f.units) {
    const p = productById.get(lot.id)!
    lot.age++
    const wear =
      (0.3 + report.utilization / 140) *
      (1 + 0.06 * (100 - p.reliability)) *
      (1 + 1.5 * Math.max(0, lot.age / p.life - 1))
    lot.health = clamp(lot.health - ((wear * 100) / p.life + heatStress * 0.017) / boosts.reliability, 0, 100)
  }
  f.jobs = f.jobs.filter((j) => {
    if (j.progress + 1e-7 < j.hours && j.due > day + 1) return true
    report.payments += settle(f, j, day + 1)
    return false
  })
  if (f.ppaUntil <= day + 1) {
    f.tariff = 'spot'
    f.price = f.ppaUntil = 0
  }
  return report
}

// No active order means the parent has not granted the reservation yet. Exclude
// dedicated routes and rented inference from rawCompute using the same grant factor
// that the main campus applies before subtracting a reservation.
export function prospectiveGrant(s: GameState, m: Stats, f: InfraState) {
  if (f.jobs.length || !f.reserve) return m.reservedCompute
  const fleet = fleetEffects(s)
  const factor = 1 - Math.min(0.5, Object.keys(s.computeGrants).length * 0.05)
  return clamp(m.rawCompute - (fleet.inference + fleet.training) * factor, 0, f.reserve)
}

// A bid preview uses an isolated copy of the running queue and the exact hourly dispatcher.
// Hold today's macro conditions, research and shared pool steady. Equipment continues to age.
// No journal, RNG, cash or production job IDs are touched.
export function preview(
  s: GameState,
  m: Stats,
  f: InfraState,
  terms: Offer,
  offPeak: boolean,
  pinned: boolean,
  boosts: Boosts,
) {
  const copy: InfraState = {
    ...f,
    units: f.units.map((l) => ({ ...l })),
    jobs: f.jobs.map((j) => ({ ...j })),
    history: [],
  }
  const shared = prospectiveGrant(s, m, f)
  const forecast = { ...s, infra: copy }
  const metrics = { ...m, reservedCompute: shared }
  const candidate: Job = {
    ...terms,
    id: f.next,
    priority: 1,
    offPeak,
    pinned,
    progress: 0,
    served: 0,
    eligible: 0,
    delay: 0,
    cost: 0,
    cleanHours: 0,
    bottleneck: 'Queued',
  }
  copy.jobs.push(candidate)
  let shortage = 0,
    maxTemp = 0,
    finish = terms.due
  for (let day = s.day; day < terms.due; day++) {
    const report = dispatch(forecast, metrics, copy, day, boosts)
    shortage += report.shortage
    maxTemp = Math.max(maxTemp, report.maxTemp)
    if (!copy.jobs.includes(candidate)) {
      finish = day + 1
      break
    }
  }
  const result = copy.history.find((r) => r.kind === terms.kind)!
  return {
    ...result,
    shortage,
    maxTemp,
    finish,
    delay: candidate.delay,
    net: result.paid - result.cost,
    clean: candidate.progress ? pct(candidate.cleanHours / candidate.progress) : 0,
    limited: candidate.bottleneck,
    completion: pct(candidate.progress / candidate.hours),
  }
}
