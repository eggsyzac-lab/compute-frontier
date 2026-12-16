import { describe, it, expect } from 'vitest'
import { extendPath, locate, plotAt, plots, project, unproject, visits } from './plan'
import { geometry, hitModel, metric, light } from './models'
import { region } from './regions'

describe('Four construction camera views', () => {
  for (const [w, h] of [
    [12, 10],
    [8, 7],
  ]) {
    it('maps all ' + w + '×' + h + ' visible tile centers through finger coordinates', () => {
      for (let turn = 0; turn < 4; turn++) {
        const view = { w, h, scale: turn * 0.35 + 0.38, turn, cx: 379, cy: 161 }
        for (let i = 0; i < w * h; i++) {
          const { x, y } = locate(i, w, h, turn)
          const p = { x: view.cx + x * view.scale, y: view.cy + y * view.scale }
          expect(plotAt(p, view)).toBe(i)
        }
        const q = project(-w / 2 - 0.05, 0, turn)
        expect(plotAt({ x: q.x * view.scale + view.cx, y: q.y * view.scale + view.cy }, view)).toBe(-1)
      }
    })
  }
  it('keeps the same point centered after rotation', () => {
    for (let turn = 0; turn < 4; turn++) {
      const q = project(0.71, -3.13, turn)
      const inv = unproject(q.x, q.y, turn)
      expect(inv.x).toBeCloseTo(0.71)
      expect(inv.y).toBeCloseTo(-3.13)
    }
  })
  it('selects equipment when tapping a roof above an empty tile', () => {
    const list = plots([{ kind: 'floor' }, { kind: 'floor' }, { kind: 'floor' }, { kind: 'rack' }], 2, 2, 0)
    expect(hitModel({ x: 0, y: -37 }, list)).toBe(3)
    expect(hitModel({ x: 73, y: 0 }, list)).toBe(-1)
  })
})
describe('Mobile path tools', () => {
  it('interpolates skipped pointer samples as connected, non-wrapping tiles', () => {
    for (const [from, to] of [
      [0, 11],
      [0, 100],
      [111, 13],
      [23, 24],
      [58, 75],
      [37, 37],
      [110, 2],
    ]) {
      const q: number[] = []
      extendPath(q, from, 12)
      extendPath(q, to, 12)
      expect(q[0]).toBe(from)
      expect(q[q.length - 1]).toBe(to)
      expect(new Set(q).size).toBe(q.length)
      for (let i = 1; i < q.length; i++) expect([1, 12]).toContain(Math.abs(q[i] - q[i - 1]))
      for (let i = 1; i < q.length; i++)
        expect(Math.abs((q[i] % 12) - (q[i - 1] % 12))).toBeLessThanOrEqual(1)
    }
  })
  it('lets a player backtrack and ignores pointer samples outside the grid', () => {
    const q: number[] = [13]
    extendPath(q, 15, 12)
    extendPath(q, -1, 12)
    extendPath(q, 14, 12)
    expect(q).toEqual([13, 14])
  })
  it('dispatches workers via reachable bays only', () => {
    const cells = ['gate', 'rack', 'lab', 'floor', 'corridor', 'floor'].map((kind) => ({ kind }))
    expect(visits(cells, 3, false, 0, 2)).toEqual([0, 3, 4, 5])
    cells[4].kind = 'switch'
    expect(visits(cells, 3, false, 0, 2)).toEqual([0])
    expect(visits(cells, 3, true, 0, 2)).toEqual([])
    const yard = ['road', 'road', 'grass', 'road'].map((kind) => ({ kind }))
    expect(visits(yard, 4, true, 0, 3)).toEqual([0, 1])
  })
})
describe('Simulation presentation', () => {
  it('distinguishes absent measurements from real zeroes and saturates extreme colors', () => {
    expect(metric({ kind: 'rack' }, 'usage')).toBeUndefined()
    expect(metric({ kind: 'rack', usage: 0 }, 'usage')?.label).toBe('0%')
    expect(metric({ kind: 'rack', temperature: 89 }, 'heat')?.color).toBe('#f8494e')
    expect(metric({ kind: 'air', airflow: 95 }, 'airflow')?.label).toBe('95%')
    expect(Object.keys(geometry)).toHaveLength(19)
  })
  it('prioritizes thermal faults over active and idle LED colors', () => {
    const rack = { kind: 'rack', usage: 90, temperature: 34 }
    expect(light(rack, true)).not.toBe(light(rack, false))
    rack.temperature = 68
    expect(light(rack, false)).toBe(light(rack, true))
    expect(light(rack, true)).toBe('#fc5262')
  })
  it('routes site identities to five distinct regional settings', () => {
    expect(new Set(['se', 'us', 'de', 'ng', 'ae'].map((country) => region({ country }))).size).toBe(5)
    expect(region({ country: 'ca' })).toBe(region({ city: 'Montréal' }))
  })
})
