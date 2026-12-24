import { rover } from './dispatch'
import { drawPerson } from '../game/people'
import { bar, buffer, glow, type Ctx } from './brush'
import { drawVehicle } from './logistics'
import { clamp, locate, project, visits, type Point } from './plan'
import { adjacent, plan, priority, type Actor, type Route } from './routes'
import type { Kit } from './models'
import type { DistrictProps } from './types'

type Movement = Point & {
  role: Actor
  heading: number
  frame: number
  id: number
  stopped: boolean
  work: boolean
  lift: number
  spin: number
}

function ease(t: number) {
  const q = clamp(t, 0, 1)
  return q * q * (3 - 2 * q)
}

export class Crew {
  private routes: Route[] = []
  private people = new Map<string, HTMLCanvasElement>()
  private moves: Movement[] = []
  private pos = 0
  private count = 0
  private map: Point[] = []
  private width = 0
  private turn = 0
  private low = false
  private campus = false
  private detail = 1
  private target = -1
  private time = 0
  private night = 0

  prepare(p: DistrictProps, turn: number, low: boolean) {
    this.count = 0
    this.routes = plan(p, low)
    this.campus = p.campus
    this.turn = turn
    this.width = p.width
    this.low = low
    this.target = p.campus ? -1 : priority(p.cells)
    this.detail = low ? 1 : 1.5
    this.map = p.cells.map((_, i) => locate(i, p.width, p.height, turn))
    this.moves = this.routes.map((r) => ({
      x: 0,
      y: 0,
      role: r.role,
      heading: 0,
      frame: 0,
      id: 0,
      stopped: false,
      work: false,
      lift: 0,
      spin: 0,
    }))
  }

  // Health changes do not rebuild the terrain. Redirect the live trolley
  // from its current reachable cell rather than teleporting it to the gate.
  updateRepairs(p: DistrictProps) {
    if (p.campus) return
    const target = priority(p.cells)
    if (target === this.target) return
    this.target = target
    const route = this.routes.find((r) => r.role === 'cart')
    if (!route) return
    const old = this.moves.find((m) => m.role === 'cart')
    const start = this.count > 0 && old ? old.id : route.ids[0]
    const gate = p.cells.findIndex((cell) => cell.kind === 'gate')
    const ids = visits(p.cells, p.width, false, start, target >= 0 ? target : gate)
    if (!ids.length) return
    route.ids = ids
    route.target = target >= 0 && adjacent(ids[ids.length - 1], target, p.width) ? target : undefined
    route.phase = -this.time * 0.59
  }

  private direction(from: number, to: number) {
    const delta = to - from
    return (this.turn + (delta === 1 ? 0 : delta === this.width ? 1 : delta === -1 ? 2 : 3)) & 3
  }

  move(t: number, night = 0) {
    this.time = t
    this.night = night
    this.pos = 0
    this.count = 0
    for (const route of this.routes) {
      const { ids, role } = route
      const m = this.moves[this.count++]
      const road = role === 'van' || role === 'service'
      const speed = road
        ? 1.04
        : role === 'rover'
          ? 0.97
          : role === 'lift'
            ? 0.66
            : role === 'security'
              ? 0.4
              : 0.59
      const n = ids.length - 1
      const stop = road ? 1.55 : role === 'lift' ? 1.82 : 2.45
      const progress = Math.max(0, t * speed + route.phase) % (2 * (n + stop))
      const back = progress >= n + stop
      const travel = back ? progress - n - stop : progress
      const at = Math.min(n, travel)
      const dwell = clamp((travel - n) / stop, 0, 1)
      // A short acceleration and braking ramp in the last quarter bay.
      const fraction = at - Math.floor(at)
      const u = Math.floor(at)
      const step =
        fraction < 0.25 && u === 0
          ? fraction * ease(fraction * 4)
          : u === n - 1 && fraction > 0.75
            ? 1 - (1 - fraction) * ease((1 - fraction) * 4)
            : fraction
      const v = Math.min(n, u + 1)
      const i = ids[back ? n - u : u]
      const j = ids[back ? n - v : v]
      const a = this.map[i],
        b = this.map[j]
      const h = this.direction(i !== j ? i : n ? ids[back ? 1 : n - 1] : i - 1, j)
      m.x = a.x + (b.x - a.x) * step
      m.y = a.y + (b.y - a.y) * step
      m.id = step < 0.5 ? i : j
      m.role = role
      m.stopped = i === j
      m.work =
        m.stopped &&
        (!back || n === 0) &&
        (route.target != null || role === 'security') &&
        role !== 'lift' &&
        !road
      m.lift = m.stopped ? ease(dwell * 3) * ease((1 - dwell) * 3) : 0
      m.heading = h
      m.spin = (u + step) * (role === 'lift' ? 12 : 19)
      m.frame = m.stopped ? (m.work ? Math.floor(t * 5) % 8 : 0) : Math.floor((u + step) * 16) % 8
      if (this.campus && role !== 'lift') {
        // Give adjacent segments a common curb point at bends. Otherwise
        // people and vehicles jump sideways when the road changes axis.
        const lane = road
          ? 0.17 * (1 - 2 * ease((dwell - 0.22) * 1.65))
          : (route.curb ?? 0) * (back && n ? -1 : 1)
        const offset = project(0, lane, h)
        if (!m.stopped && ((u > 0 && step < 0.5) || (v < n && step >= 0.5))) {
          const prev = step < 0.5
          const k = prev ? ids[back ? n - u + 1 : u - 1] : ids[back ? n - v - 1 : v + 1]
          const nextH = prev ? this.direction(k, i) : this.direction(j, k)
          if (nextH !== h) {
            const cross = project(0, lane, nextH)
            const blend = ease(Math.abs(step - 0.5) * 2) * 0.5
            offset.x += (cross.x - offset.x) * blend
            offset.y += (cross.y - offset.y) * blend
          }
        }
        m.x += offset.x
        m.y += offset.y
      }
      if (road) {
        // Keep deliveries on their own side of the centreline. Cross into
        // the return lane only at a terminus and rotate the flashing beacons.
        if (dwell > 0.68) m.heading = (h + 2) & 3
        else if (dwell > 0.32) m.heading = (h + 3) & 3
      } else if (role === 'lift') {
        // Short loading runs reverse out of the bay, forks first on approach.
        if (back) {
          m.heading = (h + 2) & 3
          m.spin = (n - u - step) * 12
        }
      } else if (!this.campus && m.work && route.target !== undefined) {
        const target = this.map[route.target]
        const reach = m.lift * (role === 'cart' || role === 'rover' ? 0.23 : 0.39)
        m.x += (target.x - a.x) * reach
        m.y += (target.y - a.y) * reach
        m.heading = this.direction(i, route.target)
      }
    }
    this.moves.sort((a, b) => a.y - b.y)
  }

  hit(q: Point) {
    for (let i = this.count - 1; i >= 0; i--) {
      const m = this.moves[i]
      const vehicle = m.role === 'rover' || m.role === 'van' || m.role === 'service' || m.role === 'lift'
      const size = this.campus ? 24 : m.role === 'rover' ? 34 : 52
      if (Math.abs(q.x - m.x) < size * (vehicle ? 0.78 : 0.28) && q.y >= m.y - size && q.y < m.y + 4)
        return { id: m.id, category: vehicle ? ('vehicle' as const) : ('crew' as const) }
    }
  }
  drawBefore(c: Ctx, art: Kit, y: number) {
    while (this.pos < this.count && this.moves[this.pos].y <= y) {
      const { x, y, role, frame, heading, stopped, work, spin, lift } = this.moves[this.pos++]
      c.save()
      c.translate(x, y)
      if (role === 'rover') {
        rover(c, heading, this.time, work ? lift : 0, spin)
      } else if (role === 'van' || role === 'service' || role === 'lift') {
        const scale = role === 'lift' ? (this.campus ? 0.65 : 0.85) : 0.73
        c.scale(scale, scale)
        drawVehicle(c, art, role, heading, this.time, spin, stopped, lift, this.low, this.night)
      } else {
        const variant = role === 'scientist' ? 4 : role === 'cart' ? 1 : role === 'security' ? 0 : 3
        const rear = heading >= 2
        const pose = !work ? 'walk' : role === 'cart' || role === 'technician' ? 'repair' : 'survey'
        const key = role + '-' + (rear ? 'r' : 'f') + '-' + pose + '-' + frame
        let img = this.people.get(key)
        const d = this.detail
        if (!img) {
          img = buffer(84 * d, 94 * d)
          const pen = img.getContext('2d')!
          pen.scale(d, d)
          pen.translate(31, 72)
          drawPerson(
            pen,
            role === 'scientist' ? 'research' : role === 'security' ? 'safety' : 'tech',
            variant,
            frame / 8,
            role === 'cart',
            undefined,
            pose,
            rear,
          )
          if (role === 'security') {
            bar(pen, '#2a425c', -9, -56, 18, 5)
            bar(pen, '#f3b864', 5, -52, 8, 2)
          }
          this.people.set(key, img)
        }
        const scale = this.campus ? 0.5 : 1
        c.scale(heading === 1 || heading === 2 ? -scale : scale, scale)
        c.drawImage(img, -31, -72, 84, 94)
        if (work && role === 'cart' && !this.low)
          glow(c, '#6ceffff0', 20, rear ? -30 : -10, 5 + Math.sin(this.time * 7) * 2)
      }
      c.restore()
    }
  }
}
