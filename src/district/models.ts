import { pennant } from './forecourt'
import { Cabinets, elevations, liveRack } from './cabinets'
import { CabinetGlass, transfers } from './serverGlass'
import { Facades, status } from './exterior'
import { bar, diamond, fan, glow, label, linear, oval, polygon, prism, segment, type Ctx } from './brush'
import { clamp, openKinds, project, U, V, Z, type Plot } from './plan'
import type { Cell } from './types'

const interior = ['rack', 'air', 'liquid', 'immersion', 'switch', 'power', 'battery', 'lab', 'gate']
const exterior = [
  'hall',
  'office',
  'turbine',
  'solar',
  'generator',
  'substation',
  'tower',
  'checkpoint',
  'warehouse',
  'research',
]
export const geometry: Record<string, number> = {
  rack: 0.97,
  air: 0.47,
  liquid: 0.75,
  immersion: 0.39,
  switch: 0.95,
  power: 0.56,
  battery: 0.72,
  lab: 0.81,
  gate: 0.73,
  hall: 0.49,
  office: 1,
  turbine: 1.19,
  solar: 0.19,
  generator: 0.61,
  substation: 0.73,
  tower: 0.73,
  checkpoint: 0.46,
  warehouse: 0.43,
  research: 1.1,
}
export function height(cell: Cell) {
  if (cell.rack) return elevations[cell.rack.tier]
  if (cell.kind === 'hall') return [0, 0.51, 0.69, 0.93][cell.grade || 1] * Z
  return (geometry[cell.kind] || 0) * Z
}
type Atlas = Map<string, HTMLImageElement>
// One resolution per active layer. Additional directions load on first use,
// so a low-memory device never decodes the main 1728x1296 sheets.
export class Kit {
  private cabinets = new Cabinets()
  private glass = new CabinetGlass()
  private sheets: Atlas = new Map()
  private facades = new Facades()
  constructor(
    private low: boolean,
    private redraw: () => void,
  ) {}
  release() {
    this.sheets.forEach((img) => (img.onload = null))
    this.cabinets.clear()
    this.glass.clear()
    this.sheets.clear()
    this.facades.release()
  }
  draw(c: Ctx, group: string, turn: number, slot: number) {
    const name = group + '-' + (turn & 3)
    let img = this.sheets.get(name)
    if (!img) {
      img = new Image()
      img.onload = this.redraw
      img.src = new URL('district/' + name + (this.low ? '-low' : '') + '.webp', document.baseURI).href
      this.sheets.set(name, img)
    }
    if (!img.complete || !img.naturalWidth) return false
    const span = img.naturalWidth / 4
    const s = (U * Math.SQRT2) / 256
    c.drawImage(
      img,
      (slot % 4) * span,
      Math.floor(slot / 4) * span,
      span,
      span,
      -216 * s,
      -326 * s,
      432 * s,
      432 * s,
    )
    return true
  }
  model(c: Ctx, cell: Cell, view: number) {
    const indoors = interior.includes(cell.kind)
    let slot = (indoors ? interior : exterior).indexOf(cell.kind)
    if (slot < 0) return
    if (slot === 0 && (cell.grade || 1) > 1) slot = (indoors ? 7 : 8) + Math.min(3, cell.grade || 1)
    const turn = ((cell.orientation || 0) + view) & 3
    if (cell.kind === 'rack' && cell.rack) {
      this.cabinets.paint(c, cell.rack, turn, this.low, cell.owner)
      return
    }
    if (!this.draw(c, indoors ? 'room' : 'campus', turn, slot)) sketch(c, cell, turn)
    else if (!indoors) {
      this.facades.paint(c, cell, turn, this.low)
      if (cell.kind === 'hall' || cell.kind === 'office') this.cabinets.sign(c, cell, turn, this.redraw)
    } else if (!this.low && (cell.kind === 'rack' || cell.kind === 'switch'))
      this.glass.paint(c, turn, cell.kind === 'switch')
  }
}

// Vector drawing also keeps the game playable if WebP decoding fails.
function sketch(c: Ctx, cell: Cell, turn: number) {
  const k = cell.kind
  const h = height(cell)
  const slim = k === 'rack' || k === 'switch'
  const color = k === 'power' || k === 'generator' || k === 'battery' ? '#ed9a42' : '#42b4bf'
  if (k === 'turbine') {
    prism(c, 0, 0, 7, 7, h * 0.75, '#e2e8e8', '#e6dfce', '#8a9da4')
    return
  }
  if (k === 'tower' || k === 'lab' || k === 'research') {
    for (let y = 0; y < h; y++) oval(c, y % 17 < 3 ? '#becdd4' : '#365979', 0, -y, 41, 20)
    oval(c, '#c5d3dd', 0, -h, 41, 20)
    oval(c, '#244a5e', 0, -h, 27, 14)
    return
  }
  if (k === 'gate') {
    for (const sign of [-1, 1]) {
      const a = project(0.39 * sign, 0, turn)
      prism(c, a.x, a.y, 14, 14, h, '#e2ecf0', '#a1b7c2', '#425979')
    }
    prism(c, 0, 7 - h, turn % 2 ? 14 : 78, turn % 2 ? 78 : 14, 12, '#737888', '#304556', '#1b2e42')
    return
  }
  const w = slim ? 45 : 68
  const d = slim ? 54 : 66
  prism(
    c,
    0,
    0,
    w,
    d,
    h,
    slim ? '#61778d' : '#d6e2e7',
    slim ? '#142333' : '#9fb2bc',
    slim ? '#0f1927' : '#5b718a',
  )
  if (slim) {
    for (let i = 0; i < 12; i++) {
      const y = -h + 7 + i * 6
      segment(c, '#3e5060', 3, -45, y + 4, -8, y + 22)
      bar(c, color, -12, y + 18, 3, 2)
    }
  } else {
    for (let i = 7; i < h - 5; i += 16) {
      segment(c, i === 7 ? color : '#245171', 6, -65, 8 + i - h, 0, 40 + i - h, 65, 8 + i - h)
    }
  }
  if (k === 'solar') {
    diamond(c, '#214a70', 0, -h, 0.89)
    for (let i = 1; i < 8; i++) segment(c, '#73a2cd', 1, -70 + i * 9, -h + i * 4.5, i * 9, -h - 35 + i * 4.5)
  } else {
    oval(c, '#233446', 0, -h, 20, 10)
    oval(c, '#71869e', 0, -h, 7, 3.5)
  }
}
export function light(cell: Cell, active = true) {
  const bad = cell.disabled || (cell.health ?? 100) < 30
  if (bad || (cell.temperature ?? 0) > 64) return '#fc5262'
  if ((cell.temperature ?? 0) >= 49) return '#ff9d38'
  if (cell.kind === 'rack') return active && cell.usage ? '#27deff' : '#44f0a1'
  if (cell.kind === 'power' || cell.kind === 'battery') return '#ffb565'
  return '#71f2c0'
}

export function animation(
  c: Ctx,
  item: Plot,
  turn: number,
  t: number,
  storm: boolean,
  subtle: boolean,
  dust: boolean,
  active = true,
) {
  const { cell, id } = item
  const k = cell.kind,
    d = ((cell.orientation || 0) + turn) & 3
  const color = light(cell, active),
    bad = cell.disabled || (cell.health ?? 100) < 30
  const tick = bad ? 0 : t * 6 + id
  const emit = (x: number, y: number, z: number, r: number) => {
    const q = project(x, y, d, z)
    fan(c, q.x, q.y, Math.SQRT2 * U * r, tick)
  }
  const led = (x: number, y: number, z: number, r: number, col: string) => {
    const p = project(x, y, d, z)
    if (!subtle) glow(c, col + 'b5', p.x, p.y, r * 3.4)
    oval(c, col, p.x, p.y, r, r * 0.7)
  }
  if (k === 'rack' || k === 'switch') {
    if (cell.rack) liveRack(c, cell.rack, d, t, id, !!bad, color, subtle)
    else {
      if (k === 'rack') for (const s of [-1, 1]) emit(0, s * 0.16, 0.965, 0.118)
      const front = d === 3 || d === 0
      const x = front ? 0.15 : -0.16,
        y = front ? 0.409 : -0.41
      for (let i = 0; i < 12; i++) {
        if (!bad && (i + id + Math.floor(t * 7)) % 4 === 0) continue
        if (bad && Math.sin(t * 8) < 0) continue
        const a = project(x, y, d, 0.11 + i * 0.058)
        bar(c, color, a.x - 2.1, a.y - 1, 4.1, 1.7)
      }
      const a = project(x, y, d, 0.44)
      if (!subtle) glow(c, color + '65', a.x, a.y, 21, 2.7)
      if (active && !subtle && !bad && cell.usage) transfers(c, d, t + id, cell.usage, color)
    }
    if (dust && (cell.temperature || 0) >= 49) {
      // Exhaust rises from the top plate. Drawing curved transparent strokes
      // avoids copying the framebuffer on hot or thermally limited devices.
      for (let j = 0; j < 3; j++) {
        const u = (t * 0.83 + j / 3) % 1,
          x = 18 * (j - 1),
          y = -height(cell) - u * 31
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + Math.sin(t * 2 + j) * 9, y - 9, x + 3, y - 20)
        c.lineWidth = 3
        c.strokeStyle = 'rgba(252,150,63,' + 0.3 * (1 - u) + ')'
        c.stroke()
      }
    }
  } else if (k === 'air') {
    emit(0, 0, 0.468, 0.251)
    const f = project(0, -0.415, d, 0.39)
    c.save()
    c.translate(f.x, f.y)
    c.transform(1, 0.5, -1, 0.5, 0, 0)
    c.rotate((d * Math.PI) / 2)
    polygon(c, '#d5feff', -11, 6, 0, -6, 11, 6, 0, 2)
    c.restore()
  } else if (k === 'liquid') {
    for (const s of [-1, 1]) emit(0, s * 0.162, 0.745, 0.111)
    if (!bad && !subtle) {
      for (const s of [-1, 1]) {
        const phase = (t * 0.62 + id) % 1
        led(0.213 * s, s * (phase * 0.49 - 0.21), 0.79, 1.65, s > 0 ? '#94f9ff' : '#ffcf98')
      }
    }
  } else if (k === 'lab' || k === 'research') {
    const y = k === 'lab' ? -78 : -107
    if (!subtle) glow(c, '#67f6d890', 0, y, 24 + 8 * Math.cos(t * 3))
  } else if (k === 'hall') {
    const tier = cell.grade || 1
    for (let j = 0; j < (tier > 1 ? 2 : 1); j++) {
      for (const x of [-0.004, 0.223])
        emit(x, j * 0.257 - 0.231, [0, 0.34, 0.507, 0.719][tier] + 0.184, 0.081)
    }
    status(c, cell, d, t, subtle, dust)
    if (tier === 3 && Math.sin(t * 3) > 0) led(-0.326, 0.23, 0.99, 2, '#ff7c58')
  } else if (k === 'office') {
    emit(0.104, -0.169, 0.919, 0.097)
    pennant(c, cell, d, subtle ? 0 : t, storm)
  } else if (k === 'turbine') {
    const q = project(0, 0.128, d, 0.885)
    c.save()
    c.translate(q.x, q.y)
    c.transform(d % 2 ? -0.8 : 0.8, d % 2 ? 0.4 : -0.4, 0, -1, 0, 0)
    c.rotate(storm ? id : t * 1.48 + id)
    for (let i = 0; i < 3; i++) {
      polygon(c, '#526883', -2, 0, -4, -18, -0.5, -48, 1, -48, 2, 0)
      polygon(c, '#f3f3eb', -2, 0, -4, -18, -0.5, -48, 1, -48, 2, -12)
      polygon(c, '#de5f39', -1.2, -42, -0.5, -48, 1, -48, 1, -42)
      c.rotate((2 * Math.PI) / 3)
    }
    c.restore()
    oval(c, '#e1e7e7', q.x, q.y, 5, 5)
    oval(c, '#b0502d', q.x, q.y, 2, 2)
  } else if (k === 'tower') {
    for (const x of [-0.221, 0.221]) for (const y of [-0.221, 0.221]) emit(x, y, 0.718, 0.134)
    if (dust)
      for (let i = 0; i < 6; i++) {
        const n = (t * 0.25 + i / 6) % 1
        glow(c, '#efefef61', Math.sin(id + i) * 24 + n * 27, -74 - n * 44, 14 + n * 17)
      }
  } else if (k === 'solar') {
    if (!subtle) glow(c, '#c2ecff63', Math.sin(t * 0.56 + id) * 28, -16, 24, 0.5)
  } else if (k === 'gate') {
    if (!subtle && !bad) glow(c, '#78f8e542', 0, -4, 78, 0.43)
  } else if (k === 'immersion') {
    const a = project((((t * 0.28) % 1) - 0.5) * 0.633, 0, d, 0.37)
    glow(c, '#61f2dd9c', a.x, a.y, 17)
  } else if (k === 'battery' && !bad) {
    for (let i = 0; i < 7; i++) {
      const q = project(0.225, 0.236 - i * 0.079, d, 0.59)
      bar(c, (i + Math.floor(t * 3)) % 7 === 0 ? '#f3ffb1' : '#88dc9a', q.x - 2.1, q.y - 1.1, 4.2, 2)
    }
  } else if (k === 'power' && !bad) {
    led(-0.241, 0, 0.55, 2.2 + Math.sin(t * 2) * 0.8, color)
  } else if (k === 'checkpoint' && Math.sin(t * 4) > 0) led(0.42, 0.09, 0.26, 2, '#fbb15a')
}

export function tag(c: Ctx, text: string, color: string, x: number, y: number, size = 16) {
  const w = (text.length * 0.61 + 0.72) * size,
    h = size * 1.42
  c.save()
  c.translate(x, y)
  c.beginPath()
  if (c.roundRect) c.roundRect(-w / 2, -h / 2, w, h, size * 0.32)
  else c.rect(-w / 2, -h / 2, w, h)
  c.fillStyle = '#071a29e6'
  c.fill()
  c.lineWidth = Math.max(1, size * 0.07)
  c.strokeStyle = color
  c.stroke()
  label(c, text, color, 0, 1, size)
  c.restore()
}

export function metric(cell: Cell, key: string) {
  if ((key === 'power' && cell.supplyMW === 0) || (key === 'network' && cell.bandwidth === 0))
    return { color: '#ff8267', label: 'OFF' }
  if (key === 'power' && (cell.demandMW ?? 0) > (cell.supplyMW ?? Infinity))
    return { color: '#ff715c', label: '>100%' }
  const value =
    key === 'heat' ? cell.temperature : cell[key as 'power' | 'network' | 'usage' | 'cooling' | 'airflow']
  if (value === undefined) return
  const v = clamp(key === 'heat' ? (value - 17) / 46 : value * 0.01, 0, 1)
  const colors =
    key === 'cooling' || key === 'airflow'
      ? ['#d16940', '#f3b24f', '#8cc2c9', '#59d7df', '#26b6ff']
      : key === 'usage'
        ? ['#50617c', '#61a7c1', '#6dc8c6', '#42cda0', '#8af2ac']
        : ['#2c9de5', '#51d9c5', '#f0cd4e', '#ff9542', '#f8494e']
  return { color: colors[Math.floor(v * 4.99)], label: Math.round(value) + (key === 'heat' ? '°' : '%') }
}

export function heatmap(c: Ctx, plots: Plot[], key: string, t: number, animate: boolean) {
  for (const plot of plots) {
    const { x, y, cell } = plot
    const m = metric(cell, key)
    if (!m || cell.kind === 'locked') continue
    diamond(c, m.color + 'ad', x, y, 0.988, m.color + 'e6', 1.6)
    if (animate && key === 'heat' && cell.temperature && cell.temperature >= 48) {
      const y1 = y - (t % 1) * 19
      glow(c, m.color + '97', x, y1, 38, 0.73)
    }
    if (animate && key === 'airflow' && (cell.airflow || 0) > 25) {
      for (let j = 0; j < 3; j++) {
        const dx = ((t * 32 + j * 29) % 82) - 41
        segment(c, '#e3ffffaa', 1.8, x + dx - 12, y - dx * 0.5 + 6, x + dx, y - dx * 0.5)
      }
    }
  }
}

export function tileFocus(c: Ctx, x: number, y: number, bad: boolean, ghost = false) {
  const color = bad ? '#ff795d' : '#6dffcd'
  diamond(c, color + (ghost ? '33' : '6f'), x, y, 0.977, color, 3.5)
  for (let j = 0; j < 4; j++) {
    const a = (j * Math.PI) / 2,
      dx = Math.cos(a),
      dy = Math.sin(a)
    polygon(
      c,
      '#ecfff6',
      x + U * dx,
      y + V * dy,
      x + U * (dx * 0.68 + dy * 0.34),
      y + V * (dy * 0.68 - dx * 0.34),
      x + U * dx * 0.82,
      y + V * dy * 0.82,
      x + U * (dx * 0.68 - dy * 0.34),
      y + V * (dy * 0.68 + dx * 0.34),
    )
  }
}

export function hitModel(q: { x: number; y: number }, plots: Plot[]) {
  for (let n = plots.length - 1; n >= 0; n--) {
    const { id, x, y, cell } = plots[n]
    if (openKinds.has(cell.kind)) continue
    const d = y - q.y,
      k = cell.kind === 'rack' || cell.kind === 'switch' ? 0.61 : 0.76
    const dx = 1 - Math.abs(q.x - x) / (U * k)
    if (dx > 0 && d > -V * k * dx && d < height(cell) + V * k * dx) return id
  }
  return -1
}
