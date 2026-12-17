import { buffer, oval, polygon } from '../district/brush'
import { locate, project, type Point, type View } from '../district/plan'
import type { Cell, Walker } from '../district/types'
import { drawPerson } from '../game/people'
import { pathTo, startCell, stepTo } from './route'

export class FounderWalk implements Walker {
  private from: number
  private queue: number[] = []
  private progress = 0
  private lastTime = -1
  private facing = 0
  private turn = 0
  private stride = 0
  private cache = new Map<string, HTMLCanvasElement>()
  private point: Point = { x: 0, y: 0 }
  private arrival?: () => void
  private focusUntil = -1
  private width: number
  private height: number
  private tiles: Cell[]
  follow = false
  trace: number[] = []
  constructor(
    cells: Cell[],
    width: number,
    private avatar: number,
    private color: string,
    private campus: boolean,
    door?: number,
  ) {
    this.tiles = cells
    this.width = width
    this.height = cells.length / width
    this.from = startCell(cells, width, door)
  }
  get cell() {
    return this.from
  }
  get walking() {
    return this.queue.length > 0
  }
  adjacent(direction: number) {
    return stepTo(this.queue[0] ?? this.from, this.width, this.height, this.turn, direction)
  }
  walkTo(id: number, arrival: () => void) {
    // A new command may redirect the rest of the path but completes the
    // fractional step first. This prevents a visible snap or corner cut.
    const pending = this.progress > 0 ? this.queue[0] : undefined
    const route = pathTo(this.tiles, this.width, pending ?? this.from, id)
    if (!route.length) {
      this.arrival = undefined
      this.queue = pending === undefined ? [] : [pending]
      return false
    }
    this.queue = pending === undefined ? route.slice(1) : route
    this.arrival = () => {
      const d = id - this.from
      if (d) this.facing = d === 1 ? 0 : d === this.width ? 1 : d === -1 ? 2 : 3
      this.focusUntil = this.lastTime + 0.5
      arrival()
    }
    if (!this.walking) this.arrive()
    return true
  }
  private arrive() {
    this.progress = 0
    const callback = this.arrival
    this.arrival = undefined
    callback?.()
  }
  frame(v: View, t: number) {
    const dt = this.lastTime < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.lastTime))
    this.lastTime = t
    this.turn = v.turn
    if (this.walking) {
      const d = this.queue[0] - this.from
      this.facing = d === 1 ? 0 : d === this.width ? 1 : d === -1 ? 2 : 3
      const step = dt * (this.campus ? 2.1 : 3)
      this.progress += step
      this.stride += step * (this.campus ? 2.2 : 1.5)
      if (this.progress >= 1) {
        this.progress--
        this.from = this.queue.shift()!
        if (!this.walking) this.arrive()
      }
    }
    this.follow = this.walking || t < this.focusUntil
    if (this.from === -1) return this.point
    const a = locate(this.from, v.w, v.h, v.turn)
    const b = this.walking ? locate(this.queue[0], v.w, v.h, v.turn) : a
    // Offset the walking lane toward the pavement, away from delivery trucks.
    const gx = (i: number) => (this.tiles[i].kind === 'road' ? project(0, 0.37, v.turn) : { x: 0, y: 0 })
    const da = gx(this.from),
      db = this.walking ? gx(this.queue[0]) : da
    const lerp = (x: number, y: number) => x + this.progress * (y - x)
    return (this.point = { x: lerp(a.x + da.x, b.x + db.x), y: lerp(a.y + da.y, b.y + db.y) })
  }
  floor(c: CanvasRenderingContext2D, v: View, t: number) {
    if (this.from < 0) return
    this.line(c, v, t, this.queue, false)
  }
  private line(c: CanvasRenderingContext2D, v: View, t: number, ids: number[], fiber: boolean) {
    if (!ids.length) return
    c.save()
    c.beginPath()
    if (!fiber) c.moveTo(this.point.x, this.point.y)
    for (const id of ids) {
      const { x, y } = locate(id, v.w, v.h, v.turn)
      c.lineTo(x, y)
    }
    c.lineJoin = 'round'
    c.lineCap = 'round'
    c.strokeStyle = '#102836ab'
    c.lineWidth = 6 / v.scale
    c.stroke()
    c.setLineDash(fiber ? [13 / v.scale, 8 / v.scale] : [1 / v.scale, 11 / v.scale])
    c.lineDashOffset = -(t * 20) / v.scale
    c.lineWidth = (fiber ? 3 : 4) / v.scale
    c.strokeStyle = fiber ? '#71ebff' : '#ffb669'
    c.stroke()
    c.restore()
  }
  private scale(v: View) {
    return Math.max(this.campus ? 0.76 : 1.08, Math.min(1.45, 0.49 / v.scale))
  }
  draw(c: CanvasRenderingContext2D, v: View, t: number) {
    if (this.from < 0) return
    const turn = (this.facing + v.turn) & 3
    const rear = turn >= 2,
      mirror = turn === 1 || turn === 2
    const frame = Math.floor((this.walking ? this.stride : t * 0.38) * 12) % 12
    const key = Number(this.walking) * 24 + Number(rear) * 12 + frame + ''
    let sprite = this.cache.get(key)
    if (!sprite) {
      sprite = buffer(128, 156)
      const pen = sprite.getContext('2d')!
      pen.scale(2, 2)
      pen.translate(28, 64)
      drawPerson(
        pen,
        'sales',
        this.avatar,
        frame / 12,
        false,
        this.color,
        this.walking ? 'walk' : 'survey',
        rear,
      )
      this.cache.set(key, sprite)
    }
    const k = this.scale(v)
    c.save()
    c.translate(this.point.x, this.point.y)
    c.scale(mirror ? -k : k, k)
    oval(c, '#15242ba9', 0, 0, 23, 11)
    c.lineWidth = 2.6
    c.strokeStyle = '#ffba6f'
    c.stroke()
    c.drawImage(sprite, -28, -64, 64, 78)
    c.restore()
  }
  marker(c: CanvasRenderingContext2D, v: View, t: number) {
    if (this.from < 0) return
    // Trace the buried fiber above the rack sprites so connections remain
    // visible even when several machines stand in front of the cable.
    if (this.trace.length) {
      c.save()
      c.translate(v.cx, v.cy)
      c.scale(v.scale, v.scale)
      this.line(c, v, t, this.trace, true)
      for (const id of [this.trace[0], this.trace[this.trace.length - 1]]) {
        const p = locate(id, v.w, v.h, v.turn)
        oval(c, '#122b39', p.x, p.y, 5 / v.scale, 5 / v.scale)
        oval(c, '#75f1fb', p.x, p.y, 3 / v.scale, 3 / v.scale)
      }
      c.restore()
    }
    const x = v.cx + v.scale * this.point.x
    const y = v.cy + v.scale * (this.point.y - 59 * this.scale(v)) - 8 + Math.sin(4 * t)
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(-17, -15, 34, 15)
    c.fillStyle = '#ffb766'
    c.fill()
    polygon(c, '#ffb766', -5, 0, 5, 0, 0, 5)
    c.fillStyle = '#112331'
    c.font = 'bold 11px Inter,sans-serif'
    c.textAlign = 'center'
    c.fillText('CEO', 0, -3.5)
    c.restore()
  }
}
