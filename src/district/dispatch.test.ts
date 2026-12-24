import { describe, expect, it } from 'vitest'
import { channels, circulation } from './dispatch'
import { patrol, staffParking } from './forecourt'
import { locate } from './plan'
import { plan } from './routes'
import type { Cell, DistrictProps } from './types'

describe('Hall diagnostics and shift changes', () => {
  const floor = (): Cell => ({ kind: 'floor', pipe: true, fiber: true })
  const line = (): Cell[] => [{ ...floor(), kind: 'liquid' }, floor(), { ...floor(), kind: 'switch' }]
  it('sends coolant and data from opposite sources through matching connections only', () => {
    for (let turn = 0; turn < 4; turn++) {
      const cells = line()
      const all = channels(cells, 3, 1, turn)
      expect(all).toHaveLength(4)
      const data = all.filter((run) => run.fiber)
      const { x, y } = locate(2, 3, 1, turn)
      expect(data[0]).toMatchObject({ x, y, step: 0 })
      expect(data[1].x + data[1].dx).toBe(-x)
      expect(data[1].y + data[1].dy).toBe(-y)
      cells[1].pipe = false
      expect(channels(cells, 3, 1, turn)).toEqual(data)
      cells[2].disabled = true
      expect(channels(cells, 3, 1, turn)).toEqual([])
    }
  })

  it('cannot route into the opposite wall, a broken source, or a loop', () => {
    const fields = [
      { kind: 'floor' },
      { kind: 'floor' },
      { ...floor(), kind: 'liquid' },
      floor(),
      floor(),
      { kind: 'floor' },
    ]
    expect(channels(fields, 3, 2, 0)).toEqual([])
    fields[4] = { ...floor(), kind: 'switch', health: 0 }
    expect(channels(fields, 3, 2, 0)).toEqual([])
    fields[5] = floor()
    fields[1] = floor()
    expect(channels(fields, 3, 2, 0)).toHaveLength(4)
  })

  it('leaves fiber dark at idle but continues to show a powered chiller', () => {
    const lines = channels(line(), 3, 1, 0)
    const colors: string[] = []
    const c = {
      save() {},
      restore() {},
      beginPath() {},
      moveTo() {},
      lineTo() {},
      stroke: () => colors.push(String(c.strokeStyle)),
    } as unknown as CanvasRenderingContext2D
    circulation(c, lines, 0.1, false)
    expect(colors).toEqual(['#5aeed85c', '#c6fff1'])
    circulation(c, lines, 0.1, true)
    expect(colors).toContain('#ddf5ff')
  })

  it('sends a rover to a walkable bay beside a rack and skips it on low', () => {
    const p = {
      cells: [{ kind: 'gate' }, floor(), { kind: 'rack' }],
      width: 3,
      height: 1,
      campus: false,
    } as DistrictProps
    expect(plan(p, false).find((x) => x.role === 'rover')).toMatchObject({ ids: [0, 1], target: 2 })
    expect(plan(p, true).find((x) => x.role === 'rover')).toBeUndefined()
    p.cells[1] = { kind: 'switch' }
    expect(plan(p, false).find((x) => x.role === 'rover')).toBeUndefined()
  })

  it('keeps an airborne survey over the same parcel when rotating the view', () => {
    for (let t = 0; t < 33; t += 0.9) {
      const first = patrol(8, 7, 0, t)
      expect(first.id).toBeGreaterThanOrEqual(0)
      expect(first.id).toBeLessThan(56)
      for (const turn of [1, 2, 3]) {
        const plane = patrol(8, 7, turn, t)
        expect(plane.id).toBe(first.id)
        expect(plane.body.x).toBe(plane.ground.x)
        expect(plane.body.y).toBeLessThan(plane.ground.y - 150)
      }
    }
  })

  it('keeps temporary parking off forklift routes and built parcels', () => {
    const cells = ['office', 'grass', 'hall', 'road', 'road', 'road', 'grass', 'grass', 'grass'].map(
      (kind) => ({ kind }),
    )
    expect(staffParking(cells, 3)).toEqual({ i: 1, side: 0 })
    cells[1] = { kind: 'hall' }
    expect(staffParking(cells, 3)).toBeUndefined()
  })
})
