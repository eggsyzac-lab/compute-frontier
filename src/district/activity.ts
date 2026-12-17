import { drawPerson } from '../game/people'
import { bar, buffer, glow, oval, prism, type Ctx } from './brush'
import { locate, visits, type Point } from './plan'
import type { Kit } from './models'
import type { DistrictProps } from './types'

type Actor = 'technician' | 'scientist' | 'security' | 'cart' | 'van' | 'service' | 'lift'
type Route = { ids: number[]; role: Actor; phase: number }
type Movement = Point & { role: Actor; heading: number; frame: number; id: number }

function plan(p: DistrictProps, low: boolean): Route[] {
  const route: Route[] = []
  const { cells, width: w } = p
  const site = (kind: string) => cells.findIndex((c) => c.kind === kind)
  const to = (role: Actor, start: number, target: number, phase: number) => {
    const ids = visits(cells, w, p.campus, start, target)
    if (ids.length) route.push({ ids, role, phase })
  }
  const last = cells.length - 1
  if (p.campus) {
    const start = site('road')
    if (start === -1) return route
    const lastRoad = cells.map((c) => c.kind).lastIndexOf('road')
    to('van', start, lastRoad, 3.1)
    if (!low && lastRoad !== start) to('service', lastRoad, start, 1.5)
    to('security', start, Math.max(0, site('checkpoint')), 2)
  } else {
    const entry = site('gate')
    const issues = cells.findIndex((c) => c.disabled || (c.health ?? 100) < 80)
    const lab = site('lab')
    const rack = site('rack')
    to('cart', entry, issues >= 0 ? issues : rack >= 0 ? rack : 0, 5.3)
    if (!low) {
      to('technician', entry, last % w, 12)
      to('security', entry, last, 3)
      if (lab >= 0) to('scientist', entry, lab, 7)
      if (cells.filter((c) => c.kind === 'rack').length >= 9) to('lift', entry, site('liquid'), 3)
    } else if (lab >= 0) to('scientist', entry, lab, 4)
  }
  return route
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
  prepare(p: DistrictProps, turn: number, low: boolean) {
    this.routes = plan(p, low)
    this.campus = p.campus
    this.turn = turn
    this.width = p.width
    this.low = low
    this.detail = low ? 1 : 1.5
    this.map = p.cells.map((_, i) => locate(i, p.width, p.height, turn))
    this.moves = this.routes.map((r) => ({ x: 0, y: 0, role: r.role, heading: 0, frame: 0, id: 0 }))
  }
  move(t: number) {
    this.pos = 0
    this.count = 0
    for (const route of this.routes) {
      const { ids, role } = route
      const m = this.moves[this.count++]
      const road = role === 'van' || role === 'service'
      const speed = road ? 1.04 : role === 'lift' ? 0.77 : role === 'security' ? 0.4 : 0.59
      const n = ids.length - 1,
        stop = road ? 1.5 : 2.45
      const progress = (t * speed + route.phase) % (2 * (n + stop))
      const back = progress >= n + stop
      const at = Math.min(n, back ? progress - n - stop : progress)
      const u = Math.floor(at),
        v = Math.min(n, u + 1)
      const i = ids[back ? n - u : u],
        j = ids[back ? n - v : v]
      const a = this.map[i],
        b = this.map[j]
      m.x = a.x + (b.x - a.x) * (at - u)
      m.y = a.y + (b.y - a.y) * (at - u)
      m.id = at - u < 0.5 ? i : j
      m.role = role
      m.frame = i === j ? 0 : Math.floor(t * 8) % 8
      const delta = i !== j ? j - i : n > 0 ? i - ids[back ? 1 : n - 1] : 1
      m.heading = (this.turn + (delta === 1 ? 0 : delta === this.width ? 1 : delta === -1 ? 2 : 3)) & 3
      if (road) {
        const lane = m.heading < 2 ? -13 : 13
        m.x += lane
        m.y += lane * (m.heading % 2 ? 0.5 : -0.5)
      } else if (this.campus) {
        m.x += 19
        m.y -= 9
      }
    }
    this.moves.sort((a, b) => a.y - b.y)
  }
  hit(q: Point) {
    const size = this.campus ? 19 : 42
    for (const m of this.moves) {
      if (Math.abs(q.x - m.x) < size * 0.42 && q.y >= m.y - size && q.y < m.y + 4)
        return {
          id: m.id,
          category:
            m.role === 'van' || m.role === 'service' || m.role === 'lift'
              ? ('vehicle' as const)
              : ('crew' as const),
        }
    }
  }
  drawBefore(c: Ctx, art: Kit, y: number) {
    while (this.pos < this.count && this.moves[this.pos].y <= y) {
      const { x, y, role, frame, heading } = this.moves[this.pos++]
      c.save()
      c.translate(x, y)
      if (role === 'van' || role === 'service' || role === 'lift') {
        const row = role === 'van' ? 0 : role === 'service' ? 1 : 2
        const scale = role === 'lift' ? 0.85 : 0.73
        c.scale(scale, scale)
        oval(c, '#04172a54', 1, 2, 29, 11)
        if (!art.draw(c, 'traffic', 0, row * 4 + heading)) {
          prism(c, 0, 0, 48, 19, 16, '#cbdfdf', '#82929b', '#53657a')
          prism(c, 16, 8, 14, 19, 24, '#f1cd75', '#e39b49', '#c67a33')
        }
        if (role !== 'van' && frame % 3 === 0 && !this.low)
          glow(c, '#ffc868ab', 0, role === 'lift' ? -53 : -32, 9)
      } else {
        const variant = role === 'scientist' ? 4 : role === 'cart' ? 1 : role === 'security' ? 0 : 3
        const key = role + '-' + frame
        let img = this.people.get(key)
        const d = this.detail
        if (!img) {
          img = buffer(124 * d, 94 * d)
          const pen = img.getContext('2d')!
          pen.scale(d, d)
          pen.translate(43, 76)
          drawPerson(
            pen,
            role === 'scientist' ? 'research' : role === 'security' ? 'safety' : 'tech',
            variant,
            frame / 8,
            role === 'cart',
          )
          if (role === 'security') {
            bar(pen, '#2a425c', -9, -56, 18, 5)
            bar(pen, '#f3b864', 5, -52, 8, 2)
          }
          this.people.set(key, img)
        }
        const scale = this.campus ? 0.39 : 0.9
        c.scale(heading === 1 || heading === 2 ? -scale : scale, scale)
        c.drawImage(img, -43, -76, 124, 94)
      }
      c.restore()
    }
  }
}
