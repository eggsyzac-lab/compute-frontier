import { visits } from './plan'
import type { Cell, DistrictProps } from './types'

export type Actor = 'technician' | 'scientist' | 'security' | 'cart' | 'van' | 'service' | 'lift' | 'rover'
export type Route = {
  ids: number[]
  role: Actor
  phase: number
  // A solid destination is serviced from the nearest reachable bay.
  target?: number
  // In grid space. Keep the same curb through all four camera turns.
  curb?: number
}

export function adjacent(a: number, b: number, width: number) {
  return (
    Math.abs(a - b) === width || (Math.abs(a - b) === 1 && Math.floor(a / width) === Math.floor(b / width))
  )
}

// Prefer failed equipment to routine inspections. A disconnected rack must
// never appear serviced through a wall, even if the closest free bay is nearby.
export function priority(cells: Cell[]) {
  let target = -1
  let best = 0
  for (let i = 0; i < cells.length; i++) {
    const cell = cells[i]
    const score = cell.disabled
      ? 5
      : (cell.health ?? 100) < 80
        ? 4
        : cell.kind === 'rack'
          ? 3
          : cell.kind === 'liquid'
            ? 2
            : cell.kind === 'power'
              ? 1
              : 0
    if (score > best) {
      best = score
      target = i
    }
  }
  return target
}

// Find the longest unoccupied strip alongside a road. A build on either
// side of the strip shortens or removes it on the next terrain rebuild.
export function apron(cells: Cell[], w: number) {
  let longest: number[] = []
  for (const step of [1, w]) {
    for (const side of step === 1 ? [-w, w] : [-1, 1]) {
      const free = (i: number) =>
        cells[i]?.kind === 'grass' &&
        i % 4 !== 1 &&
        adjacent(i, i + side, w) &&
        cells[i + side]?.kind === 'road'
      for (let start = 0; start < cells.length; start++) {
        if (!free(start) || (adjacent(start, start - step, w) && free(start - step))) continue
        const strip = [start]
        for (let j = start + step; adjacent(j, j - step, w) && free(j); j += step) strip.push(j)
        if (strip.length > longest.length) longest = strip
      }
    }
  }
  return longest
}

export function plan(p: DistrictProps, low: boolean): Route[] {
  const route: Route[] = []
  const { cells, width: w } = p
  const site = (kind: string) => cells.findIndex((c) => c.kind === kind)
  const to = (role: Actor, start: number, target: number, phase: number, curb?: number) => {
    const ids = visits(cells, w, p.campus, start, target)
    if (!ids.length) return
    const near = ids[ids.length - 1]
    const work = adjacent(near, target, w) ? target : undefined
    if (role === 'rover' && work == null) return
    if (ids.length > 1 || work != null) route.push({ ids, role, phase, target: work, curb })
  }
  const last = cells.length - 1
  if (p.campus) {
    const start = site('road')
    if (start === -1) return route
    const lastRoad = cells.map((c) => c.kind).lastIndexOf('road')
    to('van', start, lastRoad, 2.8)
    to('security', start, lastRoad, 0.6, 0.44)
    if (!low) {
      to('service', lastRoad, start, 0.9)
      const depot = site('warehouse')
      to('cart', start, depot >= 0 ? depot : site('hall'), 1.7, -0.44)
      const strip = apron(cells, w)
      if (strip.length > 1) route.push({ ids: strip, role: 'lift', phase: 0.67 })
    }
  } else {
    const entry = site('gate')
    const target = priority(cells)
    const lab = site('lab')
    to('cart', entry, target >= 0 ? target : 0, 5.3)
    if (!low) {
      to('technician', entry, site('power') === target ? site('switch') : site('power'), 9)
      to('security', entry, last, 2.8)
      // Approach from a walkable cold aisle. Keep the existing trolleys
      // focused on the highest priority fault at the other end of the room.
      const bank = cells.map((c) => c.kind).lastIndexOf('rack')
      if (bank >= 0) to('rover', entry, bank, 1.3)
      if (cells.filter((c) => c.kind === 'rack').length >= 9) to('lift', entry, site('liquid'), 3)
    }
    if (lab >= 0) to('scientist', entry, lab, 4)
  }
  return route
}
