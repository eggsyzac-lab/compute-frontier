import { afterHours, patrol, aircraft, wetRoad } from './forecourt'
import { channels, circulation, type Run } from './dispatch'
import { customers } from './customers'
import { hitSign, drawSigns, wayfinding, type Sign } from './wayfinding'
import { causeway, shoreline } from './harbor'
import { Crew } from './activity'
import { sound } from '../audio'
import { readGraphics } from '../graphics'
import { renderBudget, pixelRatio } from '../game/renderBudget'
import { bar, buffer, diamond, glow, linear, oval, polygon, segment, type Ctx } from './brush'
import {
  U,
  V,
  buildPaths,
  clamp,
  extendPath,
  locate,
  openKinds,
  plotAt,
  plots,
  project,
  unproject,
  type Plot,
  type Point,
  type View,
} from './plan'
import { animation, geometry, heatmap, height, hitModel, Kit, light, metric, tag, tileFocus } from './models'
import { crane, horizon } from './scenery'
import { machineRoom } from './machineRoom'
import { terrain } from './terrain'
import type { DistrictProps } from './types'

type Touch = Point & { start: Point }
type DragInfo = { clientX: number; clientY: number; phase: 'move' | 'drop' | 'cancel'; preview?: string }
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const camera = (v: View) => ({ x: v.cx, y: v.cy })

export class Stage {
  private g = readGraphics()
  private budget = renderBudget(this.g)
  private low = this.budget.quality === 'low'
  private art = new Kit(this.low, () => {
    this.dirty = true
  })
  private scene?: ReturnType<typeof terrain>
  private area: Plot[] = []
  private camera: View
  private sky = buffer(1, 1)
  private dusk?: HTMLCanvasElement
  private width = 1
  private height = 1
  private density = 1
  private base = 1
  private inspector = true
  private target?: View
  private dirty = true
  private groundKey = ''
  private flowKey = ''
  private flow: Run[] = []
  private horizonKey = ''
  private touches = new Map<number, Touch>()
  private path: number[] = []
  private ghost = -1
  private moving = false
  private suppress = false
  private signs: Sign[] = []
  private signView?: View
  private hoverId = -1
  private crew = new Crew()
  private c: Ctx
  private resize: ResizeObserver
  private raf = 0
  private last = -1
  private t = 0
  private destroyed = false
  private transition?: { sheet: HTMLCanvasElement; at: number; dir: number }
  private build?: { at: number; id: number }
  private frames = 0
  private windowStart = -1
  fps = 0
  daylight = false

  constructor(
    private canvas: HTMLCanvasElement,
    private props: DistrictProps,
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!
    const saved = props.camera?.current
    this.camera = { w: props.width, h: props.height, turn: saved?.turn ?? 0, scale: 1, cx: 0, cy: 0 }
    this.resize = new ResizeObserver(this.measure)
    this.measure()
    if (saved) {
      this.daylight = saved.daylight
      this.t = saved.time
      this.camera = this.bound({
        ...this.camera,
        scale: this.base * saved.scale,
        cx: this.width / 2 + this.base * saved.dx,
        cy: this.height / 2 + this.base * saved.dy,
      })
    }
    this.refresh(props)
    this.resize.observe(this.canvas)
    canvas.addEventListener('pointerdown', this.down)
    canvas.addEventListener('pointerleave', this.leave)
    canvas.addEventListener('pointermove', this.move)
    canvas.addEventListener('pointerup', this.up)
    canvas.addEventListener('pointercancel', this.cancel)
    canvas.addEventListener('lostpointercapture', this.cancel)
    canvas.addEventListener('wheel', this.wheel, { passive: false })
    window.addEventListener('district-drag', this.drag as EventListener)
    this.raf = requestAnimationFrame(this.frame)
  }
  destroy() {
    // Keep only six scalars while this site is offscreen. Textures and
    // animation loops can be released even when returning to the same view.
    if (this.props.camera) {
      const v = this.target ?? this.camera
      this.props.camera.current = {
        turn: v.turn,
        scale: v.scale / this.base,
        dx: (v.cx - this.width / 2) / this.base,
        dy: (v.cy - this.height / 2) / this.base,
        time: this.t,
        daylight: this.daylight,
      }
    }
    this.destroyed = true
    this.resize.disconnect()
    cancelAnimationFrame(this.raf)
    const canvas = this.canvas
    canvas.removeEventListener('pointerdown', this.down)
    canvas.removeEventListener('pointerleave', this.leave)
    canvas.removeEventListener('pointermove', this.move)
    canvas.removeEventListener('pointerup', this.up)
    canvas.removeEventListener('pointercancel', this.cancel)
    canvas.removeEventListener('lostpointercapture', this.cancel)
    canvas.removeEventListener('wheel', this.wheel)
    window.removeEventListener('district-drag', this.drag as EventListener)
    this.art.release()
    this.sky.width = 1
    if (this.dusk) this.dusk.width = 1
    if (this.scene) this.scene.canvas.width = 1
    this.c.canvas.width = 1
  }
  refresh(p: DistrictProps) {
    const old = this.props
    this.signView = undefined
    if (old.preview !== p.preview) {
      this.path = []
      this.ghost = -1
    }
    this.props = p
    this.inspector = !p.preview
    if (this.camera.w !== p.width || this.camera.h !== p.height) {
      this.camera.w = p.width
      this.camera.h = p.height
      this.measure()
    }
    if (['clear', 'rain', 'storm', 'fog'].includes(p.weather || ''))
      sound.weather(p.weather as 'clear' | 'rain' | 'storm' | 'fog')
    const turn = this.camera.turn
    const key = [p.width, p.height, turn, p.country, p.city, p.style, p.level, p.campus, p.overview].join(':')
    const terrainKey =
      key +
      p.cells
        .map((a) => a.kind + Number(!!a.fiber) + Number(!!a.pipe) + Number(!!a.cable) + Number(!!a.reserved))
        .join(',')
    const skylineKey = key + ':' + (p.clients ?? 0)
    if (this.horizonKey !== skylineKey) {
      this.horizonKey = skylineKey
      if (this.dusk) this.dusk.width = 1
      this.dusk = undefined
      horizon(this.sky.getContext('2d')!, p, turn)
    }
    if (terrainKey !== this.groundKey) {
      this.area = plots(p.cells, p.width, p.height, turn)
      this.crew.prepare(p, turn, this.low)
      this.groundKey = terrainKey
      const r = this.low ? 0.56 : Math.min(1.32, this.budget.ratio * 0.68)
      if (this.scene) this.scene.canvas.width = 1
      this.scene = terrain(p, turn, this.area, r, !this.g.noShadows)
      const changed = p.cells.findIndex(
        (c, id) => old.cells[id] && c.kind !== old.cells[id].kind && !openKinds.has(c.kind),
      )
      if (changed >= 0) this.build = { at: this.t, id: changed }
    } else {
      for (const tile of this.area) tile.cell = p.cells[tile.id]
    }
    if (!p.campus && !this.low && !this.g.noParticles) {
      const next = terrainKey + p.cells.map((a) => (a.disabled || a.health === 0 ? '0' : '1')).join('')
      if (this.flowKey !== next) {
        this.flowKey = next
        this.flow = channels(p.cells, p.width, p.height, turn)
      }
    }
    this.crew.updateRepairs(p)
    this.dirty = true
  }
  private measure = () => {
    const a = this.canvas.getBoundingClientRect()
    const w = Math.max(1, a.width),
      h = Math.max(1, a.height)
    const d = pixelRatio(this.budget, w, h, devicePixelRatio)
    const before = { width: this.width, height: this.height }
    this.width = w
    this.height = h
    this.density = d
    this.canvas.width = Math.round(w * d)
    this.canvas.height = Math.round(h * d)
    this.sky.width = this.canvas.width
    this.sky.height = this.canvas.height
    this.horizonKey = ''
    const q = this.props.width + this.props.height
    const padding = this.props.campus ? 128 : 294
    const margin = Math.min(18, w * 0.024)
    const scale = Math.min((w - margin * 2) / (q * U + 62), (h - margin) / (q * V + padding))
    const factor = this.base > 0 ? this.camera.scale / this.base : 1
    const ox = (this.camera.cx - before.width / 2) / this.base
    const oy = (this.camera.cy - before.height / 2) / this.base
    this.base = Math.max(0.001, scale) * (this.props.overview && this.props.campus ? 1.15 : 1)
    this.target = undefined
    this.camera =
      factor > 1.03
        ? this.bound({
            ...this.camera,
            scale: this.base * factor,
            cx: w / 2 + ox * this.base,
            cy: h / 2 + oy * this.base,
          })
        : this.home()
    this.transition = undefined
    this.refresh(this.props)
  }
  private home(): View {
    return {
      ...this.camera,
      scale: this.base,
      cx: this.width / 2,
      cy: this.height / 2 + (this.props.campus ? 27 : 9) * this.base,
    }
  }
  fit() {
    this.target = this.home()
    this.dirty = true
  }
  rotate(dir: number) {
    if (this.touches.size) return
    const v = this.camera
    const turn = (v.turn + dir) & 3
    const q = unproject((this.width / 2 - v.cx) / v.scale, (this.height / 2 - v.cy) / v.scale, v.turn)
    const b = project(q.x, q.y, turn)
    if (!this.low && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const sheet = buffer(this.canvas.width, this.canvas.height)
      sheet.getContext('2d')!.drawImage(this.canvas, 0, 0)
      this.transition = { sheet, at: this.t, dir }
    }
    this.target = undefined
    this.camera =
      v.scale > this.base * 1.05
        ? this.bound({ ...v, turn, cx: this.width / 2 - b.x * v.scale, cy: this.height / 2 - b.y * v.scale })
        : { ...this.home(), turn }
    this.refresh(this.props)
  }
  zoom(factor: number) {
    const anchor = this.props.selected
    const v = this.target || this.camera
    let point = { x: this.width / 2, y: this.height / 2 }
    if (anchor !== null && factor > 1) {
      const a = locate(anchor, v.w, v.h, v.turn)
      const target = this.bound({ ...v, scale: clamp(v.scale * factor, this.base * 0.81, this.base * 5) })
      target.cx = point.x - a.x * target.scale
      target.cy = point.y - a.y * target.scale
      this.target = this.bound(target)
    } else this.target = this.zoomAt(v, factor, point, point)
    this.dirty = true
  }
  private zoomAt(v: View, factor: number, from: Point, to: Point) {
    const scale = clamp(v.scale * factor, this.base * 0.81, this.base * 5)
    return this.bound({
      ...v,
      scale,
      cx: to.x - ((from.x - v.cx) * scale) / v.scale,
      cy: to.y - ((from.y - v.cy) * scale) / v.scale,
    })
  }
  private bound(v: View): View {
    const W = (v.w + v.h) * U * v.scale * 0.5,
      H = (v.w + v.h) * V * v.scale * 0.5
    const cx = clamp(v.cx, this.width * 0.34 - W, this.width * 0.66 + W)
    const cy = clamp(v.cy, this.height * 0.34 - H, this.height * 0.66 + H)
    return { ...v, cx, cy }
  }
  private position(e: { clientX: number; clientY: number }) {
    const box = this.canvas.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }
  private wheel = (e: WheelEvent) => {
    e.preventDefault()
    const p = this.position(e)
    this.target = this.zoomAt(
      this.target || this.camera,
      Math.exp(-clamp(e.deltaY * 0.0025, -0.6, 0.6)),
      p,
      p,
    )
    this.dirty = true
  }
  private down = (e: PointerEvent) => {
    if (e.button !== 0 || this.touches.size >= 2) return
    this.leave()
    this.canvas.setPointerCapture(e.pointerId)
    const p = this.position(e)
    this.touches.set(e.pointerId, { ...p, start: p })
    this.target = undefined
    this.dirty = true
    if (this.touches.size > 1) {
      this.ghost = -1
      this.path = []
      this.suppress = true
      return
    }
    this.moving = false
    this.suppress = false
    this.path = []
    if (!this.inspector) this.hover(p)
  }
  private hover(p: Point) {
    const id = plotAt(p, this.camera)
    this.ghost = id
    if (id !== -1 && buildPaths.has(this.props.preview || '')) extendPath(this.path, id, this.props.width)
    this.dirty = true
  }
  private leave = () => {
    this.hoverId = -1
    this.canvas.style.cursor = ''
  }
  private pointAt(p: Point) {
    const v = this.camera
    const q = { x: (p.x - v.cx) / v.scale, y: (p.y - v.cy) / v.scale }
    const label = hitSign(this.signs, p.x, p.y)
    if (label !== undefined) return label
    const hit = hitModel(q, this.area)
    return hit >= 0 ? hit : plotAt(p, v)
  }
  private move = (e: PointerEvent) => {
    const last = this.touches.get(e.pointerId)
    if (!last) {
      if (this.props.overview && e.pointerType === 'mouse') {
        this.hoverId = this.pointAt(this.position(e))
        this.canvas.style.cursor = this.hoverId >= 0 ? 'pointer' : 'grab'
      }
      return
    }
    const p = this.position(e)
    if (distance(p, last.start) > 6) this.moving = true
    this.touches.set(e.pointerId, { ...p, start: last.start })
    if (this.touches.size === 2) {
      const other = [...this.touches].find(([id]) => id !== e.pointerId)![1]
      const f = distance(p, other) / Math.max(8, distance(last, other))
      this.camera = this.zoomAt(this.camera, f, middle(last, other), middle(p, other))
    } else if (this.inspector || this.suppress) {
      if (this.moving)
        this.camera = this.bound({
          ...this.camera,
          cx: this.camera.cx + p.x - last.x,
          cy: this.camera.cy + p.y - last.y,
        })
    } else this.hover(p)
    this.dirty = true
  }
  private cancel = (e: PointerEvent) => {
    if (!this.touches.delete(e.pointerId)) return
    this.ghost = -1
    this.path = []
    this.suppress = true
    this.dirty = true
  }
  private up = (e: PointerEvent) => {
    if (!this.touches.delete(e.pointerId) || this.touches.size) return
    const p = this.position(e)
    if (!this.suppress && !(this.inspector && this.moving)) this.pick(p)
    this.ghost = -1
    this.path = []
    this.dirty = true
  }
  private drag = (e: CustomEvent<DragInfo>) => {
    const { phase } = e.detail
    const p = this.position(e.detail)
    if (phase === 'cancel' || p.x < 0 || p.x > this.width || p.y < 0 || p.y > this.height) {
      this.ghost = -1
      this.path = []
    } else if (phase === 'drop') {
      this.path = []
      this.pick(p)
      this.ghost = -1
    } else this.hover(p)
    this.dirty = true
  }
  private pick(p: Point) {
    const v = this.camera
    let id = -1
    let actor
    if (this.inspector) {
      const q = { x: (p.x - v.cx) / v.scale, y: (p.y - v.cy) / v.scale }
      if (!this.props.walker && (!this.props.overlay || this.props.overlay === 'none'))
        actor = this.crew.hit(q)
      id = hitSign(this.signs, p.x, p.y) ?? actor?.id ?? hitModel(q, this.area)
    }
    if (id === -1) id = plotAt(p, v)
    const trace = buildPaths.has(this.props.preview || '')
    if (id === -1 && trace && this.path.length) id = this.path[this.path.length - 1]
    if (id === -1) return
    const k = this.props.cells[id].kind
    const pan = clamp((2 * p.x) / this.width - 1, -1, 1)
    sound.focus(
      !this.inspector
        ? 'tool'
        : actor
          ? actor.category
          : k === 'road'
            ? 'vehicle'
            : k === 'rack'
              ? 'rack'
              : k === 'gate' || k === 'checkpoint'
                ? 'crew'
                : 'plant',
      pan,
    )
    if (trace && this.props.onPath) {
      extendPath(this.path, id, v.w)
      this.props.onPath(Array.from(new Set(this.path)))
    } else this.props.onPick(id)
  }
  private frame = (now: number) => {
    if (this.destroyed) return
    this.raf = requestAnimationFrame(this.frame)
    if (this.props.suspended) {
      this.windowStart = -1
      this.last = -1
      return
    }
    const delta = this.last < 0 ? 0 : Math.min(90, now - this.last)
    if (!this.dirty && this.last >= 0 && delta + 1 < 1000 / this.budget.fps) return
    this.dirty = false
    this.last = now
    this.t += delta / 1000
    if (this.target) {
      const a = this.camera,
        b = this.target,
        f = 1 - Math.exp(-delta / 54)
      if (distance(camera(a), camera(b)) < 0.24 && Math.abs(a.scale - b.scale) < 0.0008) {
        this.camera = this.target
        this.target = undefined
      } else
        this.camera = {
          ...a,
          scale: a.scale + (b.scale - a.scale) * f,
          cx: a.cx + (b.cx - a.cx) * f,
          cy: a.cy + (b.cy - a.cy) * f,
        }
    }
    const walk = this.props.walker
    const founder = walk?.frame(this.camera, this.t)
    // Follow walking out of frame when zoomed in. Leave pinch/pan, fit and
    // rotation gestures in control of the camera.
    if (
      founder &&
      walk?.follow &&
      !this.touches.size &&
      !this.target &&
      this.camera.scale > this.base * 1.05
    ) {
      const v = this.camera
      const f = 1 - Math.exp(-delta / 105)
      this.camera = this.bound({
        ...v,
        cx: v.cx + f * (this.width * 0.5 - founder.x * v.scale - v.cx),
        cy: v.cy + f * (this.height * 0.58 - founder.y * v.scale - v.cy),
      })
    }
    this.paint(founder)
    if (this.g.monitor) {
      if (this.windowStart < 0) {
        this.frames = 0
        this.windowStart = now
      }
      this.frames++
      if (now - this.windowStart >= 1000) {
        this.fps = Math.round((this.frames * 1000) / (now - this.windowStart))
        this.windowStart = now
        this.frames = 0
      }
    }
  }
  private paint(founder?: Point) {
    const c = this.c,
      p = this.props,
      v = this.camera,
      t = this.t
    const scene = this.scene
    if (!scene) return
    const maker = p.overlay === 'maker'
    const overlay = p.overlay && p.overlay !== 'none' && !maker
    const W = this.width,
      H = this.height,
      D = this.density
    const night = this.daylight ? 0 : clamp((-0.3 - Math.cos(t * 0.082)) / 0.68, 0, 1)
    const x0 = -v.cx / v.scale,
      x1 = (W - v.cx) / v.scale,
      y0 = -v.cy / v.scale,
      y1 = (H - v.cy) / v.scale
    const particles = !this.low && !this.g.noParticles
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.drawImage(this.sky, 0, 0)
    if (night > 0 && p.campus && !this.low) {
      // Never allocate this plate on low/battery mode. Limit it to the
      // top 29% and at most 1600 × 210 px (1.35 MB RGBA).
      if (!this.dusk) {
        const k = Math.min(1, 1600 / this.sky.width, 720 / this.sky.height)
        const h = this.sky.height * k
        this.dusk = buffer(this.sky.width * k, h * 0.29)
        const ctx = this.dusk.getContext('2d')!
        horizon(ctx, p, v.turn, h)
        ctx.globalCompositeOperation = 'destination-in'
        bar(
          ctx,
          linear(ctx, 0, h * 0.235, 0, h * 0.055, '#ffffff', '#ffffff00'),
          0,
          0,
          this.dusk.width,
          this.dusk.height,
        )
      }
      c.globalAlpha = night
      c.drawImage(this.dusk, 0, 0, this.sky.width, this.sky.height * 0.29)
      c.globalAlpha = 1
    }
    if (p.campus && particles && p.weather !== 'storm') shoreline(c, W * D, H * D, t, p, night)
    customers(c, W * D, H * D, H, p, t, particles)
    c.setTransform(v.scale * D, 0, 0, v.scale * D, v.cx * D, v.cy * D)
    c.drawImage(scene.canvas, -scene.W / 2, -scene.H / 2, scene.W, scene.H)
    if (!p.campus && !overlay) {
      machineRoom(c, p, v, t, this.low)
      if (particles && !p.preview) circulation(c, this.flow, t, !!p.active)
    }
    const flight =
      p.overview &&
      p.campus &&
      !overlay &&
      !p.preview &&
      particles &&
      (p.level ?? 0) >= 5 &&
      p.weather === 'clear' &&
      this.budget.art === 2
        ? patrol(p.width, p.height, v.turn, t)
        : undefined
    if (flight && !this.g.noShadows && openKinds.has(p.cells[flight.id]?.kind))
      oval(c, '#09233b55', flight.ground.x + 6, flight.ground.y + 3, 24, 11)
    if (overlay) heatmap(c, this.area, p.overlay, t, !this.low)
    if (p.campus) {
      const n = v.turn & 1 ? p.height : p.width,
        m = v.turn & 1 ? p.width : p.height
      const a = project(n / 2 + 0.05, m / 2 - 0.94)
      if (!this.low) causeway(c, n, m, t, night)
      crane(c, a.x, a.y + 14, t, 0.9)
    }
    const show = this.ghost >= 0 ? this.ghost : p.selected
    const route = this.path.length ? this.path : p.path
    if (route && route.length > 1)
      for (const id of route) {
        const point = locate(id, v.w, v.h, v.turn)
        tileFocus(c, point.x, point.y, !!p.blocked && !this.path.length, true)
      }
    if (p.campus && particles && !overlay && (p.weather === 'rain' || p.weather === 'storm'))
      for (const { cell, id, x, y } of this.area) {
        if (cell.kind !== 'road' || x < x0 - U || x > x1 + U || y < y0 - V || y > y1 + V) continue
        c.save()
        c.translate(x, y)
        wetRoad(c, id, v.turn, t)
        c.restore()
      }
    this.crew.move(t, night)
    p.walker?.floor(c, v, t)
    let drawCEO = !!founder
    for (const item of this.area) {
      const { x, y, id, cell } = item
      if (!overlay) this.crew.drawBefore(c, this.art, y)
      if (drawCEO && founder && founder.y < y) {
        p.walker?.draw(c, v, t)
        drawCEO = false
      }
      if (x < x0 - U || x > x1 + U || y < y0 - 62 || y > y1 + 163) continue
      const active = id === show
      const open = openKinds.has(cell.kind)
      if (!active && id === this.hoverId) diamond(c, '#ffe7ac3e', x, y, 1, '#ffbf78', 3)
      if (active) tileFocus(c, x, y, !!p.blocked && this.ghost < 0)
      if (open) {
        if (cell.kind === 'corridor' && cell.fiber && !overlay) {
          const across =
            (id % v.w > 0 && p.cells[id - 1]?.fiber) || (id % v.w < v.w - 1 && p.cells[id + 1]?.fiber)
          c.save()
          c.translate(x, y)
          this.art.draw(c, 'room', v.turn + (across ? 0 : 1), 11)
          c.restore()
        }
        if (cell.reserved && cell.kind === 'floor') tag(c, '↔', '#ffd895', x, y - 1, 12)
        continue
      }
      c.save()
      c.translate(x, y)
      if (!overlay && !this.low) glow(c, light(cell, p.active) + (night > 0.5 ? '82' : '43'), 0, 5, 78, 0.52)
      if (overlay) c.globalAlpha = 0.53
      if (this.build?.id === id) {
        const elapsed = t - this.build.at
        if (elapsed > 2) this.build = undefined
        else {
          if (p.campus) crane(c, 21, -8, t * 2, 0.94)
          c.scale(1, Math.min(1, 0.35 + elapsed * 0.8))
        }
      }
      this.art.model(c, cell, v.turn)
      if (!overlay && !this.low && night > 0.02 && (cell.kind === 'office' || cell.kind === 'hall'))
        afterHours(c, cell, (v.turn + (cell.orientation ?? 0)) & 3, t, night)
      if (!overlay) animation(c, item, v.turn, t, p.weather === 'storm', this.low, particles, p.active)
      c.restore()
    }
    if (!overlay) this.crew.drawBefore(c, this.art, Infinity)
    if (drawCEO) p.walker?.draw(c, v, t)
    if (flight) aircraft(c, flight, t)
    if (p.campus && night > 0) bar(c, 'rgba(5,19,49,' + night * 0.51 + ')', x0, y0, W / v.scale, H / v.scale)
    if (!p.campus && night > 0)
      bar(c, 'rgba(10,26,54,' + night * 0.255 + ')', x0, y0, W / v.scale, H / v.scale)
    if (!overlay && night > 0.02)
      for (const { cell, x, y, id } of this.area) {
        if (x < x0 - U || x > x1 + U || y < y0 - 64 || y > y1 + 166) continue
        if (p.campus && cell.kind === 'road' && !this.low && id % 2 === 1) {
          const marker = project(-0.22, -0.43, v.turn)
          const u = x + marker.x - 5,
            d = y + marker.y
          c.globalAlpha = night
          glow(c, '#ffd18b83', u, d, 60, 0.45)
          glow(c, '#ffda9cb9', u, d - 30, 17)
          c.globalAlpha = 1
          continue
        }
        if (openKinds.has(cell.kind)) continue
        c.save()
        c.globalAlpha = night
        glow(c, p.campus ? '#ffbc7460' : light(cell, p.active) + '88', x, y, 71, 0.55)
        if (p.campus && this.low) {
          for (let i = 0; i < 3; i++) {
            const u = x - 20 + i * 10,
              d = y - 14 + i * 5
            bar(c, '#ffdd91', u, d, 6, 2)
          }
        }
        c.restore()
      }
    for (const { cell, x, y, id } of this.area) {
      if (x < x0 - U || x > x1 + U || y < y0 - 54 || y > y1 + 166) continue
      const hue = light(cell, p.active)
      if (maker && cell.rack) {
        const r = cell.rack
        const wide = v.scale > 0.84
        const name = wide ? r.face : r.code
        const caption = name + ' ' + (r.tier === 5 ? 'Q' : r.tier + 1)
        tag(c, caption, '#ffffff', x, y - height(cell) * 0.55, clamp(11 / v.scale, 11, 19))
        if (cell.disabled || (cell.health ?? 100) < 30)
          tag(c, '!', '#ff8a7a', x, y - height(cell) - 9, clamp(12 / v.scale, 16, 25))
      } else if (overlay) {
        const m = metric(cell, p.overlay)
        if (m && cell.kind !== 'locked' && (!openKinds.has(cell.kind) || v.scale > 1 || id === show)) {
          tag(c, m.label, m.color, x, y, clamp(11 / v.scale, 13, 22))
        }
      } else if (!openKinds.has(cell.kind)) {
        const h = height(cell)
        if (cell.disabled || (cell.health ?? 100) < 30)
          tag(c, '!', '#ff8a7a', x, y - h - 9, clamp(12 / v.scale, 16, 25))
        else if ((cell.temperature || 0) >= 49)
          tag(c, Math.round(cell.temperature!) + '°', hue, x, y - h - 8, 16)
        else if ((cell.quantity || 0) > 1) tag(c, '×' + cell.quantity, '#b7f6ed', x, y - h - 4, 16)
        else if ((cell.grade || 0) > 1 && v.scale > 0.41)
          tag(c, cell.grade === 2 ? 'II' : 'III', '#ffe1a7', x, y - h - 6, 14)
      }
    }
    if (show !== null && show >= 0 && p.cells[show]) {
      const cell = p.cells[show]
      const { x, y } = locate(show, v.w, v.h, v.turn)
      const bad = !!p.blocked && this.ghost < 0
      const h = height(cell)
      if (p.preview && geometry[p.preview] && openKinds.has(cell.kind)) {
        c.save()
        c.translate(x, y)
        c.globalAlpha = bad ? 0.46 : 0.77
        this.art.model(
          c,
          { kind: p.preview, orientation: p.orientation, rack: p.previewRack, owner: p.owner },
          v.turn,
        )
        c.restore()
      }
      const top =
        y -
        Math.max(h, p.preview ? height({ kind: p.preview, rack: p.previewRack }) : 0) -
        29 +
        Math.sin(t * 4) * 3
      const color = bad ? '#ff7357' : '#83ffcf'
      polygon(c, '#153643', x - 16, top - 7, x + 16, top - 7, x, top + 11)
      polygon(c, color, x - 12, top - 5, x + 12, top - 5, x, top + 8)
      segment(c, color, 3, x - 74, y + 2, x, y + 39, x + 74, y + 2)
    }
    c.setTransform(D, 0, 0, D, 0, 0)
    if (p.campus && p.weather !== 'clear') {
      if (p.weather === 'fog')
        bar(c, linear(c, 0, 0, 0, H, '#d1e3e692', '#d6e3e517', '#c2d2d53e'), 0, 0, W, H)
      if (p.weather === 'rain' || p.weather === 'storm') {
        const storm = p.weather === 'storm'
        bar(c, storm ? '#172b4950' : '#253c5929', 0, 0, W, H)
        if (storm && t % 13 > 12.78 && Math.sin(t * 60) > 0.68) bar(c, '#f3f9fe36', 0, 0, W, H)
        if (particles) {
          for (let i = 0; i < this.budget.weather * 8; i++) {
            const y = ((t * (storm ? 530 : 373) + i * 97.18) % (H + 34)) - 17
            const x = ((i * 254.7 - y * 0.26 + W) % (W + 100)) - 40
            segment(c, '#e3f8ff55', 0.85, x, y, x - 4, y + 17)
          }
        }
      }
    }
    if (p.campus && p.selected === null && !p.preview && !overlay) {
      if (this.signView !== v) {
        this.signs = wayfinding(this.area, v, W, H)
        this.signView = v
      }
      drawSigns(c, this.signs, this.hoverId)
    } else if (this.signs.length) {
      this.signs = []
      this.signView = undefined
    }
    p.walker?.marker(c, v, t)
    if (this.transition) {
      const elapsed = (t - this.transition.at) / 0.25
      if (elapsed >= 1) this.transition = undefined
      else {
        c.save()
        c.globalAlpha = 1 - elapsed
        c.translate(W * 0.5, H * 0.5)
        c.scale(1 - elapsed * 0.07, 1 - elapsed * 0.07)
        c.rotate(this.transition.dir * elapsed * 0.12)
        c.drawImage(this.transition.sheet, -W * 0.5, -H * 0.5, W, H)
        c.restore()
      }
    }
  }
}
