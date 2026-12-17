import { height } from './models'
import { clamp, type Plot, type View } from './plan'
import type { Ctx } from './brush'
import { bar, segment, polygon } from './brush'

export type Sign = {
  id: number; title: string; office: boolean; x: number; y: number
  w: number; h: number; roof: number; anchor: number
}

// Sign plates keep a stable reading size while the buildings rotate and zoom.
// Favor the player's first data center and office, then any additional halls.
// Nudge plates around nearby roofs and controls, keeping the leader on the roof.
export function wayfinding(area: Plot[], v: View, width: number, heightPx: number) {
  const signs: Sign[] = []
  const compact = width < 750 || heightPx < 355
  const h = compact ? 22 : 28
  const gap = compact ? 4 : 7
  const rank = (p: Plot) => p.cell.kind === 'office' ? 1.5 : p.cell.hallNumber ?? 1
  const buildings = area.filter(p => p.cell.kind === 'office' || p.cell.kind === 'hall')
    .sort((a,b) => rank(a) - rank(b))
  const many = buildings.filter(p => p.cell.kind === 'hall').length > 1
  for (const { id, cell, x: px, y: py } of buildings) {
    if (cell.disabled || (cell.health ?? 100) < 30 || (cell.temperature ?? 0) > 48) continue
    const office = cell.kind === 'office'
    const roof = Math.round(v.cx + px * v.scale)
    const anchor = Math.round(v.cy + (py - height(cell) - 23) * v.scale)
    const number = String(cell.hallNumber ?? 1).padStart(2, '0')
    const title = office ? 'Office' : 'Data center' + (many ? ' ' + number : '')
    const w = (compact ? 27 : 34) + (office ? (compact ? 35 : 42) : (compact ? 68 : 78) + (many ? 21 : 0))
    if (roof < 0 || roof > width || anchor < h + 4 || anchor >= heightPx || width < w + 8) continue
    const room = compact ? 42 : 54
    const limit = Math.min(56, w * 0.55)
    const shifts = [0, -limit / 2, limit / 2, -limit, limit, -w, w]
    let placed = false
    for (const step of [0, 1, 2]) {
      if (placed) break
      const y = Math.min(heightPx - h - 5, anchor - (step === 0 ? 2 : gap) - h - step * (h + gap))
      if (y < 4) break
      for (const offset of shifts) {
        const x = Math.round(clamp(roof + offset, w / 2 + 4, width - w / 2 - 4))
        const left = x - w / 2, right = x + w / 2
        if ((y < room && (left < 115 || right > width - 152)) ||
            (y + h > heightPx - room && (left < 167 || right > width - 154))) continue
        if (signs.some(s =>
          (Math.abs(s.x - x) < (s.w + w) / 2 + 4 && Math.abs(s.y - y) < h + 4) ||
          (Math.abs(s.roof - x) < w/2 + 2 && s.anchor > y && s.y < y) ||
          (Math.abs(roof - s.x) < s.w/2 + 2 && anchor > s.y && y < s.y)
        )) continue
        if (area.some(other => {
          const size = height(other.cell)
          if (other.id === id || size === 0) return false
          const edge = Math.abs(v.cx + other.x * v.scale - x)
          const top = v.cy + (other.y - size - 18) * v.scale
          const bottom = v.cy + (other.y + 19) * v.scale
          return edge < w / 2 + 40 * v.scale && top < y + h && bottom > y
        })) continue
        signs.push({ id, title, office, x, y, w, h, roof, anchor })
        placed = true
        break
      }
    }
  }
  return signs
}

export function hitSign(signs: Sign[], x: number, y: number) {
  return signs.find(s => y >= s.y - 3 && y <= s.y + s.h + 2 && Math.abs(s.x - x) < s.w / 2 + 2)?.id
}

export function drawSigns(c: Ctx, signs: Sign[], focus: number) {
  c.save()
  for (const { id, x, y, h, w, title, office, roof, anchor } of signs) {
    const active = id === focus
    const hue = office ? '#cbd9e0' : '#ffac63'
    const left = x - w / 2
    const pin = clamp(roof, left + 9, left + w - 9)
    segment(c, '#101b22', 3, pin, y+h, roof, anchor)
    segment(c, hue, 1.5, pin, y+h, roof, anchor)
    polygon(c, hue, roof-4, anchor-1, roof+4, anchor-1, roof, anchor+4)
    c.beginPath()
    if (c.roundRect) c.roundRect(left, y, w, h, 5)
    else c.rect(left, y, w, h)
    c.fillStyle = active ? '#fff3dd' : office ? '#101b22f5' : hue
    c.fill()
    c.lineWidth = 1.3
    c.strokeStyle = active ? '#fdf9ea' : office ? hue : '#512b12'
    c.stroke()
    const txt = active || !office ? '#101b22' : '#eff8fc'
    const ix = left + (h < 25 ? 6 : 8), iy = y + h/2 - 6
    if (office) {
      for (let row=0;row<3;row++) for (let col=0;col<2;col++) bar(c,txt,ix+col*5,iy+row*4,3,2.5)
      bar(c, txt, ix-1, iy+12, 10, 1)
    } else {
      for (const dy of [0, 7]) {
        bar(c,txt,ix,iy+dy,12,5)
        bar(c,hue,ix+8,iy+dy+1.5,2,2)
      }
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '700 ' + (h > 22 ? 13 : 11) + 'px Inter, sans-serif'
    c.fillStyle = txt
    c.fillText(title, x + (office ? 7 : 9), y + h / 2 + 1)
  }
  c.restore()
}
