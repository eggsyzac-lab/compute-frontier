import { describe, it, expect } from 'vitest'
import { createGame } from '../sim/world'
import { stats } from '../sim/metrics'
import { createSilicon } from '../silicon'
import {
  addWorks,
  dailyFleet,
  fleetEffects,
  install,
  inventory,
  leaseRate,
  manualLease,
  openSite,
  retire,
  routeSite,
  setPolicy,
  shutdown,
  siteStats,
  upgradeSite,
  validFleet,
} from '.'

function largeLab() {
  const s = createGame()
  s.cash = 1e12
  s.users = { free: 15e6, pro: 2.8e6, ultra: 0.2e6 }
  return s
}
describe('Global fleet', () => {
  it('keeps regional centers intact, discounts local campuses and routes independent sites', () => {
    const s = largeLab()
    s.business.centers = ['ng']
    const cash = s.cash
    expect(openSite(s, 'ng', 0, 'Lagos 1', 'inference')).toBeUndefined()
    expect(s.cash).toEqual(cash - 4.5e6)
    expect(fleetEffects(s)).toMatchObject({ sites: 1, racks: 1, inference: 480, training: 0, memory: 1440 })
    expect(fleetEffects(s).mw).toBeCloseTo(0.372)
    expect(openSite(s, 'ng', 0, 'Lagos 2', 'training')).toBeUndefined()
    expect(fleetEffects(s)).toMatchObject({ sites: 2, racks: 2, inference: 480, training: 480 })
    expect(routeSite(s, 1, 'auto')).toBeUndefined()
    expect(routeSite(s, 2, 'cloud')).toBeUndefined()
    expect(fleetEffects(s)).toMatchObject({ compute: 480, inference: 0, leased: 480, memory: 1440 })
    expect(fleetEffects(s).income).toBeGreaterThan(0)
    expect(upgradeSite(s, 1)).toBeUndefined()
    expect(shutdown(s, 1)).toMatch(/retire/i)
    expect(retire(s, 1, 'b200', 1)).toBeUndefined()
    expect(shutdown(s, 1)).toBeUndefined()
    expect(s.business.centers).toEqual(['ng'])
    expect(validFleet(s.fleet)).toBe(true)
  })
  it('serves 18 million users and stores 20k racks as two entries, with no campus cap', () => {
    const s = largeLab()
    expect(stats(s).uptime).toBeLessThan(100)
    expect(openSite(s, 'ng', 4, 'City', 'inference')).toBeUndefined()
    expect(install(s, 1, 'feynman', 19999)).toBeUndefined()
    expect(s.fleet?.sites[0].lots.length).toEqual(2)
    expect(fleetEffects(s).racks).toEqual(20000)
    expect(stats(s).uptime).toEqual(100)
    const snapshot = JSON.stringify(s.fleet)
    expect(snapshot.length).toBeLessThan(1000)
    expect(validFleet(JSON.parse(snapshot))).toBe(true)
    const before = s.cash
    expect(install(s, 1, 'ultra', 1)).toMatch(/bays/)
    expect(s.cash).toEqual(before)
    for (let i = 1; i < 65; i++) expect(openSite(s, 'ng', 0)).toBeUndefined()
    expect(fleetEffects(s).sites).toEqual(65)
    expect(validFleet(s.fleet)).toBe(true)
    s.fleet!.sites[0].lots[0].count++
    expect(validFleet(s.fleet)).toBe(false)
  })
  it('models outages, staffing, recovery and supply from a local wind farm', () => {
    const s = largeLab()
    openSite(s, 'ng', 0, 'West', 'inference')
    install(s, 1, 'feynman', 30, false)
    const site = s.fleet!.sites[0]
    s.effects.outage = 2
    dailyFleet(s, stats(s))
    expect(site.health).toBeLessThan(100)
    expect(siteStats(s, site).delivered).toBeLessThan(0.5)
    addWorks(s, 1, 'crews', 1)
    addWorks(s, 1, 'cooling', 1)
    addWorks(s, 1, 'wind', 1)
    for (let i = 0; i < 4; i++) dailyFleet(s, stats(s))
    expect(site.health).toEqual(100)
    expect(siteStats(s, site).delivered).toEqual(1)
    expect(siteStats(s, site).electric).toEqual(0)
  })
  it('caps rental costs, respects construction reserves and unwinds burst after demand falls', () => {
    const s = largeLab()
    s.business.centers = []
    const m = { ...stats(s), inferenceCompute: 100, tokens: 1000, demand: 2000 }
    expect(manualLease(s, 500)).toBeUndefined()
    expect(fleetEffects(s).expenses).toEqual(leaseRate * 500)
    expect(manualLease(s, 0)).toBeUndefined()
    setPolicy(s, 23000, 5e6, s.cash - 1e6)
    dailyFleet(s, m)
    expect(s.fleet!.burst).toEqual(100)
    expect(s.fleet!.sites.length).toEqual(0)
    setPolicy(s, 23000, 5e6, 0)
    dailyFleet(s, { ...m, inferenceCompute: 200, demand: 20 })
    expect(s.fleet!.burst).toEqual(0)
    expect(s.fleet!.sites.length).toEqual(0)
    dailyFleet(s, m)
    dailyFleet(s, m)
    expect(s.fleet!.spent).toEqual(5e6)
    expect(fleetEffects(s).racks).toEqual(1)
    s.day += 30
    dailyFleet(s, m)
    expect(fleetEffects(s).racks).toEqual(2)
    expect(validFleet(s.fleet)).toBe(true)
  })
  it('installs made-to-order chips exactly once and never oversells stock', () => {
    const s = largeLab()
    s.silicon = createSilicon()
    s.silicon.designs.push({
      name: 'Nova',
      node: 0,
      mode: 1,
      cores: 100,
      memory: 1024,
      made: 2,
      stock: 2,
      sold: 0,
    })
    openSite(s, 'ng', 0, 'Lagos', 'training')
    const chip = inventory(s).get('silicon-1')!
    expect(install(s, 1, chip.id, 3)).toEqual(expect.any(String))
    expect(s.silicon.designs[0].stock).toEqual(2)
    expect(install(s, 1, chip.id, 2)).toBeUndefined()
    expect(s.silicon.designs[0].stock).toEqual(0)
    expect(fleetEffects(s).training).toEqual(480 + 2 * chip.compute)
    expect(validFleet(s.fleet)).toBe(true)
  })
})
