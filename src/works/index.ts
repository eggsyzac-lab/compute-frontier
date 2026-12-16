import type { GameState } from '../sim/types'
import { productById } from '../infra/catalog'
import {
  campus,
  CW,
  CH,
  W,
  H,
  indoor,
  outdoor,
  price,
  makeRoom,
  sockets,
  starterAt,
  siteExists,
  type Tile,
  type WorksState,
} from './site'
import { limit } from './manager'
export * from './site'
export * from './grid'
export * from './orders'
export * from './manager'

const integer = (v: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max
const unique = (a: number[], n: number) =>
  Array.isArray(a) && a.length <= n && a.every((i) => integer(i, n - 1)) && new Set(a).size === a.length
const lineGrid = (v: number[]) => Array.isArray(v) && v.length === W * H && v.every((i) => integer(i, 7))
function validTiles(v: Tile[], yard: boolean, base: Tile[], reserved = false) {
  const allowed: readonly string[] = yard ? outdoor : indoor
  const n = yard ? CW * CH : W * H
  if (
    !Array.isArray(v) ||
    v.length > n ||
    !unique(
      v.map((t) => t.i),
      n,
    )
  )
    return false
  for (const t of v) {
    if (
      !integer(t.paid, limit) ||
      !integer(t.dir, 3) ||
      !integer(t.grade, 3) ||
      !t.grade ||
      !Number.isFinite(t.health) ||
      t.health < 0 ||
      t.health > 100
    )
      return false
    if (t.base !== undefined && typeof t.base !== 'boolean') return false
    if (t.base) {
      if (!base.some((x) => x.i === t.i && x.kind === t.kind) || t.paid || t.grade !== 1 || t.sku)
        return false
      continue
    }
    if (!allowed.includes(t.kind) || !t.paid || (reserved && sockets.includes(t.i))) return false
    const p = t.sku ? productById.get(t.sku) : undefined
    if (t.kind === 'rack' ? !p?.compute : t.sku !== undefined) return false
    // Save receipts may predate both shortages. Bound by the joint maximum
    // in unitPrice and validEconomy, independent of today's spot price.
    const max = p ? Math.ceil(p.cost * 1.27 * 1.6 * 1.8 * 1.23) : (price[t.kind] ?? 0)
    if (t.paid > max + (t.grade - 1) * Math.ceil(max * 0.52)) return false
  }
  return base.every((t) => v.some((x) => x.i === t.i && x.kind === t.kind && x.base))
}
export function validWorks(v: unknown, s: GameState): v is WorksState {
  if (!v || typeof v !== 'object') return false
  try {
    const w = v as WorksState,
      m = w.manager
    if (
      !['auto', 'review', 'manual'].includes(m.mode) ||
      typeof m.enabled !== 'boolean' ||
      ![m.budget, m.reserve, m.spent].every((n) => integer(n, limit))
    )
      return false
    if (!integer(m.period) || !integer(m.snooze) || !integer(m.lastRun + 1) || !integer(w.lastCrisis + 30))
      return false
    if (w.crisis !== null && (typeof w.crisis !== 'string' || w.crisis.length > 400)) return false
    if (
      !Array.isArray(w.history) ||
      w.history.length > 12 ||
      w.history.some((v) => !integer(v.day) || typeof v.text !== 'string' || v.text.length > 500)
    )
      return false
    if (
      !Array.isArray(w.patterns) ||
      w.patterns.length > 8 ||
      w.patterns.some(
        (v) =>
          !lineGrid(v.lines) ||
          !validTiles(v.cells, false, []) ||
          typeof v.name !== 'string' ||
          !v.name.length ||
          v.name.length > 30,
      )
    )
      return false
    if (
      !Array.isArray(w.sites) ||
      w.sites.length > (s.fleet?.sites.length ?? 0) + 1 ||
      new Set(w.sites.map((e) => e.id)).size !== w.sites.length
    )
      return false
    for (const e of w.sites) {
      if (
        !siteExists(s, e.id) ||
        !integer(e.id) ||
        !integer(e.edits) ||
        !integer(e.built) ||
        !unique(e.land, CW * CH)
      )
        return false
      const original = campus(e.id)
      if (
        original.land.some((i) => !e.land.includes(i)) ||
        !validTiles(e.map, true, original.map) ||
        e.map.some((t) => !e.land.includes(t.i))
      )
        return false
      if (
        !Array.isArray(e.rooms) ||
        e.rooms.length !== e.map.filter((t) => t.kind === 'hall').length ||
        !unique(
          e.rooms.map((r) => r.at),
          CW * CH,
        )
      )
        return false
      for (const r of e.rooms) {
        if (
          !e.map.some((t) => t.kind === 'hall' && t.i === r.at) ||
          !lineGrid(r.lines) ||
          !validTiles(r.cells, false, makeRoom(r.at).cells, r.at === starterAt)
        )
          return false
      }
    }
    if (w.proposal !== null) {
      const { order: o, why, amount } = w.proposal
      if (
        !integer(amount, limit) ||
        typeof why !== 'string' ||
        why.length > 300 ||
        !siteExists(s, o.site) ||
        !integer(o.dir, 3) ||
        o.pattern !== undefined
      )
        return false
      if (
        !['repair', 'rack', 'hall', 'substation', 'land'].includes(o.kind) ||
        !Array.isArray(o.indices) ||
        o.indices.length !== 1 ||
        !integer(o.indices[0], (o.room === null ? CW * CH : W * H) - 1)
      )
        return false
      if (o.room !== null && !integer(o.room, CW * CH - 1)) return false
      if (o.kind === 'rack' && (!o.sku || !productById.get(o.sku)?.compute)) return false
    }
    return true
  } catch {
    return false
  }
}
