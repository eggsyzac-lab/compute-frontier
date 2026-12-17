import { describe, expect, it } from 'vitest'
import { legacyFounder } from '../expansion'
import { createGame, foundCompany } from '../sim/world'
import { stats } from '../sim/metrics'
import { analyze, build, estateOf, newWorks, starterAt, W, CW } from '../works'
import { pathTo, startCell, walkable, fiberRoute, stepTo } from './route'
import { inspect, requestSteps } from './inspect'
import { FounderWalk } from './walker'

function company() {
  const s = createGame()
  s.cash = 1e7
  s.works = newWorks(s)
  const result = build(s, {
    site: 0,
    room: starterAt,
    indices: [W + 4],
    dir: 0,
    kind: 'rack',
    sku: 'vista-1',
  })
  expect(typeof result).not.toBe('string')
  return s
}

describe('CEO walk', () => {
  it('finds a route from the office to the data center and from its door to each starter machine', () => {
    const s = company()
    const campus = analyze(s, estateOf(s, 0))
    const approach = pathTo(campus.cells, CW, startCell(campus.cells, CW), starterAt)
    expect(approach.length).toBeGreaterThan(1)
    expect(approach.every((i) => walkable(campus.cells[i]))).toBe(true)
    const { cells } = campus.rooms[0]
    let start = startCell(cells, W)
    expect(cells[start].kind).toBe('gate')
    for (const kind of ['power', 'switch', 'liquid', 'rack']) {
      const item = cells.findIndex((c) => c.kind === kind)
      const route = pathTo(cells, W, start, item)
      expect(route.length).toBeGreaterThan(0)
      expect(route.every((i) => walkable(cells[i]))).toBe(true)
      expect(route).not.toContain(item)
      start = route.at(-1)!
      expect([1, W]).toContain(Math.abs(item - start))
    }
  })

  it('follows installed fiber only while the switch works', () => {
    const s = company()
    const { cells } = analyze(s, estateOf(s, 0)).rooms[0]
    const trace = fiberRoute(cells, W, W + 4)
    expect(trace.at(-1)).toBe(W + 4)
    expect(cells[trace[0]].kind).toBe('switch')
    expect(trace.every((i) => cells[i].fiber)).toBe(true)
    cells[trace[0]].disabled = true
    expect(fiberRoute(cells, W, W + 4)).toEqual([])
  })

  it('uses screen-relative directions in all four views and never wraps a row', () => {
    expect([0, 1, 2, 3].map((turn) => stepTo(4, 3, 3, turn, 0))).toEqual([5, 1, 3, 7])
    expect(stepTo(2, 3, 3, 0, 0)).toBe(-1)
    expect(stepTo(6, 3, 3, 0, 2)).toBe(-1)
  })

  it('cancels stale arrivals when redirected and respects an inaccessible destination', () => {
    const tiles = ['gate', 'floor', 'floor', 'floor', 'locked', 'hall'].map((kind) => ({ kind }))
    const actor = new FounderWalk(tiles, 6, 0, '#fff', false)
    const camera = { w: 6, h: 1, turn: 0, cx: 0, cy: 0, scale: 1 }
    const visits: number[] = []
    actor.frame(camera, 0)
    expect(actor.walkTo(3, () => visits.push(3))).toBe(true)
    actor.frame(camera, 0.1)
    expect(actor.walkTo(5, () => visits.push(5))).toBe(false)
    for (let i = 2; i < 15; i++) actor.frame(camera, i * 0.1)
    expect(actor.cell).toBe(1)
    expect(actor.walking).toBe(false)
    expect(visits).toEqual([])
    actor.walkTo(0, () => visits.push(0))
    for (let i = 15; i < 30; i++) actor.frame(camera, i * 0.1)
    expect(visits).toEqual([0])
  })

  it('does not invent racks, users or uptime in a new company without a public model', () => {
    const s = foundCompany({ ...legacyFounder, name: 'Dockside Labs' })
    const snapshot = JSON.stringify(s)
    const r = analyze(s, estateOf(s, 0))
    expect(r.rooms[0].cells.some((t) => t.kind === 'rack')).toBe(false)
    const steps = requestSteps(s, stats(s))
    expect(steps[0][1]).toBe('0 core users')
    expect(steps[3][1]).toBe('No public model')
    expect(steps.at(-1)![1]).toBe('Awaiting launch')
    expect(JSON.stringify(s)).toBe(snapshot)
  })

  it('reads the live rack output and model without mutating the company', () => {
    const s = company()
    const before = JSON.stringify(s)
    const e = estateOf(s, 0),
      report = analyze(s, e)
    const details = inspect(e, report, starterAt, W + 4)!
    expect(details.details).toContainEqual(['Delivered', report.compute + ' CU'])
    expect(details.details).toContainEqual(['Memory', report.memory + ' GB'])
    const m = stats(s)
    const steps = requestSteps(s, m)
    expect(steps.map((t) => t[0])).toEqual(['Customers', 'Network', 'Racks', 'Model', 'Response'])
    expect(steps[3][1]).toContain(m.live.name)
    expect(requestSteps(s, { ...m, demand: 300, tokens: 50 })[4][2]).toContain('250 tokens/s')
    expect(JSON.stringify(s)).toBe(before)
  })
})
