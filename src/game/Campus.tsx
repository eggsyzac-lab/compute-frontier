import { memo, useLayoutEffect, useRef, useState } from 'react'
import { tools, type Point } from './site'
import { readGraphics } from '../graphics'

type CampusProps = {
  tier: number
  racks: number
  capacity: number
  plants: number
  mode: 'auto' | 'training' | 'inference' | 'cloud'
  temp: number
  day: number
  color: string
  city: string
  solar: number
  wind: number
  fusion: number
  gpu: string
}

const WIDTH = 1050,
  HEIGHT = 500
const project = (x: number, y: number, z = 0): Point => [525 + (x - y) * 23, 74 + (x + y) * 9.5 - z]

/**
 * Aerial cutaway. Bake only the selected site and show a representative section
 * of each hall, so a gigawatt site costs about as much as the first warehouse.
 */
function paint(
  c: CanvasRenderingContext2D,
  tier: number,
  occupied: number,
  led: string,
  brand: string,
  city: string,
  gpu: string,
  solar: number,
  wind: number,
  fusion: number,
) {
  const { rect, grad, oval, line, area, halo, pipe } = tools(c)
  const p = project
  c.lineCap = 'round'
  c.lineJoin = 'round'
  let seed = 857
  for (const letter of city) seed = Math.imul(seed, 31) + letter.charCodeAt(0)
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sun = rand() < 0.5 ? 175 : 872
  const night = rand() < 0.36
  const sky = night ? ['#061337', '#3a75bb', '#2a406d'] : ['#292e6b', '#e8858a', '#273867']
  const trim = /rubin/i.test(gpu)
    ? '#94c2ff'
    : /feynman/i.test(gpu)
      ? '#d7b3fb'
      : /B300/i.test(gpu)
        ? '#8dc8da'
        : '#8eabcb'
  rect(0, 0, WIDTH, HEIGHT, grad(0, 0, 0, HEIGHT, ...sky, '#111c3b', '#070f25'))
  if (night) {
    halo(sun, 62, 164, '#82b9ff')
    oval(sun, 62, 24, 24, '#d2f1ff')
    for (let i = 0; i < 160; i++) rect(rand() * WIDTH, rand() * 123, 1.4, 1.4, '#d4efffaa')
  } else {
    halo(sun, 74, 255, '#ff9264')
    oval(sun, 80, 39, 39, '#ffe4a1')
    for (let i = 0; i < 36; i++)
      rect(rand() * WIDTH, rand() * 74, 10 + rand() * 76, 0.9 + rand() * 2, '#ffc3b646')
  }
  for (let i = 0; i < 2; i++) {
    const ridge: Point[] = []
    for (let j = 0; j <= WIDTH; j += 25)
      ridge.push([j, 87 + 12 * i + 18 * Math.sin(j * 0.018 + i) + rand() * 12])
    area(i ? '#3d376d' : night ? '#315383' : '#97567b', ...ridge, [WIDTH, 165], [0, 165])
  }
  for (let row = 0; row < 3; row++) {
    for (let x = -10; x < WIDTH;) {
      const w = 11 + rand() * 27
      const h = 10 + rand() ** 3 * 74
      const y = 124 + row * 15 - h
      const tint = [night ? '#414c88' : '#80517a', night ? '#26386b' : '#453663', '#212651'][row]
      rect(x, y, w, h + 8, tint)
      rect(x, y, w * 0.24, h + 6, '#0b1c453d')
      rect(x + 1, y, w - 2, 1, night ? '#8be7ff' : '#ffb17c')
      if (rand() < 0.3) {
        rect(x + w * 0.24, y - 5, w * 0.52, 5, tint)
        line(tint, 1.6, [x + w / 2, y], [x + w / 2, y - 18])
        oval(x + w / 2, y - 18, 1.5, 1.5, '#ff9896')
      }
      for (let yy = y + 4; yy < y + h - 2; yy += 5)
        for (let xx = x + 4; xx < x + w - 2; xx += 6)
          if (rand() < 0.37) rect(xx, yy, 2.5, 2, rand() < 0.5 ? '#ffcc90c0' : '#9bddff87')
      x += w + 1
    }
  }
  // Quayside city lights reflected in the water.
  rect(0, 154, WIDTH, 346, grad(0, 154, 0, 500, '#293a64', '#122644', '#08152d'))
  for (let i = 0; i < 124; i++) {
    const x = rand() * WIDTH
    const tint = !night && Math.abs(x - sun) < 84 ? '#ffaf67' : rand() < 0.55 ? '#fd9b80' : '#77cbff'
    oval(x, 155, 2, 1.4, tint)
    for (let j = 0; j < 6; j++)
      rect(x + rand() * 6 - 3, 158 + rand() ** 2 * 87, 3 + rand() * 14, 1.6, tint + '45')
  }
  for (let i = 0; i < 220; i++) rect(rand() * WIDTH, 160 + rand() * 340, rand() * 70 + 3, 1.4, '#9dc9ff13')

  function pad(x: number, y: number, w: number, d: number, z: number, fill: string | CanvasGradient) {
    area(fill, p(x, y, z), p(x + w, y, z), p(x + w, y + d, z), p(x, y + d, z))
  }
  function block(
    x: number,
    y: number,
    w: number,
    d: number,
    z: number,
    h: number,
    top: string | CanvasGradient,
    left: string | CanvasGradient = '#385778',
    right: string | CanvasGradient = '#1a3153',
  ) {
    const X = x + w,
      Y = y + d,
      Z = z + h
    area(left, p(x, Y, z), p(x, Y, Z), p(X, Y, Z), p(X, Y, z))
    area(right, p(X, Y, z), p(X, Y, Z), p(X, y, Z), p(X, y, z))
    pad(x, y, w, d, Z, top)
    line('#d9f4ff87', 1, p(x, Y, Z), p(X, Y, Z), p(X, y, Z))
  }
  function signal(x: number, y: number, z: number, color: string, r = 12) {
    const [a, b] = p(x, y, z)
    halo(a, b, r, color + 'c9')
    oval(a, b, 2, 1.5, '#fff8da')
  }
  function tree(x: number, y: number) {
    const [a, b] = p(x, y)
    const h = rand() * 14 + 13
    oval(a - 3, b, 9, 4, '#05101b94')
    rect(a - 1.4, b - 9, 3, 10, '#172036')
    area('#133755', [a - 8, b - 5], [a, b - h], [a + 8, b - 5], [a, b - 2])
    area('#248481', [a, b - h - 1], [a + 8, b - 5], [a, b - 2])
    area('#57c79f', [a, b - h - 1], [a + 4, b - h * 0.64], [a, b - h * 0.7])
  }
  block(-1.4, -1.4, 22.8, 22.8, -19, 11, '#506387', '#192745', '#0e1d38')
  block(-1.5, -1.5, 23, 23, -8, 5, '#1b2742', '#445577', '#2e4567')
  for (const k of [-0.65, 20.65]) {
    c.setLineDash([11, 10])
    line('#ffdb89', 1.5, p(-0.5, k, -2), p(20.5, k, -2))
    line('#ffdb89', 1.5, p(k, -0.5, -2), p(k, 20.5, -2))
    c.setLineDash([])
  }
  for (let i = -1; i < 22; i += 1.35) {
    signal(i, 21.5, -7, '#ffae4d')
    signal(21.5, i, -7, '#67e9ff')
  }
  block(0, 0, 20, 20, -4, 4, '#263c57')
  for (const i of [0.43, 10, 19.57]) {
    line('#7895ab', 1, p(i, 0), p(i, 20))
    line('#7895ab', 1, p(0, i), p(20, i))
  }
  for (const x of [0.54, 10.4])
    for (const y of [0.54, 10.4])
      block(x, y, 9.06, 9.06, 0, 2, grad(...p(x, y), ...p(x, y + 9), '#68849e', '#384a72'))
  for (let i = 0; i < 20; i++) {
    tree(i, 0.25)
    tree(0.25, i)
  }

  // Cooling cells with recessed fan blades and high pressure return pipes.
  function chiller(x: number, y: number, z: number, r: number) {
    block(x - r, y - r, 2 * r, 2 * r, z, 8, '#94accc')
    const [a, b] = p(x, y, z + 9)
    oval(a, b, r * 28, r * 11.5, '#e0ebff')
    oval(a, b, r * 25, r * 10.5, '#172a45')
    c.save()
    c.translate(a, b)
    c.scale(1, 0.413)
    for (let j = 0; j < 8; j++) {
      c.rotate(Math.PI / 4)
      area('#6385ae', [3, 0], [r * 16, -r * 11], [r * 22, -r * 2], [r * 13, 3])
    }
    oval(0, 0, r * 6, r * 6, '#c4eaff')
    c.restore()
  }
  // Operations tower. The highest tiers gain a stepped crown and mast.
  const height = 34 + tier * 13
  block(1.2, 1.4, 6.5, 5.9, 2, 7, '#b3c9e5')
  block(1.55, 1.75, 5.8, 5.2, 9, height, '#97acc8', '#112744', '#122441')
  for (let z = 14; z < height + 4; z += 13) {
    for (let j = 0; j < 12; j++) {
      const x = 1.69 + j * 0.461
      const y = 1.91 + j * 0.417
      line(rand() < 0.27 ? '#ffca8c' : '#419be4', 7, p(x, 6.95, z), p(x + 0.23, 6.95, z))
      line(rand() < 0.4 ? '#97effc' : '#3478b0', 7, p(7.35, y, z), p(7.35, y + 0.2, z))
    }
    line('#618cb0', 2, p(1.55, 6.95, z + 6), p(7.35, 6.95, z + 6), p(7.35, 1.75, z + 6))
  }
  for (const x of [1.63, 4.38, 7.29]) line('#bddaf1', 4, p(x, 6.95, 9), p(x, 6.95, height + 9))
  block(1.36, 1.56, 6.18, 5.58, height + 8, 5, '#a4c1e4')
  line(brand, 3, p(1.4, 7.14, height + 10), p(7.54, 7.14, height + 10), p(7.54, 1.56, height + 10))
  block(2.14, 2.24, 4.58, 4.22, height + 13, 11, '#6387ac', '#385477', '#1d314f')
  for (const x of [3.18, 4.68]) chiller(x, 4.94, height + 24, 0.67)
  const mast = p(5.74, 3.53, height + 24)
  line('#293559', 4, mast, [mast[0], mast[1] - 23])
  line('#ede5ff', 1.5, mast, [mast[0], mast[1] - 35])
  signal(5.74, 3.53, height + 59, '#ff3e62', 18)
  for (let i = 0; i < 7; i++) tree(1 + i * 1.26, 8.9)
  for (let i = 0; i < 2; i++)
    pipe([p(8.3 + i * 0.42, 2, 6), p(8.3 + i * 0.42, 8.1, 6), p(11, 8.1 + i * 0.42, 6)], 6, [
      '#13223f',
      '#366692',
      i ? '#7eeaff' : '#ffc693',
    ])

  function hall(x: number, y: number, index: number) {
    const w = 8.6,
      d = 3.83,
      X = x + w,
      Y = y + d
    if (index > tier) {
      pad(x, y, w, d, 3, '#26575d')
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 8; j++) tree(x + 0.55 + j, y + 0.6 + 2.4 * i)
      }
      line('#77abaf', 4, p(x + 0.12, y + 1.85, 4), p(X - 0.12, y + 1.85, 4))
      return
    }
    const floors = tier === 4 ? 2 : 1
    block(x, y, w, d, 2, 6, '#8293b3')
    for (let floor = 0; floor < floors; floor++) {
      const z = 8 + floor * 33
      block(x, y, w, d, z, 33, '#7c9ec1', '#081427', '#1b3656')
      for (let j = 0; j < 10; j++) {
        const a = x + 0.22 + j * 0.825
        const active = occupied > j
        line('#304964', 16, p(a + 0.35, Y, z + 6), p(a + 0.35, Y, z + 26))
        for (let k = 0; k < 6; k++) {
          const at = z + 5 + k * 4
          line('#071429', 3.7, p(a + 0.05, Y, at), p(a + 0.65, Y, at))
          if (active) {
            line(led, 2, p(a + 0.11, Y, at), p(a + 0.38, Y, at))
            line('#cffffd', 1.75, p(a + 0.52, Y, at), p(a + 0.62, Y, at))
          }
        }
        if (active) halo(...p(a + 0.25, Y, z + 17), 22, led + '4a')
      }
      for (let j = 1; j < 9; j++)
        line(j % 3 ? '#44688d' : '#9dbed4', 5, p(X, y + j * 0.4, z + 3), p(X, y + j * 0.4, z + 29))
      line(brand, 2.5, p(X, y + 0.06, z + 9), p(X, Y, z + 9))
      for (const a of [x, x + 4.3, X]) line('#c4dcf4', 5, p(a, Y, z), p(a, Y, z + 33))
    }
    const roof = 8 + floors * 33
    block(
      x - 0.1,
      y - 0.1,
      w + 0.2,
      d + 0.2,
      roof,
      5,
      grad(...p(x, y), ...p(X, Y), trim, '#e6edfa', '#749bc6'),
    )
    line(led, 2, p(x, Y + 0.1, roof + 2), p(X, Y + 0.1, roof + 2))
    for (let i = 0; i < 4; i++) chiller(x + 1.02 + i * 1.66, y + 1.28, roof + 5, 0.71)
    for (let i = 0; i < 2; i++)
      pipe(
        [
          p(x + 0.5, y + 2.6 + i * 0.43, roof + 8),
          p(X - 1, y + 2.6 + i * 0.43, roof + 8),
          p(X - 1, y + 0.5, roof + 8),
        ],
        5,
        ['#233a59', '#397092', i ? '#8cf9ff' : '#ffca88'],
      )
    signal(x - 0.05, Y, roof + 6, '#ff5866')
    signal(X, Y, roof + 6, '#ffe380')
  }
  hall(10.62, 0.9, 2)
  hall(10.62, 5.4, 1)

  // Utility yard. Distinct structures replace vacant pads as plants come online.
  for (const x of [1.8, 3.6, 5.4, 7.2]) {
    chiller(x, 11.63, 2, 0.8)
    chiller(x, 13.55, 2, 0.8)
  }
  if (fusion) {
    for (let j = 0; j < fusion; j++) {
      const [a, b] = p(6.84 - j * 3, 12)
      const casing = grad(a - 31, b, a + 31, b, '#5174a3', '#c6e3f9', '#36456a')
      oval(a, b, 31, 13, casing)
      rect(a - 31, b - 42, 62, 42, casing)
      for (let k = 0; k < 4; k++) {
        c.beginPath()
        c.ellipse(a, b - k * 11, 31, 13, 0, 0, Math.PI)
        c.lineWidth = 3
        c.strokeStyle = k === 3 ? '#50dfff' : '#2a4772'
        c.stroke()
      }
      oval(a, b - 43, 32, 14, '#b3ceeb')
      oval(a, b - 43, 27, 11, '#101f3d')
      oval(a, b - 43, 22, 8, '#57e8ff')
      halo(a, b - 45, 58, '#38ceffb3')
      oval(a, b - 43, 13, 4.7, '#e3ffff')
    }
  }
  pad(1, 14.86, 8.25, 4.2, 3, '#225564')
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const x = 1.28 + i * 1.56,
        y = 15.21 + j * 1.3
      if (i >= solar) {
        if ((i + j) % 2) tree(x + 0.5, y + 0.35)
        continue
      }
      area('#20357c', p(x, y, 17), p(x + 1.44, y, 17), p(x + 1.44, y + 1.12, 5), p(x, y + 1.12, 5))
      for (let k = 0; k <= 4; k++) line('#7397dd', 1, p(x + k * 0.36, y, 17), p(x + k * 0.36, y + 1.12, 5))
      for (let k = 0; k <= 2; k++)
        line('#95bffe', 1, p(x, y + k * 0.56, 17 - k * 6), p(x + 1.44, y + k * 0.56, 17 - k * 6))
    }
  hall(10.62, 10.68, 3)
  hall(10.62, 15.27, 0)
  for (let i = 1; i <= 19; i += 2) {
    signal(i, 19.8, 4, '#ffb64d', 18)
    signal(19.8, i, 4, '#a0ebff', 18)
  }
  for (let i = 0; i < wind; i++) {
    const [x, y] = rotor(i)
    area('#d1dff1', [x - 4, y + 86], [x - 1, y], [x + 2, y], [x + 5, y + 86])
    line('#7a9cc1', 2, [x + 1, y], [x + 4, y + 85])
    halo(x, y, 17, '#ff7769a1')
  }
}

const rotor = (i: number) => project(0.54 + 2.4 * i, 16.74 - 2.15 * i, 86)
const workloads = { auto: '#66fac3', training: '#ff9441', inference: '#34ebff', cloud: '#b995ff' }

export default memo(function Campus(props: CampusProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { tier, racks, capacity, plants, mode, temp, color, city, gpu } = props
  const solar = Math.min(5, props.solar * 2)
  const wind = Math.min(3, props.wind)
  const fusion = Math.min(2, props.fusion)
  const occupied = Math.min(10, Math.ceil((racks * 10) / Math.max(1, capacity)))
  const led = temp >= 85 ? '#ff3759' : workloads[mode]
  const [settings] = useState(readGraphics)
  const low = settings.quality === 'low' || settings.battery || settings.forceCanvas
  const [prefersStill] = useState(
    () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const reduced = low || prefersStill
  const width = low ? 630 : WIDTH,
    height = low ? 300 : HEIGHT
  // Bucket fast-changing temperature and utilization. Dates and the simulation
  // clock must never invalidate the canvas while the player leaves this open.
  useLayoutEffect(() => {
    const c = canvas.current?.getContext('2d', { alpha: false })
    if (c) {
      c.setTransform(width / WIDTH, 0, 0, height / HEIGHT, 0, 0)
      paint(c, tier, occupied, led, color, city, gpu, solar, wind, fusion)
    }
  }, [tier, occupied, led, color, city, gpu, solar, wind, fusion, width, height])
  return (
    <div
      role="img"
      aria-label={`${city} data center, ${racks} of ${capacity} racks, ${gpu}, ${mode}, ${plants} power plants`}
      style={{ width: '100%', aspectRatio: '2.1', position: 'relative', overflow: 'hidden' }}
    >
      <canvas
        ref={canvas}
        width={width}
        height={height}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      <svg
        viewBox="0 0 1050 500"
        aria-hidden
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        {Array.from({ length: wind }, (_, i) => {
          const [x, y] = rotor(i)
          return (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g>
                {!reduced && (
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0"
                    to="360"
                    dur={`${8 + i * 2}s`}
                    repeatCount="indefinite"
                  />
                )}
                {[0, 120, 240].map((a) => (
                  <path
                    key={a}
                    transform={`rotate(${a})`}
                    d="M-2 0L-5 -13L-1 -44L2 -40L3 -10L2 0Z"
                    fill="#f6faff"
                  />
                ))}
              </g>
              <circle r="5.5" fill="#a9becf" />
              <circle r="3" fill="#ff5e4c" />
            </g>
          )
        })}
        {!reduced && (
          <>
            <g fill="#ff334c">
              {[
                [10.57, 19.1, tier === 4 ? 80 : 47],
                [5.74, 3.53, 93 + tier * 13],
              ].map(([u, v, z], i) => {
                const [x, y] = project(u, v, z)
                return <circle key={i} cx={x} cy={y} r="4" />
              })}
              <animate attributeName="opacity" values=".9;0;.9" dur="2.4s" repeatCount="indefinite" />
            </g>
            <g>
              <animateMotion
                dur="19s"
                repeatCount="indefinite"
                rotate="auto"
                path="M 31 261 L 525 466 L 1019 261"
              />
              <rect x="-10" y="-5" width="22" height="10" rx="3" fill="#c4e5ff" />
              <rect x="4" y="-5" width="4" height="10" rx="1" fill="#24547b" />
              <path d="M 10 -4 L 38 -12 L 38 12 L 10 4 Z" fill="#ffe8a0" opacity=".18" />
              <path d="M 11 -4 V-1M 11 1 V4" stroke="#fffad6" strokeWidth="3" />
              <path d="M -10 -4 V-1M -10 1 V4" stroke="#ff594b" strokeWidth="3" />
            </g>
          </>
        )}
      </svg>
    </div>
  )
})
