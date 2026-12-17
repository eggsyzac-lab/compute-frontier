import { height } from './models'
import type { Plot, View } from './plan'
import type { Ctx } from './brush'
import { bar, segment } from './brush'

export type Sign = { id: number; title: string; x: number; y: number; w: number; h: number; anchor: number }

// Labels stay in CSS pixels while the structures are projected in world space.
// Reserve enough room for the controls and the projected roof behind each sign.
export function wayfinding(area: Plot[], v: View, width: number, heightPx: number) {
  const signs: Sign[] = []
  const compact = width < 750 || heightPx < 355
  const h = compact ? 19 : 24
  for (const plot of area) {
    const { id, cell } = plot
    const office = cell.kind === 'office'
    if (!office && cell.kind !== 'hall') continue
    if (cell.disabled || (cell.health ?? 100) < 30 || (cell.temperature ?? 0) > 48) continue
    const x = Math.round(v.cx + plot.x * v.scale)
    let anchor = Math.round(v.cy + (plot.y - height(cell) - 29) * v.scale)
    const clearance = compact ? 5 : 8
    let y = anchor - h - clearance
    const w = office ? (compact ? 41 : 51) : compact ? 60 : 74
    const title = office ? 'HQ' : 'Hall ' + String(cell.hallNumber ?? 1).padStart(2, '0')
    if (x - w / 2 < 4 || x + w / 2 > width - 4 || y < 4 || y + h > heightPx - 5) continue
    const side = x - w / 2 < 130 || x + w / 2 > width - 160
    if (side) {
      const edge = compact ? 44 : 54
      if (y + h > heightPx - edge || anchor + Math.min(10, 24 * v.scale) < edge + h) continue
      anchor = Math.max(edge + h + 1, anchor)
      y = Math.max(y, edge)
    }
    if (signs.some((sign) => Math.abs(sign.x - x) < (sign.w + w) / 2 + 2 && Math.abs(sign.y - y) < h + 4))
      continue
    if (
      area.some((other) => {
        if (other.id === id || height(other.cell) === 0) return false
        const left = Math.abs(v.cx + other.x * v.scale - x)
        const top = v.cy + (other.y - height(other.cell) - 18) * v.scale
        const bottom = v.cy + (other.y + 19) * v.scale
        return left < w / 2 + 46 * v.scale && top < y + h && bottom > y
      })
    )
      continue
    signs.push({ id, title, x, y, w, h, anchor })
  }
  return signs
}

export function hitSign(signs: Sign[], x: number, y: number) {
  return signs.find((s) => Math.abs(s.x - x) < s.w / 2 + 2 && y >= s.y - 3 && y < s.anchor)?.id
}

export function drawSigns(c: Ctx, signs: Sign[], focus: number) {
  c.save()
  for (const { id, x, y, h, w, title, anchor } of signs) {
    const active = id === focus
    const hue = title === 'HQ' ? '#ffaf61' : '#77e4cf'
    const left = x - w / 2
    segment(c, '#112027', 3, x, y + h, x, anchor)
    segment(c, hue, 1, x, y + h, x, anchor)
    c.beginPath()
    if (c.roundRect) c.roundRect(left, y, w, h, 5)
    else c.rect(left, y, w, h)
    c.fillStyle = active ? hue : '#101b22f2'
    c.fill()
    c.lineWidth = 1.2
    c.strokeStyle = active ? '#fdf9ea' : hue
    c.stroke()
    const txt = active ? '#111e25' : '#faf6eb'
    bar(c, active ? txt : hue, left + 6, y + h / 2 - 3, 3, 6)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 ' + (h > 22 ? 13 : 11) + 'px Inter, sans-serif'
    c.fillStyle = txt
    c.fillText(title, x + 4, y + h / 2 + 1)
  }
  c.restore()
}
