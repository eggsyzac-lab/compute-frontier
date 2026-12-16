import type { Cell } from './types'

// World units describe the same 30° orthographic camera used to bake the kit.
export const U = 80,
  V = U / 2,
  Z = U * Math.sqrt(1.5)
export type Point = { x: number; y: number }
export type Plot = Point & { id: number; cell: Cell }
export type View = { w: number; h: number; turn: number; scale: number; cx: number; cy: number }
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
export function turnPoint(x: number, y: number, turn: number): Point {
  switch (turn & 3) {
    case 1:
      return { x: -y, y: x }
    case 2:
      return { x: -x, y: -y }
    case 3:
      return { x: y, y: -x }
    default:
      return { x, y }
  }
}
export function project(x: number, y: number, turn = 0, z = 0): Point {
  const q = turnPoint(x, y, turn)
  return { x: U * (q.x - q.y), y: V * (q.x + q.y) - Z * z }
}
export function locate(id: number, w: number, h: number, turn = 0) {
  return project((id % w) - (w - 1) / 2, Math.floor(id / w) - (h - 1) / 2, turn)
}
export function unproject(x: number, y: number, turn: number) {
  return turnPoint((x / U + y / V) / 2, (y / V - x / U) / 2, -turn)
}
export function plotAt(p: Point, view: View) {
  const { w, h, turn, cx, cy, scale } = view
  const q = unproject((p.x - cx) / scale, (p.y - cy) / scale, turn)
  const x = Math.floor(q.x + w / 2),
    y = Math.floor(q.y + h / 2)
  return x >= 0 && x < w && y >= 0 && y < h ? y * w + x : -1
}
export function plots(cells: Cell[], w: number, h: number, turn: number): Plot[] {
  return cells.map((cell, id) => ({ ...locate(id, w, h, turn), cell, id })).sort((a, b) => a.y - b.y)
}
export const buildPaths = new Set(['road', 'cable', 'pipe', 'fiber', 'wire', 'strip', 'corridor'])
export const openKinds = new Set(['grass', 'road', 'locked', 'corridor', 'floor'])
// Always join two sampled touch locations orthogonally, including skipped bays.
export function extendPath(path: number[], next: number, width: number) {
  if (next < 0) return
  if (!path.length) {
    path.push(next)
    return
  }
  const from = path[path.length - 1]
  let x = from % width,
    y = Math.floor(from / width)
  const dx = (next % width) - x,
    dy = Math.floor(next / width) - y
  const ax = Math.abs(dx),
    ay = Math.abs(dy)
  for (let i = 0, j = 0; i < ax || j < ay; ) {
    if (j === ay || (i + 0.5) * ay < (j + 0.5) * ax) {
      x += Math.sign(dx)
      i++
    } else {
      y += Math.sign(dy)
      j++
    }
    const id = y * width + x
    if (path[path.length - 2] === id) path.pop()
    else path.push(id)
  }
}

// Route personnel through reachable aisles only. A convoy also returns home
// along the same route. Disconnected bays cannot acquire a visiting technician.
export function visits(cells: Cell[], w: number, road: boolean, start: number, goal: number) {
  const fits = (i: number) =>
    road ? cells[i].kind === 'road' : ['floor', 'corridor', 'gate'].includes(cells[i].kind)
  if (!cells[start] || !fits(start) || !cells[goal]) return []
  const parent = new Int16Array(cells.length).fill(-1)
  parent[start] = start
  const queue = [start]
  let best = start,
    dist = Infinity
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k],
      x = i % w,
      y = Math.floor(i / w)
    const d = Math.abs((goal % w) - x) + Math.abs(Math.floor(goal / w) - y)
    if (d < dist) {
      best = i
      dist = d
    }
    if (!d) break
    for (const j of [i + w, x + 1 < w ? i + 1 : -1, i - w, x ? i - 1 : -1]) {
      if (parent[j] === -1 && fits(j)) {
        parent[j] = i
        queue.push(j)
      }
    }
  }
  const path = [best]
  while (best !== start) path.push((best = parent[best]))
  return path.reverse()
}
