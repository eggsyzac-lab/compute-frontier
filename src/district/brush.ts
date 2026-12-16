import { project, U, V } from './plan'
export type Ctx = CanvasRenderingContext2D
type Ink = string | CanvasGradient
export const TAU = 2 * Math.PI
export function random(seed: number) {
  let s = seed | 0
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
}
export function hash(s: string) {
  let h = 83
  for (const t of s) h = Math.imul(h, 31) + t.charCodeAt(0)
  return h >>> 0
}
export function linear(c: Ctx, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const g = c.createLinearGradient(x, y, x + dx, y + dy)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
export function polygon(c: Ctx, color: Ink, ...p: number[]) {
  c.fillStyle = color
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.closePath()
  c.fill()
}
export function segment(c: Ctx, color: Ink, width: number, ...p: number[]) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(p[0], p[1])
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
  c.stroke()
}
export function bar(c: Ctx, ink: Ink, x: number, y: number, w: number, h: number) {
  c.fillStyle = ink
  c.fillRect(x, y, w, h)
}
export function oval(c: Ctx, ink: Ink, x: number, y: number, w: number, h: number) {
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, TAU)
  c.fillStyle = ink
  c.fill()
}
export function glow(c: Ctx, color: string, x: number, y: number, r: number, sy = 1) {
  c.save()
  c.translate(x, y)
  c.scale(1, sy)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, color)
  g.addColorStop(1, color.slice(0, 7) + '00')
  oval(c, g, 0, 0, r, r)
  c.restore()
}
export function diamond(c: Ctx, color: Ink, x = 0, y = 0, k = 1, edge?: Ink, width = 1) {
  polygon(c, color, x - U * k, y, x, y - V * k, x + U * k, y, x, y + V * k)
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = width
    c.stroke()
  }
}
export function prism(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  d: number,
  h: number,
  top: Ink,
  left: Ink,
  right: Ink,
) {
  const l = x - w / 2 + d / 2,
    r = x + w / 2 - d / 2,
    b = y + (w + d) * 0.25,
    t = y - (w + d) * 0.25
  const u = x - (w + d) / 2,
    v = x + (w + d) / 2,
    yl = y + (-w + d) * 0.25,
    yr = y + (w - d) * 0.25
  polygon(c, left, u, yl, r, b, r, b - h, u, yl - h)
  polygon(c, right, r, b, v, yr, v, yr - h, r, b - h)
  polygon(c, top, l, t - h, v, yr - h, r, b - h, u, yl - h)
}
export function face(c: Ctx, turn: number, x: number, y: number, z: number) {
  const p = project(x, y, turn, z)
  c.translate(p.x, p.y)
}
export function fan(c: Ctx, x: number, y: number, r: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(1, 0.5)
  c.rotate(t)
  for (let k = 0; k < 5; k++) {
    polygon(
      c,
      '#a0c4dc7d',
      r * 0.18,
      0,
      r * 0.81,
      -r * 0.1,
      r * 0.93,
      0.23 * r,
      r * 0.76,
      r * 0.33,
      r * 0.27,
      r * 0.24,
    )
    c.rotate(TAU / 5)
  }
  c.restore()
}
export function label(c: Ctx, text: string, color: string, x: number, y: number, sz = 14) {
  c.font = '700 ' + sz + 'px Inter, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(text, x, y)
}
export function buffer(w: number, h: number) {
  const a = document.createElement('canvas')
  a.width = Math.ceil(w)
  a.height = Math.ceil(h)
  return a
}
