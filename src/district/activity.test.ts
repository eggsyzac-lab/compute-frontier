import { describe, expect, it } from 'vitest'
import { Crew } from './activity'
import { adjacent, apron, plan, priority } from './routes'
import { locate } from './plan'
import type { DistrictProps } from './types'

function layout(kinds: string[], width: number, campus: boolean): DistrictProps {
  return {
    cells: kinds.map((kind) => ({ kind })),
    width,
    height: kinds.length / width,
    day: 1,
    campus,
    selected: null,
    preview: null,
    orientation: 0,
    overlay: 'none',
    onPick() {},
  }
}

describe('Campus and equipment room activity', () => {
  it('runs a fork truck only on open plots next to the road and clear of cargo stacks', () => {
    const p = layout([...Array(8).fill('road'), ...Array(8).fill('grass')], 8, true)
    const lane = apron(p.cells, p.width)
    expect(lane).toEqual([10, 11, 12])
    expect(plan(p, false).find((r) => r.role === 'lift')?.ids).toEqual(lane)
    expect(plan(p, true).some((r) => r.role === 'lift')).toBe(false)
    p.cells[11] = { kind: 'hall' }
    expect(apron(p.cells, p.width)).toEqual([14, 15])
    p.cells[14] = { kind: 'warehouse' }
    expect(plan(p, false).some((r) => r.role === 'lift')).toBe(false)
  })

  it('reroutes technicians to a damaged unit while keeping blocked bays inaccessible', () => {
    const p = layout(
      ['gate', 'floor', 'rack', 'corridor', 'floor', 'power', 'rack', 'switch', 'liquid'],
      3,
      false,
    )
    expect(priority(p.cells)).toBe(2)
    p.cells[5].health = 70
    expect(priority(p.cells)).toBe(5)
    expect(plan(p, false).find((r) => r.role === 'cart')?.target).toBe(5)
    p.cells[8].disabled = true
    expect(priority(p.cells)).toBe(8)
    const cart = plan(p, false).find((r) => r.role === 'cart')
    expect(cart?.target).toBeUndefined()
    expect(cart?.ids).toEqual([0, 3, 4])
    expect(adjacent(2, 3, 3)).toBe(false)
  })

  it('redirects a live trolley after a fault without needing a terrain rebuild in all camera views', () => {
    for (let turn = 0; turn < 4; turn++) {
      const p = layout(
        ['gate', 'floor', 'rack', 'floor', 'floor', 'power', 'floor', 'floor', 'liquid'],
        3,
        false,
      )
      const crew = new Crew()
      crew.prepare(p, turn, true)
      crew.move(0)
      p.cells[8].disabled = true
      crew.updateRepairs(p)
      // Start on the gate or first bay. The second-to-last reachable bay
      // remains within reach for the whole service operation.
      let visited = false
      for (let i = 0; i < 90; i++) {
        crew.move(i / 10)
        const goal = locate(7, 3, 3, turn)
        if (crew.hit(goal)?.id === 7) visited = true
      }
      expect(visited).toBe(true)
    }
  })
})
