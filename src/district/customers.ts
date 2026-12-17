import { bar, glow, linear, oval, polygon, segment, type Ctx } from './brush'
import { region } from './regions'
import type { DistrictProps } from './types'

// Customer silhouettes live on the horizon, beyond the interactive estate.
// Inland cities get a small river cut rather than a ship sailing on grass.
function bluewake(c: Ctx, inland: boolean, t: number, effects: boolean) {
  if (inland) {
    polygon(c, '#394f5b', -180, -49, 149, -49, 253, -27, 247, 65, -175, 53)
    polygon(c, '#3a7382', -180, -44, 148, -44, 253, -23, 247, 57, -175, 48)
    segment(c, '#e8d194', 4, -173, -49, 149, -49, 252, -27)
  }
  c.save()
  c.translate(7 * Math.sin(0.29 * t), Math.sin(t * 2.5) * 2)
  oval(c, '#12364e88', -8, 2, 89, 6)
  for (let j = 0; j < 7; j++) {
    const x = -128 + 6 * Math.sin(t * 3 + j * 8)
    bar(c, '#c9ffffbb', x + j * 3, j * 1.5 - 2, 78 - j * 7, 1.8)
    bar(c, '#b9f4f866', x + 154 + j * 3, j * 2 - 1, 28, 1.5)
  }
  polygon(c, '#123f58', -72, -24, 86, -24, 67, -3, 42, 2, -61, 2)
  polygon(c, '#3bced1', -71, -20, 80, -20, 67, -5, -68, -9)
  polygon(c, '#ffeed6', -46, -19, 24, -19, 45, -25, 61, -25, 24, -13)
  bar(c, '#f4f3d9', -62, -48, 118, 24)
  bar(c, '#20405a', -64, -40, 126, 13)
  bar(c, '#edf1d7', -45, -64, 87, 18)
  bar(c, '#20405a', -42, -60, 90, 10)
  bar(c, '#6bdce8', -49, -66, 102, 5)
  for (let j = 0; j < 11; j++) {
    bar(c, '#ffe7a2', -58 + j * 11, -38, 7, 7)
    if (j < 8) bar(c, '#e7ecb4', -37 + j * 10, -59, 7, 5)
  }
  polygon(c, '#16415a', -42, -66, -50, -83, -27, -83, -20, -66)
  bar(c, '#f18845', -51, -83, 24, 6)
  segment(c, '#253844', 3, 18, -66, 18, -87)
  bar(c, '#ffeaaa', 13, -87, 11, 5)
  if (effects) glow(c, '#ffe7a266', 24, -33, 41, 0.49)
  c.restore()
}

function hillcrest(c: Ctx, t: number, effects: boolean) {
  // Tapered cliff and the retaining terrace at the foot of the dome.
  polygon(c, '#303e49', -140, 5, -85, -26, -29, -43, 47, -27, 87, -43, 150, 4)
  polygon(c, '#4f654d', -140, 4, -91, -25, -39, -52, -12, -25, 66, -45, 96, -24, 145, 1)
  for (const i of [-1, 1]) {
    const x = i * 82
    polygon(c, '#294542', x - 15, -12, x, -54, x + 13, -12)
    polygon(c, '#719965', x - 15, -17, x, -54, x, -14)
    polygon(c, '#31534d', x * 1.21 - 9, -8, x * 1.21, -34, x * 1.21 + 10, -8)
  }
  oval(c, '#233647', 0, -12, 80, 12)
  bar(c, '#46667584', -83, 6, 162, 4)
  bar(c, '#fff0c67d', -75, 7, 66, 2)
  bar(c, '#d0b08a', -65, -67, 128, 51)
  bar(c, '#895841', 19, -65, 44, 48)
  bar(c, '#484750', -65, -53, 129, 15)
  for (let i = 0; i < 10; i++) bar(c, '#ffda89', i * 12 - 61, -50, 7, 8)
  bar(c, '#34393f', -69, -68, 138, 8)
  bar(c, '#553b2d', -11, -33, 21, 17)
  bar(c, '#a15e34', -9, -31, 8, 15)
  bar(c, '#f6cd8a', -15, -35, 29, 3)
  for (const sign of [-1, 1]) {
    bar(c, '#ead1ae', 54 * sign, -55, 3, 37)
    bar(c, '#e7c9a6', 42 * sign, -30, 9, 7)
  }
  c.beginPath()
  c.arc(0, -68, 62, Math.PI, 2 * Math.PI)
  c.fillStyle = linear(c, -63, -65, 125, -29, '#ac532d', '#ffca7d', '#cc692c', '#713f35')
  c.fill()
  segment(c, '#ffd891', 3, -48, -80, -43, -101, -22, -122)
  polygon(c, '#243240', -17, -68, -12, -130, 11, -130, 30, -68)
  // Telescope in the opening, angled away from the campus.
  c.save()
  c.translate(0, -87)
  c.rotate(-0.77 + (effects ? Math.sin(t * 0.29) * 0.09 : 0))
  bar(c, '#1b2b36', 0, -11, 83, 22)
  bar(c, '#d4cfb9', 7, -8, 67, 14)
  bar(c, '#fff5dc', 12, -8, 64, 4)
  bar(c, '#37444d', 56, -10, 7, 20)
  bar(c, '#192f42', 72, -15, 16, 30)
  bar(c, '#ff923f', 74, -15, 4, 30)
  c.restore()
}

function relay(c: Ctx, t: number, effects: boolean) {
  oval(c, '#25415488', 0, 7, 76, 7)
  polygon(c, '#2f4954', -81, 7, -45, -15, 56, -14, 85, 8)
  bar(c, '#40554a', -62, -9, 126, 12)
  bar(c, '#9baf73', -62, -11, 126, 4)
  bar(c, '#d9a45b', -31, -22, 58, 18)
  bar(c, '#345064', -16, -16, 25, 12)
  bar(c, '#d6e495', -13, -14, 10, 6)
  segment(c, '#293842a1', 2, -68, -4, 0, -108, 67, -4)
  for (let i = 0; i < 5; i++) {
    const span = 31 - i * 5,
      y = -i * 24 - 17
    const ink = i % 2 ? '#f1ece0' : '#ae402e'
    segment(c, '#1e303b', 9, -span, y, 5 - span, y - 24, span - 5, y - 24, span, y)
    segment(c, ink, 5, -span, y, 5 - span, y - 24, span - 5, y - 24, span, y)
    segment(c, '#364650', 3, -span, y, span - 5, y - 24)
    segment(c, '#364650', 3, span, y, 5 - span, y - 24)
  }
  segment(c, '#243642', 6, 0, -137, 0, -157)
  oval(c, '#ec583d', 0, -157, 9, 9)
  oval(c, '#ffefbe', 0, -157, 4, 4)
  if (effects) {
    const beat = (t * 0.57) % 1
    glow(c, '#ffab45ab', 0, -157, 18 + 7 * Math.sin(beat * Math.PI * 2))
    c.save()
    c.translate(0, -157)
    c.strokeStyle = '#beffd9'
    c.lineWidth = 4
    for (let j = 0; j < 3; j++) {
      const phase = (beat + j / 3) % 1
      c.globalAlpha = 0.86 * (1 - phase)
      for (const angle of [0, Math.PI]) {
        c.beginPath()
        c.arc(0, 0, 17 + phase * 55, angle - 0.78, angle + 0.78)
        c.stroke()
      }
    }
    c.restore()
  }
}

export function customers(
  c: Ctx,
  w: number,
  h: number,
  cssHeight: number,
  p: DistrictProps,
  t: number,
  effects: boolean,
) {
  const clients = p.clients ?? 0
  if (!p.overview || !p.campus || !clients) return
  const scale = h / 900,
    width = w / scale
  const shrink = Math.min(1, width / 1890)
  const clear = (900 * (cssHeight < 490 ? 50 : 62)) / cssHeight
  const fit = (y: number, roof: number) => Math.max(0.55, Math.min(shrink, (y - clear) / roof))
  c.save()
  c.scale(scale, scale)
  if (clients & 1) {
    c.save()
    c.translate(Math.min(width * 0.057, 182), 390)
    c.scale(shrink, shrink)
    bluewake(c, !['coast', 'tropics'].includes(region(p)), t, effects)
    c.restore()
  }
  if (clients & 2) {
    c.save()
    c.translate(width * 0.916, 344)
    const k = fit(344, 161)
    c.scale(k, k)
    hillcrest(c, t, effects)
    c.restore()
  }
  if (clients & 4) {
    c.save()
    c.translate(width * 0.142, 333)
    const k = fit(333, 180)
    c.scale(k, k)
    relay(c, t, effects)
    c.restore()
  }
  c.restore()
}
