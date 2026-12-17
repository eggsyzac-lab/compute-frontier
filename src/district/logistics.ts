import { bar, glow, oval, polygon, prism, segment, type Ctx } from './brush'
import { locate, project, U, V } from './plan'
import { apron } from './routes'
import type { DistrictProps } from './types'
import type { Kit } from './models'

// Vehicle lights, hubs and the pallet lift share the physical coordinates
// of scripts/art/traffic.py. Heading 0 faces southeast in the first view.
function wheels(
  c: Ctx,
  heading: number,
  axles: number[],
  width: number,
  r: number,
  spin: number,
  solid: boolean,
) {
  const sign = heading === 0 || heading === 3 ? 1 : -1
  for (const x of axles) {
    const pt = project(x, sign * width, heading, r)
    c.save()
    c.translate(pt.x, pt.y)
    c.transform(0.77, heading % 2 ? -0.385 : 0.385, 0, 1, 0, 0)
    if (solid) {
      oval(c, '#142133', 0, 0, r * 116, r * 103)
      oval(c, '#566572', 0, 0, r * 81, r * 67)
    }
    c.rotate(spin * sign)
    const d = r * 52
    oval(c, '#8496a0', 0, 0, d, d)
    oval(c, '#394d60', 0, 0, d * 0.73, d * 0.73)
    segment(c, '#edf6eb', 1.45, -d, 0, d, 0)
    segment(c, '#b5bdc4', 1.25, 0, -d, 0, d)
    c.restore()
  }
}

const truckAxles = [0.264, -0.214, -0.333]
const utilityAxles = [-0.216, 0.186]
const liftAxles = [-0.251, 0.048]

function beacon(c: Ctx, x: number, y: number, t: number) {
  const s = Math.max(0, Math.cos(t * 6.4))
  bar(c, '#704932', x - 3.2, y - 1.6, 6.4, 4.2)
  oval(c, '#ffa32f', x, y - 0.8, 3.35, 2.8)
  oval(c, '#fff19c', x + Math.sin(t * 6.4) * 1.5, y - 1, 1.2, 1.8)
  if (s > 0.03) glow(c, '#ffb524a9', x, y, 7 + s * 17)
}

// Fork carriage and freight move relative to a fixed mast. Draw them
// behind the driver for the two views looking toward the loading bay.
function forklift(c: Ctx, heading: number, t: number, spin: number, rise: number) {
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    top: string,
    a: string,
    b: string,
  ) => {
    const p = project(x, y, heading, z)
    prism(c, p.x, p.y, (heading % 2 ? d : w) * 80, (heading % 2 ? w : d) * 80, h * 98, top, a, b)
  }
  const forks = () => {
    const z = 0.095 + rise * 0.31
    for (const s of [-1, 1]) {
      box(0.159, 0.12 * s, 0.045, 0.037, 0.044, 0.602, '#7a97a7', '#394f5f', '#162c3f')
      box(0.183, 0.12 * s, z, 0.019, 0.03, 0.251, '#bccad2', '#8596a1', '#516375')
      box(0.326, 0.12 * s, z, 0.32, 0.039, 0.026, '#c5ced2', '#4b687b', '#32445a')
    }
    box(0.16, 0, 0.61, 0.03, 0.28, 0.037, '#718495', '#22374b', '#162739')
    box(0.33, 0, z + 0.026, 0.297, 0.365, 0.033, '#dcb374', '#9e7040', '#976441')
    box(0.33, 0, z + 0.06, 0.261, 0.329, 0.219, '#d9e7e5', '#8ba5b1', '#728998')
    for (const s of [-1, 1])
      box(0.33, 0.106 * s, z + 0.06, 0.266, 0.023, 0.224, '#52768e', '#465970', '#354656')
    box(0.33, 0, z + 0.279, 0.12, 0.086, 0.008, '#f5ac4b', '#cf733b', '#94562f')
  }
  if (heading >= 2) forks()
  box(-0.106, 0, 0.055, 0.456, 0.316, 0.143, '#ffd265', '#e19520', '#b16116')
  box(-0.26, 0, 0.17, 0.153, 0.308, 0.143, '#3a5363', '#2a3c4d', '#112a3c')
  box(-0.261, 0, 0.229, 0.158, 0.311, 0.034, '#ffac22', '#eda124', '#c97725')
  wheels(c, heading, liftAxles, 0.164, 0.081, spin, true)
  // Cab seat, operator in a reflective jacket and roll cage.
  box(-0.113, 0, 0.2, 0.137, 0.146, 0.084, '#527182', '#334759', '#203947')
  const driver = project(-0.094, 0, heading, 0.39)
  oval(c, '#147a90', driver.x, driver.y + 7, 7, 8)
  segment(c, '#f9ee92', 2, driver.x - 5, driver.y + 5, driver.x + 5, driver.y + 6)
  oval(c, '#9f5b3d', driver.x, driver.y - 1, 5.3, 5.6)
  oval(c, '#ffd732', driver.x, driver.y - 4, 6.8, 4.4)
  for (const s of [-1, 1]) {
    for (const x of [-0.247, 0.091]) {
      const a = project(x, s * 0.134, heading)
      segment(c, '#192e3d', 3, a.x, a.y - 19, a.x, a.y - 52)
      segment(c, '#69818d', 0.9, a.x + 0.7, a.y - 20, a.x + 0.7, a.y - 52)
    }
  }
  box(-0.074, 0, 0.515, 0.392, 0.338, 0.049, '#ffcd4f', '#e2942b', '#c47922')
  for (const x of [-0.144, -0.08, -0.016])
    box(x, 0, 0.565, 0.032, 0.201, 0.008, '#a76316', '#87490c', '#87551b')
  const lamp = project(-0.195, 0.105, heading, 0.592)
  beacon(c, lamp.x, lamp.y, t)
  if (heading < 2) forks()
}

export function drawVehicle(
  c: Ctx,
  kit: Kit,
  role: 'van' | 'service' | 'lift',
  heading: number,
  t: number,
  spin: number,
  stopped: boolean,
  raised: number,
  low: boolean,
  night: number,
) {
  oval(c, '#04172a54', 1, 2, 29, 11)
  if (role === 'lift' && !low) {
    forklift(c, heading, t, spin, raised)
    return
  }
  const truck = role === 'van'
  const front = truck ? 0.414 : 0.312
  if (night > 0.08 && !low) {
    c.save()
    c.globalAlpha = night
    for (const y of [-0.114, 0.114]) {
      const a = project(front, y, heading, 0.144)
      const b = project(front + 0.73, y + 0.19, heading)
      const d = project(front + 0.73, y - 0.19, heading)
      const g = c.createLinearGradient(a.x, a.y, b.x, b.y)
      g.addColorStop(0, '#fff6c996')
      g.addColorStop(1, '#fafac800')
      polygon(c, g, a.x, a.y, b.x, b.y, d.x, d.y)
    }
    c.restore()
  }
  const slot = (truck ? 0 : role === 'service' ? 4 : 8) + heading
  if (!kit.draw(c, 'traffic', 0, slot)) {
    prism(c, 0, 0, 48, 19, 16, '#cbdfdf', '#82929b', '#53657a')
    const cab = project(0.2, 0, heading)
    prism(c, cab.x, cab.y, 14, 19, 24, '#f1cd75', '#e39b49', '#c67a33')
    return
  }
  if (low) return
  wheels(c, heading, truck ? truckAxles : utilityAxles, truck ? 0.161 : 0.148, 0.065, spin, false)
  if (!truck) {
    const lamp = project(0.02, 0, heading, 0.365)
    beacon(c, lamp.x, lamp.y, t)
  }
  const rear = heading >= 2
  if (!rear || stopped || night > 0.12) {
    for (const y of [-0.114, 0.114]) {
      const p = project(rear ? (truck ? -0.445 : -0.314) : front, y, heading, truck ? 0.151 : 0.142)
      if (stopped || night > 0.12) glow(c, rear ? '#ff3b25bd' : '#fff0b19f', p.x, p.y, 9)
      bar(c, rear ? '#ff5132' : '#fff5cb', p.x - 1.8, p.y - 1, 3.6, 2.3)
    }
  }
}

// Temporary interlocking loading mats. Recomputed only when terrain changes,
// so a construction order automatically clears the active work area.
export function drawLoadingLane(c: Ctx, p: DistrictProps, turn: number) {
  const ids = apron(p.cells, p.width)
  if (ids.length < 2) return
  const start = locate(ids[0], p.width, p.height, turn)
  const along = ids[1] - ids[0] === 1 ? 0 : 1
  c.save()
  c.translate(start.x, start.y)
  c.transform(U, V, -U, V, 0, 0)
  c.rotate(((turn + along) * Math.PI) / 2)
  const span = ids.length - 0.23
  bar(c, '#495053', -0.38, -0.252, span, 0.532)
  bar(c, '#8c9288', -0.38, -0.275, span, 0.525)
  for (let i = 0; i < ids.length; i++) {
    bar(c, '#aaab9e', i - 0.361, -0.258, 0.719, 0.498)
    if (i + 1 < ids.length) bar(c, '#a0a197', i + 0.372, -0.258, 0.254, 0.498)
  }
  for (const d of [-1, 1]) {
    bar(c, '#626c6543', -0.27, 0.112 * d - 0.032, span - 0.25, 0.055)
    bar(c, '#f1d876', -0.34, 0.219 * d - 0.022, span - 0.08, 0.03)
  }
  for (const x of [-0.325, span - 0.49]) {
    bar(c, '#4e5146', x, -0.235, 0.088, 0.433)
    for (let i = 0; i < 4; i++) {
      const y = i * 0.102 - 0.18
      segment(c, '#f2c247', 0.044, x, y + 0.028, x + 0.088, y - 0.024)
    }
  }
  c.restore()
}
