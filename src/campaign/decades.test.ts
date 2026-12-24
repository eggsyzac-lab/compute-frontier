import { upgradeSave, validCampaign } from '.'
import { validWorks } from '../works'
import { validInfra } from '../infra'
import { validEconomy } from '../economy'
import { validDiscovery } from '../discovery'
import { applyAction } from '../sim/commands'
import { test, expect } from 'vitest'
import { setImmediate } from 'node:timers/promises'
import { cpus } from 'node:os'
import { gzipSync } from 'node:zlib'
import { stats, tick, createGame, type GameState } from '../sim'
import { parseSave, exportSave } from '../saves'
import { openSite, install, addWorks, setPolicy } from '../fleet'
import { countries } from '../business'
import { bid, buildPlant, purchase, service } from '../infra'
import { tasks } from '../infra/contracts'
import { respond, launch, revise, estimate, availableLabs } from '../discovery'
import { projects } from '../discovery/catalog'
import { manageTeam } from '../discovery/people'
import { build, setManager, starterAt, W } from '../works'

function must(result: unknown) {
  if (typeof result === 'string') throw new Error(result)
}
function save(s: GameState) {
  return exportSave({ state: s, speed: 5, audio: false })
}

function mature() {
  const s = createGame()
  s.cash = 2e9
  s.users = { free: 16500000, pro: 1380000, ultra: 120000 }
  s.training = null
  s.allocation = 0
  s.research = ['fp8', 'int4', 'speculative']
  for (const [id, card] of ['b300', 'gb300', 'rubin'].entries()) {
    must(openSite(s, countries[id].id, 1, 'Hub ' + (id + 1), 'inference'))
    must(install(s, id + 1, card, 41))
    must(addWorks(s, id + 1, 'wind', 1))
  }
  const v3 = JSON.stringify({ ...JSON.parse(save(s)), version: 4 })
  const migrated = upgradeSave(parseSave(v3)!.state)
  expect(migrated.cash).toBe(s.cash)
  expect(migrated.users).toEqual(s.users)
  expect(migrated.fleet).toEqual(s.fleet)
  expect(migrated.works?.manager.mode).toBe('review')
  return migrated
}

function prepare(s: GameState, standBy: boolean) {
  must(setManager(s, 'auto', 25e6, 100e6))
  for (let site = 0; site < 4; site++) {
    if (standBy) must(build(s, { site, room: null, kind: 'generator', indices: [18], dir: 0 }))
    must(build(s, { site, room: starterAt, kind: 'rack', sku: 'vista-1', indices: [W + 4], dir: 0 }))
    must(build(s, { site, room: starterAt, kind: 'lab', indices: [W + 5], dir: 0 }))
  }
  for (const id of ['finch-1', 'vista-1', 'thread-1', 'relay-1']) must(purchase(s, id, 10))
  for (const k of ['wind', 'battery', 'liquid', 'backup'] as const) must(buildPlant(s, k, 4))
  for (let i = 0; i < 10; i++) must(manageTeam(s, i, 'hire'))
}

// One call to tick per day. Resume the parsed payload after each fiscal month.
async function operate(days: number, standBy: boolean) {
  let s = mature()
  const start = s.day
  prepare(s, standBy)
  const timeline: { day: number; users: number; cash: number }[] = []
  let low = s.cash,
    high = s.cash,
    minSubscribers = 18e6,
    peakSubscribers = 18e6,
    lowIndex = 1,
    highIndex = 1
  let lowInflation = Infinity,
    highInflation = -Infinity,
    missed = 0,
    shortages = 0,
    incidents = 0,
    repairs = 0,
    maintenance = 0,
    reviews = 0
  const begin = performance.now(),
    cpu = process.cpuUsage(),
    heapStart = process.memoryUsage().heapUsed
  let maxHeap = heapStart,
    maxSave = 0,
    maxZip = 0
  const cycles = new Set<number>()
  for (let day = 1; day <= days; day++) {
    if (day % 30 === 1) await setImmediate()
    // After observing year one, authorize elastic inference rentals for the long run.
    if (day === 361) must(setPolicy(s, 25_000_000_000, 0, 100e6))

    const d = s.discovery!,
      f = s.infra!
    if (s.poach) must(applyAction(s, { type: 'counter', offer: 'bonus' }))
    if (day % 10 === 1) {
      for (const h of s.hardware)
        if (h.fault || h.health < 65) must(applyAction(s, { type: 'repair', id: h.id }))
      for (const role of ['safety', 'sales', 'cuda'] as const) {
        const candidate = s.candidates.find((p) => p.role === role)
        if (candidate && !s.staff.some((t) => t.role === role))
          must(applyAction(s, { type: 'hire', id: candidate.id }))
      }
    }
    if (d.crisis) {
      must(respond(s, d.crisis.id, d.crisis.cost < s.cash ? 0 : 2))
      incidents++
    }
    if (d.project?.review === 'setback') must(revise(s, d.project.id, false))
    if (!d.project && d.completed.length < projects.length) {
      const labs = availableLabs(s)
      const next = projects.find((p) => !d.completed.includes(p.id) && !estimate(s, p, 1, labs).blocked)
      if (next && s.cash > next.cost) must(launch(s, next.id, 1))
    }
    if (day % 10 === 1) {
      const job = tasks[Math.floor(day / 10) % tasks.length]
      must(bid(s, job, 0, 90))
      for (const lot of f.units)
        if (lot.health < 60) {
          must(service(s, lot.id))
          repairs++
        }
      for (const [i, t] of d.teams.entries()) if (!t.count) must(manageTeam(s, i, 'hire'))
    }
    const last = s.works!.manager
    s = tick(s)
    const m = stats(s),
      e = s.economy!,
      policy = s.works!.manager
    if (
      s.day !== start + day ||
      ![
        s.cash,
        m.mrr,
        m.net,
        m.users,
        m.tokens,
        m.power,
        m.temp,
        m.fleetPower,
        e.rate,
        e.index,
        e.inflation,
      ].every(Number.isFinite)
    )
      throw Error('Day drift at ' + day)
    if (
      policy.spent > policy.budget ||
      e.loan ||
      m.fleetSites !== 3 ||
      m.users < 0 ||
      m.uptime < 0 ||
      m.uptime > 100 ||
      e.labs.length !== 26
    )
      throw Error('Broken policy at ' + day)
    maintenance += policy.spent - (policy.period === last.period ? last.spent : 0)
    if (s.works!.proposal) reviews++
    if (m.uptime < 99) missed++
    if (e.shortage) shortages++
    cycles.add(e.cycle)
    low = Math.min(low, s.cash)
    high = Math.max(high, s.cash)
    minSubscribers = Math.min(minSubscribers, m.users)
    peakSubscribers = Math.max(peakSubscribers, m.users)
    lowIndex = Math.min(lowIndex, e.index)
    highIndex = Math.max(highIndex, e.index)
    lowInflation = Math.min(lowInflation, e.inflation)
    highInflation = Math.max(highInflation, e.inflation)
    if (day % 30 === 0) {
      const raw = save(s),
        restored = parseSave(raw)
      if (!restored) {
        const validators = {
          campaign: validCampaign(s.campaign!, s),
          infra: validInfra(s.infra, s),
          economy: validEconomy(s.economy, s),
          discovery: validDiscovery(s.discovery, s),
          works: validWorks(s.works, s),
        }
        console.log('Rejected save', s.day, validators)
        throw new Error('Save rejected on day ' + s.day)
      }
      if (JSON.stringify(restored.state) !== JSON.stringify(s)) throw Error('Data change at ' + s.day)
      maxSave = Math.max(maxSave, Buffer.byteLength(raw))
      maxHeap = Math.max(maxHeap, process.memoryUsage().heapUsed)
      s = restored.state
      if (day % 360 === 0) maxZip = Math.max(maxZip, gzipSync(raw).length)
      if (day === 360 || day % 1800 === 0) {
        const row = {
          day,
          burst: s.fleet!.burst,
          cash: s.cash,
          users: m.users,
          mrr: m.mrr,
          net: m.net,
          uptime: m.uptime,
          works: m.fleetRacks,
          projects: s.discovery!.completed.length,
          wins: s.infra!.wins,
          fail: s.infra!.failed,
          sites: e.labs.reduce((n, l) => n + l.sites.length, 0),
          generation: e.labs.map((l) => l.generation),
        }
        timeline.push(row)
        console.log(JSON.stringify(row))
      }
    }
  }
  const time = performance.now() - begin,
    usage = process.cpuUsage(cpu)
  console.log(
    JSON.stringify({
      time,
      usage,
      heapStart,
      maxHeap,
      heapEnd: process.memoryUsage().heapUsed,
      node: process.version,
      cpu: cpus()[0].model,
      maxSave,
      maxZip,
      low,
      high,
      minSubscribers,
      peakSubscribers,
      lowIndex,
      highIndex,
      lowInflation,
      highInflation,
      missed,
      shortages,
      incidents,
      repairs,
      maintenance,
      reviews,
      cycles: [...cycles],
    }),
  )
  expect(s.day).toBe(start + days)
  expect(peakSubscribers).toBeLessThanOrEqual(8_000_000_000)
  return { s, cycles, incidents, maintenance, maxSave, low, timeline, missed }
}
test('runs a transferred 18M-customer company for 30 fiscal years through the production day loop', async () => {
  const { s, cycles, incidents, maintenance, maxSave, low, timeline } = await operate(10800, true)
  const exposed = await operate(360, false)
  expect(timeline[0].users).toBeGreaterThan(exposed.timeline[0].users)
  expect(exposed.missed).toBeGreaterThan(0)
  expect(cycles.size).toBe(4)
  expect(incidents).toBeGreaterThan(100)
  expect(maintenance).toBeGreaterThan(0)
  expect(s.economy!.labs.every((l) => l.generation > 1)).toBe(true)
  expect(s.discovery!.completed.length).toBeGreaterThan(50)
  expect(s.infra!.wins).toBeGreaterThan(100)
  expect(low).toBeGreaterThan(0)
  expect(maxSave).toBeLessThan(1e6)
}, 360000)
