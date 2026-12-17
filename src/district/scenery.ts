import { harbor } from './harbor'
import { colors, hinterland, region } from './regions'
import { bar, glow, hash, label, linear, oval, polygon, prism, random, segment, type Ctx } from './brush'
import { project, U, V } from './plan'
import type { DistrictProps } from './types'

// Paint the distant shore in atmospheric layers. Only rebuilt on resize,
// theme, site or orientation changes. All placement is deterministic.
export function horizon(c: Ctx, p: DistrictProps, turn: number) {
  const { width: w, height: h } = c.canvas
  const seed = hash((p.city || 'HQ') + turn)
  const rnd = random(seed)
  if (!p.campus) {
    bar(c, linear(c, 0, 0, 0, h, '#102338', '#1c384b', '#08151f'), 0, 0, w, h)
    const step = Math.max(32, w / 22)
    for (let i = -30; i <= 30; i++) {
      const y = h / 2 + i * step
      segment(c, '#4e859321', 2, 0, y - w / 4, w, y + w / 4)
      segment(c, '#4e859321', 2, 0, y + w / 4, w, y - w / 4)
    }
    glow(c, '#4594a753', w * 0.47, h * 0.51, w * 0.55, 0.52)
    return
  }
  // Horizon strip at y = 0 in a 900-unit-high virtual viewport.
  const a = (w * 900) / h
  c.save()
  c.scale(h / 900, h / 900)
  c.translate(0, 241)
  const biome = region(p)
  // Copper-toned afternoon over the city. The horizon is cached separately
  // from the site so that zooming never stretches a distant building.
  const sky = biome === 'snow' ? '#85aaca' : biome === 'tropics' ? '#6998aa' : '#6885a1'
  bar(c, linear(c, 0, -245, 0, 260, sky, colors(biome).sky, '#ffd7a5', '#eeb77d'), 0, -245, a, 260)
  const sun = a * 0.17
  for (let i = 0; i < 30; i++) {
    const x = rnd() * a,
      y = -93 - rnd() * 159,
      size = 134 * rnd()
    const cloud = linear(c, 0, y - 15, 0, 27, '#fff9f100', '#fff6ec43', '#ffd4ac6b')
    for (let j = 0; j < 6; j++)
      oval(c, cloud, x + rnd() * size, y - 11 * rnd(), 10 + rnd() * size, 1 + rnd() * 6)
  }
  glow(c, '#ffb67091', sun, -145, 500, 0.67)
  glow(c, '#fff8dbea', sun, -145, 135)
  oval(c, '#fffbed', sun, -145, 26, 26)
  for (let i = 0; i < 3; i++) {
    const amp = 39 - i * 8
    let n = rnd()
    c.beginPath()
    c.moveTo(0, 0)
    for (let x = 0; x <= a + 12; x += 6) {
      n = n * 0.85 + rnd() * 0.15
      const d = Math.min(1, Math.abs(x - sun) / 440)
      c.lineTo(
        x,
        -amp *
          (1.7 +
            d * 1.7 +
            Math.sin(x * 0.009 + i * 1.5 + turn * 2) * 0.55 +
            Math.cos(x * 0.027 - i) * 0.32 +
            n) +
          rnd() * 5,
      )
    }
    c.lineTo(a + 12, 0)
    c.fillStyle = ['#cca092', colors(biome).peak, biome === 'desert' ? '#b0805d' : '#587289'][i]
    c.fill()
  }
  const level = p.level || 0
  for (let band = 0; band < 3; band++) {
    for (let x = 0; x < a; x += 11 + rnd() * 39) {
      const bw = 18 + rnd() * 35,
        bh =
          16 +
          Math.pow(rnd(), 2.3) * (185 - 36 * band + level * 5) * Math.min(1, 0.35 + Math.abs(x - sun) / 245)
      const y = -bh + band * 9
      const front = ['#949da8', '#6e8093', '#374e61'][band]
      const flank = ['#737f92', '#4b627a', '#223848'][band]
      bar(c, front, x, y, bw, bh)
      bar(c, flank, x + bw * 0.62, y, bw * 0.38, bh)
      bar(c, '#ffcb9388', x, y, 2.7, bh)
      bar(c, '#fff2ca8b', x, y, bw * 0.6, 1.5)
      if (bh > 47) {
        bar(c, front, x + 3, y - 7, bw * 0.55, 7)
        if (rnd() < 0.6) {
          bar(c, flank, x + 8, y - 18, 1.8, 15)
          bar(c, '#fff5d9', x + 7, y - 19, 3, 2)
        }
      }
      if (rnd() < 0.42) {
        for (let j = 4; j < bw; j += 6) bar(c, '#e0f5fe38', x + j, y + 3, 1.9, bh - 3)
      } else {
        for (let j = 6; j < bh - 5; j += 9) {
          bar(c, '#0f273832', x + 1, y + j, bw - 3, 4)
          if (rnd() < 0.58) bar(c, '#fedfa2a8', x + 3 + rnd() * (bw - 9), y + j, 6, 2.5)
        }
      }
    }
  }
  glow(c, '#ffcc88a0', sun, -86, 395, 0.84)
  bar(c, linear(c, 0, -160, 0, 181, '#ffcf9c00', '#ebad7b54'), 0, -160, a, 181)
  for (let i = 0; i < a; i += 7) {
    const y = 19 - rnd() * 8
    oval(c, rnd() < 0.35 ? '#34616a' : '#457170', i, y, 7 + rnd() * 7, 5 + rnd() * 9)
  }
  bar(c, '#5b7583', 0, 19, a, 9)
  if (biome !== 'coast' && biome !== 'tropics') {
    hinterland(c, biome, a, rnd)
    c.restore()
    return
  }
  const water =
    biome === 'tropics'
      ? ['#7badb0', '#378786', '#13575c', '#082f3f']
      : ['#77939c', '#387589', '#1a5167', '#0e2f43']
  bar(c, linear(c, 0, 28, 0, 630, ...water), 0, 28, a, 640)
  glow(c, '#f6c58393', sun, 40, 170, 2.25)
  for (let x = 0; x < a; x += 4) {
    const ht = 23 + rnd() * 125
    bar(c, linear(c, x, 28, 0, ht, '#24314763', '#0a364700'), x, 28, 4, ht)
  }
  for (let i = 0; i < 2150; i++) {
    const x = rnd() * a,
      y = 28 + Math.pow(rnd(), 1.4) * 654
    bar(
      c,
      Math.abs(sun - x) < 139 * rnd() ? '#ffdfac99' : '#c1e9f324',
      x,
      y,
      rnd() * 34 + 2,
      0.7 + rnd() * 1.4,
    )
  }
  // A cable-stayed freight crossing on the far shore.
  const span = 545
  for (let x = 88; x < a + span; x += span) {
    const ht = x < 172 || x > a - 295 ? 126 : 99
    polygon(c, '#39566c', x - 7, 90, x - 3, 45 - ht, x + 3, 45 - ht, x + 7, 90)
    bar(c, '#e4ded0', x - 4, 43 - ht, 4, ht + 44)
    for (let j = -5; j <= 5; j++) if (j !== 0) segment(c, '#e3e4debd', 1.4, x, 48 - ht, x + 36 * j, 73)
    bar(c, '#fb9765', x - 2, 41 - ht, 4, 4)
    oval(c, '#28526266', x, 91, 24, 3)
  }
  bar(c, '#354f63', 0, 73, a, 7)
  bar(c, '#d3d7d6', 0, 72, a, 2)
  for (let i = 0; i < 44; i++) bar(c, '#ffcb83', rnd() * a, 69, 6 + rnd() * 6, 3)
  // Container ships and hull reflections.
  for (const [x, y, k, owner] of [
    [a * 0.09, 162, 0.9, 1],
    [a * 0.89, 181, 0.64, 2],
  ]) {
    if (p.overview && ((p.clients ?? 0) & owner)) continue
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    for (let i = 0; i < 55; i++) bar(c, '#112a3f44', -50 + rnd() * 95, rnd() * 24, 11 + rnd() * 13, 1.9)
    polygon(c, '#293848', -61, -12, 65, -12, 51, 0, -51, 0)
    bar(c, '#df7457', -52, -4, 106, 4)
    for (let i = 0; i < 10; i++)
      bar(
        c,
        ['#b55543', '#d89532', '#43777b', '#e1ddc9'][Math.floor(rnd() * 4)],
        -22 + (i % 5) * 15,
        -21 - 9 * Math.floor(i / 5),
        14,
        8,
      )
    bar(c, '#e5e8dd', -48, -36, 25, 24)
    bar(c, '#344657', -46, -34, 20, 6)
    bar(c, '#283441', -37, -45, 4, 11)
    c.restore()
  }
  c.restore()
}

export function pine(c: Ctx, x: number, y: number, k: number, tint: number) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  oval(c, '#122a3280', 5, 0, 14, 5)
  bar(c, '#735746', -1, -15, 3, 17)
  const hues = [
    ['#194444', '#357063', '#518864', '#79a359'],
    ['#163e45', '#215857', '#3c7467', '#6d9477'],
    ['#38443a', '#898545', '#bb883e', '#dca149'],
  ][tint % 3]
  for (let i = 0; i < 3; i++) {
    const w = 14 - i * 2,
      y = -5 - i * 9
    polygon(c, hues[0], -w, y, -1, y - 22, w, y - 1, 2, y + 3)
    polygon(c, hues[1], -w, y, -1, y - 22, 4, y + 1, -1, y + 3)
    polygon(c, hues[2], -w, y - 1, -1, y - 22, -4, y - 2)
    polygon(c, hues[3], -w, y, -1, y - 22, -7, y - 5)
  }
  c.restore()
}

export function grove(c: Ctx, x: number, y: number, k: number, tint: number) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  const [shadow, shade, sun, rim] = [
    ['#253e39', '#486649', '#809044', '#b6b05b'],
    ['#173a35', '#2e6255', '#57835c', '#a6a65a'],
    ['#583c30', '#a45125', '#db802c', '#fbb74b'],
  ][tint]
  oval(c, '#10222e60', 7, 1, 17, 5)
  bar(c, '#4d4338', -2, -18, 4, 18)
  const rnd = random((x * 166303 + y * 67541) | 0)
  for (const [dx, dy, r] of [
    [9, -14, 9],
    [-7, -13, 11],
    [1, -21, 14],
    [-4, -24, 10],
  ]) {
    oval(c, shadow, dx, dy, r, r * 0.91)
    oval(c, shade, dx - 2, dy - 2, r * 0.83, r * 0.91)
    for (let j = 0; j < 8; j++) {
      const cx = dx - rnd() * r,
        cy = dy - rnd() * r
      oval(c, j % 5 ? sun : rim, cx, cy, 2 + rnd() * r * 0.27, 2 + rnd() * r * 0.21)
    }
  }
  c.restore()
}

export function stacks(c: Ctx, x: number, y: number, scale: number) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  for (const [px, py, tint] of [
    [-50, -24, '#3e6277'],
    [0, -30, '#ab4c3b'],
    [23, -18, '#b57330'],
    [-43, 8, '#458c8b'],
  ] as const) {
    c.save()
    c.translate(px, py)
    prism(c, 0, 0, 56, 25, 19, tint, tint, '#2d4756')
    for (let i = 0; i < 12; i++) {
      const a = i * 4.5 - 39
      segment(c, '#142b444d', 1.4, a, a * 0.5 + 11, a, a * 0.5 - 6)
    }
    segment(c, '#ffffff60', 2, -40, -27, 15, 0.5, 39, -12)
    c.restore()
  }
  c.restore()
}

export function crane(c: Ctx, x: number, y: number, t: number, k = 1) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  oval(c, '#11263450', 5, 1, 28, 10)
  prism(c, 0, 0, 28, 28, 11, '#d3b886', '#997245', '#594138')
  for (let j = 0; j < 7; j++) {
    const y = -11 - j * 14
    segment(c, '#c98235', 3, -7, y, 7, y, 7, y - 14, -7, y - 14, -7, y)
    segment(c, '#fbba60', 2, -7, y, 7, y - 14)
  }
  segment(c, '#ffcf78', 2, -7, -11, -7, -111)
  segment(c, '#41545e', 1.7, -33, -114, 0, -149, 83, -114)
  segment(c, '#f4a131', 4, 0, -148, 0, -110)
  segment(c, '#bd662f', 11, -37, -114, 91, -114)
  segment(c, '#ffc454', 2, -37, -119, 90, -119)
  for (let i = -37; i < 86; i += 9) segment(c, '#ffcc6d', 1.8, i, -109, i + 9, -119, i + 9, -109)
  bar(c, '#34424a', -39, -116, 22, 19)
  bar(c, '#eea848', 4, -112, 18, 17)
  bar(c, '#234153', 7, -109, 13, 10)
  const u = 54 + Math.sin(t * 0.65) * 21,
    v = -51 + Math.cos(t * 0.9) * 24
  segment(c, '#243343', 1.5, u, -109, u, v)
  bar(c, '#dd6845', u - 3, v, 6, 7)
  segment(c, '#202f43', 1.4, u - 12, v + 15, u, v + 5, u + 11, v + 15)
  prism(c, u, v + 22, 22, 11, 10, '#bad1dd', '#728794', '#3c5164')
  if (Math.sin(t * 3) > 0) glow(c, '#ff764fc9', 0, -149, 8)
  oval(c, '#ffbd66', 0, -149, 2, 2)
  c.restore()
}

// Port paving and roads outside the buildable footprint, viewed in camera space.
export function island(c: Ctx, w: number, h: number) {
  // Piling, concrete retaining walls, waterline, highlights.
  for (let i = 0; i < 9; i++)
    prism(
      c,
      12,
      33 + i * 2,
      (w + 0.6) * U + i * 9,
      (h + 0.6) * U + i * 9,
      1,
      '#0616260b',
      '#15384922',
      '#0f354322',
    )
  prism(c, 0, 40, (w + 0.7) * U, (h + 0.7) * U, 33, '#9baaae', '#5a7680', '#344f64')
  prism(c, 0, 10, (w + 0.74) * U, (h + 0.74) * U, 9, '#acb9b5', '#8a9596', '#657985')
  prism(c, 0, 2, (w + 0.56) * U, (h + 0.56) * U, 2, '#596b73', '#48585f', '#37454e')
  for (const side of [1, -1]) {
    c.save()
    c.scale(side, 1)
    const n = side > 0 ? h : w,
      m = side > 0 ? w : h
    const tip = project(m / 2, n / 2)
    c.translate(tip.x, tip.y)
    for (let i = 0; i < n * 4 + 1; i++) {
      const x = (i * U) / 4
      const y = -0.5 * x
      bar(c, '#263e4d', x - 2, y + 37, 5, 25)
      bar(c, '#b1bec4', x, y + 37, 1, 24)
      if (i % 4 === 0) {
        bar(c, '#253848', x - 2, y + 8, 4, 11)
        bar(c, '#ffd686', x - 2, y + 6, 4, 4)
      }
      if (i % 2 === 0) segment(c, '#ffffff99', 1.7, x - 12, y + 68, x + 5, y + 61)
    }
    c.transform(1, -0.5, 0, 1, 0, 0)
    bar(c, '#293d41', 0, 5, U * n, 23)
    bar(c, '#58666b', 0, 6, U * n, 2)
    for (let j = 0; j < 3; j++) {
      const v = 9 + j * 6
      bar(c, j === 1 ? '#cc6b39' : '#8c9792', 0, v, U * n, 5)
      bar(c, '#fff7df70', 0, v, U * n, 1.6)
    }
    for (let j = 0; j < U * n; j += 28) {
      bar(c, '#324453', j, 5, 4, 24)
      bar(c, '#ffdf9960', j + 1, 5, 1.4, 24)
      segment(c, '#a07537', 2, j, 3, j, -7, j + 28, -7)
      segment(c, '#efbc6e', 1.8, j, 3, j + 28, 3)
    }
    c.restore()
  }
  prism(c, 0, 5, w * U, h * U, 4, '#5c7966', '#405957', '#294e50')
}

export function wharf(c: Ctx, w: number, h: number, seed: number, p: DistrictProps) {
  harbor(c, w, h, seed, p)
  const x = (w + h) * U * 0.275,
    bridge = { x, y: w * V - x * 0.5 }
  c.save()
  c.translate(bridge.x, bridge.y)
  c.transform(1, 0.5, -1, 0.5, 0, 0)
  bar(c, '#142c3d59', 48, -34, 432, 78)
  bar(c, '#203746', 13, -44, 484, 87)
  bar(c, '#a4a7a3', 13, -44, 484, 76)
  bar(c, '#465461', 13, -34, 484, 59)
  for (const y of [-29, -4, 19]) segment(c, y === -4 ? '#edd484' : '#b9c1c6', 1.4, 13, y, 494, y)
  for (let x = 38; x < 484; x += 29) {
    bar(c, '#b5bcc2', x, -16, 15, 1)
    bar(c, '#b5bcc2', x, 8, 15, 1)
  }
  c.restore()
}

// Steel, ducts and the undercroft remain visible around the cutaway.
export function undercroft(c: Ctx, w: number, h: number, accent: string) {
  for (let s = 0; s < 12; s++)
    prism(
      c,
      0,
      102 + s * 4,
      w * U + 122 + s * 11,
      h * U + 122 + s * 11,
      2,
      '#02061612',
      '#02061612',
      '#02061612',
    )
  prism(c, 0, 91, w * U + 99, h * U + 99, 59, '#1c2d3a', '#20364b', '#172839')
  prism(c, 0, 38, w * U + 106, h * U + 106, 9, '#647987', '#465669', '#37495b')
  prism(c, 0, 29, w * U + 96, h * U + 96, 3, '#253845', '#465669', '#37495b')
  const pt = project(w / 2, h / 2)
  for (const s of [-1, 1]) {
    c.save()
    c.translate(pt.x, pt.y)
    c.scale(s, 1)
    c.transform(1, -0.5, 0, 1, 0, 0)
    const length = (s === 1 ? h : w) * U
    bar(c, '#253849', 0, 0, length, 28)
    for (let x = 4; x < length; x += 10) bar(c, '#405466', x, 26, 5, 49)
    for (const [i, fill] of [accent, '#738e9f', '#b95b33'].entries()) {
      const y = 31 + i * 13
      bar(c, linear(c, 0, y, 0, 13, '#12202c', fill, fill, '#192c36'), 0, y, length, 13)
      bar(c, '#d7eaf673', 0, y + 4, length, 1)
    }
    for (let x = 0; x < length; x += U) {
      bar(c, '#607986', x, 25, 6, 50)
      bar(c, '#bbced5', x + 1, 26, 2, 47)
      bar(c, '#142737', x, 97, 21, 39)
      bar(c, '#1d3848', x + 1, 97, 5, 39)
      for (let j = 0; j < 4; j++) {
        const y = 101 + j * 7
        bar(c, '#132635', x + 30, y, 39, 4)
      }
      bar(c, accent, x + 31, 130, 18, 3)
      if (x % (2 * U) === 0) {
        bar(c, '#b6cad1', x + 65, 108, 6, 14)
        bar(c, '#142739', x + 66, 110, 3, 6)
      }
      for (let j = 0; j < 4; j++) {
        const u = x + 21 * j
        polygon(c, '#c79742', u, 76, u + 7, 76, u + 1, 88, u - 6, 88)
      }
    }
    bar(c, '#1b354b', 0, 0, length, 22)
    bar(c, '#557185', 0, 11, length, 4)
    bar(c, '#b5c7c4', 0, 1, length, 4)
    c.restore()
  }
}

export function backWall(c: Ctx, w: number, h: number, accent: string, p: DistrictProps) {
  const tier = p.level || 0
  const pt = project(-w / 2, -h / 2)
  for (const sign of [-1, 1]) {
    const n = sign === 1 ? w : h
    c.save()
    c.translate(pt.x, pt.y)
    c.scale(sign, 1)
    c.transform(1, 0.5, 0, 1, 0, 0)
    const len = n * U
    const H = 110 + tier * 4
    polygon(c, '#607989', 0, -H, 13, -H - 13, len + 13, -H - 13, len, -H)
    polygon(c, '#445b70', len, -H, len + 13, -H - 13, len + 13, -13, len, 0)
    bar(c, '#293d52', 0, -H, len, H)
    for (let i = 0; i < n; i++) {
      const x = i * U
      bar(c, linear(c, 0, -H, 0, H, '#283d50', '#698493', '#37495c'), x + 1, -H + 3, U - 2, H - 5)
      const broad = (i % 4 === 2 && tier > 1) || tier >= 5
      if (broad) {
        bar(c, linear(c, x, -86, U, 62, '#164a68', '#418197', '#315977', '#214253'), x + 2, -92, 76, 71)
        polygon(c, '#b4eff625', x + 8, -91, x + 34, -91, x + 64, -22, x + 42, -22)
        for (let j = 0; j < 3; j++) bar(c, '#184258', x + 15 + j * 27, -91, 3, 70)
        for (let j = 0; j < 4; j++) bar(c, '#add2dc85', x + 3, -88 + j * 20, 74, 1.5)
      } else {
        bar(c, '#8196a2', x + 6, -81, 69, 59)
        bar(c, '#667f91', x + 7, -80, 67, 55)
        for (let j = 0; j < 9; j++) bar(c, '#3a5467', x + 16, -46 + j * 2.4, 46, 1.5)
        bar(c, '#a9b8ba', x + 13, -74, 22, 7)
        bar(c, '#32485b', x + 16, -72, 13, 2)
      }
      if (i % 3 === 0) {
        bar(c, '#1f3547', x + 1, -H, 11, H)
        bar(c, '#a6b2b3', x + 1, -H, 5, H)
        bar(c, '#fcaa50', x + 2, -48, 7, 30)
      }
      for (const [y, ink] of [
        [-14, accent],
        [-8, '#b96649'],
      ] as const) {
        bar(c, ink, x, y, U, 4)
        bar(c, '#e8f7fa58', x, y, U, 1.5)
      }
      if (i % 2) {
        bar(c, '#142937', x + 14, -H + 11, 57, 13)
        bar(c, '#a7e1e9', x + 16, -H + 17, 52, 5)
        glow(c, '#8fdeff6d', x + 41, -H + 19, 60, 0.74)
        bar(c, '#e6ffff', x + 18, -H + 18, 49, 3)
      }
    }
    bar(c, '#10293a', 0, -H + 2, len, 4)
    bar(c, '#b3c9d0', 0, -H, len, 2)
    bar(c, '#99aaaf', 0, -19, len, 2)
    if (sign === 1) {
      bar(c, '#102c42', U + 11, -78, U * 2.61, 51)
      bar(c, accent, U + 11, -78, 7, 51)
      const title = (p.city || 'Frontier').toUpperCase().slice(0, 16)
      label(c, title, '#e2f2f5', U * 2.5, -59, Math.min(19, 234 / title.length))
      label(c, 'H A L L    /    ' + String(tier + 1).padStart(2, '0'), '#8fc8ce', U * 2.5, -40, 11)
    } else {
      for (let i = 0; i < 3; i++) {
        const x = 152 + i * 58
        bar(c, '#21364a', x - 23, -78, 47, 53)
        oval(c, '#0b1720', x, -52, 20, 20)
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          segment(c, '#435e6e', 6, x, -52, x + 17 * Math.cos(a), -52 + 17 * Math.sin(a))
        }
        oval(c, '#819896', x, -52, 5, 5)
      }
    }
    c.restore()
  }
}
