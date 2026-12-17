import { bar, linear, oval, polygon, prism, segment, type Ctx } from './brush'
import type { DistrictProps } from './types'

// A region is a visual motif, not the real zoning, climate or precise
// geography of the city. Climate and grid economics live in the simulation.
const regions = {
  coast: { sky: '#bedfea', peak: '#8da6b7', land: ['#849562', '#849262', '#859768'], shade: '#364e40' },
  tropics: { sky: '#a8e7e2', peak: '#64978d', land: ['#6aa170', '#6ba271', '#7a9f73'], shade: '#26755b' },
  snow: { sky: '#d2e0f1', peak: '#9fbbce', land: ['#b4ccd5', '#c2d3d7', '#bed5db'], shade: '#719196' },
  plateau: { sky: '#ddd7c5', peak: '#8f9e87', land: ['#899758', '#909d67', '#88935b'], shade: '#4d7852' },
  desert: { sky: '#f3d5ac', peak: '#b98d73', land: ['#c99965', '#d6a876', '#cfa16c'], shade: '#8a654c' },
}
export type Region = keyof typeof regions
export function region(p: Pick<DistrictProps, 'country' | 'city'>): Region {
  const id = p.country || p.city || ''
  if (['ca', 'se', 'Stockholm', 'Montréal'].includes(id)) return 'snow'
  if (['ae', 'eg', 'sn', 'ma', 'Dubai', 'Cairo', 'Dakar', 'Casablanca'].includes(id)) return 'desert'
  if (
    [
      'ng',
      'gh',
      'sg',
      'ao',
      'id',
      'ph',
      'cn',
      'Lagos',
      'Accra',
      'Singapore',
      'Luanda',
      'Jakarta',
      'Manila',
      'Shenzhen',
    ].includes(id)
  )
    return 'tropics'
  if (
    [
      'br',
      'gb',
      'de',
      'in',
      'ke',
      'et',
      'mg',
      'mx',
      'cl',
      'es',
      'kr',
      'Berlin',
      'London',
      'Bengaluru',
      'Nairobi',
      'Seoul',
      'São Paulo',
      'Addis Ababa',
      'Antananarivo',
      'Mexico City',
      'Santiago',
      'Madrid',
    ].includes(id)
  )
    return 'plateau'
  return 'coast'
}
export function colors(r: Region) {
  return regions[r]
}

export function localTree(c: Ctx, r: Region, x: number, y: number, k: number, variant: number) {
  if (r === 'coast' || r === 'plateau') return false
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  if (r === 'snow') {
    oval(c, '#32465074', 4, 0, 12, 5)
    bar(c, '#604d3d', -2, -18, 4, 18)
    for (let i = 0; i < 3; i++) {
      const y = -4 - 9 * i,
        w = 13 - 2 * i
      polygon(c, '#27555a', 0, y - 21, -w, y - 1, 1, y + 3, w, y - 1)
      polygon(c, '#d0e2ef', 0, y - 21, -w + 1, y - 3, -3, y - 6, 3, y - 2, w - 1, y - 4)
      polygon(c, '#fffef3', 0, y - 21, -w + 1, y - 3, -3, y - 6)
    }
  } else if (r === 'desert' && variant) {
    oval(c, '#583c3459', 4, 0, 18, 6)
    prism(c, 0, 0, 17, 13, 10, '#dfaf7e', '#b17145', '#795340')
    prism(c, 12, 4, 8, 6, 6, '#e8b989', '#b97547', '#855640')
  } else {
    const lean = variant ? 6 : -4
    oval(c, '#133d3f55', 4, 0, 16, 6)
    segment(c, '#704b33', 5, 0, 0, lean, -32, lean * 0.7, -43)
    segment(c, '#c39865', 1.6, -1, 0, lean - 1, -32, lean * 0.7 - 1, -43)
    c.translate(lean * 0.7, -43)
    for (let j = 0; j < 8; j++) {
      const x = Math.cos((j * Math.PI) / 4) * 22,
        y = Math.sin((j * Math.PI) / 4) * 11 + 5
      polygon(c, j % 3 === 0 ? '#407449' : '#285a42', 0, 0, x * 0.57, y * 0.45 - 9, x, y, x * 0.61, y * 0.4)
      segment(c, '#9fb964', 1.7, 0, 0, x * 0.57, y * 0.45 - 10, x * 0.87, y - 6)
    }
    oval(c, '#88ad54', 0, -3, 4, 4)
  }
  c.restore()
  return true
}

function pylon(c: Ctx, x: number, y: number, k: number) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  oval(c, '#24394751', 12, 3, 49, 5)
  for (let i = 0; i < 5; i++) {
    const w = 21 - i * 3,
      h = -i * 27
    segment(c, '#314456', 3, -w, h, -w + 3, h - 27, w - 3, h - 27, w, h)
    segment(c, '#314456', 1.4, -w, h, w - 3, h - 27)
    segment(c, '#314456', 1.4, w, h, 3 - w, h - 27)
  }
  for (const i of [1, 2]) {
    const y = -78 - 24 * i
    segment(c, '#404d58', 2.1, -33, y, 33, y, 0, y - 10, -33, y)
    for (const s of [-1, 1]) segment(c, '#a25636', 4, s * 28, y, s * 28, y + 6)
  }
  c.restore()
}

export function hinterland(c: Ctx, r: Region, a: number, rnd: () => number) {
  const sand = r === 'desert',
    snow = r === 'snow'
  const base = sand
    ? ['#c6a17e', '#ddaf74', '#b86842']
    : snow
      ? ['#b3c6cf', '#d9e9ec', '#97b3c0']
      : ['#709c80', '#7fab75', '#426954']
  bar(c, linear(c, 0, 23, 0, 650, ...base), 0, 24, a, 660)
  for (let j = 0; j < 12; j++) {
    const y = 35 + Math.pow(j / 11, 1.6) * 591
    const amp = 19 + j * 4
    const x = rnd() * 1.5
    c.beginPath()
    c.moveTo(0, y + amp * 1.2)
    for (let i = 0; i < a + 20; i += 20) {
      const v = y + amp * (0.5 + 0.49 * Math.sin(i * 0.006 + x + j))
      c.lineTo(i, v)
    }
    c.lineTo(a + 21, y + amp * 1.2)
    c.fillStyle = linear(
      c,
      0,
      y,
      0,
      amp * 1.2,
      sand ? '#ffdfae99' : snow ? '#fdfdfaab' : '#adc976a1',
      '#a7bda100',
    )
    c.fill()
  }
  for (let i = 0; i < 860; i++) {
    const x = rnd() * a,
      y = 27 + rnd() * 660
    oval(c, rnd() < 0.6 ? '#20445016' : '#f6eed731', x, y, rnd() * 17 + 0.5, rnd() * 2 + 0.6)
  }
  const road = snow ? '#61788d' : '#6e716b'
  for (const y of [91, 108]) {
    bar(c, '#1e3a4526', 0, y + 2, a, 16)
    bar(c, road, 0, y, a, 11)
    bar(c, '#eef0df99', 0, y, a, 1)
    for (let x = 0; x < a; x += 26) bar(c, '#f2d9a3', x, y + 5, 11, 1)
    for (let i = 0; i < 18; i++) {
      const x = rnd() * a
      bar(c, '#202b3f63', x, y + 3, 15, 8)
      bar(c, rnd() > 0.3 ? '#b2573a' : '#c9d8d4', x, y, 15, 8)
      bar(c, '#314453', x + (y === 91 ? 2 : 10), y, 4, 8)
    }
  }
  for (let i = 0; i < 360; i++) {
    const y = 124 + Math.pow(rnd(), 2) * 570,
      x = rnd() * a,
      k = 0.18 + y / 950
    if (x > 360 && x < a - 360 && y < 583) continue
    if (sand || snow) localTree(c, r, x, y, k, Math.floor(rnd() * 10))
    else {
      oval(c, '#1a433b57', x + 5, y, 22 * k, 8 * k)
      bar(c, '#5a4a39', x - 2 * k, y - 24 * k, 4 * k, 24 * k)
      oval(c, '#2a5745', x + 5 * k, y - 21 * k, 16 * k, 17 * k)
      oval(c, '#50834e', x - 3 * k, y - 24 * k, 14 * k, 17 * k)
      oval(c, '#78a959', x - 7 * k, y - 29 * k, 11 * k, 12 * k)
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign === 1 ? 0 : a
    pylon(c, x + sign * 95, 253, 1.11)
    pylon(c, x + sign * 323, 190, 0.71)
    for (const offset of [-28, 28]) {
      for (const dy of [-127, -102]) {
        c.beginPath()
        c.moveTo(x + sign * 95 + offset, 253 + dy * 1.11)
        c.quadraticCurveTo(x + sign * 213, 184 + dy * 0.19, x + sign * 323 + offset * 0.71, 190 + dy * 0.71)
        c.strokeStyle = '#293b49'
        c.lineWidth = 1.25
        c.stroke()
      }
    }
  }
}
