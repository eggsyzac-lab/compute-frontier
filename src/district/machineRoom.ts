import { bar, glow, label, linear, oval, polygon, segment, TAU, type Ctx } from './brush'
import { project, U, type View } from './plan'
import type { DistrictProps } from './types'

// The four physical walls are ordered clockwise, beginning with the north wall.
// Only the far two are visible in this cutaway. Measure all wall fixtures in
// local coordinates so a door or fan changes sides, never rooms, on rotation.
function wall(c: Ctx, w: number, h: number, sign: number, turn: number) {
  const start = project(-w / 2, -h / 2)
  const len = U * (sign > 0 ? w : h)
  c.save()
  c.translate(start.x, start.y)
  c.transform(sign, 0.5, 0, 1, 0, 0)
  if (sign < 0) {
    c.translate(len, 0)
    c.scale(-1, 1)
  }
  return { len, side: ((sign > 0 ? 4 : 7) - turn) & 3 }
}

const duct = '#263945',
  brass = '#ef9f4e',
  pale = '#cad8dc',
  steel = '#768e9a'
const fanStations = [1.5, 2.5, 6.5, 7.5]

// All static work below is part of the terrain bake. Per-frame cost is
// limited to a few rotor discs and the indicator lights in the control room.
function casing(c: Ctx, x: number, y: number, w: number, h: number) {
  bar(c, '#0b1c29ac', x + 3, y + 5, w, h)
  bar(c, '#1c3342', x, y, w, h)
  bar(c, linear(c, x, y, w, 0, steel, pale, '#91a6af', '#5b7786'), x + 1, y + 1, w - 2, h - 3)
  bar(c, '#d7e5e8', x + 1, y + 1, w - 2, 2)
  bar(c, '#263d4b', x + 4, y + 5, w - 8, h - 10)
}

function intake(c: Ctx, x: number, accent: string) {
  casing(c, x - 38, -102, 76, 86)
  const y = -61
  oval(c, '#101d28', x, y, 32, 32)
  oval(c, '#6f8894', x, y, 30, 30)
  oval(c, '#112533', x, y, 28, 28)
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) oval(c, '#b8c9d0', x + i * 28, y + j * 31, 1.6, 1.6)
    bar(c, '#151e24', x + i * 17 - 11, -29, 22, 5)
    bar(c, i < 0 ? accent : '#b8ecdc', x + i * 17 - 9, -28, 18, 2)
  }
}

function rotor(c: Ctx, x: number, t: number, low: boolean) {
  c.save()
  c.translate(x, -61)
  c.rotate(t)
  c.beginPath()
  for (let i = 0; i < 6; i++) {
    c.moveTo(3, -2)
    c.lineTo(14, -8)
    c.lineTo(25, -8)
    c.lineTo(26, 2)
    c.lineTo(16, 5)
    c.lineTo(4, 3)
    c.closePath()
    c.rotate(TAU / 6)
  }
  c.fillStyle = '#758e9f'
  c.fill()
  if (!low) {
    c.strokeStyle = '#132731'
    c.lineWidth = 1
    c.stroke()
    c.beginPath()
    for (const radius of [15, 23]) {
      c.moveTo(radius, 0)
      c.arc(0, 0, radius, 0, TAU)
    }
    c.strokeStyle = '#192f3ebd'
    c.lineWidth = 1.5
    c.stroke()
  }
  oval(c, '#172735', 0, 0, 8, 8)
  oval(c, '#b4c3c3', 0, 0, 6, 6)
  oval(c, '#516a78', 0, 0, 3, 3)
  c.restore()
}

// A recessed operations gallery sits behind tinted, divided glass.
function gallery(c: Ctx, x: number, accent: string, advanced: boolean) {
  c.save()
  c.translate(x, -99)
  casing(c, 0, -3, 226, 89)
  bar(c, linear(c, 0, 0, 0, 76, '#102332', '#264759', '#47717c'), 6, 3, 214, 77)
  for (let i = 0; i < 3; i++) {
    const x = 14 + 71 * i
    bar(c, '#172e3b', x, 13, 59, 40)
    bar(c, '#0e2335', x + 2, 16, 55, 33)
    bar(c, i === 1 ? brass : accent, x + 5, 19, 27, 3)
    for (let n = 0; n < 7; n++) {
      const height = 7 + Math.floor(Math.sin(n * 1.7 + i) * 4 + n)
      bar(c, i === 2 ? '#7cacca' : '#3eaea9', x + 5 + n * 7, 46 - height, 5, height)
    }
    segment(c, '#abc7cd', 2, x + 9, 5, x + 48, 5)
    glow(c, '#8adcf139', x + 25, 20, 52)
    // Partitioned desks, task monitors and chair backs behind the window.
    bar(c, '#0b1e2c', x + 20, 46, 32, 20)
    bar(c, advanced ? '#7fd2d4' : '#347591', x + 22, 48, 28, 15)
    bar(c, '#9ac2ce', x + 23, 49, 12, 2)
    bar(c, '#adcdda', x + 1, 66, 60, 3)
    bar(c, '#0f2332', x + 5, 69, 52, 11)
    bar(c, '#102538', x + 8, 56, 19, 24)
    bar(c, '#3f5c68', x + 9, 56, 17, 3)
    const dx = x - 6
    polygon(c, '#c5f5ff1f', dx, 3, dx + 17, 3, dx + 59, 80, dx + 44, 80)
    polygon(c, '#e5faff14', dx + 23, 3, dx + 29, 3, dx + 67, 80, dx + 62, 80)
    bar(c, '#081c2d', dx - 2, 2, 5, 78)
    bar(c, '#b4c5ce', dx - 2, 2, 1, 78)
  }
  bar(c, '#aadcf02d', 8, 5, 211, 75)
  bar(c, '#bbd3d8', 0, 79, 226, 3)
  c.restore()
}

function doors(c: Ctx, cx: number) {
  casing(c, cx - 53, -98, 106, 100)
  for (const s of [-1, 1]) {
    const x = cx + (s > 0 ? 1 : -47)
    bar(c, linear(c, x, 0, 46, 0, '#607a88', '#9bafb6', '#b4c3c7', '#718895'), x, -83, 46, 82)
    bar(c, '#506471', x + 4, -15, 38, 14)
    bar(c, '#203446', x + 9, -75, 28, 26)
    bar(c, '#3c6376', x + 11, -73, 24, 21)
    polygon(c, '#bddce351', x + 11, -73, x + 19, -73, x + 32, -52, x + 24, -52)
    bar(c, '#c37132', x, -44, 46, 8)
    bar(c, '#263848', cx + 7 * s - 2, -47, 5, 20)
    bar(c, '#e1ebee', cx + 7 * s - 2, -47, 2, 18)
  }
  bar(c, '#b9edc6', cx - 18, -91, 36, 4)
  glow(c, '#7befcf82', cx, -91, 34, 0.34)
  bar(c, '#192b39', cx + 49, -56, 12, 23)
  bar(c, '#80daba', cx + 51, -53, 8, 9)
}

function valve(c: Ctx, x: number, y: number) {
  oval(c, '#2e434e', x + 1, y + 2, 12, 12)
  oval(c, '#d56345', x, y, 11, 11)
  oval(c, '#712e21', x, y, 8, 8)
  segment(c, '#f59565', 3, x - 9, y, x + 9, y)
  segment(c, '#f59565', 3, x, y - 9, x, y + 9)
  oval(c, pale, x, y, 3, 3)
}

// Chilled supply and warm return. A raised coupler at each joint overlaps
// the pipe jacket to keep even the half-resolution bake legible.
function manifolds(c: Ctx, centre: number, accent: string) {
  casing(c, centre - 69, -103, 138, 94)
  for (const s of [-1, 1]) {
    const x = centre + 32 * s
    const color = s > 0 ? '#d16c43' : accent
    bar(c, linear(c, x - 10, 0, 20, 0, '#142c38', color, color, '#193340'), x - 10, -117, 20, 113)
    bar(c, '#e4fcf893', x - 6, -117, 2, 109)
    for (const y of [-92, -62, -28]) {
      bar(c, duct, x - 14, y, 28, 9)
      bar(c, steel, x - 14, y + 1, 25, 6)
      bar(c, pale, x - 10, y + 1, 9, 6)
    }
    valve(c, x, -44)
    oval(c, duct, x, -74, 12, 12)
    oval(c, '#e9e5da', x, -74, 9, 9)
    segment(c, '#993825', 2, x, -74, x + 5 * s, -80)
    oval(c, '#293d45', x, -74, 2, 2)
  }
}

function electrical(c: Ctx, x: number, accent: string) {
  casing(c, x - 57, -102, 114, 93)
  for (let i = 0; i < 3; i++) {
    const xx = x - 50 + i * 34
    bar(c, linear(c, xx, -95, 0, 80, '#d3dad6', '#8096a0'), xx, -95, 32, 80)
    bar(c, duct, xx + 4, -87, 24, 18)
    bar(c, i === 0 ? brass : accent, xx + 7, -84, 18, 8)
    bar(c, duct, xx + 26, -53, 3, 16)
    for (let j = 0; j < 5; j++) bar(c, '#354f5b', xx + 6, -34 + j * 3.2, 17, 2)
    if (i === 1) {
      polygon(c, '#ffbe59', xx + 7, -43, xx + 16, -61, xx + 25, -43)
      segment(c, duct, 2, xx + 18, -57, xx + 14, -51, xx + 18, -51, xx + 15, -46)
    }
  }
}

function serviceWall(c: Ctx, len: number, sign: number, accent: string, level: number) {
  // Standing-seam steel wall, cable tray, insulated coolant main and light bar.
  const H = 131 + (level >= 5 ? 8 : 0)
  const edge = sign < 0 ? 0 : len
  polygon(c, '#77909a', 0, -H, 17 * sign, -H - 17, len + 17 * sign, -H - 17, len, -H)
  polygon(c, '#334e60', edge, -H, edge + 17 * sign, -H - 17, edge + 17 * sign, -17, edge, 0)
  bar(c, '#112432', 0, -H, len, H)
  for (let x = 0; x < len; x += U) {
    bar(c, linear(c, x, 0, U, 0, '#536f7c', '#a3b3b7', '#788d9a'), x + 1, -H + 4, U - 3, H - 5)
    for (let i = 0; i < 6; i++) bar(c, '#375668', x + 12, -42 + i * 3.5, 55, 2)
    for (const j of [7, 72]) {
      bar(c, '#405b69', x + j, -92, 2, 65)
      bar(c, '#58717d', x + j, -24, 2, 3)
    }
    if (x % (3 * U) === 0) {
      bar(c, duct, x, -H, 10, H)
      bar(c, pale, x + 1, -H, 4, H)
      bar(c, brass, x + 1, -80, 8, 31)
    }
  }
  bar(c, duct, 0, -14, len, 14)
  bar(c, accent, 0, -10, len, 3)
  bar(c, '#c0674e', 0, -5, len, 3)
  bar(c, '#122b39', 0, -H, len, H - 107)
  bar(c, '#0b2031a6', 0, -108, len, 7)
  for (let x = 0; x < len; x += 20) bar(c, '#8297a3', x, -H, 4, H - 108)
  for (const [i, col] of [brass, accent, steel].entries()) {
    const y = -H + 5 + i * 6
    bar(c, col, 0, y, len, 5)
    bar(c, '#f3f6e37b', 0, y, len, 1.5)
  }
  if (level >= 5) {
    // The upgraded feed has a parallel supply above the access rail.
    bar(c, linear(c, 0, -H + 23, 0, 8, '#134155', accent, '#c0e9e9', '#194657'), 0, -H + 23, len, 8)
    for (let x = 0; x < len; x += U) bar(c, '#24353d', x + 36, -H + 23, 11, 8)
  }
  bar(c, '#adc1c6', 0, -H, len, 3)
  for (let x = 0; x < len; x += U) {
    bar(c, duct, x, -H, 10, H - 103)
    bar(c, '#738e9f', x + 1, -H, 6, H - 104)
  }
}

export function fitOut(c: Ctx, w: number, h: number, turn: number, accent: string, p: DistrictProps) {
  for (const sign of [-1, 1]) {
    const { len, side } = wall(c, w, h, sign, turn)
    serviceWall(c, len, sign, accent, p.level ?? 0)
    if (side % 2) {
      for (const n of fanStations) intake(c, n * U, accent)
      manifolds(c, 4.5 * U, accent)
      electrical(c, len - U, accent)
    } else {
      const x = side === 2 ? 1.25 * U : 1.1 * U
      casing(c, x, -96, 212, 76)
      bar(c, accent, x + 5, -91, 8, 66)
      label(c, 'DATA CENTER', '#f6f2e8', x + 112, -66, 25)
      const city = (p.city || 'Frontier').toUpperCase().slice(0, 16)
      label(c, city, '#b9dce0', x + 112, -39, 14)
      gallery(c, 8.2 * U, accent, (p.level ?? 0) > 4)
      doors(c, (side === 2 ? 6.5 : 5.5) * U)
      if (side === 0) electrical(c, 7 * U, accent)
      else manifolds(c, 4.65 * U, accent)
    }
    gantry(c, len, p.level ?? 0, accent)
    c.restore()
  }
}

export function machineRoom(c: Ctx, p: DistrictProps, v: View, t: number, low: boolean) {
  const w = v.turn & 1 ? p.height : p.width
  const h = v.turn & 1 ? p.width : p.height
  for (const sign of [-1, 1]) {
    const { side } = wall(c, w, h, sign, v.turn)
    if (side % 2) {
      for (const n of fanStations) rotor(c, n * U, (p.active ? 3.4 : 1.55) * t * (n < 4 ? 1 : -1) + n, low)
    } else if (!low) {
      for (let i = 0; i < 3; i++) {
        const x = 8.2 * U + 21 + i * 71
        if (i !== 1) operator(c, x, t, i)
        const progress = (t * (0.38 + i * 0.04) + i * 0.25) % 1
        bar(c, '#bcf6eeab', x + progress * 43, -74, 2, 20)
      }
    }
    c.restore()
  }
}

// A segmented steel gantry above the rear wall. It lives in the terrain
// texture, behind all walkable cells. The suspended task lights illuminate
// the exposed aisle while leaving interactive equipment unobstructed.
function gantry(c: Ctx, len: number, level: number, accent: string) {
  const y = level >= 5 ? -156 : -148
  bar(c, '#203642', 2, y, len - 4, 21)
  bar(c, '#9faeb1', 2, y, len - 4, 3)
  bar(c, '#536a7b', 2, y + 3, len - 4, 10)
  bar(c, '#c9d6d7', 2, y + 13, len - 4, 2)
  bar(c, '#66808f', 2, y + 17, len - 4, 2)
  for (let x = 12; x < len - 17; x += 16) {
    bar(c, '#173242', x, y + 5, 11, 6)
    bar(c, accent, x + 1, y + 8, 9, 2)
  }
  for (let x = 0; x < len; x += U * 2) {
    bar(c, '#263845', x, y - 2, 12, 31)
    bar(c, '#d3c9b3', x + 1, y - 2, 6, 28)
    bar(c, '#ffa557', x + 1, y + 12, 6, 8)
    const k = x + 82
    segment(c, '#273948', 4, k - 35, y + 15, k - 27, y + 37, k + 29, y + 37, k + 35, y + 15)
    bar(c, '#243643', k - 58, y + 28, 116, 12)
    bar(c, '#728995', k - 58, y + 29, 116, 3)
    bar(c, '#ddfcff', k - 55, y + 35, 110, 5)
    bar(c, '#ffffff', k - 50, y + 38, 100, 3)
    glow(c, '#a8f5ffa1', k, y + 41, 90, 0.28)
    polygon(
      c,
      linear(c, 0, y + 38, 0, 165, '#bceff844', '#bceff810', '#bceff800'),
      k - 51,
      y + 41,
      k + 51,
      y + 41,
      k + 96,
      51,
      k - 91,
      51,
    )
  }
}

// Operators under the observation-deck glazing. A slight nod and the changing
// console light are seen through the reflection on the window.
function operator(c: Ctx, x: number, time: number, index: number) {
  const dip = Math.sin(time * 1.3 + index * 2.8) * 1.2
  const y = -47 + dip
  c.save()
  c.translate(x + 10, y)
  bar(c, '#152838', -8, 6, 17, 17)
  oval(c, '#314f67', 0, 9, 11, 7)
  oval(c, index === 0 ? '#c09068' : '#966244', 2, -1, 8, 9)
  oval(c, '#182535', -1, -4, 8, 8)
  segment(c, '#62798c', 1.6, -7, -3, -7, -10, 4, -11, 6, -5)
  oval(c, '#0f2030', 2, -2, 4, 5)
  oval(c, '#7e9bb2', 3, -3, 2.5, 3.5)
  segment(c, '#142838', 1.6, 3, 0, 10, 6, 13, 5)
  bar(c, '#1b3749', -11, 10, 19, 10)
  bar(c, '#87b5c7', -10, 11, 17, 1.6)
  glow(c, '#8de1ff39', 7, 0, 28)
  c.restore()
}
