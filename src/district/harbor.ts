import { commuters } from './skyline'
import { bar, glow, linear, oval, polygon, prism, random, segment, type Ctx } from './brush'
import { U, V } from './plan'
import { region } from './regions'
import type { DistrictProps } from './types'

function tank(c: Ctx, x: number, y: number, r: number, h: number) {
  c.save()
  c.translate(x, y)
  oval(c, '#10222c64', 15, 4, r + 18, r * 0.55)
  const steel = linear(c, -r, 0, r * 2, 0, '#a39a82', '#f3e6ce', '#bdc3bc', '#738391', '#435862')
  oval(c, '#273441', 0, 2, r + 3, r * 0.5)
  oval(c, steel, 0, 0, r, r * 0.5)
  bar(c, steel, -r, -h, 2 * r, h)
  for (let i = 0; i < 2; i++) {
    const y = (-(i + 1) * h) / 3
    c.beginPath()
    c.ellipse(0, y, r - 1, r * 0.5, 0, 0, Math.PI)
    c.strokeStyle = i ? '#b75932' : '#30485866'
    c.lineWidth = i ? 5 : 1
    c.stroke()
  }
  oval(c, '#52626a', 0, -h, r, r * 0.5)
  oval(c, '#d8d5bf', 0, -h - 2, r - 1, r * 0.48)
  oval(c, '#958e82', 0, -h - 2, r - 6, r * 0.41)
  oval(c, '#bbbbae', 1, -h - 1, r - 7, r * 0.39)
  oval(c, '#4f5b60', 4, -h - 2, 6, 3)
  oval(c, '#dcd8c1', 4, -h - 5, 6, 3)
  for (const col of [-6, 6]) bar(c, '#485966', col, -h + r * 0.5 - 8, 2, h + 7)
  for (let i = 0; i < h + 6; i += 5) bar(c, '#657074', -6, r * 0.5 - i, 12, 1.6)
  c.restore()
}

function boxes(c: Ctx, x: number, y: number, count: number, seed: number) {
  const rnd = random(seed)
  for (let i = 0; i < count; i++) {
    const colors = [
      ['#ca7651', '#a2462d', '#783020'],
      ['#558891', '#35646d', '#29404f'],
      ['#b8b7a6', '#8b9595', '#566369'],
      ['#e5a140', '#bc7833', '#83442e'],
    ][Math.floor(rnd() * 4)]
    for (let n = 0; n < 1 + ((i + seed) % 2); n++) {
      const a = x - i * 27,
        b = y + i * 13.5 - n * 21
      prism(c, a, b, 66, 24, 21, colors[0], colors[1], colors[2])
      for (let j = 0; j < 12; j++) {
        const tx = a - 41 + j * 5.2,
          ty = b - 8 + j * 2.6
        bar(c, '#0f2b3f40', tx, ty - 21, 2, 18)
      }
      segment(c, '#ffecb875', 1.1, a - 44, b - 31, a + 21, b + 1, a + 44, b - 10)
      bar(c, '#142c3f85', a + 32, b - 6, 2.5, 19)
      bar(c, '#c4c2aa', a + 34, b - 9, 1.1, 19)
    }
  }
}

function dock(c: Ctx, x: number, y: number, w: number, d: number, seed: number, wet: boolean) {
  const rnd = random(seed)
  c.save()
  c.translate(x, y)
  prism(c, 0, 16, w + 18, d + 24, 4, '#1026395c', '#0e122444', '#0c1c2c50')
  prism(c, 0, 6, w, d, 32, '#686e70', '#3f505b', '#213947')
  prism(c, 0, -24, w + 5, d + 5, 6, '#90918c', '#a4aba7', '#677780')
  for (const side of [1, -1]) {
    c.save()
    const length = side === 1 ? d : w
    c.translate((w - d) * 0.5, (w + d) * 0.25)
    c.transform(side, -0.5, 0, 1, 0, 0)
    for (let i = 1; i < length; i += 18) {
      bar(c, '#27343e', i, -21, 6, 27)
      bar(c, '#a9aba1', i, -21, 1.3, 24)
      bar(c, '#efad4a', i, -33, 9, 5)
      bar(c, '#323e45', i + 9, -33, 9, 5)
      if (wet) {
        const stroke = 9 + rnd() * 36
        bar(c, '#0b212d70', i, 6, 12, stroke)
        bar(c, '#fffbda85', i, 6, 8, 1.7)
      }
    }
    c.restore()
  }
  c.restore()
}

// Shore power for the freight terminal. The service bay sits on the outboard
// apron, outside the buildable land. A trellis carries the three phases above
// the switchgear and drops them to the ceramic bushings on both transformers.
function shorePower(c: Ctx) {
  c.save()
  c.translate(-114, 131)
  prism(c, 4, 2, 101, 63, 3, '#23323c88', '#263844', '#36424a')
  prism(c, 0, 0, 101, 61, 4, '#aea696', '#53636d', '#3c5059')
  c.save()
  c.transform(1, 0.5, -1, 0.5, 0, -4)
  bar(c, '#767e7b', -45, -27, 90, 54)
  for (let i = -46; i <= 44; i += 9) {
    bar(c, '#203342', i, 24, 9, 5)
    bar(c, '#f9b536', i, 24, 4.5, 5)
  }
  c.restore()
  // Two lattice poles under the aluminum crossarms.
  for (const direction of [-1, 1]) {
    c.save()
    c.translate(direction * 43 + 20, direction * 21.5 - 14)
    prism(c, 0, 0, 10, 10, 4, '#ece9d1', '#8396a0','#496273')
    for (let i = 0; i < 5; i++) {
      const y = -14 * i - 4
      const r = 5 - i * 0.45
      segment(c, '#193143', 2.1, -r, y, 0.45 - r, y - 14, r - 0.45, y - 14, r, y)
      segment(c, '#7d9eab', 1.2, -r, y, r - 0.45, y - 14)
      segment(c, '#243f51', 1.2, r, y, 0.45 - r, y - 14)
    }
    prism(c, 0, -70, 6, 36, 4, '#d8ddcd', '#8295a0', '#2e454e')
    for (let i = -1; i <= 1; i++) {
      const x = i * 13, y = -74 - x * 0.5
      bar(c, '#2d4346', x - 1, y - 11, 2, 11)
      for (let j = 0; j < 4; j++) oval(c, j % 2 ? '#aa583c' : '#da9259', x, y - 2 - 2 * j, 2.5, 1)
    }
    c.restore()
  }
  for (const side of [-1, 1]) {
    const x = 20 * side - 4, y = side * 10 - 1
    prism(c, x, y, 33, 32, 24, '#738995','#526477','#334855')
    for (let i = -12; i <= 12; i += 4) {
      const a = x + 17 + i, b = y + 8 - i * 0.5
      bar(c, '#152935', a, b - 21, 2.6, 17)
      bar(c, '#9ab0b8', a + 1.5, b - 21, 1, 17)
    }
    prism(c, x, y - 21, 36, 34, 3, '#9daeb2','#526477','#334855')
    for (let j = -1; j <= 1; j++) {
      const a = x + j * 11, b = y - 24 - j * 5.5
      bar(c, '#32465b', a - 1.8, b - 15, 3.6, 15)
      for (let k = 0; k < 4; k++) {
        oval(c, '#202e38', a, b - k * 3, 4, 2)
        oval(c, '#657784', a, b - k * 3 - 1, 4, 1.3)
      }
      // Intersect the hanging conductor instead of ending the feeder in midair.
      const t = (a + 9 - (20 + j * 13 - 43)) / 86
      const joint = -120.5 - j * 6.5 + 43 * t + 26 * t * (1 - t)
      segment(c, '#704022', 1.45, a, b - 15, a + 9, b - 24, a + 9, joint)
      oval(c, '#c28548', a + 9, joint, 2, 2)
    }
    polygon(c, '#f3af46', x - 14, y + 8, x - 23, y + 4, x - 19, y - 5)
    segment(c, '#152935', 1.2, x - 18, y - 1, x - 20, y + 1, x - 18, y + 2, x - 20, y + 4)
  }
  for (let j = -1; j <= 1; j++) {
    const x = 20 + j * 13, y = -99 - j * 6.5
    c.beginPath()
    c.moveTo(x - 43, y - 21.5)
    c.quadraticCurveTo(x, y + 13, x + 43, y + 21.5)
    c.strokeStyle = '#273238'
    c.lineWidth = 1.35
    c.stroke()
  }
  c.restore()
}

// Outlying service berths. All geometry here lies outside of the service
// grid. The same industrial structures back onto road in inland climates.
export function harbor(c: Ctx, w: number, h: number, seed: number, p: DistrictProps) {
  const span = ((w + h) * U) / 2
  const wet = ['tropics', 'coast'].includes(region(p))
  const rnd = random(seed)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    c.translate(span - 52, 43 + side * (w - h) * V * 0.5)
    dock(c, -86, 149, 178, 82, seed, wet)
    dock(c, 73, 146, 320, 235, seed + 5, wet)
    c.save()
    c.translate(-83, 119)
    c.transform(1, 0.5, -1, 0.5, 0, 0)
    for (let j = -66; j < 61; j += 19) {
      bar(c, '#464e50', j, -37, 15, 69)
      bar(c, '#6e7777', j + 1, -35, 13, 65)
      bar(c, '#e6d8bd', j + 1, -35, 2, 65)
    }
    bar(c, '#f6bc66', -77, -39, 149, 4)
    c.restore()
    c.save()
    c.translate(62, 110)
    c.transform(1, 0.5, -1, 0.5, 0, 0)
    bar(c, '#616768', -159, -106, 308, 212)
    for (let i = 0; i < 20; i++) {
      bar(c, '#f4db988e', -141 + i * 15, -90, 7, 1.6)
      bar(c, '#e3debf52', -145 + i * 15, 100, 9, 2)
    }
    for (let j = -88; j < 85; j += 28) {
      bar(c, '#14324849', -150, j, 300, 1.2)
    }
    for (let j = 0; j < 400; j++) {
      bar(c, rnd() < 0.36 ? '#f0dcb92e' : '#0013252a', rnd() * 282 - 136, rnd() * 182 - 91, 4, 1.8)
    }
    c.restore()
    if (side === 1) {
      tank(c, -11, 72, 40, 54)
      tank(c, 72, 107, 40, 54)
      tank(c, -9, 139, 40, 54)
      for (let i = 0; i < 3; i++) {
        const x = 118 + i * 25,
          y = 157 - i * 11
        const steel = linear(c, x - 5, y, 10, 0, '#efe2c7', '#aaa6a1', '#44525e')
        bar(c, steel, x - 5, y - 96, 10, 96)
        oval(c, '#3b4751', x, y - 96, 5, 2.5)
        for (let j = 0; j < 4; j++) bar(c, '#b24933', x - 5, y - 93 + j * 14, 10, 7)
      }
      prism(c, 116, 169, 108, 91, 32, '#bebdb4', '#8c8985', '#495b65')
      for (let i = 0; i < 4; i++)
        prism(c, 86 + i * 23, 113 + i * 11.5, 18, 53, 6, '#6f8388', '#213d4c', '#3b545f')
      for (let i = 0; i < 3; i++) {
        const b = i * 7
        segment(c, '#384a52', 6, -156, 97 + b, -53, 149 + b, -44, 144 + b, 85, 208 + b)
        segment(c, i === 2 ? '#cc8d57' : '#dddbc5', 3, -156, 95 + b, -53, 147 + b, -44, 142 + b, 85, 206 + b)
      }
    } else {
      boxes(c, 11, 39, 4, 472)
      boxes(c, 97, 82, 5, 256)
      boxes(c, 176, 136, 5, 33)
      boxes(c, 67, 155, 3, 714)
      shorePower(c)
      for (const i of [0, 1, 2]) {
        const a = 67 + i * 52,
          b = 145 + i * 26
        segment(c, '#39434e', 7, a, b, a + 62, b - 105, a + 95, b - 68)
        segment(c, '#cd562e', 10, a, b, a + 24, b - 89, a + 81, b - 59, a + 95, b - 48)
        segment(c, '#ffb554', 2.1, a - 3, b - 3, a + 21, b - 92, a + 83, b - 61)
        segment(c, '#324858', 1.6, a - 42, b - 128, a + 32, b - 149, a + 93, b - 63)
        segment(c, '#bc4a32', 8, a - 42, b - 128, a + 94, b - 60)
        segment(c, '#f6a54f', 2.5, a - 42, b - 131, a + 94, b - 63)
        bar(c, '#9f4830', a + 29, b - 150, 6, 63)
        prism(c, a + 19, b - 82, 23, 18, 19, '#f5bc6b', '#bb642e', '#294455')
        segment(c, '#2f373f', 1.5, a - 32, b - 121, a - 32, b - 71)
        bar(c, '#f89c44', a - 35, b - 74, 8, 5)
      }
    }
    c.restore()
  }
}

export function causeway(c: Ctx, w: number, h: number, t: number, night: number) {
  const span = ((w + h) * U) / 2
  const x = span * 0.55,
    y = (w + h) * V * 0.5 - x * 0.5 + (w - h) * V * 0.5
  for (let i = 0; i < 4; i++) {
    const d = i % 2 === 0
    const v = (t * 73 + 231 * i) % 500
    const pos = d ? v : 500 - v
    if (pos < 20 || pos > 464) continue
    const a = x + pos + (d ? -11 : 19),
      b = y + pos * 0.5 + (d ? 5 : -9)
    prism(c, a, b, 26, 12, 9, i === 0 ? '#d66431' : '#d5ded6', i === 0 ? '#984029' : '#91a1a7', '#30414d')
    prism(c, a + (d ? 15 : -15), b + (d ? 7.5 : -7.5), 9, 12, 7, '#56929b', '#40606d', '#30414d')
    if (night > 0.12) glow(c, '#ffcf6bbf', a + (d ? 21 : -21), b + (d ? 10 : -10), 11)
  }
}

// Parallax layer at bridge distance. Timings are in scene seconds so the
// changing frame cap does not alter the apparent speed of the commuter ferry.
export function shoreline(c: Ctx, w: number, h: number, t: number, p: DistrictProps, night: number) {
  c.save()
  c.scale(h / 900, h / 900)
  const width = (w * 900) / h
  const water = ['coast', 'tropics'].includes(region(p))
  if (water) commuters(c, width, t, night)
  if (water && !(p.overview && ((p.clients ?? 0) & 1))) {
    c.save()
    const x = ((t * 23 + width * 0.78) % (width + 140)) - 70
    c.translate(x, 388 + 1.6 * Math.sin(t * 2))
    for (let i = 0; i < 13; i++) {
      const y = i * 0.8
      bar(c, '#ffe9c982', -74 + y * 3 + 9 * Math.sin(t * 2 + i), y, 34, 0.95)
      bar(c, '#2c3f5599', -28 + 5 * Math.cos(t * 2 + i), y, 57, 1.5)
    }
    polygon(c, '#d1d6c8', -30, -9, 37, -9, 27, 0, -26, 0)
    bar(c, '#b65542', -26, -4, 55, 4)
    bar(c, '#f6eddc', -21, -18, 42, 10)
    bar(c, '#364d57', -18, -16, 35, 5)
    bar(c, '#ffe79d', 13, -16, 5, 4)
    bar(c, '#33434d', -7, -25, 4, 8)
    if (night > 0.2) glow(c, '#ffd792ed', 20, -13, 15)
    c.restore()
  }
  for (let i = 0; i < 6; i++) {
    const d = 2.7 * Math.sin(t * 3 + i * 1.2) + 1
    const x = width + 114 - ((t * 18 + width * 0.23 + i * 19) % (width + 240))
    const y = 75 + Math.abs(i - 3) * 13 + Math.cos(i * 37 + t * 0.8) * 12
    segment(
      c,
      '#222c35cc',
      1.65,
      x - 8,
      y - d,
      x - 3,
      y - d * 0.3,
      x,
      y + 1,
      x + 4,
      y - d * 0.6,
      x + 8,
      y - d,
    )
  }
  c.restore()
}
