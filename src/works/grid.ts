import { reserveMW } from '../council/effects'
import { linkedBanks, ownerOf, rackOf } from '../district/identity'
import type { Cell } from '../district/types'
import type { GameState } from '../sim/types'
import { productById } from '../infra/catalog'
import { W, H, CW, CH, neighbors } from './geometry'
import {
  sockets,
  starterAt,
  impact,
  pct,
  attached,
  linkedTiles,
  linkedCount,
  locationOf,
  weather,
  bits,
  siteExists,
  type Tile,
  type Estate,
  type Room,
} from './site'

export type Bay = Cell & {
  issue?: string
  reachable: boolean
  access?: boolean
  service?: boolean
  draw?: number
  delivery?: number
}
const around = Array.from({ length: W * H }, (_, i) => neighbors(i, W, H))
const streets = Array.from({ length: CW * CH }, (_, i) => neighbors(i, CW, CH))
const sum = (tiles: Tile[], kind: string) => tiles.reduce((n, t) => n + (t.kind === kind ? impact(t) : 0), 0)
const clamp = (n: number) => Math.max(0, Math.min(1, n))
// One breadth-first search labels each connected component. Index zero is
// always disconnected. Service doors and roads use the same orthogonal grid.
export function circuits(values: number[], bit: number, adj = around) {
  const ids = new Uint8Array(values.length)
  let count = 0
  for (let i = 0; i < values.length; i++) {
    if (ids[i] || !(values[i] & bit)) continue
    const queue = [i]
    ids[i] = ++count
    for (let p = 0; p < queue.length; p++) {
      for (const j of adj[queue[p]]) {
        if (ids[j] || !(values[j] & bit)) continue
        ids[j] = count
        queue.push(j)
      }
    }
  }
  return ids
}
function demand(t: Tile) {
  const product = t.sku ? productById.get(t.sku) : undefined
  if (product) return product.power * (1 + (t.grade - 1) * 0.28)
  if (t.base) return 0 // External inventory is metered in Fleet or HQ.
  return (
    (
      { air: 0.0018, lab: 0.0035, liquid: 0.01, immersion: 0.026, switch: 0.001, battery: 0.0005 } as Record<
        string,
        number
      >
    )[t.kind] ?? 0
  )
}
function coverage(t: Tile, i: number) {
  const dx = (i % W) - (t.i % W),
    dy = Math.floor(i / W) - Math.floor(t.i / W)
  const d = Math.abs(dx) + Math.abs(dy)
  const onAxis = [-dy, dx, dy, -dx][t.dir] === d
  return Math.max(0, 1 - d / 6) * impact(t) * (onAxis ? 1 : 0.55)
}
const blank = (kind: string): Bay => ({ kind, reachable: true })
const toBay = (t: Tile): Bay => ({
  kind: t.kind,
  grade: t.grade,
  health: t.health,
  orientation: t.dir,
  reachable: true,
})
type Environment = {
  inlet: number
  grid: number
  access: boolean
  backup: boolean
  secure: boolean
  grade: number
}
function inspectRoom(s: GameState, id: number, r: Room, env: Environment, visual: boolean) {
  const banks = visual && r.at === starterAt ? linkedBanks(s, id, sockets.length) : []
  const units = [...r.cells, ...linkedTiles(s, id, r)]
  const cells = r.lines.map(() => blank('floor'))
  if (r.at === starterAt) for (const k of sockets) cells[k].reserved = true
  const aisles = r.lines.map(() => 1)
  let door = -1
  for (const t of units) {
    cells[t.i] = toBay(t)
    if (t.kind === 'gate') door = t.i
    else if (t.kind !== 'corridor') aisles[t.i] = 0
    if (visual && t.kind === 'rack') {
      const product = t.sku ? productById.get(t.sku) : undefined
      cells[t.i].rack = product ? rackOf(product) : banks[sockets.indexOf(t.i)]
      cells[t.i].owner = ownerOf(s)
    }
    if (t.base && t.kind === 'rack') cells[t.i].quantity = linkedCount(s, id, r.at, t.i)
  }
  const cable = circuits(r.lines, bits.cable),
    fiber = circuits(r.lines, bits.fiber),
    pipe = circuits(r.lines, bits.pipe)
  const walks = circuits(aisles, 1)
  const zeros = () => new Float64Array(W * H + 1)
  const watts = zeros(),
    supply = zeros(),
    traffic = zeros(),
    bandwidth = zeros(),
    cooling = zeros(),
    heat = zeros()
  let delivered = 0,
    mw = 0,
    expenses = 0,
    racks = 0,
    compute = 0,
    memory = 0,
    lab = 0,
    peak = env.inlet,
    lost = 0,
    hot = 0,
    off = 0,
    water = 0
  for (const t of units) {
    const i = t.i
    watts[cable[i]] += demand(t)
    if (!cable[i]) continue
    if (t.kind === 'power') supply[cable[i]] += 1.8 * impact(t) * env.grid
    if (t.kind === 'battery' && env.backup) supply[cable[i]] += 0.8 * impact(t)
  }
  const powerAt = (i: number) =>
    supply[cable[i]] ? clamp(supply[cable[i]] / Math.max(0.00001, watts[cable[i]])) : 0
  const fans: Tile[] = []
  for (const t of units) {
    const i = t.i,
      watts = powerAt(i)
    if (t.kind === 'switch' && fiber[i]) bandwidth[fiber[i]] += 4800 * impact(t) * watts
    if (t.kind === 'liquid' && pipe[i]) cooling[pipe[i]] += 1.8 * impact(t) * watts
    if (t.kind === 'air' && watts) fans.push(t)
    const p = t.sku ? productById.get(t.sku) : undefined
    if (p && t.health > 0) {
      traffic[fiber[i]] += p.network * impact(t)
      heat[pipe[i]] += p.heat * impact(t) * watts
    }
  }
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]
    const air = fans.reduce((value, t) => value + coverage(t, i) * powerAt(t.i), 0)
    const chilled = cooling[pipe[i]] ? clamp(cooling[pipe[i]] / Math.max(0.001, heat[pipe[i]])) : 0
    const bath = around[i].some((j) => cells[j].kind === 'immersion' && powerAt(j) > 0.5)
    const density = around[i].reduce((n, j) => n + (cells[j].kind === 'rack' ? 1 : 0), 0)
    c.access = walks[i] === walks[door] || around[i].some((j) => walks[j] === walks[door])
    c.service = c.access && around[i].some((j) => cells[j].kind === 'corridor' && walks[j] === walks[door])
    c.cable = !!cable[i]
    c.pipe = !!pipe[i]
    c.fiber = !!fiber[i]
    c.airflow = pct(0.22 + air - 0.08 * density)
    c.cooling = pct(bath ? 1 : air + chilled)
    c.temperature = Math.max(6, Math.round(env.inlet + density * 3 - air * 4 - chilled * 2))
    if (visual) {
      if (c.cable) {
        c.supplyMW = supply[cable[i]]
        c.demandMW = watts[cable[i]]
      }
      if (c.fiber) c.bandwidth = bandwidth[fiber[i]]
    }
    c.power = c.cable ? (supply[cable[i]] ? pct(watts[cable[i]] / supply[cable[i]]) : 100) : 0
    c.network = c.fiber ? (bandwidth[fiber[i]] ? pct(traffic[fiber[i]] / bandwidth[fiber[i]]) : 100) : 0
  }
  for (const t of units) {
    const i = t.i,
      c = cells[i],
      p = t.sku ? productById.get(t.sku) : undefined
    const power = powerAt(i),
      net = bandwidth[fiber[i]] ? clamp(bandwidth[fiber[i]] / Math.max(1, traffic[fiber[i]])) : 0
    if (t.kind === 'gate' || t.kind === 'corridor') continue
    const requireFiber = t.kind === 'rack' || t.kind === 'lab'
    const quantum =
      p?.kind === 'quantum' && !around[i].some((j) => cells[j].kind === 'immersion' && powerAt(j) > 0.5)
    if (!t.health) c.issue = 'Offline · needs repair'
    else if (!c.cable) c.issue = 'Route a power cable'
    else if (!power && t.kind !== 'battery')
      c.issue = env.backup && !env.grid ? 'Grid outage · no backup power' : 'No live panel on this cable'
    else if (requireFiber && !net) c.issue = 'Connect fiber to a live switch'
    else if (t.kind === 'liquid' && !c.pipe) c.issue = 'No coolant pipe connected'
    else if (quantum) c.issue = 'Needs adjacent powered immersion'
    else if (!c.access) c.issue = 'Clear a maintenance path'
    else if (power < 0.99) c.issue = env.grid < 0.99 ? 'Campus power limited' : 'Power panel at capacity'
    else if (requireFiber && net < 0.99) c.issue = 'Switch congested'
    else if (!env.access) c.issue = 'Connect hall to a service road'
    c.draw = demand(t) * power
    mw += c.draw
    if (t.kind === 'lab' && c.access && net && power > 0.5) lab += t.grade
    c.disabled = (!power && t.kind !== 'battery') || !t.health || (requireFiber && !net) || quantum
    if (!p) expenses += t.paid * 0.003
    if (t.kind !== 'rack') continue
    const thermal = Math.min(42, 16 + Math.sqrt(p?.heat ?? 0.014) * 29)
    const cooling = (c.cooling ?? 0) / 100
    c.temperature = Math.round((c.temperature ?? 0) + power * (thermal + 17 - 32 * cooling))
    const throttle = clamp((79 - c.temperature) / 31)
    if (c.temperature >= 49 && !c.issue) c.issue = 'Thermal throttling'
    peak = Math.max(peak, c.temperature)
    const throughput = c.disabled
      ? 0
      : Math.min(power, net) * throttle * (env.access ? 1 : 0.65) * (0.6 + 0.004 * t.health)
    c.usage = pct(throughput)
    c.delivery = throughput
    if (!p) {
      if (id !== 0) lost += (1 - throughput) * (c.quantity ?? 1)
      continue
    }
    delivered += throughput
    if (c.temperature >= 64) hot++
    if (throughput === 0) off++
    racks++
    compute += p.compute * throughput * impact(t) * env.grade
    memory += p.memory * throughput * impact(t)
    expenses += p.maintenance * impact(t) * (c.access ? 1 : 1.5) * (1 + Math.max(0, c.temperature - 45) / 20)
    water += c.pipe ? p.power * power * cooling * 175 : 0
  }
  // Represent mixed exhaust on neighboring floor tiles without needing a fluid solver.
  for (const t of units)
    if (t.kind === 'rack') {
      for (const j of around[t.i])
        if (cells[j].kind === 'floor') {
          cells[j].temperature = Math.round(
            Math.max(cells[j].temperature ?? 0, (cells[t.i].temperature ?? 0) - 9),
          )
        }
    }
  return {
    at: r.at,
    delivered,
    cells,
    mw,
    expenses,
    racks,
    compute,
    memory,
    lab,
    peak,
    lost,
    hot,
    off,
    water,
    secure: env.secure,
  }
}
export function analyze(s: GameState, e: Estate, visual = true) {
  const loc = locationOf(s, e.id),
    sky = weather(s, loc.id)
  const cells: Bay[] = Array.from({ length: CW * CH }, (_, i) =>
    blank(e.land.includes(i) ? 'grass' : 'locked'),
  )
  const roads = cells.map(() => 0)
  let office = 0
  for (const t of e.map) {
    cells[t.i] = toBay(t)
    if (visual && (t.kind === 'office' || t.kind === 'hall')) cells[t.i].owner = ownerOf(s)
    if (t.kind === 'road' || t.kind === 'office') roads[t.i] = 1
    if (t.kind === 'office') office = t.i
  }
  const paths = circuits(roads, 1, streets)
  let lab = 0,
    mw = 0,
    expenses = 0,
    racks = 0,
    compute = 0,
    memory = 0,
    lost = 0,
    hot = 0,
    off = 0,
    water = 0
  for (const t of e.map) {
    const c = cells[t.i]
    c.reachable = paths[t.i] === paths[office] || streets[t.i].some((j) => paths[j] === paths[office])
    if (!c.reachable) c.issue = 'Link to operations HQ with a road'
    if (t.kind === 'research') lab += t.grade * (c.reachable ? 2 : 1)
    expenses += t.paid * 0.003
  }
  const serviced = e.map.filter((t) => cells[t.i].reachable)
  const towers = sum(serviced, 'tower'),
    substations = sum(serviced, 'substation')
  const humidity = sky === 'rain' || sky === 'storm' ? 86 : sky === 'fog' ? 93 : 45
  const ambient =
    30 -
    0.27 * Math.abs(loc.lat) +
    (s.effects.heatwave ? 10 : 0) +
    (sky === 'rain' ? -3 : 0) +
    Math.sin((s.day * Math.PI) / 180) * 3
  const inlet = Math.round(20 + ambient * 0.22 - Math.min(10, towers * 4) * (1 - (humidity - 45) / 160))
  const supply =
    sum(serviced, 'solar') * (sky === 'clear' ? 0.23 : 0.07) +
    sum(serviced, 'turbine') * (sky === 'storm' ? 0 : sky === 'rain' ? 1.04 : 0.8)
  const backup = !!s.effects.outage
  const cap =
    (backup ? sum(serviced, 'generator') * 2 + (e.id === 0 ? reserveMW(s) : 0) : 2.5 + substations * 6) +
    supply
  const load = e.rooms.reduce((n, r) => n + r.cells.reduce((v, t) => v + demand(t), 0), 0)
  const grid = clamp(cap / Math.max(0.001, load))
  const secure = sum(serviced, 'checkpoint') > 0,
    depot = sum(serviced, 'warehouse') > 0
  const rooms = e.rooms.map((r) =>
    inspectRoom(
      s,
      e.id,
      r,
      {
        inlet,
        grid,
        access: cells[r.at].reachable,
        secure,
        backup,
        grade: 1 + ((cells[r.at].grade ?? 1) - 1) * 0.08,
      },
      visual,
    ),
  )
  let peak = inlet
  for (const [index, a] of rooms.entries()) {
    const b = cells[a.at]
    b.hallNumber = index + 1
    b.temperature = a.peak
    b.power = pct(a.mw / Math.max(0.001, cap))
    b.network = Math.max(...a.cells.map((c) => c.network ?? 0))
    b.usage = a.racks ? pct(1 - a.off / a.racks) : 0
    b.cooling = 100 - pct((a.peak - 30) / 45)
    b.airflow = 100 - pct((a.peak - inlet) / 45)
    if (a.hot) b.issue = 'Thermal alert in hall'
    else if (a.off) b.issue = 'Racks offline in hall'
    mw += a.mw
    expenses += a.expenses
    racks += a.racks
    compute += a.compute
    memory += a.memory
    lab += a.lab
    lost += a.lost
    hot += a.hot
    off += a.off
    water += a.water
    peak = Math.max(peak, a.peak)
  }
  const draw = mw * 1.13 + 0.017 * towers + 0.005 * lab
  water += towers * draw * 430
  const purchased = Math.max(0, draw - supply)
  const utility = purchased * 720 * (backup ? 320 : 92 * loc.power) + water * 0.016
  expenses += utility
  return {
    cells,
    rooms,
    mw: draw,
    expenses,
    racks,
    compute,
    memory,
    lab,
    lost,
    hot,
    off,
    sky,
    ambient,
    humidity,
    inlet,
    cap,
    load,
    peak,
    supply,
    depot,
    water,
    utility,
  }
}
// Economy, AI and training forecasts request stats repeatedly in one tick.
// Cache only totals. The simulation replaces estates on build, repairs and
// undo. Daily health loss invalidates the old estate explicitly.
type Totals = Pick<
  ReturnType<typeof analyze>,
  'compute' | 'memory' | 'expenses' | 'lab' | 'mw' | 'racks' | 'lost' | 'off' | 'hot'
> & { delivered: number }
const frames = new WeakMap<
  Estate,
  { day: number; inventory: number; country: string; outage: boolean; reserve: number; heat: boolean; totals: Totals }
>()
export function invalidateTotals(e: Estate) {
  frames.delete(e)
}
export function summarize(s: GameState, e: Estate): Totals {
  const prev = frames.get(e),
    inventory = attached(s, e.id),
    country = locationOf(s, e.id).id
  const outage = !!s.effects.outage,
    heat = !!s.effects.heatwave
  if (
    prev &&
    prev.day === s.day &&
    prev.inventory === inventory &&
    prev.country === country &&
    prev.outage === outage && prev.reserve===reserveMW(s) &&
    prev.heat === heat
  )
    return prev.totals
  const { compute, memory, expenses, lab, mw, racks, lost, off, hot, rooms } = analyze(s, e, false)
  const delivered = rooms.reduce((sum, room) => sum + room.delivered, 0)
  const totals = { compute, memory, expenses, lab, mw, racks, lost, off, hot, delivered }
  frames.set(e, { day: s.day, inventory, country, outage, heat, reserve:reserveMW(s), totals })
  return totals
}
export function worksEffects(s: GameState) {
  let compute = 0,
    memory = 0,
    expenses = 0,
    lab = 0,
    mw = 0,
    racks = 0,
    lost = 0
  for (const e of s.works?.sites ?? []) {
    if (!siteExists(s, e.id)) continue
    const a = summarize(s, e)
    compute += a.compute
    memory += a.memory
    expenses += a.expenses
    lab += a.lab
    mw += a.mw
    racks += a.racks
    lost += a.lost
  }
  const linked = lost
    ? (s.fleet?.sites.reduce((n, x) => n + x.lots.reduce((k, l) => k + l.count, 0), 0) ?? 0)
    : 0
  return {
    compute,
    memory,
    expenses,
    lab,
    mw,
    racks,
    efficiency: linked ? clamp(1 - lost / linked) : 1,
    income: 0,
  }
}
