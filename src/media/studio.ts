// Each scene is an original illustration, drawn in 540-unit coordinates.
// Build static washes, silhouettes and texture once. The foreground is redrawn
// independently so a busy feed can animate without painting all its scenery.
export type Pen = CanvasRenderingContext2D
export type Paint = string | CanvasGradient
type Dot = [number, number]
export const tau = Math.PI * 2
export const { sin, cos, abs, floor } = Math
export const names = [
  'City lights',
  'Balloon festival',
  'Sunset coast',
  'Planetary rings',
  'Forest friends',
  'Koi garden',
  'Little robot',
] as const
const keywords = [
  /cit(y|ies)|street|urban|skyline|traffic|train|cyberpunk|neon|tower|rainy/,
  /mountain|balloon|sunrise|peak|alpine|valley|landscape|snow|summit/,
  /beach|ocean|seaside|coast|sail|palm|island|sunset|surf|waves/,
  /space|planet|star|galax|lunar|cosmic|rocket|moon|saturn|orbit|astronaut|nebula/,
  /fox|puppy|cat\b|pets?\b|kitten|dog|forest|animal|panda|bear|wolf/,
  /garden|fish|koi|lake|lotus|flowers?|pond|lily|watercolor|river/,
  /robot|android|mech|future|machine|bot\b|tech|droid/,
]

export function hash(text: string, seed: number) {
  let n = seed | 0
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619)
  return n >>> 0
}

export function random(seed: number) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

export function sceneIndex(prompt: string, seed: number) {
  const index = keywords.findIndex((re) => re.test(prompt.toLowerCase()))
  return index < 0 ? hash(prompt, seed) % names.length : index
}

export function brush(c: Pen) {
  function stops(g: CanvasGradient, colors: string[]) {
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function grad(y: number, end: number, ...colors: string[]) {
    return stops(c.createLinearGradient(0, y, 0, end), colors)
  }
  function radial(x: number, y: number, r: number, ...colors: string[]) {
    return stops(c.createRadialGradient(x, y, 0, x, y, r), colors)
  }
  function dot(color: Paint, x: number, y: number, rx: number, ry = rx, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, angle, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  function glow(x: number, y: number, r: number, color: string) {
    dot(radial(x, y, r, color, color.slice(0, 7) + '00'), x, y, r)
  }
  function path(pts: Dot[]) {
    c.beginPath()
    c.moveTo(...pts[0])
    for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i])
  }
  function poly(color: Paint, ...pts: Dot[]) {
    path(pts)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function stroke(color: Paint, width: number, ...pts: Dot[]) {
    path(pts)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function rect(color: Paint, x: number, y: number, w: number, h: number) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function rounded(color: Paint, x: number, y: number, w: number, h: number, r: number) {
    c.beginPath()
    c.moveTo(x + r, y)
    c.arcTo(x + w, y, x + w, y + h, r)
    c.arcTo(x + w, y + h, x, y + h, r)
    c.arcTo(x, y + h, x, y, r)
    c.arcTo(x, y, x + w, y, r)
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function penPath(color: Paint, d: string) {
    c.fillStyle = color
    c.fill(new Path2D(d))
  }
  return { grad, radial, dot, glow, poly, stroke, rect, rounded, penPath }
}

export type Foreground = (pen: ReturnType<typeof brush>, context: Pen, time: number) => void
export type Illustration = (
  pen: ReturnType<typeof brush>,
  context: Pen,
  w: number,
  rand: () => number,
  prompt: string,
) => Foreground

export function skyStars(c: ReturnType<typeof brush>, rand: () => number, w: number, y: number) {
  for (let i = 0; i < (w * y) / 1250; i++) {
    const r = rand() ** 3 * 1.6 + 0.35
    const x = rand() * w,
      h = rand() * y
    c.dot(rand() > 0.45 ? '#fff8cfdd' : '#e1f9ffa8', x, h, r)
    if (r > 1.87) {
      c.glow(x, h, 12, '#e0fbff7a')
      c.stroke('#ffffffb3', 1, [x - 4, h], [x + 4, h])
      c.stroke('#ffffffb3', 1, [x, h - 5], [x, h + 5])
    }
  }
}

export function haze(c: ReturnType<typeof brush>, rand: () => number, w: number, horizon: number) {
  for (let i = 0; i < 24; i++) {
    const x = w * rand(),
      y = rand() * horizon
    c.dot('#fffaf020', x, y, rand() * 100 + 40, rand() * 5 + 1)
    for (let j = 0; j < 8; j++) {
      const d = rand() - 0.5
      c.dot('#fff7f215', x + 140 * d, y - 2, 45 + rand() * 18, (0.65 - abs(d)) * rand() * 28 + 1)
    }
  }
}

export function birds(p: ReturnType<typeof brush>, t: number, x: number, y: number) {
  for (let i = 0; i < 5; i++) {
    const u = x + sin(t + i * 0.07) * 60 + i * 15,
      v = y + cos(t * 2 + i) * 10 + abs(i - 2) * 12
    const a = sin(t * 5 + i * 4)
    p.stroke(
      '#282340',
      1.8,
      [u - 9, v + 4 * a],
      [u - 4, v - 2],
      [u, v + 1],
      [u + 5, v - 2],
      [u + 10, v + 4 * a],
    )
  }
}
