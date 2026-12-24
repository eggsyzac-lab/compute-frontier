import { staffParking, parkingLot } from './forecourt'
import { drawLoadingLane } from './logistics'
import { colors, localTree, region } from './regions'
import {
  bar,
  buffer,
  diamond,
  glow,
  hash,
  label,
  linear,
  oval,
  polygon,
  random,
  segment,
  type Ctx,
} from './brush'
import { U, V, project, openKinds, type Plot } from './plan'
import { fitOut } from './machineRoom'
import { island, pine, grove, stacks, wharf, undercroft } from './scenery'
import type { Cell, DistrictProps } from './types'

const offerings: Record<string, { color: string; deck: string; light: string; shade: string }> = {
  original: { color: '#36c1d3', deck: '#678398', light: '#9daeb8', shade: '#395061' },
  birch: { color: '#ec9650', deck: '#938c83', light: '#cecab7', shade: '#544e4a' },
  graphite: { color: '#70afd5', deck: '#4b596b', light: '#718491', shade: '#2e3c48' },
  lagoon: { color: '#3bddc4', deck: '#477779', light: '#88adb0', shade: '#274952' },
}
const services = ['cable', 'fiber', 'pipe'] as const
const serviceInk = ['#eba042', '#55b1fb', '#39c9bc']
const dirs = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
function neighbor(p: DistrictProps, id: number, dir: number): Cell | undefined {
  const [dx, dy] = dirs[dir]
  const x = (id % p.width) + dx
  if (x < 0 || x >= p.width) return
  return p.cells[id + dx + dy * p.width]
}

function pavement(c: Ctx, p: DistrictProps, id: number, turn: number) {
  c.save()
  c.transform(U, V, -U, V, 0, 0)
  c.rotate((turn * Math.PI) / 2)
  bar(c, '#adb5ae', -0.5, -0.5, 1, 1)
  const edges = dirs.map((_, i) => neighbor(p, id, i)?.kind === 'road')
  const through = (edges[0] && edges[2]) || (edges[1] && edges[3])
  bar(c, '#3a4652', -0.38, -0.38, 0.76, 0.76)
  for (let i = 0; i < 4; i++) {
    if (edges[i]) {
      bar(c, '#3a4652', -0.38, -0.514, 0.76, 0.25)
      for (const n of [-1, 1]) bar(c, '#babebe', 0.326 * n, -0.5, 0.015, edges[(i + 4 + n) % 4] ? 0.16 : 0.5)
      bar(c, '#ebc572', -0.01, -0.474, 0.02, 0.187)
      if (through) bar(c, '#ebc572', -0.01, -0.188, 0.02, 0.132)
    } else {
      bar(c, '#e7e6c9', -0.358, -0.36, 0.716, 0.018)
      if (neighbor(p, id, i)?.kind === 'office') {
        for (let j = 0; j < 6; j++) bar(c, '#d1d8d7', -0.189 + j * 0.07, -0.397, 0.036, 0.178)
      }
      for (let j = 0; j < 3; j++) bar(c, '#435564', 0.197 + j * 0.026, -0.466, 0.014, 0.067)
    }
    c.rotate(Math.PI / 2)
  }
  c.restore()
}

function soil(
  c: Ctx,
  kind: string,
  id: number,
  p: DistrictProps,
  turn: number,
  seed: number,
  parking?: number,
) {
  const rnd = random(seed + id * 2953)
  const locked = kind === 'locked'
  const biome = region(p)
  const paved = !openKinds.has(kind)
  const palette =
    p.style === 'birch' && biome === 'coast' ? ['#8d965f', '#939967', '#8e995d'] : colors(biome).land
  const color = palette[Math.floor(rnd() * 3)]
  diamond(c, locked ? colors(biome).shade : color, 0, 0, 1.02)
  c.save()
  c.transform(U, V, -U, V, 0, 0)
  c.rotate((turn * Math.PI) / 2)
  // Grade the road frontage and pour concrete foundation slabs only where
  // a structure actually stands. The remaining plots are buildable meadow.
  for (let i = 0; i < 4; i++) {
    const near = neighbor(p, id, i)
    if (paved || near?.kind === 'road') {
      bar(c, '#717a76', -0.5, -0.5, 1.01, 0.163)
      bar(c, '#b5ae99', -0.5, -0.5, 1.01, 0.128)
      bar(c, '#e5dabd', -0.5, -0.488, 1.01, 0.018)
      for (let j = 0; j < 5; j++) bar(c, '#54595285', -0.49 + j * 0.2, -0.49, 0.01, 0.117)
    }
    if (near?.kind === 'locked' && !locked) {
      bar(c, '#28393670', -0.5, -0.5, 1, 0.077)
      bar(c, '#edd2a3', -0.5, -0.49, 1, 0.018)
      for (let j = 0; j < 6; j++) bar(c, '#293b3e', -0.5 + j / 6, -0.49, 0.066, 0.018)
    }
    c.rotate(Math.PI / 2)
  }
  if (paved) {
    bar(c, '#818b87', -0.43, -0.43, 0.86, 0.86)
    bar(c, '#545f60', -0.4, -0.4, 0.8, 0.8)
  }
  // Two scales of grain so a zoomed site still has footprints and cracks.
  for (let j = 0; j < 91; j++) {
    const x = rnd() * 0.93 - 0.48,
      y = rnd() * 0.93 - 0.48
    const k = j < 12 ? 2.8 : 0.64
    bar(
      c,
      rnd() < 0.55 ? '#112b3321' : '#fff7ce25',
      x,
      y,
      (0.023 + rnd() * 0.06) * k,
      (0.018 + rnd() * 0.04) * k,
    )
  }
  if (!locked && !paved && kind !== 'road') {
    for (let i = 0; i < 4; i++) {
      bar(c, '#493d2836', -0.5, -0.5, 1, 0.018)
      segment(c, p.overview ? '#fff4d078' : '#f8f2cfe0', 0.021, -0.415, -0.31, -0.415, -0.415, -0.31, -0.415)
      c.rotate(Math.PI / 2)
    }
  }
  c.restore()
  if (kind === 'road') pavement(c, p, id, turn)
  if (locked) {
    // A planted perimeter marks unowned parcels. Trees are ordered from
    // back to front and follow the local geography, including winter snow.
    for (let j = 0; j < 11; j++) {
      const x = (rnd() - 0.5) * 114
      const y = (j / 10 - 0.5) * (65 - Math.abs(x) * 0.8)
      const scale = 0.42 + rnd() * 0.86
      const tint = rnd() > 0.85 ? 2 : Math.floor(rnd() * 2)
      if (!localTree(c, biome, x, y, scale, tint)) {
        if (rnd() > 0.47) pine(c, x, y, scale, tint)
        else grove(c, x, y, scale, tint)
      }
    }
  } else if (kind === 'road' && id % 2 === 1) {
    const pt = project(-0.22, -0.43, turn)
    segment(c, '#10273571', 2.5, pt.x, pt.y, pt.x + 33, pt.y + 5)
    segment(c, '#273b48', 3, pt.x, pt.y, pt.x, pt.y - 29, pt.x - 6, pt.y - 31)
    segment(c, '#fce2a5', 2.3, pt.x - 8, pt.y - 30, pt.x - 4, pt.y - 30)
    glow(c, '#ffc370be', pt.x - 5, pt.y - 30, 8)
  } else if (parking !== undefined) {
    parkingLot(c, (turn + parking) & 3)
  } else if (kind === 'grass') {
    // Surveyed plots near an active entrance serve as staging areas. All
    // props disappear as soon as a build order claims the underlying tile.
    const near = dirs.findIndex((_, i) => neighbor(p, id, i)?.kind === 'road')
    if (near >= 0 && id % 4 === 1) {
      const pt = project(dirs[near][0] * 0.08, dirs[near][1] * 0.08, turn)
      stacks(c, pt.x, pt.y, 0.45)
    } else {
      for (let j = 0; j < 3; j++) {
        const x = (rnd() - 0.5) * 99,
          y = (rnd() - 0.5) * (58 - Math.abs(x) * 0.8)
        oval(c, '#22372c50', x, y, 5, 2.5)
        oval(c, '#576742', x, y - 1, 4, 3)
        oval(c, '#8f9e54', x - 1, y - 2, 3, 2)
      }
    }
  }
}

// Recessed supply grilles stay alongside the actual service runs. When a
// player moves a line, its surrounding floor changes with the same bake.
function airGrille(c: Ctx) {
  bar(c, '#c4d4d57d', -0.35, -0.418, 0.7, 0.194)
  bar(c, '#384b56', -0.35, -0.432, 0.7, 0.186)
  bar(c, '#647c88', -0.332, -0.417, 0.66, 0.156)
  for (let j = 0; j < 12; j++) bar(c, '#2a414c', -0.322 + j * 0.054, -0.41, 0.028, 0.141)
}

function socket(c: Ctx, cell: Cell, id: number, p: DistrictProps, turn: number) {
  const tint = cell.reserved ? '#ccad75' : '#cae5eb'
  bar(c, '#1b3347a3', -0.484, -0.484, 0.968, 0.968)
  bar(c, linear(c, 0, -0.4, 0, 0.89, '#57707c3c', '#94acb35f', '#1c34494a'), -0.414, -0.392, 0.828, 0.784)
  for (let j = 0; j < 4; j++) {
    segment(c, tint, 0.032, -0.273, -0.414, -0.414, -0.414, -0.414, -0.273)
    c.rotate(Math.PI / 2)
  }
  // The same coordinates are used in Works' quote. Flip the stencil toward
  // the camera after the second quarter turn so it can be read from either side.
  if (cell.kind === 'floor' && cell.cable && cell.fiber && !cell.reserved) {
    const name = String.fromCharCode(65 + (id % p.width)) + (Math.floor(id / p.width) + 1)
    c.save()
    if (turn === 1 || turn === 2) c.rotate(Math.PI)
    // Pick the least obstructed edge. A junction keeps its four routes
    // visible and borrows a little clearance from the corner registration.
    const north = turn === 1 || turn === 2 ? 2 : 0
    const occupied = (i: number) => {
      const n = neighbor(p, id, i)
      return !!n && services.some((key) => cell[key] && n[key])
    }
    const upper = occupied(north)
    const lower = occupied((north + 2) % 4)
    c.translate(upper && lower ? -0.27 : 0, upper && !lower ? 0.327 : -0.327)
    if (upper && lower) c.scale(0.69, 0.79)
    c.scale(0.011, 0.015)
    bar(c, '#263b47', -16, -7.4, 32, 14.8)
    label(c, name, '#d0e1e4', 0, 0, 13)
    c.restore()
  }
}

function floor(c: Ctx, cell: Cell, id: number, p: DistrictProps, turn: number, seed: number) {
  const theme = offerings[p.style || ''] || offerings.original
  const rnd = random(seed + id * 1297)
  const wired = services.some((s) => cell[s])
  const aisle = cell.kind === 'corridor'
  diamond(c, theme.shade, 0, 0, 1.015, theme.shade, 1)
  const g = linear(c, 0, -39, 0, 73, theme.light, theme.deck)
  diamond(c, aisle ? '#485e6b' : g, 0, 0, 0.979)
  segment(c, '#f8faff61', 1.25, -77, 0, 0, -38.5, 77, 0)
  c.save()
  c.transform(U, V, -U, V, 0, 0)
  c.rotate((turn * Math.PI) / 2)
  for (let i = 0; i < 4; i++) {
    bar(c, '#34445399', -0.435, -0.435, 0.026, 0.026)
    bar(c, '#e7f7ff55', -0.435, -0.404, 0.033, 0.009)
    c.rotate(Math.PI / 2)
  }
  if (aisle) {
    for (let i = 0; i < 4; i++) {
      if (neighbor(p, id, i)?.kind !== 'corridor') {
        bar(c, '#dcb05e', -0.5, -0.46, 1, 0.044)
        for (let j = 0; j < 8; j++) bar(c, '#294157', -0.49 + j * 0.124, -0.46, 0.05, 0.044)
      }
      c.rotate(Math.PI / 2)
    }
    for (let j = 0; j < 11; j++) bar(c, '#253746', -0.31, -0.32 + j * 0.061, 0.62, 0.024)
  } else if (wired) {
    socket(c, cell, id, p, turn)
  } else {
    for (let i = 0; i < 4; i++) {
      const next = neighbor(p, id, i)
      if (next?.fiber && next.cable && (i === 0 || i === 2)) airGrille(c)
      if (!next) {
        bar(c, '#283e4c', -0.5, -0.5, 1, 0.084)
        bar(c, '#d1a360', -0.5, -0.478, 1, 0.036)
      }
      c.rotate(Math.PI / 2)
    }
    if (rnd() < 0.45) {
      bar(c, '#354b5b3e', -0.29, -0.125, 0.083, 0.25)
      bar(c, '#d6e5e84a', -0.29, -0.125, 0.025, 0.25)
    }
  }
  if (wired) {
    const joins = dirs.map((_, i) => neighbor(p, id, i))
    bar(c, '#243649', -0.179, -0.179, 0.358, 0.358)
    for (let i = 0; i < 4; i++) {
      const adjacent = joins[i]
      if (adjacent && services.some((s) => cell[s] && adjacent[s])) {
        bar(c, '#21364b', -0.179, -0.516, 0.358, 0.383)
        for (let j = 0; j < 2; j++) {
          bar(c, j ? '#192c3c' : '#d8e6f9a1', j ? 0.148 : -0.172, -0.51, 0.024, 0.344)
        }
      }
      c.rotate(Math.PI / 2)
    }
    services.forEach((key, k) => {
      if (!cell[key]) return
      const hi = serviceInk[k],
        spread = (k - 1) * 0.093
      for (let i = 0; i < 4; i++) {
        if (joins[i]?.[key]) {
          // Opposite edges use opposite offsets in local coordinates.
          const dx = i >= 2 ? -spread : spread
          const end = i === 0 || i === 3 ? spread : -spread
          bar(c, hi, dx - 0.033, -0.514, 0.066, 0.55 + end)
          bar(c, '#192b494d', dx + 0.015, -0.514, 0.018, 0.55 + end)
          bar(c, '#f8fcf879', dx - 0.027, -0.51, 0.015, 0.505 + end)
          bar(c, '#131f30', dx - 0.047, -0.445, 0.094, 0.035)
          bar(c, '#91abb4', dx - 0.04, -0.443, 0.08, 0.019)
        }
        c.rotate(Math.PI / 2)
      }
      bar(c, hi, spread - 0.037, spread - 0.037, 0.074, 0.074)
    })
    if (joins.filter((n) => n && services.some((s) => cell[s] && n[s])).length !== 2) {
      bar(c, '#a7b7be', -0.179, -0.179, 0.358, 0.358)
      bar(c, '#314153', -0.156, -0.156, 0.312, 0.312)
      services.forEach((s, i) => {
        if (cell[s]) bar(c, serviceInk[i], -0.116, -0.112 + i * 0.08, 0.231, 0.044)
      })
    }
  }
  c.restore()
}

// Cached at world scale rather than screen scale. Camera motion never forces
// the 120 independent floor materials and underground paths to be regenerated.
export function terrain(p: DistrictProps, turn: number, plots: Plot[], ratio: number, shadows: boolean) {
  const w = turn & 1 ? p.height : p.width,
    h = turn & 1 ? p.width : p.height
  const W = (w + h) * U + (p.campus ? 1460 : 380),
    H = (w + h) * V + (p.campus ? 680 : 436)
  const canvas = buffer(W * ratio, H * ratio)
  const c = canvas.getContext('2d')!
  c.scale(ratio, ratio)
  c.translate(W / 2, H / 2)
  const seed = hash(p.city || 'HQ')
  const accent = (offerings[p.style || ''] || offerings.original).color
  const parking = p.campus && p.overview ? staffParking(p.cells, p.width) : undefined
  if (p.campus) island(c, w, h)
  else undercroft(c, w, h, accent)
  for (const item of plots) {
    c.save()
    c.translate(item.x, item.y)
    if (p.campus)
      soil(c, item.cell.kind, item.id, p, turn, seed, parking?.i === item.id ? parking.side : undefined)
    else floor(c, item.cell, item.id, p, turn, seed)
    c.restore()
  }
  if (p.campus) {
    c.save()
    c.transform(U, V, -U, V, 0, 0)
    bar(c, linear(c, -w / 2, -h / 2, w, h, '#ffb35126', '#fffed000', '#1930484e'), -w / 2, -h / 2, w, h)
    c.restore()
    drawLoadingLane(c, p, turn)
    wharf(c, w, h, seed, p)
  }
  if (!p.campus) {
    // A single continuous light wash across the deck connects the individual
    // steel panels without making the grid seams disappear on a phone.
    c.save()
    c.transform(U, V, -U, V, 0, 0)
    const wash = linear(
      c,
      -w / 2,
      -h / 2,
      w,
      0,
      '#0923393e',
      '#cee5e711',
      '#c4eff82d',
      '#17303c13',
      '#c2e5ef29',
      '#12263232',
    )
    bar(c, wash, -w / 2, -h / 2, w, h)
    c.restore()
    if (shadows) {
      const pt = project(-w / 2, -h / 2)
      for (const sign of [-1, 1]) {
        c.save()
        c.translate(pt.x, pt.y)
        c.scale(sign, 1)
        c.transform(1, 0.5, 0, 1, 0, 0)
        bar(c, linear(c, 0, 0, 0, 80, '#0e253987', '#18384b00'), 0, 0, (sign === 1 ? w : h) * U, 80)
        c.restore()
      }
    }
    fitOut(c, w, h, turn, accent, p)
  }
  if (shadows)
    for (const item of plots) {
      if (openKinds.has(item.cell.kind)) continue
      c.save()
      c.translate(item.x, item.y)
      const k = p.campus ? 0.94 : 0.71
      polygon(c, '#1623323d', -U * k, 0, 0, -V * k, 46, -V * k - 7, U * k + 48, -5, 45, V * k - 6, 0, V * k)
      glow(c, '#06111ee6', 3, 3, 89 * k, 0.59)
      diamond(c, '#0616264e', 0, 2, k)
      c.restore()
    }
  return { canvas, W, H }
}
