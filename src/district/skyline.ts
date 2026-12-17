import { bar, glow, linear, oval, polygon, segment, type Ctx } from './brush'
import type { Region } from './regions'

// All five skylines are original composites. The far shore is baked at
// horizon refresh time, leaving only passing commuters to the frame loop.
export function skyline(c: Ctx, r: Region, width: number, turn: number) {
  if (width < 500) return
  const x = Math.min(234, width * 0.16)
  c.save()
  c.translate(turn % 2 ? width - x : x, 20)
  c.scale(turn % 2 ? -1 : 1, 1)
  if (r === 'coast') {
    // Bay terminal with a clock lantern, copper cupola and long ferry shed.
    bar(c, '#3c545d', -130, -39, 287, 40)
    bar(c, '#d69c6a', -130, -38, 275, 3)
    for (let u = -121; u < 141; u += 18) {
      bar(c, '#b48667', u, -30, 13, 25)
      bar(c, '#374e59', u + 2, -28, 9, 21)
      bar(c, '#f0cf93', u + 2, -27, 9, 3)
    }
    bar(c, '#395261', -19, -153, 41, 153)
    bar(c, '#ae886b', -19, -153, 26, 153)
    bar(c, '#e9c58b', -19, -153, 4, 153)
    for (let k = 0; k < 4; k++) bar(c, '#714c46', -22, -139 + k * 30, 47, 5)
    bar(c, '#704746', -23, -155, 49, 7)
    polygon(c, '#324c54', -21, -156, 0, -196, 22, -156)
    polygon(c, '#9c9568', -21, -156, 0, -196, -7, -156)
    segment(c, '#6f5a50', 2, 0, -186, 0, -209)
    oval(c, '#30495a', -5, -129, 12, 12)
    oval(c, '#ffe4b5', -5, -129, 9, 9)
    segment(c, '#72564b', 2, -10, -134, -5, -129, 1, -130)
    for (const x of [-11, -4, 3]) {
      bar(c, '#664d48', x, -100, 4, 40)
      bar(c, '#ebc492', x + 1, -99, 1.5, 26)
    }
  } else if (r === 'tropics') {
    // Suspended gardens between staggered towers.
    for (const [x, h] of [
      [91, 142],
      [-66, 181],
      [6, 225],
    ]) {
      bar(c, linear(c, x, 0, 59, 0, '#83b5ae', '#467d80', '#254c5e'), x, -h, 58, h)
      for (let u = 4; u < 55; u += 8) bar(c, '#d7efe850', x + u, -h, 2, h)
      for (let y = -h; y < -9; y += 29) {
        bar(c, '#385451', x - 6, y, 70, 7)
        bar(c, '#ddd6ab', x - 6, y, 70, 2)
        for (let j = 0; j < 5; j++) {
          const cx = x + 7 + j * 11
          oval(c, '#245343', cx, y - 4, 11, 7)
          oval(c, '#718d48', cx - 3, y - 6, 9, 5)
        }
      }
      for (let i = 0; i < 5; i++) {
        const u = x + 6 + i * 10
        segment(c, '#294a44', 2, u, -h - 5, u - 3, -h - 19)
        polygon(c, '#3b694a', u - 14, -h - 15, u, -h - 27, u + 7, -h - 15, u - 3, -h - 19)
      }
    }
    bar(c, '#6da89e', -40, -82, 152, 14)
    bar(c, '#2e5159', -40, -72, 152, 6)
  } else if (r === 'snow') {
    // Polar tracking station. Dish elements sit on the inclined focal axis.
    for (const [x, size] of [
      [110, 0.53],
      [-96, 0.69],
      [7, 1.13],
    ]) {
      c.save()
      c.translate(x, 0)
      c.scale(size, size)
      polygon(c, '#35576c', -29, 3, -6, -93, 7, -93, 29, 3)
      polygon(c, '#a1b6bb', -29, 3, -6, -93, -1, -93, -12, 3)
      c.translate(0, -93)
      c.rotate(-0.48)
      c.beginPath()
      c.moveTo(-73, -43)
      c.quadraticCurveTo(0, 51, 73, -43)
      c.fillStyle = linear(c, -60, 0, 110, 0, '#d2dbe1', '#829aa9', '#446481')
      c.fill()
      for (const u of [-70, -38, 0, 38, 70]) segment(c, '#c3d5d6', 2, 0, 1, u, -43)
      oval(c, '#e3ecf1', 0, -43, 73, 7)
      segment(c, '#384f5f', 2, -61, -41, 0, -89, 61, -41)
      segment(c, '#384f5f', 4, 0, -43, 0, -88)
      bar(c, '#d77944', -5, -92, 10, 14)
      c.restore()
    }
  } else if (r === 'desert') {
    // Solar tower with stepped field of heliostats reflecting the sunset.
    polygon(c, '#71524a', -19, 0, -9, -160, 11, -160, 21, 0)
    polygon(c, '#e4ad76', -19, 0, -9, -160, 2, -160, 1, 0)
    bar(c, '#584042', -15, -188, 33, 41)
    bar(c, '#fff8df', -13, -183, 27, 28)
    glow(c, '#ffbe58c9', 0, -167, 72)
    glow(c, '#ffffcbcd', 0, -167, 41, 0.55)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const u = side * (30 + 28 * i)
        bar(c, '#63403a', u, -41, 3, 41)
        polygon(c, '#784742', u - 17, -27, u - 8, -49, u + 17, -49, u + 8, -27)
        polygon(c, '#efc397', u - 17, -31, u - 8, -52, u + 17, -52, u + 8, -31)
        segment(c, '#fffbd2', 2.1, u - 9, -53, u + 18, -53)
      }
    }
  } else {
    // Inland manufacturing district, twin brick stacks and sawtooth roofs.
    for (const [x, h] of [
      [65, 164],
      [31, 189],
      [-78, 119],
    ]) {
      polygon(c, '#834e47', x - 13, 0, x - 7, -h, x + 7, -h, x + 13, 0)
      polygon(c, '#ca7854', x - 13, 0, x - 7, -h, x, -h, x, 0)
      bar(c, '#433644', x - 10, -h, 20, 6)
      for (let n = 0; n < 4; n++) bar(c, '#d4b499', x - 8, 10 - h + n * 12, 16, 4)
    }
    bar(c, '#825244', -137, -48, 296, 51)
    for (let k = -137; k < 145; k += 37) {
      polygon(c, '#815346', k, -48, k + 37, -75, k + 37, -48)
      segment(c, '#b3cecb', 4, k, -48, k + 37, -75)
      for (let j = 0; j < 3; j++) {
        bar(c, '#413945', k + 6 + j * 9, -39, 6, 23)
        bar(c, '#f1bc83', k + 6 + j * 9, -39, 6, 11)
      }
    }
  }
  c.restore()
}

// Same crossing as the static high-level bridge, in the virtual sky's
// coordinates. Two-way traffic remains in the background beyond the site.
export function commuters(c: Ctx, width: number, t: number, night: number) {
  for (let i = 0; i < 13; i++) {
    const right = (i & 1) === 0
    let x = ((t * (right ? 36 : 41) + i * 239.2) % (width + 68)) - 34
    if (!right) x = width - x
    const y = right ? 308 : 310
    const w = i % 4 ? 10 : 24
    bar(c, '#23384d', x, y + 2, w, 3)
    bar(c, i % 3 ? '#e6dac0' : '#ad6746', x, y, w, 3.8)
    bar(c, '#425361', right ? x + w - 4 : x + 1, y, 3, 2.5)
    if (night > 0.05) glow(c, '#ffe8aaea', right ? x + w : x, y + 2, 5, 0.64)
  }
}
