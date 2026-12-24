import { bar, glow, oval, polygon, prism, segment, type Ctx } from './brush'
import { locate, project, type Point } from './plan'
import type { Cell } from './types'

// Project once when a utility or its source changes. A disconnected line must
// never light up just because the plant on the other side of the room is live.
export type Run = Point & { dx: number; dy: number; step: number; fiber: boolean }
export function channels(cells: Cell[], width: number, height: number, turn: number) {
  const segments: Run[] = []
  for (const link of ['pipe', 'fiber'] as const) {
    const fiber = link === 'fiber'
    const source = fiber ? 'switch' : 'liquid'
    const delta = project(fiber ? 0 : 0.093, fiber ? 0 : 0.093, turn)
    const queue: number[] = []
    const depth = new Int16Array(cells.length).fill(-1)
    for (let i = 0; i < cells.length; i++) {
      const a = cells[i]
      if (a.kind === source && a[link] && !a.disabled && (a.health ?? 100) > 0) {
        depth[i] = 0
        queue.push(i)
      }
    }
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k]
      const p = locate(i, width, height, turn)
      for (const j of [i - width, i % width ? i - 1 : -1, (i + 1) % width ? i + 1 : -1, i + width]) {
        if (!cells[j]?.[link] || depth[j] !== -1) continue
        depth[j] = depth[i] + 1
        queue.push(j)
        const q = locate(j, width, height, turn)
        segments.push({
          x: p.x + delta.x,
          y: p.y + delta.y,
          dx: q.x - p.x,
          dy: q.y - p.y,
          step: depth[i],
          fiber,
        })
      }
    }
  }
  return segments
}

export function circulation(c: Ctx, paths: Run[], t: number, activity: boolean) {
  c.save()
  c.lineCap = 'round'
  const coolant = (t * 1.55) % 4
  const signal = (t * 3.3) % 4
  for (const r of paths) {
    if (r.fiber && !activity) continue
    const u = ((r.fiber ? signal : coolant) - (r.step % 4) + 4) % 4
    if (u > 1) continue
    const x = r.x + u * r.dx,
      y = r.y + u * r.dy
    segment(c, r.fiber ? '#74bcff77' : '#5aeed85c', 9, x, y, x - r.dx * 0.22, y - r.dy * 0.22)
    segment(c, r.fiber ? '#ddf5ff' : '#c6fff1', 3.2, x, y, x - r.dx * 0.16, y - r.dy * 0.16)
  }
  c.restore()
}

// Low-slung inspection rover with two driven axles, a rotating range finder,
// and a folding probe. The scan is a visual inspection only, never a free repair.
export function rover(c: Ctx, heading: number, t: number, work: number, spin: number) {
  const odd = heading % 2
  const scaleX = odd ? -1 : 1
  const axis = heading === 1 || heading === 2 ? -1 : 1
  c.save()
  c.scale(axis, 1)
  const sign = heading < 2 ? 1 : -1
  if (work > 0) {
    const far = 31 + work * 12
    const slope = far * sign * 0.5
    polygon(c, '#60fffc36', 3, -26, far + 10, slope - 41, far - 10, slope - 31)
    segment(c, '#a6fefa', 1.3, far + 10, slope - 41, far - 10, slope - 31)
    glow(c, '#5afff77b', far, slope - 36, 16, 0.37)
  }
  oval(c, '#0717299e', 0, 2, 28, 13)
  prism(c, 0, 0, odd ? 19 : 29, odd ? 29 : 19, 10, '#29485d', '#142c3c', '#0a1b29')
  prism(c, 0, -7, odd ? 20 : 30, odd ? 30 : 20, 8, '#ebae59', '#c16c2d', '#8d492c')
  prism(c, 0, -13, 17, 17, 5, '#f5f4e6', '#b6ced4', '#7cabc0')
  for (const axle of [-0.11, 0.11]) {
    const q = project(axle, heading === 0 || heading === 3 ? 0.125 : -0.125, heading)
    const x = axis * q.x,
      y = q.y - 3
    oval(c, '#081722', x, y, 4.5, 5.1)
    oval(c, '#9eaebb', x, y, 2.7, 3.1)
    const dx = Math.cos(spin) * 2,
      dy = Math.sin(spin) * 2.8
    segment(c, '#304456', 1.5, x - dx, y - dy, x + dx, y + dy)
  }
  bar(c, '#14364d', -3, -25 - work * 6, 6, 9 + work * 6)
  const y = -25 - work * 6
  oval(c, '#1c3141', 0, y, 8, 5)
  oval(c, '#f5f5e8', 0, y - 2, 7, 3.5)
  const x = Math.sin(t * 4) * 6 * scaleX
  glow(c, '#4ef9ffc4', x, y + 1, 9)
  oval(c, '#b9faff', x, y + 1, 2.2, 1.5)
  c.restore()
}
