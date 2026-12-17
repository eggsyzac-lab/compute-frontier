import type { Cell } from '../district/types'
import { neighbors } from '../works/geometry'

export function walkable(cell: Cell) {
  return ['grass', 'road', 'gate', 'floor', 'corridor'].includes(cell.kind)
}

// Stop at a reachable side of an object. Never tunnel through equipment,
// cut corners at a power panel or cross a parcel that hasn't been bought.
function search(
  cells: Cell[],
  width: number,
  start: number,
  end: (i: number) => boolean,
  pass: (i: number) => boolean,
) {
  if (!cells[start] || !pass(start)) return []
  const parent = new Int16Array(cells.length).fill(-1)
  parent[start] = start
  const queue = [start]
  for (let n = 0; n < queue.length; n++) {
    const current = queue[n]
    if (end(current)) {
      const path = [current]
      while (path[0] !== start) path.unshift(parent[path[0]])
      return path
    }
    for (const next of neighbors(current, width, cells.length / width)) {
      if (parent[next] === -1 && pass(next)) {
        parent[next] = current
        queue.push(next)
      }
    }
  }
  return []
}

export function pathTo(cells: Cell[], width: number, start: number, destination: number) {
  const target = cells[destination]
  if (!target || target.kind === 'locked') return []
  const ends = walkable(target) ? [destination] : neighbors(destination, width, cells.length / width)
  return search(
    cells,
    width,
    start,
    (i) => ends.includes(i),
    (i) => walkable(cells[i]),
  )
}

// The tour follows the same four-neighbour fiber topology as the simulation.
export function fiberRoute(cells: Cell[], width: number, rack: number) {
  if (cells[rack]?.kind !== 'rack') return []
  return search(
    cells,
    width,
    rack,
    (i) => cells[i].kind === 'switch' && !cells[i].disabled,
    (i) => !!cells[i].fiber,
  ).reverse()
}

export function startCell(cells: Cell[], width: number, door?: number) {
  const gate = cells.findIndex((c) => c.kind === 'gate')
  if (gate >= 0) return gate
  const base = door ?? cells.findIndex((c) => c.kind === 'office')
  const order = neighbors(base, width, cells.length / width)
  return (
    order.find((i) => cells[i].kind === 'road') ??
    order.find((i) => walkable(cells[i])) ??
    cells.findIndex(walkable)
  )
}

export const address = (i: number, w: number) => String.fromCharCode(65 + (i % w)) + (Math.floor(i / w) + 1)

export function stepTo(i: number, width: number, height: number, turn: number, direction: number) {
  const j = i + [1, width, -1, -width][(direction - turn) & 3]
  return neighbors(i, width, height).includes(j) ? j : -1
}
