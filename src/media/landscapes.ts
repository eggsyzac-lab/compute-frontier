import { sin, cos, abs, tau, skyStars, haze, birds, type Illustration } from './studio'

export const city: Illustration = (p, c, w, rng, prompt) => {
  const neon = /purple|pink|violet|magenta/.test(prompt) || rng() > 0.54
  const light = neon ? '#fa67ee' : '#36faff'
  const accent = neon ? '#70e8ff' : '#ff7068'
  const dark = '#090c2e'
  p.rect(
    neon
      ? p.grad(0, 380, '#100d32', '#623eb6', '#fc7993', '#ffbc75')
      : p.grad(0, 360, '#0d1641', '#23438a', '#538ae5', '#ff9488'),
    0,
    0,
    w,
    540,
  )
  const moon = w * (0.45 + rng() * 0.16)
  skyStars(p, rng, w, 185)
  p.glow(moon, 172, 250, neon ? '#ff955fa0' : '#75faff7a')
  p.dot(p.grad(90, 250, '#fffdea', '#ffc6d9'), moon, 161, 78)
  for (let i = 0; i < 14; i++)
    p.rect('#fff9d652', moon + (rng() - 0.5) * 260, 100 + rng() * 120, 12 + rng() * 104, 2 + rng() * 3)
  for (let j = 0; j < 3; j++) {
    let x = -5
    while (x < w) {
      const width = (14 + 24 * rng()) * (1 + j * 0.7)
      const edge = Math.min(1, abs(x + width * 0.5 - w * 0.5) / (w * 0.44))
      const y = 330 - (0.6 + rng() * 0.95) * (55 + edge * 90 + edge * j * 41) + 24 * j
      const front = ['#695993', '#332f65', '#111538'][j]
      const side = ['#966ea4', '#564583', '#2a285d'][j]
      const a = width * 0.69
      p.rect(front, x, y, width + 1, 492 - y)
      p.rect(side, x + a, y, width - a, 492 - y)
      p.rect('#ffffff20', x, y, width, 2)
      if (rng() > 0.36) {
        p.rect(front, x + width * 0.2, y - 9, width * 0.45, 9)
        p.stroke(front, 1 + j, [x + width * 0.3, y], [x + width * 0.3, y - 48])
        p.dot('#ff426a', x + width * 0.3, y - 48, 1.8)
      }
      if (j > 0) {
        for (let dy = y + 8; dy < 421; dy += j * 2 + 5)
          for (let dx = x + 4; dx < x + a - 5; dx += 9) {
            if (rng() > 0.58) p.rect(rng() > 0.35 ? '#f9c783aa' : '#77ccff9a', dx, dy, 6, 3)
          }
        if (rng() > 0.64) p.rect(light, x + a, y + 5, 2, 68)
      }
      x += width
    }
  }
  // Twin fluted towers with split illuminated crowns.
  for (const side of [-1, 1]) {
    const x = w * 0.5 + side * w * (0.28 + rng() * 0.11),
      b = 45 + rng() * 33
    const y = (side < 0 ? 20 : 70) + rng() * 45
    p.rect(dark, x - b / 2, y + 46, b, 420)
    p.rect('#282862', x - b * 0.23, y + 15, b * 0.55, 412)
    p.rect('#101137', x - 8, y - 3, 16, 417)
    p.stroke(dark, 2, [x, y + 15], [x, y - 38])
    p.dot('#ff5e72', x, y - 38, 2)
    for (const d of [-1, 1]) {
      p.stroke(
        light,
        3,
        [x + 8 * d, y + 16],
        [x + 13 * d, y + 34],
        [x + b * 0.37 * d, y + 54],
        [x + b * 0.37 * d, 350],
      )
      p.glow(x + 15 * d, y + 63, 35, light + '4f')
    }
    for (let a = y + 70; a < 390; a += 13)
      p.rect(rng() > 0.2 ? '#6892c873' : light, x - b * 0.29, a, b * 0.58, 3)
  }
  p.rect(p.grad(280, 410, '#8a2af000', '#6935b3a1'), 0, 280, w, 130)
  // Waterfront reflections.
  p.rect(p.grad(390, 540, '#523e8b', '#0b123d', '#050827'), 0, 390, w, 150)
  for (let i = 0; i < w * 1.4; i++) {
    const x = rng() * w,
      y = 390 + rng() * 150
    p.rect(rng() > 0.66 ? '#35befe26' : '#ffa5ae1c', x, y, rng() * 42, 1 + rng() * 2)
  }
  for (let x = 15; x < w; x += 137) {
    p.poly(dark, [x, 366], [x + 35, 366], [x + 24, 384], [x + 23, 446], [x + 11, 446], [x + 10, 384])
    p.rect('#4a51a2', x + 11, 382, 3, 56)
    p.glow(x, 434, 50, light + '44')
    for (let i = 0; i < 45; i++) p.rect(light + '44', x + rng() * 22 - 13, 431 + rng() * 115, rng() * 36, 2)
  }
  p.rect(dark, 0, 349, w, 18)
  p.rect(light, 0, 350, w, 2)
  p.rect(accent, 0, 365, w, 2)
  for (let i = 0; i < w; i += 36) p.stroke('#514298', 2, [i, 355], [i + 15, 364], [i + 30, 355])
  const rain = Array.from({ length: 116 }, () => [rng() * w, rng() * 570, 1 + Math.round(rng())])
  const trainLength = 264
  return (b, ctx, t) => {
    const x = (w + trainLength + 48) * ((0.24 + t / tau) % 1) - trainLength
    b.glow(x + trainLength - 5, 334, 69, '#bfffff8a')
    b.rounded('#edeefb', x, 319, trainLength, 28, 12)
    b.rect('#243261', x + 4, 327, trainLength - 10, 10)
    b.rect(accent, x + 5, 340, trainLength - 10, 5)
    for (let i = 0; i < 14; i++) {
      b.rect(i % 3 ? '#ffe59b' : '#fbafa4', x + 13 + i * 16, 329, 12, 7)
    }
    for (let i = 1; i < 3; i++) b.rect('#111533', x + i * 82, 318, 5, 30)
    b.dot('#fffde6', x + trainLength - 2, 338, 5)
    b.stroke(light, 1, [x, 330], [x - 80, 330])
    for (let i = 0; i < 80; i++) {
      const k = (i * 107) % w
      b.rect(
        i % 4 ? light + '60' : accent + '99',
        k + sin(i + t * 3) * 20,
        411 + ((i * 17) % 126),
        12 + 7 * cos(i + t * 2),
        1.5,
      )
    }
    for (const [a, v, s] of rain) {
      const y = ((v + 570 * (t / tau) * s) % 570) - 22
      const u = (a + w - w * (t / tau)) % w
      b.stroke('#afdeff4a', 1, [u, y], [u - 6, y + 18])
    }
    // Foreground parapet.
    b.rect('#060721', 0, 518, w, 22)
    b.rect('#303767', 0, 517, w, 3)
    for (let a = 0; a < w; a += 117) b.rect('#080b22', a, 468, 7, 50)
    b.rect('#090923', 0, 470, w, 6)
    b.rect('#5e67a3', 0, 469, w, 1)
  }
}

export const mountains: Illustration = (p, c, w, rng, prompt) => {
  const warm = /sunrise|dawn|orange/.test(prompt) || rng() > 0.6
  p.rect(
    warm
      ? p.grad(0, 410, '#572e85', '#da6288', '#ffb575', '#fff3a3')
      : p.grad(0, 385, '#126490', '#48b3c2', '#fff4c5'),
    0,
    0,
    w,
    540,
  )
  const sun = w * (0.27 + 0.3 * rng())
  p.glow(sun, 198, 197, '#fffdc5ca')
  p.dot('#fff5ca', sun, 198, 61)
  haze(p, rng, w, 185)
  for (let k = 0; k < 3; k++) {
    const paint = (warm ? ['#bb7590', '#835e8c', '#4e497e'] : ['#81a9ba', '#4f8ea8', '#385f86'])[k]
    const shadow = (warm ? ['#a46382', '#68446e', '#46365c'] : ['#5891ae', '#427b9d', '#24466f'])[k]
    for (let x = -130; x < w + 260; ) {
      const y = 148 + rng() * 88 + k * 54
      const size = 132 + rng() * 135
      p.poly(
        paint,
        [x - size, 455],
        [x - size * 0.41, y + 62],
        [x - size * 0.29, y + 57],
        [x, y],
        [x + size * 0.13, y + 17],
        [x + size * 0.21, y + 15],
        [x + size, 455],
      )
      p.poly(
        shadow,
        [x, y],
        [x + size * 0.13, y + 17],
        [x + size * 0.21, y + 15],
        [x + size, 455],
        [x + 38, y + 112],
        [x + 13, y + 115],
        [x + 27, y + 61],
      )
      p.poly(
        warm ? '#ffd6cd' : '#d1f5f5',
        [x - size * 0.3, y + 58],
        [x, y],
        [x + size * 0.13, y + 17],
        [x + size * 0.21, y + 15],
        [x + size * 0.32, y + 52],
        [x + 23, y + 34],
        [x + 15, y + 48],
        [x + 6, y + 26],
        [x - 21, y + 53],
        [x - 21, y + 41],
      )
      x += size * (0.47 + rng() * 0.43)
    }
  }
  p.rect(p.grad(305, 419, '#fff4a600', '#fff5da85'), 0, 305, w, 120)
  p.rect(p.grad(420, 540, '#64b8bd', '#30699a'), 0, 420, w, 120)
  for (let i = 0; i < w; i++) p.rect('#fffde258', w * rng(), 421 + 119 * rng(), rng() * 28, 1)
  for (let layer = 0; layer < 3; layer++) {
    const shade = ['#2e6273', '#143e56', '#092135'][layer]
    const line = 429 + layer * 55
    for (let side = 0; side < 2; side++) {
      c.save()
      if (side) {
        c.translate(w, 0)
        c.scale(-1, 1)
      }
      const limit = w * (0.495 - layer * 0.101 + side * 0.032)
      for (let x = -6; x < limit; x += 3) {
        const taper = Math.min(1, (limit - x) / (w * 0.22))
        const base =
          line -
          taper *
            (75 + 18 * layer + sin(x * 0.012 + layer + side) * 17 + cos(x * 0.029 + layer) * 8 - side * 17)
        const h = (rng() ** 2 * 19 + 7) * (layer + 1) * Math.min(1, (limit - x) / 90)
        p.rect(shade, x, base, 5, Math.max(1, line - base))
        if (layer !== 2 && rng() > 0.54) {
          p.rect(shade + '4a', x, line + rng() * 6, 11, 1)
          p.rect(shade + '29', x, line + 6 + rng() * 8, 8, 1)
        }
        for (let j = 1; j < 5; j++) {
          p.poly(
            shade,
            [x, base - h + j * h * 0.19 - h * 0.18],
            [x - j * h * 0.055, base - h + j * h * 0.25 + 3],
            [x + j * h * 0.055, base - h + j * h * 0.25 + 3],
          )
        }
      }
      c.restore()
    }
  }
  const mainColor = /red/.test(prompt)
    ? '#fe3622'
    : /blue/.test(prompt)
      ? '#1754ce'
      : rng() > 0.7
        ? '#da284b'
        : '#fa542f'
  const balloons = Array.from({ length: 5 }, (_, i) => ({
    x: w * [0.13, 0.83, 0.3, 0.73, 0.52][i],
    y: [123, 115, 278, 284, 157][i] + rng() * 27,
    size: [0.23, 0.29, 0.39, 0.5, 1][i] * Math.min(1, w / 375),
    color: i === 4 ? mainColor : ['#f86a3a', '#d93b68', '#ff9e2e', '#118889'][i],
  }))
  return (b, ctx, t) => {
    birds(b, t, w * 0.3, 75)
    balloons.forEach(({ x, y, size, color }, i) => {
      ctx.save()
      ctx.translate(x + sin(t + i) * 18, y + sin(t * 2 + i) * 14)
      ctx.scale(size, size)
      ctx.rotate(0.047 * sin(t * 2 + i))
      b.stroke('#50393b', 2.5, [-14, 78], [-9, 110], [9, 110], [14, 78])
      b.rounded('#603731', -12, 100, 24, 16, 3)
      b.rect('#c6843a', -11, 103, 22, 4)
      b.glow(0, 88, 18, '#ffae31db')
      const canopy = (g: number, fill: string | CanvasGradient) => {
        ctx.beginPath()
        ctx.moveTo(0, -87)
        ctx.bezierCurveTo(g * 0.89, -87, g * 1.34, -24, g * 0.68, 38)
        ctx.lineTo(g * 0.2, 80)
        ctx.lineTo(-g * 0.2, 80)
        ctx.lineTo(-g * 0.68, 38)
        ctx.bezierCurveTo(-g * 1.34, -24, -g * 0.89, -87, 0, -87)
        ctx.fillStyle = fill
        ctx.fill()
      }
      canopy(77, color)
      canopy(62, '#ffde96')
      canopy(42, color)
      canopy(17, '#ffe6af')
      const glint = ctx.createLinearGradient(-78, -30, 60, 10)
      glint.addColorStop(0, '#ffdf894d')
      glint.addColorStop(0.42, '#fffca728')
      glint.addColorStop(0.75, '#83212b19')
      glint.addColorStop(1, '#6f1f3c68')
      canopy(77, glint)
      b.rect('#783d37', -16, 77, 32, 6)
      ctx.restore()
    })
  }
}

export const beach: Illustration = (p, c, w, rng, prompt) => {
  const evening = /sunset|dusk|evening/.test(prompt) || rng() > 0.42
  const palm = evening ? '#291836' : '#092d42'
  const sun = w * (0.46 + 0.22 * rng())
  p.rect(
    evening
      ? p.grad(0, 311, '#583478', '#eb657a', '#ffac66', '#ffdd8a')
      : p.grad(0, 311, '#076dba', '#48c9ec', '#bcf4ef', '#ffe6b0'),
    0,
    0,
    w,
    540,
  )
  p.glow(sun, 254, 188, '#fff9aeab')
  p.dot('#fff8cc', sun, 254, 82)
  haze(p, rng, w, 260)
  p.poly(
    evening ? '#995065' : '#4d84a0',
    [0, 220],
    [w * 0.24, 231],
    [w * 0.39, 287],
    [w * 0.65, 317],
    [0, 317],
  )
  p.poly(
    evening ? '#753a5a' : '#286887',
    [w, 218],
    [w * 0.87, 248],
    [w * 0.79, 246],
    [w * 0.66, 276],
    [w * 0.57, 304],
    [w, 310],
  )
  for (let i = 0; i < 2; i++) {
    c.save()
    if (i) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    const shade = evening ? '#512553' : '#125975'
    const range = w * (0.28 + rng() * 0.15)
    for (let x = 0; x < range; x += 3) {
      const h = (1 - x / range) * (39 + sin(x * 0.025 + i) * 11 + rng() * 13)
      p.rect(shade, x, 305 - h, 4, h)
      if (rng() > 0.73) {
        p.dot(shade, x, 307 - h, 7 + rng() * 12, 4 + rng() * 6)
      }
    }
    c.restore()
  }
  p.rect(
    evening
      ? p.grad(303, 540, '#ffcb7e', '#b76483', '#544071', '#14274e')
      : p.grad(303, 540, '#71dfea', '#188cab', '#0a3974'),
    0,
    303,
    w,
    237,
  )
  for (let i = 0; i < 1000; i++) {
    const h = rng()
    p.rect(i % 3 ? '#fff4c834' : '#3c1f5c2d', w * rng(), 305 + h * 250, rng() * (15 + 35 * h), 0.7 + 2 * h)
  }
  const sparkles = Array.from({ length: 136 }, () => [
    sun + (rng() - 0.5) * 166,
    rng() ** 1.8 * 180 + 304,
    4 + rng() * 40,
  ])
  const fronds = Array.from({ length: 52 }, (_, i) => [
    i % 2 ? w * rng() * 0.28 : w - w * rng() * 0.28,
    36 + rng() * 54,
    (rng() - 0.5) * 2,
  ])
  const trees = [0, 1].map((side) => ({
    x: w * (side ? 0.09 : 0.035),
    y: side ? 144 : 75,
    scale: side ? 0.78 : 1,
    leaves: Array.from({ length: 9 }, (_, i) => ({ angle: i * 0.44 - 2.94, length: 98 + rng() * 103 })),
  }))
  return (b, ctx, t) => {
    birds(b, t, w * 0.39, 121)
    sparkles.forEach(([x, y, s], i) => {
      ctx.globalAlpha = 0.54 + 0.42 * cos(t * 3 + i)
      b.rect('#fff7ae', x + cos(t + i) * 12, y + 2 * sin(t + i), s * (0.76 + 0.22 * sin(t * 2 + i)), 2)
    })
    ctx.globalAlpha = 1
    const boat = (x: number, y: number, size: number) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(size, size)
      ctx.rotate(0.055 * sin(t * 4 + x / 60))
      b.poly('#2b2242', [-59, -12], [64, -12], [43, 1], [-39, 1])
      b.stroke('#392744', 3, [1, -5], [1, -130])
      b.penPath('#fff3d9', 'M-5 -121 Q-28 -40 -56 -23 L-5 -20 Z')
      b.penPath('#ff8d64', 'M-5 -95 Q-17 -62 -28 -55 L-5 -52 Z')
      b.penPath('#ffdfad', 'M6 -105 L48 -22 L6 -20 Z')
      b.poly('#d7415f', [1, -130], [25, -121], [1, -115])
      ctx.restore()
    }
    boat(w * 0.34 + cos(t) * 40, 331 + sin(t * 4), 0.32)
    boat(w * 0.64 + sin(t) * 49, 399 + sin(t * 3) * 3, Math.min(1, w / 418))
    for (const [i, tree] of trees.entries()) {
      ctx.save()
      if (i) {
        ctx.translate(w, 0)
        ctx.scale(-1, 1)
      }
      ctx.translate(tree.x + 55, tree.y)
      ctx.scale(tree.scale, tree.scale)
      b.penPath(palm, 'M-132 540 C-56 380 30 181 -3 0 Q4 279 -166 540 Z')
      for (const { angle, length } of tree.leaves) {
        ctx.save()
        ctx.rotate(angle + 0.048 * sin(t + angle * 3))
        const k = Math.min(w / 600, 1)
        ctx.scale(k, k)
        b.penPath(palm, 'M0 0 Q' + length * 0.7 + ' -55 ' + length + ' 50 Q' + length * 0.67 + ' -30 0 5 Z')
        for (let j = 0; j < 18; j++) {
          const s = j / 18,
            x = s * length,
            y = -64 * s * (1 - s) + 50 * s * s
          b.poly(palm, [x, y - 8], [x + 31 * (1 - s) + 5, y + 45 * (1 - s) + 10], [x + 16, y - 6])
        }
        ctx.restore()
      }
      b.dot(palm, 0, 12, 12, 17)
      b.dot(palm, 19, 9, 10, 14)
      ctx.restore()
    }
    b.poly(palm, [0, 448], [w * 0.25, 510], [w * 0.6, 535], [w * 0.83, 514], [w, 475], [w, 540], [0, 540])
    for (const [x, h, lean] of fronds) {
      const y = 469 + (Math.min(x, w - x) / w) * 256
      b.dot(palm, x, y, h * 0.23, h * 0.55, lean + sin(t + x) * 0.08)
      b.stroke(palm, 4, [x, y], [x + lean * 12, y + 44])
    }
  }
}
