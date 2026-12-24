import { bar, buffer, fan, glow, label, linear, oval, polygon, prism, segment, type Ctx } from './brush'
import { project } from './plan'
import type { Owner, Rack } from './identity'
import type { Cell } from './types'

// These are screen-space elevations in the same 30° projection as the room atlas.
// The cache contains static metalwork only. Fans and status lights keep live state.
export const elevations = [49, 73, 91, 101, 118, 112]
const steel = ['#385061', '#dae7e7', '#758b9d', '#253548']
const copper = ['#894627', '#ffda83', '#c87937', '#7e3926']
const dark = '#09151d'
const channels = ['#3fa6dd', '#ef8158']
const roofFans = [[-0.155, 0.155], [0], [-0.17, 0.17], [-0.17, 0.17], [-0.19, 0.19], []]
function pipe(c: Ctx, x: number, y: number, h: number, colors: string[], width = 5) {
  bar(c, linear(c, x - width / 2, y, width, 0, ...colors), x - width / 2, y, width, h)
  for (const yy of [y + 2, y + h - 5]) {
    bar(c, dark, x - width * 0.66, yy, width * 1.32, 4)
    bar(c, '#afc5d1', x - width * 0.66, yy, width * 1.32, 1.5)
  }
}

function plate(c: Ctx, r: Rack, owner?: Owner) {
  // Machine identification is engraved on the door. The short symbol on the
  // other face belongs to the player and never replaces the manufacturer's text.
  bar(c, r.paint, -31, 0, 62, 16)
  // The factory stamp stays visible independently of its rail color.
  if (r.custom) label(c, r.code, dark, -24, 8, 7)
  else
    switch (r.code) {
      case 'KT':
        polygon(c, dark, -24, 2, -18, 7, -24, 14, -30, 7)
        break
      case 'CN':
        for (let n = 0; n < 3; n++) bar(c, dark, -27 - n, 2 + n * 4, 6 + n * 2, 3)
        break
      case 'NC':
        segment(c, dark, 2, -29, 13, -29, 3, -20, 13, -20, 3)
        break
      case 'ML':
        for (const x of [-28, -24, -20]) bar(c, dark, x, 3, 2, 10)
        break
      case 'AR':
        polygon(c, dark, -30, 13, -24, 2, -18, 13, -24, 9)
        break
      case 'UM':
        oval(c, dark, -24, 8, 5.6, 5.6)
        oval(c, r.paint, -22, 6, 3, 3)
        break
      case 'NB':
        for (const x of [-29, -24]) segment(c, dark, 2, x, 3, x + 4, 8, x, 13)
        break
      case 'QY':
        oval(c, dark, -24, 8, 5.5, 5.5)
        oval(c, r.paint, -24, 8, 3, 3)
        break
      default:
        label(c, r.code, dark, -24, 8, 7)
    }
  bar(c, '#fff8', -31, 0, 62, 1)
  bar(c, '#091c2ad4', -17, 2, 46, 12)
  label(c, r.face, '#ffffff', 6, 8, r.face.length > 5 ? 9 : 10)
  bar(c, owner?.primary ?? r.paint, -30, 17, 60, 2)
}

function side(c: Ctx, r: Rack, h: number, owner?: Owner) {
  const { tier: k, paint } = r
  const frame = k >= 3 ? '#abb9c1' : '#516477'
  bar(c, linear(c, -32, 0, 55, h, frame, '#1d3248', frame), -32.6, 0, 65.2, h)
  bar(c, dark, -29, 3, 58, h - 7)
  // Aluminium rails and raised lugs.
  for (const x of [-32, 28]) pipe(c, x + 2, 0, h, steel, 4)
  if (k !== 4) plate(c, r, owner)
  const n = [2, 4, 7, 6, 7][k],
    spacing = (h - 24) / n
  for (let j = 0; j < n; j++) {
    const y = 20 + j * spacing
    bar(c, linear(c, -27, y, 0, spacing, '#4f697a', '#10202f', '#1c3039'), -26, y, 52, spacing - 1)
    if (k === 0) {
      // Exposed consumer cards, side-on fans and ribbon leads.
      for (const x of [-14, 0, 14]) {
        oval(c, '#7396a4', x, y + 5, 5.3, 5.3)
        oval(c, dark, x, y + 5, 4.5, 4.5)
        oval(c, '#97b2be', x, y + 5, 1.8, 1.8)
      }
      segment(c, paint, 2, -29, y + 5, -22, y + 5, -22, y + 10, -12, y + 10)
      bar(c, '#d49c5c', -10, y + 10, 26, 1)
    } else {
      for (let x = -18; x < 18; x += 3) bar(c, '#060f19', x, y + 1, 1.7, spacing - 4)
      segment(c, j % 2 ? '#60778b' : '#a2b8bf', 1, -19, y + spacing - 2, 16, y + spacing - 2)
      if (k >= 3) {
        for (const dir of [-1, 1])
          segment(
            c,
            channels[dir > 0 ? 1 : 0],
            2,
            dir * 24,
            y + 3,
            dir * 15,
            y + 3,
            dir * 10,
            y + 7,
            dir * 4,
            y + 7,
          )
      }
    }
  }
  if (k === 1 || k === 2) {
    bar(c, linear(c, -27, 20, 46, h - 32, '#91c2cf20', '#244a6322', '#041424cc'), -27, 20, 54, h - 24)
    polygon(c, '#c8e6fa21', -27, 20, -12, 20, 26, h - 22, 26, h - 6, 17, h - 6)
    for (const x of [-24, 24]) bar(c, paint, x - 1, 20, 2, h - 27)
    if (k === 2) {
      // Diagonal split in the blade door keeps this silhouette distinct at a distance.
      polygon(c, paint, -26, 22, -15, 22, 24, h - 19, 24, h - 6, 16, h - 6)
      polygon(c, dark, -26, 22, -22, 22, 19, h - 6, 15, h - 6)
    }
  }
  if (k >= 3) {
    for (const x of [-24, 24]) {
      pipe(c, x, 18, h - 19, k === 4 ? steel : copper, k === 4 ? 9 : 6)
      bar(c, channels[x < 0 ? 0 : 1], x - 1, 26, 2, h - 33)
    }
    if (k === 4) {
      pipe(c, 0, 17, h - 18, copper, 9)
      for (const y of [58, 78, 98]) bar(c, paint, -6, y, 12, 4)
      c.save()
      c.translate(0, 25)
      plate(c, r, owner)
      c.restore()
    }
  }
  bar(c, linear(c, -31, 0, 62, 0, frame, dark, frame), -31, h - 4, 62, 3)
}

function front(c: Ctx, r: Rack, h: number, owner?: Owner, rear = false) {
  const { tier: k, paint } = r
  const skin = k === 4 ? '#e4e6db' : k === 3 ? '#7594a1' : '#425568'
  bar(c, linear(c, 0, 0, 0, h, skin, '#1d3142', skin), -23.3, 0, 46.6, h)
  bar(c, dark, -20, 3, 40, h - 7)
  const n = [3, 5, 8, 9, 11][k],
    pitch = (h - 23) / n
  for (let j = 0; j < n; j++) {
    const y = 17 + j * pitch
    bar(c, linear(c, 0, y, 0, pitch, skin, '#233241', '#0c1e2b'), -18, y, 36, pitch - 1)
    bar(c, j % 3 ? '#a4b4bd' : paint, -18, y, 3, pitch - 1.5)
    if (rear) {
      for (let x = -10; x < 8; x += 6) bar(c, '#07101d', x, y + 1, 4, 4)
      segment(c, j % 2 ? '#c98245' : '#40b1db', 1.4, -11, y + 2, -11, y + 6, 5, y + 6, 6, y + 3)
    } else {
      for (let x = -13; x < 8; x += 3) bar(c, '#081522', x, y + 1, 1.7, pitch - 3)
      bar(c, '#4b6071', 9, y + 2, 6, 2)
    }
  }
  for (const x of [-22, 22]) {
    bar(c, '#bdd1d6', x - 1, 0, 1.8, h - 1)
    for (let y = 4; y < h - 2; y += 10) bar(c, '#203446', x - 1, y, 2, 2)
  }
  bar(c, owner?.primary ?? paint, -20, 1, 40, 14)
  bar(c, '#0f2234ed', -17, 2, 34, 11)
  label(c, owner?.symbol ?? r.code, '#ffffff', 0, 8, owner && owner.symbol.length > 4 ? 7 : 9)
  if (k >= 3) {
    bar(c, paint, -23, h - 5, 46, 3)
    for (const x of [-18, -6, 6]) bar(c, dark, x, h - 5, 4, 3)
  }
  if (k === 4) {
    for (const x of [-30, 30]) {
      pipe(c, x, 3, h - 11, steel, 10)
      bar(c, paint, x - 2, 14, 4, h - 36)
      for (let j = 0; j < 3; j++) bar(c, '#182938', x - 6, 26 + 26 * j, 12, 4)
    }
  }
}

function top(c: Ctx, r: Rack, d: number, h: number) {
  const { tier: k, paint } = r
  c.save()
  c.translate(0, -h)
  c.transform(1, 0.5, -1, 0.5, 0, 0)
  c.rotate((d * Math.PI) / 2)
  bar(c, linear(c, -23, -33, 43, 62, k >= 3 ? '#eff1e8' : '#99afbe', '#51697a', '#24364a'), -23, -33, 46, 66)
  for (const x of [-22, 15]) {
    bar(c, paint, x, -32, 7, 64)
    bar(c, '#d8eef4b0', x, -31, 1, 62)
    for (const y of [-30, 27]) bar(c, '#283c4b', x + 2, y, 3, 3)
  }
  if (k === 1) for (let y = -28; y <= 28; y += 3) bar(c, '#152638', -14, y, 28, 1.6)
  if (k === 4) {
    for (const x of [-32, 21]) {
      bar(c, linear(c, x, 0, 11, 0, ...steel), x, -33, 11, 66)
      bar(c, paint, x + 3, -29, 5, 58)
    }
  }
  for (const y of roofFans[k]) {
    const radius = k === 1 ? 15 : 11
    oval(c, '#a4bcc5', 0, y * 80, radius + 2, radius + 2)
    oval(c, dark, 0, y * 80, radius + 1, radius + 1)
    oval(c, '#506878', 0, y * 80, radius / 4, radius / 4)
  }
  c.restore()
}

// Refrigeration stack, braids and a polished cold head replace conventional sleds.
function cryostat(c: Ctx, r: Rack, h: number, owner?: Owner) {
  const ring = (y: number, rx: number, colors = steel) => {
    bar(c, linear(c, -rx, y, rx * 2, 0, ...colors), -rx, y, rx * 2, 8)
    oval(c, linear(c, -rx, y, rx * 2, 0, ...colors), 0, y + 8, rx, rx * 0.46)
    oval(c, '#a8bfc6', 0, y, rx, rx * 0.46)
    oval(c, '#152639', 0, y, rx - 4, rx * 0.46 - 2)
  }
  ring(-11, 45)
  pipe(c, 0, -95, 93, copper, 24)
  for (const x of [-22, -16, 16, 22]) pipe(c, x, -101, 97, copper, 3)
  for (let y = -25; y >= -86; y -= 15) ring(y, 29, copper)
  for (const x of [-39, 39]) pipe(c, x, -100, 100, steel, 8)
  ring(-h + 17, 45)
  ring(-h + 2, 39, copper)
  oval(c, '#89eefb', 0, 2 - h, 21, 10)
  oval(c, '#1c4b66', 0, 1 - h, 15, 7)
  c.save()
  c.translate(0, 31 - h)
  plate(c, r, owner)
  c.restore()
  bar(c, dark, -19, -7, 38, 12)
  label(c, owner?.symbol ?? r.code, '#ffffff', 0, -1, 8)
}

export class Cabinets {
  private frames = new Map<string, HTMLCanvasElement>()
  private image?: HTMLImageElement
  private source = ''
  clear() {
    for (const canvas of this.frames.values()) canvas.width = 1
    this.frames.clear()
    if (this.image) this.image.onload = null
    this.image = undefined
    this.source = ''
  }
  paint(c: Ctx, r: Rack, d: number, low: boolean, owner?: Owner) {
    const key = [d, r.face, r.code, r.custom, r.tier, r.paint, owner?.primary, owner?.symbol].join('/')
    let cache = this.frames.get(key)
    if (!cache) {
      const scale = low ? 1 : 2
      cache = buffer(136 * scale, 196 * scale)
      const p = cache.getContext('2d')!
      p.setTransform(scale, 0, 0, scale, 68 * scale, 156 * scale)
      const h = elevations[r.tier]
      if (r.tier === 5) cryostat(p, r, h, owner)
      else {
        const odd = d % 2
        prism(p, 0, 0, odd ? 65 : 46, odd ? 46 : 65, h, '#7892a0', '#223344', dark)
        const edge = project(d < 2 ? 0.289 : -0.289, 0, d)
        p.save()
        p.transform(1, odd ? 0.5 : -0.5, 0, 1, edge.x, edge.y - h)
        side(p, r, h, owner)
        p.restore()
        const rear = d === 1 || d === 2
        const door = project(0, rear ? -0.407 : 0.407, d)
        p.save()
        p.transform(1, odd ? -0.5 : 0.5, 0, 1, door.x, door.y - h)
        front(p, r, h, owner, rear)
        p.restore()
        top(p, r, d, h)
      }
      if (this.frames.size > 47) {
        const stale = this.frames.keys().next().value!
        this.frames.get(stale)!.width = 1
        this.frames.delete(stale)
      }
      this.frames.set(key, cache)
    }
    c.drawImage(cache, -68, -156, 136, 196)
  }
  sign(c: Ctx, cell: Cell, d: number, redraw: () => void) {
    const owner = cell.owner
    if (!owner) return
    if (owner.logo !== this.source) {
      this.source = owner.logo
      if (this.image) this.image.onload = null
      this.image = undefined
      if (owner.logo) {
        this.image = new Image()
        this.image.onload = redraw
        this.image.src = owner.logo
      }
    }
    const h = cell.kind === 'office' ? 74 : [0, 32, 48, 68][cell.grade || 1] - 3
    c.save()
    const dir = d === 0 || d === 2 ? 1 : -1
    c.transform(1, -dir * 0.5, 0, 1, dir * 32, cell.kind === 'office' ? 14 - h : 19 - h)
    bar(c, '#001528', -26, 0, 52, 16)
    bar(c, owner.secondary, -25, 1, 50, 14)
    bar(c, owner.primary, -26, 0, 52, 2)
    bar(c, owner.accent, -26, 14, 52, 2)
    bar(c, '#031420ca', -24, 2, 48, 12)
    const icon = this.image?.complete && this.image.naturalWidth
    if (icon) c.drawImage(this.image!, -23, 2, 12, 12)
    label(c, owner.symbol, '#f4ffff', icon ? 6 : 0, 8.5, owner.symbol.length > 4 ? 8 : 10)
    c.restore()
  }
}

export function liveRack(
  c: Ctx,
  r: Rack,
  d: number,
  t: number,
  id: number,
  bad: boolean,
  color: string,
  low: boolean,
) {
  const h = elevations[r.tier]
  const visible = !bad || Math.sin(t * 8) >= 0
  const tick = bad ? 0 : t * 6 + id
  if (r.tier === 5) {
    if (visible) oval(c, color, 0, 1 - h, 8 + Math.sin(t * 4), 4)
    if (!low) glow(c, color + '7d', 0, -h, 32, 0.55)
    return
  }
  for (const y of roofFans[r.tier]) {
    const q = project(0, y, d)
    fan(c, q.x, q.y - h, r.tier === 1 ? 20 : 15, tick)
  }
  const rear = d === 1 || d === 2
  const q = project(rear ? -0.16 : 0.16, rear ? -0.407 : 0.407, d)
  if (!low) glow(c, color + '55', q.x, q.y - h * 0.42, 17, 1.8)
  if (!visible) return
  if (!low) {
    // The raised floor picks up a diffused image of the status strip directly
    // in front of the door. Keep it short so it never reaches the next bay.
    glow(c, color + '57', q.x, q.y + 10, 24, 0.84)
    bar(c, color + '84', q.x - 3.5, q.y + 4, 7, 3.1)
    bar(c, color + '51', q.x - 4.5, q.y + 11, 9, 2.6)
    bar(c, color + '27', q.x - 6, q.y + 17, 12, 2.4)
    if (!bad && (r.tier === 3 || r.tier === 4)) {
      // Paired supply and return sight glasses on liquid and twin-pod models.
      const edge = project(d < 2 ? 0.289 : -0.289, 0, d)
      for (const sign of [-1, 1]) {
        const dx = sign * 24,
          progress = (t * 0.69 + id * 0.16) % 1
        const w = edge.x + dx
        const y =
          edge.y + (d % 2 ? 0.5 : -0.5) * dx - h + 26 + (sign > 0 ? progress : 1 - progress) * (h - 42)
        bar(c, sign > 0 ? '#ffe29c' : '#bcffff', w - 1.5, y, 3, 8)
      }
    }
  }
  const n = [3, 5, 8, 9, 11][r.tier]
  for (let i = 0; i < n; i++) {
    if (!bad && i > 0 && (i + id + Math.floor(t * 7)) % 4 === 0) continue
    bar(c, color, q.x - 2.5, q.y - h + 19 + (i * (h - 23)) / n, 5, 2.4)
  }
  if (!low) glow(c, color + 'ac', q.x, q.y - h + 18, 7)
}
