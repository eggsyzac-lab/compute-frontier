import type { GameState } from '../sim/types'
import { productById, type Work } from './catalog'
import { inRange, int, tasks, validJob, type Job, type Receipt } from './contracts'

// Utility capacity is expressed per unit in MW, or MWh for storage.
// These costs and performance curves are game assumptions.
export const utilities = {
  solar: {
    name: 'Photovoltaic canopy',
    unit: 'MW',
    capacity: 0.15,
    cost: 64000,
    upkeep: 210,
    description: 'Maximum output at local noon. Excess energy charges storage.',
  },
  wind: {
    name: 'Wind turbine',
    unit: 'MW',
    capacity: 0.65,
    cost: 310000,
    upkeep: 960,
    description: 'Variable day and night generation, with less output in still weather.',
  },
  ups: {
    name: 'Flywheel UPS',
    unit: 'MWh',
    capacity: 0.05,
    cost: 6500,
    upkeep: 38,
    description: 'Fast discharge up to 50 kW. Stored power remains available for grid faults.',
  },
  battery: {
    name: 'Battery container',
    unit: 'MWh',
    capacity: 1.2,
    cost: 97000,
    upkeep: 280,
    description: 'Stores surplus renewables or cheap power. Discharge limit 400 kW.',
  },
  backup: {
    name: 'Standby generator',
    unit: 'MW',
    capacity: 0.25,
    cost: 38000,
    upkeep: 115,
    description: 'Emergency only. Burns fuel at $350 per MWh and produces 730 kg CO₂ per MWh.',
  },
  liquid: {
    name: 'Direct liquid loop',
    unit: 'MW',
    capacity: 0.28,
    cost: 24000,
    upkeep: 160,
    description: 'Cold plates increase cooling headroom and reduce fan load.',
  },
  tower: {
    name: 'Evaporative tower',
    unit: 'MW',
    capacity: 2.4,
    cost: 117000,
    upkeep: 470,
    description: 'Effective in dry climates. Consumes water when removing heat.',
  },
  immersion: {
    name: 'Immersion bath',
    unit: 'MW',
    capacity: 1.1,
    cost: 162000,
    upkeep: 520,
    description: 'Sealed dielectric fluid. Low overhead even during heat waves.',
  },
  exchanger: {
    name: 'Heat exchanger',
    unit: 'MW',
    capacity: 0.55,
    cost: 56000,
    upkeep: 205,
    description: 'Dry heat rejection with low water usage, strongest in cold weather.',
  },
  fusion: {
    name: 'Fusion pilot · experimental',
    unit: 'MW',
    capacity: 8,
    cost: 14100000,
    upkeep: 12500,
    description: 'Firm zero-carbon power. Offline for maintenance every 12th day.',
  },
}
export type Plant = keyof typeof utilities
export const plantKeys = Object.keys(utilities) as Plant[]
export type Tariff = 'spot' | 'fixed' | 'green'
export const tariffs = { spot: 'Spot market', fixed: 'Fixed PPA', green: 'Renewable PPA' }
export type Lot = { id: string; count: number; age: number; health: number }
export type Hour = {
  price: number
  mw: number
  generated: number
  grid: number
  load: number
  temp: number
  served: number
}
export type Report = {
  day: number
  hours: Hour[]
  payments: number
  renewable: number
  water: number
  carbon: number
  cost: number
  energy: number
  fuel: number
  grid: number
  green: number
  ambient: number
  humidity: number
  maxTemp: number
  shortage: number
  curtailment: number
  utilization: number
  pue: number
}
export type InfraState = {
  units: Lot[]
  plant: Record<Plant, number>
  reserve: number
  next: number
  jobs: Job[]
  claimed: Partial<Record<Work, number>>
  history: Receipt[]
  trust: number
  wins: number
  failed: number
  tariff: Tariff
  ppaUntil: number
  price: number
  charge: number
  cleanCharge: number
  peak: boolean
  last?: Report
}
export const newInfra = (): InfraState => ({
  units: [],
  plant: {
    solar: 0,
    wind: 0,
    battery: 0,
    ups: 0,
    backup: 0,
    liquid: 0,
    tower: 0,
    immersion: 0,
    exchanger: 0,
    fusion: 0,
  },
  reserve: 0,
  next: 1,
  jobs: [],
  claimed: {},
  history: [],
  trust: 50,
  wins: 0,
  failed: 0,
  tariff: 'spot',
  ppaUntil: 0,
  price: 0,
  charge: 0,
  cleanCharge: 0,
  peak: false,
})
export const storeCapacity = (f: InfraState) =>
  f.plant.battery * utilities.battery.capacity + f.plant.ups * utilities.ups.capacity
export const capacity = (f: InfraState, k: Plant) => f.plant[k] * utilities[k].capacity
export const maxUnits = 100000
function validReport(r: Report, day: number) {
  return (
    !!r &&
    int(r.day, 1, day) &&
    Array.isArray(r.hours) &&
    r.hours.length === 24 &&
    r.hours.every(
      (h) =>
        h &&
        inRange(h.price) &&
        inRange(h.mw) &&
        inRange(h.generated) &&
        inRange(h.load, 0, 100) &&
        inRange(h.served, 0, 100) &&
        inRange(h.grid) &&
        inRange(h.temp, -50, 180),
    ) &&
    inRange(r.payments, -1e12, 1e12) &&
    inRange(r.renewable, 0, 100) &&
    inRange(r.water) &&
    inRange(r.carbon) &&
    inRange(r.cost) &&
    inRange(r.energy) &&
    inRange(r.fuel) &&
    inRange(r.grid) &&
    inRange(r.green) &&
    inRange(r.ambient, -50, 100) &&
    inRange(r.humidity, 0, 100) &&
    inRange(r.maxTemp, -50, 180) &&
    int(r.shortage, 0, 24) &&
    inRange(r.curtailment) &&
    inRange(r.utilization, 0, 100) &&
    inRange(r.pue, 1, 3)
  )
}
export function validInfra(x: unknown, s: GameState): boolean {
  if (x === undefined) return true
  const f = x as InfraState
  if (
    !f ||
    !Array.isArray(f.units) ||
    f.units.length > productById.size ||
    !f.plant ||
    !plantKeys.every((k) => int(f.plant[k], 0, maxUnits)) ||
    !int(f.next, 1) ||
    !int(f.reserve, 0, 1e9) ||
    !inRange(f.trust, 0, 100) ||
    !int(f.wins) ||
    !int(f.failed) ||
    !inRange(f.charge, 0, storeCapacity(f) + 1e-6) ||
    !inRange(f.cleanCharge, 0, f.charge + 1e-6) ||
    typeof f.peak !== 'boolean' ||
    !int(f.ppaUntil, 0, s.day + 30) ||
    !['spot', 'fixed', 'green'].includes(f.tariff) ||
    !inRange(f.price, f.tariff === 'spot' ? 0 : 1, 5000) ||
    !Array.isArray(f.history) ||
    f.history.length > 24 ||
    !Array.isArray(f.jobs) ||
    f.jobs.length > tasks.length ||
    !f.claimed ||
    typeof f.claimed !== 'object' ||
    Array.isArray(f.claimed)
  )
    return false
  return (
    f.units.every(
      (l) =>
        l &&
        productById.has(l.id) &&
        int(l.count, 1, maxUnits) &&
        inRange(l.age, 0, s.day) &&
        inRange(l.health, 0, 100),
    ) &&
    new Set(f.units.map((l) => l.id)).size === f.units.length &&
    f.jobs.every((j) => validJob(j, s.day) && j.id < f.next) &&
    new Set(f.jobs.map((j) => j.id)).size === f.jobs.length &&
    new Set(f.jobs.map((j) => j.kind)).size === f.jobs.length &&
    Object.entries(f.claimed).every(([k, v]) => tasks.includes(k as Work) && int(v, 1, s.day + 3)) &&
    f.history.every(
      (r) =>
        r &&
        int(r.day, 1, s.day) &&
        tasks.includes(r.kind) &&
        typeof r.customer === 'string' &&
        r.customer.length <= 128 &&
        inRange(r.paid, -1e9, 1e9) &&
        inRange(r.cost) &&
        inRange(r.compliance, 0, 100) &&
        ['Delivered', 'Late', 'SLA credit', 'Withdrawn', 'Outbid'].includes(r.result),
    ) &&
    (f.last === undefined || validReport(f.last, s.day))
  )
}
