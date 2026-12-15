import { sin, cos, abs, tau, skyStars, type Illustration } from './studio'

export const space: Illustration = (p, c, w, rng, prompt) => {
  const cool = /blue|ice|aqua/.test(prompt) || rng() > 0.55
  const light = cool ? '#93ffef' : '#ffbd83'
  const body = cool
    ? ['#b7f8ff', '#39acce', '#3d4087', '#14073b']
    : ['#fff4ae', '#ff8e6a', '#c33966', '#390f50']
  p.rect(p.grad(0, 540, '#070823', '#351752', '#090f30'), 0, 0, w, 540)
  for (let i = 0; i < 80; i++) {
    const x = rng() * w,
      y = 390 - (x * 230) / w + (rng() - 0.5) * 190
    p.glow(x, y, 35 + rng() * 164, i % 3 ? '#a754f028' : '#1c8df336')
  }
  skyStars(p, rng, w, 540)
  const radius = Math.min(152, w * 0.32)
  const x = w * 0.5,
    y = 267
  c.save()
  c.translate(x, y)
  c.rotate(-0.37)
  c.scale(radius / 145, radius / 145)
  p.glow(-100, -103, 245, light + '9b')
  p.glow(-100, -103, 105, '#fff1d178')
  p.glow(0, 0, 222, '#aa89ff96')
  function ring(a: number, b: number, r: number, stroke: string, width: number) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.beginPath()
    c.ellipse(0, 0, r, r * 0.237, 0, a, b)
    c.stroke()
  }
  const rings = Array.from({ length: 24 }, (_, i) => ({
    r: 180 + i * 3 + rng(),
    color: i % 4 ? light + (i < 19 ? 'a0' : '50') : '#fffcdf99',
    width: rng() * 5 + 0.5,
  }))
  for (const { r, color, width } of rings) ring(0, tau, r, color, width)
  ring(0, tau, 266, light + '85', 1.7)
  p.dot(p.radial(-80, -95, 262, ...body), 0, 0, 145)
  c.save()
  c.clip()
  for (let i = 0; i < 98; i++) {
    const h = rng() * 310 - 155
    c.beginPath()
    c.moveTo(-180, h)
    c.bezierCurveTo(-68, h + 80, 48, h + 33, 184, h + 1)
    c.strokeStyle = rng() > 0.56 ? '#ffffd226' : '#491b6432'
    c.lineWidth = rng() * 5
    c.stroke()
  }
  p.dot(p.radial(89, 72, 220, '#080930db', '#0c0d3eab', '#10042a00'), 0, 0, 148)
  c.restore()
  for (const { r, color, width } of rings) ring(0, Math.PI, r, color, width)
  c.restore()
  const satSize = radius * 0.12
  return (b, ctx, t) => {
    // Satellites orbit above and below the ring plane.
    for (let i = 0; i < 3; i++) {
      const phase = t + i * 2.08
      const sx = x + cos(phase) * radius * 1.62
      const sy = y + sin(phase) * radius * 1.37
      const r = satSize * (0.7 + i * 0.3)
      b.dot(b.radial(sx - r * 0.4, sy - r * 0.54, r * 1.4, '#eff5ff', '#8c99c6', '#180e47'), sx, sy, r)
      b.glow(sx - r * 0.47, sy - r * 0.6, r * 0.77, '#ebffff44')
    }
    for (let i = 0; i < 12; i++) {
      const a = t + i
      const u = sin(i * 105) * w * 0.49 + x,
        v = cos(i * 4) * 253 + y
      b.glow(u, v, 8 + sin(a * 2) * 6, '#ffffffdc')
    }
    for (let i = 0; i < 3; i++) {
      const v = (t / tau + i * 0.33) % 1
      const u = (w + 900) * v - 260
      const h = i === 2 ? 479 : 74 + i * 60
      b.stroke('#ffffef76', 2, [u + 93, h - v * 176], [u, h + 34 - v * 176])
      b.glow(u, h + 34 - v * 176, 13, '#fffcecbb')
    }
  }
}

export const fox: Illustration = (p, c, w, rng, prompt) => {
  const cat = /cat\b|kitten/.test(prompt)
  const bear = /bear|panda/.test(prompt)
  const night = /night|blue/.test(prompt) || rng() > 0.48
  const fur = bear
    ? ['#fffce8', '#bbaeb0', '#60565f']
    : cat
      ? ['#9e91b5', '#453b6f', '#181735']
      : ['#ffba4c', '#ea5c2f', '#781a3a']
  p.rect(
    night
      ? p.grad(0, 540, '#192852', '#435c91', '#264562', '#092e48')
      : p.grad(0, 540, '#ffd893', '#ab9968', '#36776b', '#012e35'),
    0,
    0,
    w,
    540,
  )
  p.glow(w * 0.45, 169, 254, '#ffe89975')
  for (let i = 0; i < 30; i++) {
    const x = rng() * w,
      start = rng() * 145
    p.stroke('#0726352a', 6 + rng() * 34, [x, 540], [x + start * 0.38, 209], [x + start * 0.46, 0])
    p.stroke('#1226352a', 6, [x + start * 0.38, 209], [x + 110, 124], [x + 154, 51])
    p.dot('#ffefb12c', rng() * w, 470 * rng(), 4 + rng() * 21)
  }
  for (let i = 0; i < 55; i++) {
    const x = rng() * w,
      y = rng() * 411
    p.glow(x, y, 15 + rng() * 15, '#ffe78c6f')
  }
  const leaves = Array.from({ length: 73 }, () => [rng() * w, 494 + rng() * 70, rng() - 0.5, rng() * 62])
  const motes = Array.from({ length: 32 }, () => [rng() * w, rng() * 520, 1 + 2 * rng()]).filter(
    ([x, y]) => abs(x - w / 2) > 119 || abs(y - 273) > 140,
  )
  return (b, ctx, t) => {
    const m = Math.min(1, w / 432)
    ctx.save()
    ctx.translate(w * 0.5, 282 + sin(t * 2) * 3)
    ctx.scale(m, m)
    b.dot(b.grad(80, 340, fur[2], fur[1]), 0, 273, 124, 210)
    b.penPath('#fff0cd', 'M-64 71 Q-77 160 0 218 Q77 160 64 71 Z')
    ctx.rotate(0.088 * sin(t))
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      ctx.translate(97, -67)
      ctx.rotate(0.06 * cos(t * 2) + 0.18 * (0.5 + 0.5 * sin(t * 2 + side)) ** 25)
      if (bear) {
        b.dot('#292039', 16, -50, 62)
        b.dot('#543956', 16, -50, 43)
      } else {
        b.penPath(fur[2], 'M-67 -38 Q-32 -105 48 -145 Q87 -100 59 44 Z')
        b.penPath(fur[1], 'M-67 -38 Q-32 -105 48 -145 Q14 -84 30 12 Z')
        b.penPath('#f99688', 'M-34 -39 Q-9 -77 39 -103 Q52 -48 35 5 Z')
        b.penPath('#ffb39d', 'M-34 -39 Q-9 -77 39 -103 Q8 -35 35 5 Z')
      }
      ctx.restore()
    }
    const face = b.grad(-139, 118, ...fur)
    b.dot(face, 0, -3, 153, 127)
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.scale(side, 1)
      b.penPath(
        face,
        'M89 -106 Q149 -88 159 -15 L177 -24 L159 15 L192 14 Q170 45 154 53 L170 56 Q110 95 1 131 L0 -80 Z',
      )
      b.penPath('#ffedcd', 'M0 83 Q44 25 107 37 Q143 44 168 26 L140 55 L155 53 Q119 88 0 142 Z')
      b.penPath('#fff8e6', 'M0 140 Q65 119 142 62 Q55 74 0 110 Z')
      if (bear) b.dot('#292039', 68, 5, 43, 61, -0.38)
      b.dot('#ffab9f72', 101, 37, 22, 10)
      b.penPath(fur[2], 'M18 -58 Q47 -92 86 -72 Q52 -71 18 -58 Z')
      b.penPath('#fff9d8', 'M48 -37 Q67 -60 86 -36 Q68 -41 48 -37 Z')
      const open = 1 - (0.5 + 0.5 * sin(t * 2)) ** 139
      ctx.save()
      ctx.translate(64, 2)
      ctx.scale(1, 0.09 + 0.91 * open)
      b.dot('#232035', 0, 0, 25, 34)
      b.dot('#060f27', 0, 1, 22, 29)
      b.dot('#73492b', 0, 9, 19, 18)
      b.dot('#10102b', side * 4 * cos(t), -4, 16, 24)
      b.dot('#fff', -7 * side, -12, 8, 9)
      b.dot('#b2effa', 9 * side, 6, 3)
      ctx.restore()
      b.stroke('#372034', 3, [86, -9], [94, -12])
      if (cat) for (let k = 0; k < 3; k++) b.stroke('#fff8ed', 2, [58, 63 + k * 7], [169, 37 + k * 21])
      ctx.restore()
    }
    b.dot('#ffedcd', 0, 83, 45, 42)
    b.penPath('#201830', 'M-24 60 Q0 46 24 60 Q24 71 0 82 Q-24 71 -24 60')
    b.dot('#fff5db9a', -9, 60, 6, 2, -0.17)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#462441'
    ctx.stroke(new Path2D('M0 77 L0 93 Q12 105 25 91 M0 93 Q-12 105 -25 91'))
    ctx.restore()
    for (const [x, y, a, r] of leaves) {
      b.dot(night ? '#102945' : '#0c423c', x, y, r * 0.32, r + 35, a * 2 + sin(t) * 0.056)
      b.stroke(
        night ? '#25526b' : '#1e6556',
        3,
        [x, y + 21],
        [x + sin(a * 2) * (r + 7), y - cos(a * 2) * (r + 7)],
      )
    }
    for (const [x, y, r] of motes) {
      const u = x + sin(x + t) * 19,
        v = y + cos(t + y) * 13
      b.glow(u, v, 8 + r * 6, '#ffdf806f')
      b.dot('#fff7bf', u, v, r)
    }
  }
}

export const robot: Illustration = (p, c, w, rng, prompt) => {
  const dark = '#14142e'
  const light = /pink|red/.test(prompt) || rng() > 0.44 ? '#ff6aa9' : '#45ffd9'
  p.rect(p.grad(0, 540, '#171839', '#53376b', '#3084a9', '#111436'), 0, 0, w, 540)
  p.glow(w / 2, 198, 349, light + 'c2')
  // Concentric etched circuits.
  for (let i = 0; i < 63; i++) {
    const a = (tau * i) / 63,
      r = 215 + rng() * 70
    const x = w / 2 + r * cos(a),
      y = 260 + r * sin(a)
    p.stroke(
      '#cdf4ff55',
      1.25,
      [x, y],
      [x + 55 * cos(a), y + 55 * sin(a)],
      [x + 95 * cos(a) + 220 * Math.sign(cos(a)), y + 55 * sin(a)],
    )
    p.dot(light, x, y, 2.42)
  }
  return (b, ctx, t) => {
    const u = w / 2 + sin(t) * 18,
      v = 238 + sin(t * 3) * 18,
      scale = Math.min(1.16, w / 415)
    b.dot('#09092099', w * 0.5, 502, 119 + sin(t * 3) * 20, 14)
    b.glow(w * 0.5, 471, 111, light + '52')
    ctx.save()
    ctx.translate(u, v)
    ctx.scale(scale, scale)
    b.glow(0, 149, 48, light + 'c2')
    b.dot(dark, 0, 81, 83, 96)
    const chrome = b.grad(39, 177, '#ffffff', '#cce5ff', '#b39fd8', '#524994')
    b.dot(chrome, 0, 73, 81, 96)
    b.dot(dark, 0, 122, 29, 25)
    b.dot(light, 0, 122, 15)
    b.glow(0, 122, 34, light + 'ca')
    for (const d of [-1, 1]) {
      ctx.save()
      ctx.scale(d, 1)
      ctx.translate(80, 93)
      ctx.rotate(d < 0 ? 0.6 : -1.95 + sin(4 * t) * 0.18)
      b.dot(dark, 0, 30, 25, 59)
      b.dot(chrome, 0, 30, 23, 55)
      b.stroke('#322c6d', 4, [-18, 63], [18, 63])
      b.dot(light, 0, 71, 15, 3)
      ctx.restore()
    }
    ctx.rotate(0.075 * sin(t * 2))
    b.stroke(dark, 8, [0, -85], [0, -149])
    b.dot(dark, 0, -149, 15)
    b.dot(light, 0, -149, 11)
    b.glow(0, -149, 31 + sin(t * 4) * 8, light + 'a0')
    b.rounded('#0a1735', -155, -52, 310, 95, 28)
    for (const side of [-1, 1]) {
      b.rounded(light, side * 146 - 5, -31, 10, 47, 3)
    }
    b.rounded('#392f67', -137, -113, 274, 204, 79)
    b.rounded(b.grad(-119, 91, '#fffdf9', '#bcd9ff', '#929ecc'), -137, -119, 274, 204, 79)
    b.rounded('#7b83b2', -115, -86, 230, 148, 57)
    b.rounded(b.grad(-83, 61, '#030e26', '#172148', '#442f6b'), -114, -79, 228, 141, 56)
    const dx = sin(t * 2) * 17
    const eyeHeight = 44 - 41 * (0.5 + 0.5 * cos(t * 2 - 1.32)) ** 108
    for (const d of [-1, 1]) {
      const x = dx + d * 51
      b.glow(x, -10, 43, light + '80')
      b.rounded(light, x - 13, -9 - eyeHeight / 2, 26, eyeHeight, Math.min(13, eyeHeight / 2))
      b.dot('#e3ffe8', x - 4, -10 - eyeHeight * 0.28, 5, Math.min(7, eyeHeight * 0.15))
    }
    b.stroke(light, 6, [dx - 13, 13], [dx - 6, 21], [dx + 6, 21], [dx + 13, 13])
    b.penPath('#ffffff25', 'M-97 -39 Q-79 -86 -5 -68 Q-61 -65 -97 -39 Z')
    ctx.restore()
    for (let i = 0; i < 12; i++) {
      const y = 480 - ((t / tau + i * 0.083) % 1) * 415
      const x = w / 2 + (i % 2 ? 1 : -1) * (w * 0.31 + 42 * cos(i + t))
      b.stroke(light, 3, [x - 6, y], [x + 6, y])
      b.stroke(light, 3, [x, y - 6], [x, y + 6])
    }
  }
}

export const garden: Illustration = (p, c, w, rng) => {
  const palette = rng() > 0.5 ? ['#014759', '#145888', '#111c45'] : ['#0c847c', '#124f66', '#172554']
  p.rect(p.grad(0, 540, ...palette), 0, 0, w, 540)
  for (let i = 0; i < 88; i++) {
    p.dot('#7eded216', rng() * w, rng() * 540, rng() * 69, 22, -0.48)
    p.glow(rng() * w, rng() * 540, 26 + rng() * 39, '#f1ffbd21')
  }
  const pads = Array.from({ length: 30 }, (_, i) => {
    const a = i * 3.321 + 1
    const d = 0.34 + rng() * 0.35
    return [w * 0.5 + cos(a) * w * d, 270 + sin(a) * 540 * d, 18 + rng() * 48, a]
  })
  const ripples = Array.from({ length: 13 }, () => [w * rng(), 540 * rng()])
  const pigment = ['#ff792d', '#e62d43', '#203853']
  const orbit = Math.min(w * 0.26, 152)
  return (b, ctx, t) => {
    for (let i = 0; i < 3; i++) {
      const a = t + (i * tau) / 3
      const x = w * 0.5 + orbit * cos(a),
        y = 270 + orbit * sin(a)
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(a + Math.PI)
      ctx.scale(orbit / 137, orbit / 137)
      const turn = sin(a * 7)
      b.dot('#0d173c7a', 12, 19, 41, 92)
      ctx.save()
      ctx.rotate(turn * 0.3)
      b.penPath('#ffdfc2ba', 'M0 33 Q-13 109 -34 118 Q-20 90 0 138 Q20 92 34 116 Q14 114 0 33')
      ctx.restore()
      for (let d = -1; d < 2; d += 2) {
        b.dot('#ffc1acac', d * 31, -7, 19, 28, -d * (0.75 + turn * 0.19))
        b.dot('#ffc1acac', d * 17, 35, 13, 19, -d * 0.47)
      }
      b.penPath('#fff4dc', 'M0 -77 C-36 -77 -41 -9 0 92 C41 -9 36 -77 0 -77')
      ctx.save()
      ctx.clip(new Path2D('M0 -77 C-36 -77 -41 -9 0 92 C41 -9 36 -77 0 -77'))
      b.dot(pigment[i], 4, -58, 18, 19)
      b.dot(pigment[i], -17, -17, 26, 14, -0.54)
      b.dot(pigment[i], 17, 15, 20, 29, 0.6)
      b.dot(pigment[(i + 1) % 3], 0, 44, 10, 21, -0.12)
      b.dot('#fff9ed85', -7, -35, 8, 36, 0.15)
      ctx.restore()
      for (const d of [-1, 1]) {
        b.dot('#091733', d * 16, -55, 3.25, 6.2)
        b.dot('#ffffff', d * 15, -56, 1.9)
      }
      ctx.restore()
    }
    ripples.forEach(([x, y], i) => {
      const s = (i / 11 + t / tau) % 1
      ctx.beginPath()
      ctx.ellipse(x, y, 80 * s, 52 * s, 0, 0, tau)
      ctx.strokeStyle = 'rgba(220,255,255,' + 0.38 * (1 - s) + ')'
      ctx.lineWidth = 1
      ctx.stroke()
    })
    pads.forEach(([x, y, r, a], i) => {
      ctx.save()
      ctx.translate(x + sin(t + a) * 4, y + cos(t + a) * 3)
      ctx.rotate(a)
      b.dot('#07254193', 2, 8, r, r * 0.84)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.ellipse(0, 0, r, r * 0.84, 0, 0.38, tau)
      ctx.fillStyle = b.grad(-r, r, i % 2 ? '#abd563' : '#59cb99', '#147459')
      ctx.fill()
      for (let j = 1; j < 11; j++)
        b.stroke('#ddf7893d', 1.4, [0, 0], [cos(j * 0.561) * r * 0.86, sin(j * 0.561) * r * 0.71])
      if (i % 4 === 0) {
        for (let j = 0; j < 12; j++) {
          ctx.rotate(0.521)
          b.dot(j % 2 ? '#ff97b0' : '#ffd6cf', 0, -r * 0.4, r * 0.17, r * 0.48)
        }
        b.dot('#fff099', 0, 0, r * 0.21)
      }
      ctx.restore()
    })
  }
}
