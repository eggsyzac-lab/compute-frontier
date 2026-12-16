import type { GameState } from '../sim/types'
import { unitPrice, productById } from '../infra/catalog'
import {
  bits,
  names,
  lines,
  price,
  W,
  H,
  CW,
  CH,
  connected,
  sockets,
  starterAt,
  tile,
  neighbors,
  estateOf,
  getWorks,
  siteExists,
  siteName,
  locationOf,
  makeRoom,
  indoor,
  outdoor,
  type Tile,
  type Order,
  type Estate,
  type Kind,
  type Room,
  type WorksState,
} from './site'
import { analyze, circuits } from './grid'

const allowed = (kinds: readonly string[], kind: string) => kinds.includes(kind)
const linear = ['cable', 'fiber', 'pipe', 'wire', 'strip']
export const isPath = (kind: string) => allowed([...linear, 'road', 'corridor'], kind)
export const isSocket = (at: number | null, i: number) => at === starterAt && sockets.includes(i)
export function landCost(s: GameState, id: number) {
  const location = locationOf(s, id)
  return Math.round(30000 * (location.salary + 0.4) * (1 + (estateOf(s, id).land.length - 30) * 0.075))
}
export const costOf = (s: GameState, kind: Kind, sku?: string) => {
  if (kind !== 'rack') return price[kind] ?? 0
  const product = sku ? productById.get(sku) : undefined
  return product && product.compute > 0 && (s.campaign?.unlocked || s.day >= product.releaseDay)
    ? unitPrice(s, product)
    : 0
}
export const canUpgrade = (t: Tile) =>
  !t.base && t.grade < 3 && !allowed(['road', 'corridor', 'warehouse', 'checkpoint', 'immersion'], t.kind)
export const repairCost = (t: Tile, service: boolean, depot: boolean) =>
  Math.ceil((100 - t.health) * t.paid * 0.0022 * (service ? 0.8 : 1) * (depot ? 0.75 : 1))
export const salvage = (t: Tile) => Math.floor(t.paid * t.health * 0.0025)
const copyTiles = (ts: Tile[]) => ts.map((t) => ({ ...t }))
function cloneEstate(e: Estate): Estate {
  return {
    ...e,
    map: copyTiles(e.map),
    land: [...e.land],
    rooms: e.rooms.map((r) => ({ ...r, cells: copyTiles(r.cells), lines: [...r.lines] })),
  }
}
type Quote = { after: Estate; amount: number; summary: string }
// Suggest a short trench back to three live sources. The quote still
// requires owner confirmation, like a freehand route.
export function serviceRoute(r: Room, start: number) {
  const cable = circuits(r.lines, bits.cable),
    fiber = circuits(r.lines, bits.fiber),
    pipe = circuits(r.lines, bits.pipe)
  const panels = new Set(
    r.cells
      .filter((t) => t.kind === 'power')
      .map((t) => cable[t.i])
      .filter(Boolean),
  )
  const switches = new Set(
    r.cells
      .filter((t) => t.kind === 'switch' && panels.has(cable[t.i]))
      .map((t) => fiber[t.i])
      .filter(Boolean),
  )
  const chillers = new Set(
    r.cells
      .filter((t) => t.kind === 'liquid' && panels.has(cable[t.i]))
      .map((t) => pipe[t.i])
      .filter(Boolean),
  )
  const live = (i: number) => panels.has(cable[i]) && switches.has(fiber[i]) && chillers.has(pipe[i])
  if (live(start)) return []
  let best: number[] = [],
    least = Infinity
  for (let i = 0; i < r.lines.length; i++)
    if (live(i)) {
      const path = connected([start, i], W, H)
      const cost = path.reduce(
        (v, j) => v + lines.reduce((n, k) => n + (r.lines[j] & bits[k] ? 0 : price[k]!), 0),
        0,
      )
      if (cost < least || (cost === least && path.length < best.length)) {
        best = path
        least = cost
      }
    }
  return best.reverse()
}
function extend(room: Room, at: number, mask: number) {
  let total = 0
  for (const k of lines)
    if (mask & bits[k] && !(room.lines[at] & bits[k])) {
      total += price[k]!
      room.lines[at] |= bits[k]
    }
  return total
}
// All construction paths, including manager and blueprints, pass through a
// quote on an isolated estate. Failure leaves both the original grid and cash intact.
export function quote(s: GameState, o: Order): Quote | string {
  const { site, room, kind, dir } = o
  if (!siteExists(s, site)) return 'This campus has closed.'
  if (!Number.isInteger(dir) || dir < 0 || dir > 3) return 'Invalid facing.'
  const e = cloneEstate(estateOf(s, site))
  const r = e.rooms.find((x) => x.at === room)
  if (room !== null && !r) return 'Choose an existing hall.'
  const width = r ? W : CW,
    height = r ? H : CH
  const path = connected(o.indices, width, height)
  if (!path.length || (!isPath(kind) && path.length > 1)) return 'Select a tile first.'
  const cells = r ? r.cells : e.map
  let amount = 0,
    summary = names[kind] ?? 'Build'
  if (o.pattern !== undefined) {
    const template = getWorks(s).patterns[o.pattern]
    if (!template || !r) return 'Choose a hall and an existing plan.'
    for (const t of template.cells) {
      if (isSocket(room, t.i) || cells.some((c) => c.i === t.i))
        return 'Plan overlaps a unit or reserved bay. Choose an empty hall.'
      const cost = costOf(s, t.kind, t.sku)
      if (!cost) return 'This plan requires newer hardware.'
      cells.push({ ...t, paid: cost, health: 100, grade: 1, base: false })
      amount += cost
    }
    for (let i = 0; i < template.lines.length; i++) amount += extend(r, i, template.lines[i])
    if (!amount) return 'All routes already installed.'
    return { after: e, amount, summary: template.name }
  }
  const i = path[0]
  if (kind === 'land') {
    if (r || e.land.includes(i)) return 'Choose an unowned parcel outside the boundary.'
    if (!neighbors(i, CW, CH).some((j) => e.land.includes(j))) return 'Select land adjoining your campus.'
    e.land.push(i)
    return { after: e, amount: landCost(s, site), summary }
  }
  if (!r && path.some((j) => !e.land.includes(j))) return 'Purchase this land first.'
  if (allowed(linear, kind)) {
    if (!r) return 'Utility routes belong inside a hall.'
    let changed = false
    for (const j of path) {
      const old = r.lines[j]
      if (kind === 'strip') r.lines[j] = 0
      else amount += extend(r, j, kind === 'wire' ? 7 : bits[kind as keyof typeof bits])
      if (old !== r.lines[j]) changed = true
    }
    if (!changed) return 'No change to existing services.'
  } else if (allowed(['move', 'erase', 'repair', 'upgrade'], kind)) {
    const t = cells.find((x) => x.i === (kind === 'move' ? o.from : i))
    if (!t || t.base) return 'Choose a unit you installed.'
    if (kind === 'erase') {
      const inner = e.rooms.find((q) => q.at === i)
      if (t.kind === 'hall') {
        if (inner?.cells.some((x) => !x.base)) return 'Remove equipment from this hall first.'
        e.rooms = e.rooms.filter((q) => q.at !== i)
      }
      cells.splice(cells.indexOf(t), 1)
      amount = -salvage(t)
    } else if (kind === 'move') {
      if (isSocket(room, i) || cells.some((x) => x.i === i)) return 'Choose a vacant destination.'
      if (t.kind === 'hall') e.rooms.find((q) => q.at === t.i)!.at = i
      t.i = i
      t.dir = dir
      amount = Math.ceil(t.paid * 0.03)
    } else if (kind === 'upgrade') {
      if (!canUpgrade(t)) return 'This unit cannot be upgraded further.'
      amount = Math.ceil(costOf(s, t.kind, t.sku) * 0.52)
      t.paid += amount
      t.grade++
    } else {
      if (!r || t.kind !== 'rack' || t.health >= 100) return 'Choose a damaged rack.'
      const a = analyze(s, e),
        c = a.rooms.find((x) => x.at === r.at)!.cells[i]
      if (!c.access) return 'Leave a walkable aisle from the door.'
      amount = repairCost(t, !!c.service, a.depot)
      t.health = 100
    }
  } else {
    if (!allowed(r ? indoor : outdoor, kind)) return 'Choose equipment for this area.'
    const cost = costOf(s, kind, o.sku)
    if (!cost) return 'Choose available hardware.'
    for (const j of path) {
      if (isSocket(room, j)) return 'Reserved for linked equipment. Select another bay.'
      const occupied = cells.find((x) => x.i === j)
      if (occupied && isPath(kind) && occupied.kind === kind) continue
      if (occupied) return 'Tile occupied. Select another position.'
      const unit = tile(j, kind)
      unit.paid = cost
      unit.dir = dir
      if (kind === 'rack') {
        unit.sku = o.sku
        summary = productById.get(o.sku!)!.name
      }
      cells.push(unit)
      if (kind === 'hall') e.rooms.push(makeRoom(j))
      amount += cost
    }
    if (!amount) return 'This path already exists.'
  }
  if (path.length > 1) summary += ' × ' + path.length
  return { after: e, amount, summary }
}
export type Rollback = { day: number; delta: number; previous: Estate; revision: number }
function writeEstate(w: WorksState, e: Estate) {
  const index = w.sites.findIndex((x) => x.id === e.id)
  if (index === -1) w.sites.push(e)
  else w.sites[index] = e
}
export function record(s: GameState, text: string) {
  const w = (s.works ??= getWorks(s))
  w.history.unshift({ day: s.day, text })
  w.history.length = Math.min(12, w.history.length)
}
export function build(s: GameState, order: Order, automatic = false): Rollback | string {
  const result = quote(s, order)
  if (typeof result === 'string') return result
  const { after, summary, amount } = result
  const prior = estateOf(s, order.site)
  const w = getWorks(s),
    m = w.manager
  if (amount > 0 && s.cash < amount) return 'Insufficient cash.'
  if (automatic) {
    const valid = allowed(
      ['rack', 'repair', 'air', 'hall', 'power', 'liquid', 'switch', 'tower', 'substation'],
      order.kind,
    )
    if (
      !valid ||
      m.mode !== 'auto' ||
      order.pattern !== undefined ||
      w.crisis ||
      m.snooze > s.day ||
      amount < 0 ||
      m.spent + amount > m.budget ||
      s.cash - amount < m.reserve
    )
      return 'Manager authorization required.'
    m.spent += amount
  }
  s.cash -= amount
  after.built = s.day
  after.edits++
  writeEstate(w, after)
  s.works = w
  if (w.proposal?.order.site === order.site) w.proposal = null
  record(
    s,
    (automatic ? 'Manager' : 'Owner') +
      ' · ' +
      siteName(s, order.site) +
      ' · ' +
      summary +
      ' · ' +
      (amount < 0 ? '+' : '−') +
      '$' +
      Math.abs(amount).toLocaleString('en-US'),
  )
  return { day: s.day, delta: amount, previous: prior, revision: after.edits }
}
export function rollback(s: GameState, x: Rollback) {
  const w = getWorks(s)
  if (s.day !== x.day || !siteExists(s, x.previous.id) || estateOf(s, x.previous.id).edits !== x.revision)
    return 'This action is no longer reversible.'
  if (x.delta < 0 && s.cash + x.delta < 0) return 'Repay salvage before undoing.'
  s.cash += x.delta
  // Advance revision even on undo to prevent unbounded replay.
  writeEstate(w, { ...x.previous, edits: x.revision + 1 })
  w.proposal = null
  record(s, 'Undo · ' + siteName(s, x.previous.id))
}
export function savePattern(s: GameState, site: number, at: number, name: string) {
  const w = getWorks(s),
    r = estateOf(s, site).rooms.find((r) => r.at === at)
  if (!r || !siteExists(s, site)) return 'Choose a valid hall.'
  if (w.patterns.length >= 8) return 'Remove a plan before saving another.'
  const cells = copyTiles(r.cells.filter((t) => !t.base))
  const initial = makeRoom(at)
  if (!cells.length && r.lines.every((x, i) => !(x & ~initial.lines[i])))
    return 'Install equipment or new routes first.'
  const safe = name.trim().slice(0, 30) || 'Hall ' + (w.patterns.length + 1)
  w.patterns.push({ name: safe, cells, lines: [...r.lines] })
  s.works = w
}
export function worksOccupied(s: GameState, id: number) {
  const e = s.works?.sites.find((e) => e.id === id)
  return !!e && (e.map.some((t) => !t.base) || e.rooms.some((r) => r.cells.some((t) => !t.base)))
}
export function worksAssets(s: GameState) {
  let value = 0
  for (const e of s.works?.sites ?? []) {
    if (!siteExists(s, e.id)) continue
    for (const t of e.map) value += salvage(t)
    for (const r of e.rooms) for (const t of r.cells) value += salvage(t)
  }
  return value
}
