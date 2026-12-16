import { describe, expect, it } from 'vitest'
import { createGame } from '../sim/world'
import { newFleet } from '../fleet'
import { stats } from '../sim/metrics'
import { tick } from '../sim/timeline'
import { upgradeSave } from '../campaign'
import { exportSave, parseSave } from '../saves'
import type { GameState } from '../sim/types'
import { availableHardware, catalog, kinds, productById, unitPrice } from './catalog'
import { briefs, offer, tasks } from './contracts'
import { allowance, cooling, gridPrice, preview, prospectiveGrant, resources } from './dispatch'
import {
  bid,
  buildPlant,
  contractPower,
  dailyInfra,
  infraAssets,
  infraEffects,
  newInfra,
  policy,
  purchase,
  reserve,
  retire,
  service,
  storeCapacity,
  togglePeak,
  validInfra,
  withdraw,
} from './index'

const run = (s: GameState, days = 1) => {
  for (let d = 0; d < days; d++) {
    const m = stats(s)
    s.day++
    dailyInfra(s, m)
  }
}
const setup = () => {
  const s = createGame()
  s.cash = 1e11
  return s
}
describe('Equipment', () => {
  it('has coherent, unique products in every hardware class and a delayed launch schedule', () => {
    const s = setup()
    expect(productById.size).toBe(catalog.length)
    expect(catalog.length).toBeGreaterThanOrEqual(80)
    expect(availableHardware(s).length).toBeLessThan(catalog.length)
    for (const k of Object.keys(kinds)) {
      const lines = catalog.filter((p) => p.kind === k)
      expect(new Set(lines.map((p) => p.gen)).size).toBe(4)
    }
    for (const p of catalog) {
      expect(p.power).toBeGreaterThan(0)
      expect(p.heat).toBeGreaterThan(0)
      expect(p.life).toBeGreaterThan(365)
      expect(p.reliability).toBeLessThan(100)
      expect(p.efficiency).toBe(Math.round(p.compute / p.power))
      if (p.compute) expect(p.compatibility.length).toBeGreaterThan(0)
    }
    expect(purchase(s, 'phase-4', 1)).toBeTruthy()
    s.day = 2500
    expect(availableHardware(s)).toHaveLength(catalog.length)
    expect(unitPrice(s, catalog[0])).toBeLessThan(catalog[0].cost)
  })
  it('rejects invalid orders and prevents salvage loops even at maximum discounts', () => {
    const s = setup()
    s.day = 5000
    for (const q of [NaN, Infinity, 0.1, -3, 100001]) expect(purchase(s, 'finch-1', q)).toBeTruthy()
    expect(s.infra).toBeUndefined()
    for (const p of catalog) {
      const before = s.cash
      expect(purchase(s, p.id, 1)).toBeUndefined()
      expect(s.cash + infraAssets(s)).toBeLessThan(before)
      expect(retire(s, p.id, 1)).toBeUndefined()
      expect(retire(s, p.id, 1)).toBeTruthy()
      expect(s.cash).toBeLessThan(before)
    }
    expect(infraAssets(s)).toBe(0)
  })
  it('respects workload specialization, memory, switching and network limits', () => {
    const s = setup()
    const m = stats(s)
    purchase(s, 'finch-1', 50)
    expect(allowance(resources(s.infra!, m), 'data', 10).limit).toBe('Fiber')
    purchase(s, 'thread-1', 1)
    expect(allowance(resources(s.infra!, m), 'data', 10).limit).toBe('Switch')
    purchase(s, 'relay-1', 1)
    expect(allowance(resources(s.infra!, m), 'data', 10).portion).toBe(1)
    retire(s, 'finch-1', 49)
    expect(allowance(resources(s.infra!, m), 'rendering', 1).portion).toBeLessThan(0.4)
    s.day = 2401
    purchase(s, 'phase-1', 1)
    expect(allowance(resources(s.infra!, m), 'rendering', 1).portion).toBeLessThan(0.4)
    expect(allowance(resources(s.infra!, m), 'medicine', 1).portion).toBe(1)
  })
})
describe('Dispatch', () => {
  it('pays once, bills consumption once and closes the tender', () => {
    const s = setup()
    purchase(s, 'finch-1', 1)
    expect(bid(s, 'data', 0, 90)).toBeUndefined()
    const f = s.infra!
    const j = f.jobs[0]
    const before = s.cash
    run(s)
    expect(f.wins).toBe(1)
    expect(f.jobs).toHaveLength(0)
    expect(f.last!.hours).toHaveLength(24)
    expect(f.last!.hours.filter((h) => h.load > 0)).toHaveLength(briefs.data.hours)
    expect(f.last!.cost).toBeGreaterThan(0)
    expect(f.last!.payments).toBe(j.fee)
    expect(s.cash).toBeCloseTo(before + j.fee - f.last!.cost, 3)
    const settled = s.cash
    dailyInfra(s, stats(s))
    expect(s.cash).toBe(settled)
    expect(bid(s, 'data', 0, 90)).toBeTruthy()
    expect(validInfra(f, s)).toBe(true)
  })
  it('borrows only while queued and respects the main campus limit', () => {
    const s = setup()
    const raw = stats(s).rawCompute
    s.fleet = newFleet(s.day)
    s.fleet.lease = 1e6
    reserve(s, 1e9)
    expect(infraEffects(s).reserved).toBe(0)
    expect(prospectiveGrant(s, stats(s), s.infra!)).toBeCloseTo(raw)
    s.fleet.lease = 0
    bid(s, 'data', 0, 90)
    const m = stats(s)
    expect(m.reservedCompute).toBeLessThanOrEqual(raw)
    expect(m.compute + m.reservedCompute).toBeCloseTo(raw)
    withdraw(s, s.infra!.jobs[0].id)
    expect(stats(s).compute).toBeCloseTo(raw)
  })
  it('rejects expensive bids, prevents replay, and generates distinct customer rotations', () => {
    const s = setup()
    purchase(s, 'finch-1', 1)
    expect(tasks).toHaveLength(12)
    const b = offer(s, 'medicine', 0, 120)
    bid(s, 'medicine', 0, 120)
    expect(s.infra!.history[0].result).toBe('Outbid')
    expect(bid(s, 'medicine', 0, 80)).toBeTruthy()
    s.day = b.expires + 1
    expect(offer(s, 'medicine', 0, 120).customer).not.toBe(b.customer)
    expect(bid(s, 'medicine', 0, 80)).toBeUndefined()
  })
  it('gives pinned jobs a first pass, schedules night jobs and prohibits deferring live services', () => {
    const s = setup()
    purchase(s, 'finch-1', 1)
    bid(s, 'cloud', 0, 90, 2)
    bid(s, 'data', 0, 90, 0, true, true)
    const [live, batch] = s.infra!.jobs
    expect(policy(s, live.id, 0, true, false)).toBeTruthy()
    run(s)
    expect(batch.eligible).toBe(9)
    expect(batch.progress).toBeCloseTo(4.5)
    expect(live.progress).toBeCloseTo(19.5)
    expect(batch.progress + live.progress).toBeCloseTo(24)
    expect(validInfra(s.infra, s)).toBe(true)
  })
  it('penalizes insufficient capacity at the deadline, with no repeat cash debit', () => {
    const s = setup()
    purchase(s, 'finch-1', 1)
    bid(s, 'weather', 0, 80)
    const j = s.infra!.jobs[0]
    run(s)
    expect(s.infra!.last!.payments).toBe(-j.penalty)
    expect(s.infra!.history[0].result).toBe('Late')
    expect(withdraw(s, j.id)).toBeTruthy()
    run(s)
    expect(s.infra!.last!.payments).toBe(0)
  })
  it('previews an overlapping night bid without mutating the queue and reproduces the actual settlement', () => {
    const s = setup()
    purchase(s, 'finch-1', 1)
    bid(s, 'cloud', 0, 90, 2)
    const before = JSON.stringify(s)
    const result = preview(s, stats(s), s.infra!, offer(s, 'data', 0, 90), true, true, {
      power: 1,
      cooling: 1,
      reliability: 1,
    })
    expect(JSON.stringify(s)).toBe(before)
    bid(s, 'data', 0, 90, 1, true, true)
    run(s, 3)
    const settlement = s.infra!.history.find((j) => j.kind === 'data')!
    expect(result.paid).toEqual(settlement.paid)
    expect(result.net).toBeCloseTo(settlement.paid - settlement.cost)
    expect(result.compliance).toBeCloseTo(settlement.compliance)
    expect(result.result).toBe('Late')
  })
  it('settles a green contract using verified hourly clean energy', () => {
    const s = setup()
    const k = tasks.find((k) => offer(s, k, 0, 80).green)!
    expect(k).toBeTruthy()
    purchase(s, 'keel-1', 2)
    purchase(s, 'thread-1', 1)
    purchase(s, 'relay-1', 1)
    bid(s, k, 0, 80)
    const other = structuredClone(s)
    contractPower(other, 'green')
    run(s, briefs[k].days)
    run(other, briefs[k].days)
    expect(s.infra!.history[0].result).toBe('SLA credit')
    expect(other.infra!.history[0].result).toBe('Delivered')
  })
})
describe('Energy, cooling and storage', () => {
  it('locks prices for 30 days, expires, and charges for clean imports', () => {
    const s = setup()
    purchase(s, 'finch-1', 4)
    expect(gridPrice(s, 1, 3)).toBeLessThan(gridPrice(s, 1, 18))
    contractPower(s, 'green')
    expect(contractPower(s, 'fixed')).toBeTruthy()
    expect(gridPrice(s, 1, 3)).toBe(gridPrice(s, 30, 18))
    run(s, 29)
    expect(s.infra!.last!.carbon).toBe(0)
    expect(s.infra!.last!.cost).toBeGreaterThan(0)
    expect(s.infra!.tariff).toBe('green')
    run(s, 1)
    expect(s.infra!.tariff).toBe('spot')
  })
  it('stores purchased electricity, prevents live-service interruptions, and loses charge on disposal', () => {
    const s = setup()
    s.effects.outage = 20
    purchase(s, 'finch-1', 1)
    bid(s, 'cloud', 0, 85)
    const grid = structuredClone(s),
      fuel = structuredClone(s)
    buildPlant(s, 'ups', 1)
    buildPlant(fuel, 'backup', 1)
    run(s)
    run(grid)
    run(fuel)
    expect(grid.infra!.last!.shortage).toBe(8)
    expect(grid.infra!.jobs[0].progress).toBe(16)
    expect(s.infra!.jobs[0].progress).toBe(24)
    expect(s.infra!.charge).toBeGreaterThan(0)
    expect(fuel.infra!.last!.fuel).toBeGreaterThan(0)
    expect(fuel.infra!.jobs[0].progress).toBe(24)
    expect(s.infra!.last!.grid).toBeGreaterThan(s.infra!.last!.energy)
    buildPlant(s, 'ups', -1)
    expect(s.infra!.charge).toBe(0)
  })
  it('reduces heat and throttling with cooling and guardrails for water use', () => {
    const s = setup()
    const f = newInfra()
    expect(cooling(f, 10, 50).cool).toBeGreaterThan(cooling(f, 40, 50).cool)
    purchase(s, 'trellis-1', 1)
    purchase(s, 'cascade-1', 1)
    purchase(s, 'lattice-1', 1)
    purchase(s, 'ribbon-1', 1)
    purchase(s, 'vault-1', 1)
    purchase(s, 'basin-1', 4)
    bid(s, 'training', 2, 90)
    const cooled = structuredClone(s)
    buildPlant(cooled, 'tower', 1)
    run(s)
    run(cooled)
    expect(cooled.infra!.jobs[0].progress).toBeGreaterThan(s.infra!.jobs[0].progress)
    expect(cooled.infra!.last!.maxTemp).toBeLessThan(s.infra!.last!.maxTemp)
    expect(cooled.infra!.last!.water).toBeGreaterThan(0)
    expect(s.infra!.last!.water).toBe(0)
  })
})
describe('Integrity', () => {
  it('round-trips mid-job through the production parser, and rejects corrupted inventories, hours and duplicate tasks', () => {
    const s = upgradeSave(setup())
    purchase(s, 'finch-1', 1)
    bid(s, 'data', 0, 90, 1, true)
    const next = tick(s)
    const restored = parseSave(exportSave({ state: next, speed: 1, audio: false }))
    expect(restored?.state.infra).toEqual(next.infra)
    const f = next.infra!
    expect(f.jobs[0].progress).toBe(9)
    expect(validInfra({ ...f, units: [...f.units, ...f.units] }, next)).toBe(false)
    expect(validInfra({ ...f, jobs: [...f.jobs, ...f.jobs] }, next)).toBe(false)
    expect(validInfra({ ...f, last: { ...f.last, hours: [] } }, next)).toBe(false)
    expect(validInfra({ ...f, charge: Infinity }, next)).toBe(false)
  })
  it('advances a busy annex for thirty 360-day years with bounded records and service life wear', () => {
    const s = setup()
    purchase(s, 'cedar-1', 4)
    purchase(s, 'relay-1', 1)
    purchase(s, 'thread-1', 1)
    buildPlant(s, 'solar', 1)
    buildPlant(s, 'wind', 1)
    buildPlant(s, 'battery', 1)
    togglePeak(s)
    const m = stats(s)
    const f = s.infra!
    for (let day = 0; day < 10800; day++) {
      if (day % 4 === 0) bid(s, 'cloud', 1, 80)
      if (day % 6 === 0) bid(s, 'data', 0, 80)
      if (day % 30 === 0) {
        expect(validInfra(f, s)).toBe(true)
        expect(f.charge).toBeLessThanOrEqual(storeCapacity(f) + 1e-8)
        for (const l of f.units) if (l.health < 65) service(s, l.id)
      }
      s.day++
      dailyInfra(s, m)
    }
    expect(f.wins).toBeGreaterThan(2500)
    expect(f.history).toHaveLength(24)
    expect(f.last!.hours).toHaveLength(24)
    expect(Number.isFinite(s.cash)).toBe(true)
    expect(validInfra(f, s)).toBe(true)
    expect(JSON.stringify(f).length).toBeLessThan(20000)
  }, 15000)
})
