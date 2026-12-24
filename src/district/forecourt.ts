import { bar, glow, linear, oval, polygon, prism, segment, type Ctx } from './brush'
import { project, U, V } from './plan'
import { adjacent, apron } from './routes'
import type { Cell } from './types'

// Pop-up parking on an available verge. A building order always takes priority.
// Keep spaces off the forklift lane, on the office side of the road if possible.
export function staffParking(cells: Cell[], w: number) {
  const office = cells.findIndex((cell) => cell.kind === 'office')
  if (office < 0) return
  const lane = apron(cells, w)
  const distance = (i: number) =>
    Math.abs((i % w) - (office % w)) + Math.abs(Math.floor(i / w) - Math.floor(office / w))
  let best = 6
  let parking
  for (const [i, cell] of cells.entries()) {
    if (cell.kind !== 'grass' || (lane.length > 1 && lane.includes(i))) continue
    const directions = [w, -1, -w, 1]
    const side = directions.findIndex((d) => cells[i + d]?.kind === 'road' && adjacent(i, i + d, w))
    if (side < 0) continue
    const score = distance(i)
    if (score < best) {
      best = score
      parking = { i, side }
    }
  }
  return parking
}

function car(c: Ctx, x: number, y: number, turn: number, paint: string, shade: string) {
  const p = project(x, y, turn)
  const odd = turn % 2
  c.save()
  c.translate(p.x, p.y)
  oval(c, '#091d2c85', 2, 1, 24, 12)
  const shell = (w: number, d: number, z: number, h: number, clean: string, left: string, right: string) =>
    prism(c, 0, -z, odd ? d : w, odd ? w : d, h, clean, left, right)
  shell(16, 31, 2, 4, '#45535d', '#263444', '#132436')
  shell(16, 33, 4, 5.5, paint, shade, shade)
  shell(15, 19, 9, 5, '#204361', '#25516d', '#152d44')
  shell(15, 14, 13, 2.5, paint, shade, shade)
  segment(c, '#effcffaa', 1.1, -14.5, -15.5, 0, -8, 14.5, -15.5)
  const side = turn < 2 ? 1 : -1
  for (const axle of [-0.127, 0.127]) {
    const wheel = project(side * 0.102, axle, turn)
    oval(c, '#0c1b2b', wheel.x, wheel.y - 3.1, 3, 3.5)
    oval(c, '#94a9b4', wheel.x, wheel.y - 3.1, 1.6, 2.1)
  }
  const front = turn === 0 || turn === 3
  for (const s of [-1, 1]) {
    const light = project(s * 0.065, front ? 0.21 : -0.21, turn)
    oval(c, front ? '#fdf7be' : '#ff5b3f', light.x, light.y - 7.6, 2.3, 1.3)
  }
  c.restore()
}

export function parkingLot(c: Ctx, turn: number) {
  c.save()
  c.transform(U, V, -U, V, 0, 0)
  c.rotate(turn * Math.PI * 0.5)
  bar(c, '#b9c0b2', -0.465, -0.43, 0.93, 0.93)
  bar(c, linear(c, 0, -0.31, 0.69, 0.7, '#45525c', '#75808a', '#3b4650'), -0.437, -0.31, 0.874, 0.81)
  bar(c, '#4a857c', -0.408, -0.26, 0.255, 0.6)
  bar(c, '#f2ebd7', -0.42, -0.27, 0.84, 0.018)
  for (let i = 0; i < 4; i++) bar(c, '#f2ebd7', -0.42 + i * 0.28, -0.254, 0.018, 0.61)
  for (let i = 0; i < 3; i++) {
    bar(c, '#313941', -0.36 + i * 0.28, -0.232, 0.157, 0.038)
    bar(c, '#f7bd57', -0.36 + i * 0.28, -0.251, 0.157, 0.038)
  }
  c.restore()
  const charger = () => {
    const q = project(-0.285, -0.37, turn)
    prism(c, q.x, q.y, 9, 9, 21, '#b8c9ce', '#91b1ba', '#446879')
    prism(c, q.x, q.y - 9, 10, 10, 9, '#12333d', '#134d60', '#153141')
    bar(c, '#7cffe1', q.x - 4, q.y - 16, 8, 3)
    glow(c, '#6bffebb3', q.x, q.y - 14, 10)
    const lamp = project(0.265, -0.37, turn)
    const tx = lamp.x + 12,
      ty = lamp.y - 42
    segment(c, '#263951', 3.6, lamp.x, lamp.y, lamp.x, ty + 2, tx, ty)
    segment(c, '#9dabb2', 1, lamp.x - 1, lamp.y, lamp.x - 1, ty + 2)
    bar(c, '#ffeabd', tx - 8, ty, 12, 3)
    glow(c, '#ffc76577', tx - 1, ty + 3, 17)
  }
  const red = () => car(c, 0.278, 0.065, turn, '#f2774d', '#ba432c')
  const silver = () => car(c, -0.278, 0.064, turn, '#ecf3f0', '#adb9c2')
  if (turn === 0 || turn === 3) charger()
  if (turn < 2) {
    silver()
    red()
  } else {
    red()
    silver()
  }
  if (turn === 1 || turn === 2) charger()
}

// A company pennant on the terrace, with independent ripples at the free edge.
export function pennant(c: Ctx, cell: Cell, turn: number, t: number, storm: boolean) {
  const p = project(-0.29, 0.195, turn, 0.835)
  const color = cell.owner?.primary ?? '#3cb9a3'
  const highlight = cell.owner?.accent ?? '#ffbf63'
  const x = p.x,
    y = p.y - 37
  oval(c, '#182c3d', x, p.y, 4.5, 2.4)
  segment(c, '#254258', 2.5, x, p.y, x, y)
  segment(c, '#ecf6e5', 1, x - 0.7, p.y, x - 0.7, y)
  oval(c, '#ffd88e', x, y, 2, 2)
  const speed = t * (storm ? 7 : 3.2)
  let left = y + 3
  for (let i = 0; i < 6; i++) {
    const u = x + 5 * i
    const right = y + 3 + (i + 1) * (0.5 + Math.sin(i - speed) * (storm ? 0.72 : 0.4))
    polygon(c, color, u, left, u + 5.4, right, u + 5.4, right + 16, u, left + 16)
    polygon(
      c,
      right > left ? '#0a203747' : '#ffffff38',
      u,
      left,
      u + 5.4,
      right,
      u + 5.4,
      right + 16,
      u,
      left + 16,
    )
    segment(c, highlight, 2.4, u, left + 13, u + 5.4, right + 13)
    if (i === 1) polygon(c, '#fff8e5', u, left + 6, u + 4, right + 2, u + 8, right + 6, u + 4, right + 10)
    left = right
  }
}

// Window light follows the façade slant and moves with the building. Draw it
// before the next parcel, so a nearer building can occlude its neighbors.
export function afterHours(c: Ctx, cell: Cell, turn: number, t: number, night: number) {
  if (cell.disabled) return
  c.save()
  c.globalAlpha = night
  if (cell.kind === 'office') {
    for (const side of [-1, 1]) {
      c.save()
      c.transform(side, -0.5, 0, 1, 0, 30)
      for (let row = 1; row <= 4; row++) {
        if (row === 4 && cell.owner && side === (turn % 2 ? -1 : 1)) continue
        const y = -row * 13.33 - 18
        for (let col = 0; col < 6; col++) {
          if ((5 * col + 3 * row + side + turn + 2) % 7 > 2) continue
          const x = col * 8.4 + 5
          bar(c, row === 2 ? '#97e4ffb5' : '#ffb25cb6', x, y, 6.5, 8.4)
          bar(c, '#fff1bb', x, y, 6.5, 1.7)
        }
      }
      const x = ((t * 6) % 43) + 5
      bar(c, '#1b3247ba', x, -53, 3.2, 6)
      oval(c, '#132838b3', x + 1.6, -54, 1.6, 2)
      c.restore()
    }
    const beacon = project(-0.25, -0.25, turn, 0.819)
    if (Math.sin(t * 2.4) > 0.5) glow(c, '#fd6a55dd', beacon.x, beacon.y - 27, 12)
  }
  if (cell.kind === 'hall' && (turn === 0 || turn === 3)) {
    c.transform(turn ? 1 : -1, -0.5, 0, 1, 0, 35)
    for (const x of [15, 30, 45]) {
      bar(c, '#fff1bf', x, -23, 9, 2.3)
      polygon(c, '#ffc7694d', x, -20, x + 9, -20, x + 14, -3, x - 4, -3)
    }
  }
  c.restore()
}

// The survey flight follows an ellipse in site coordinates, so rotating the
// camera does not reset the patrol or move the drone to a different parcel.
export function patrol(width: number, height: number, turn: number, t: number) {
  const a = t * 0.21
  const x = (width * 0.5 - 1.25) * Math.cos(a)
  const y = (height * 0.5 - 1.25) * Math.sin(a)
  const id = Math.floor(y + height / 2) * width + Math.floor(x + width / 2)
  const radius = 1.67 + 0.04 * Math.sin(t * 2.3)
  const heading = Math.atan2((height - 2.5) * Math.cos(a), -(width - 2.5) * Math.sin(a))
  return {
    id,
    heading: heading + (Math.PI * turn) / 2,
    ground: project(x, y, turn),
    body: project(x, y, turn, radius),
  }
}

export function aircraft(c: Ctx, flight: ReturnType<typeof patrol>, t: number) {
  const { body, heading } = flight
  const ca = Math.cos(heading),
    sa = Math.sin(heading)
  c.save()
  c.translate(body.x, body.y)
  c.rotate(Math.sin(t * 1.72) * 0.047)
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) {
      const dx = 13 * (ca * a - sa * b),
        dy = 13 * (sa * a + ca * b)
      const x = dx - dy,
        y = (dx + dy) * 0.5
      const led = b > 0 ? '#ff7543' : '#64ffe3'
      segment(c, '#183142', 4, 0, 0, x, y)
      segment(c, '#afbfc8', 1.8, 0, -1, x, y - 1)
      oval(c, '#152b41', x, y - 2, 4, 4.2)
      oval(c, led, x, y, 2, 1.2)
      oval(c, '#1124318c', x, y - 6, 12, 6)
      oval(c, '#dde9ec54', x, y - 6.6, 11.8, 5.9)
      const u = Math.cos(18 * t + a * b) * 11,
        v = Math.sin(18 * t + a * b) * 5.5
      segment(c, '#dbe8e8b3', 2, x - u, y - 6 - v, x + u, y - 6 + v)
      oval(c, '#f1f4f2', x, y - 6, 2.2, 1.7)
    }
  }
  for (const dx of [-6, 6]) {
    segment(c, '#102a3d', 2, dx, 0, dx * 1.6, 11, dx * 1.6 + 5, 9)
  }
  oval(c, '#163047', 0, 7, 5, 5)
  oval(c, '#74d0e5', 2, 8, 2.6, 2.2)
  prism(c, 0, 4, 12, 12, 9, '#fff8ec', '#839ca7', '#516478')
  prism(c, 0, -5, 8, 8, 2, '#ffb551', '#ad4625', '#ac5d2a')
  c.restore()
}

// A narrow specular streak under each wet-road light, with small impact
// ripples confined to the street. Render before the vehicle layer.
export function wetRoad(c: Ctx, id: number, turn: number, t: number) {
  if (id % 2 === 1) {
    const light = project(-0.22, -0.43, turn)
    const x = light.x - 5,
      y = light.y
    glow(c, '#ffda892c', x, y + 6, 20, 1.35)
    for (let i = 0; i < 6; i++) {
      const sy = y + 1.2 + i * 3.2
      const w = 7 + 2.5 * Math.sin(t * 8 + i)
      bar(c, i % 2 ? '#f1d39c79' : '#fff4cb97', x - w * 0.5, sy, w, 1.4)
    }
  }
  for (let i = 0; i < 3; i++) {
    const k = i * 0.333 + t * 1.7 + 0.51 * id
    const u = k % 1
    const a = (Math.floor(k) + id * 0.7 + i * 0.67) * 3.51
    const x = Math.cos(a) * 28,
      y = Math.sin(a) * 14
    c.beginPath()
    c.ellipse(x, y, u * 7, u * 3.5, 0, 0, Math.PI * 2)
    c.strokeStyle = u < 0.55 ? '#e1ebfa6c' : '#d8eaf927'
    c.lineWidth = 1.5
    c.stroke()
  }
}
