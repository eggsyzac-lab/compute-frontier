import { core, validRace } from '../race/state'
import type { GameState, Rival } from '../sim/types'
import { challengers } from '../sim/data'
import { buyers } from '../enterprise/catalog'
import { chiefs, regions, places, entrants, acquisitions } from './profiles'

export type District = { fx: number; upgrade: number; policy: number }
export type Branch = { id: string; start: number; build: number; paid: number; link: string }
export type Loan = { principal: number; original: number; term: number; days: number; apr: number }
export type Lab = {
  name: string
  family: string
  cash: number
  sites: string[]
  subscribers: number
  reputation: number
  accounts: string[]
  suppliers: number
  progress: number
  generation: number
  price: number
  revenue: number
  profit: number
  dividend: number
  history: number[]
  last: string
  day: number
  units: number
  basis: number
}
export type EconomyState = {
  seed: number
  cycle: number
  remaining: number
  competition: number
  inflation: number
  rate: number
  index: number
  power: number
  demand: number
  foundry: number
  shortage: number
  districts: Record<string, District>
  labs: Lab[]
  branches: Branch[]
  loan: Loan | null
  lastIssue: number
  partner: { name: string; until: number } | null
  tape: { day: number; text: string }[]
}

export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(n, b))
export const pct = (n: number) => Math.round(n * 100) / 100
export function roll(e: EconomyState) {
  e.seed = (Math.imul(1664525, e.seed) + 1013904223) >>> 0
  return e.seed / 4294967296
}

export function bulletin(s: GameState, text: string) {
  const tape = s.economy!.tape
  tape.unshift({ day: s.day, text })
  if (tape.length > 16) tape.pop()
}

export function enter(r: Rival, i: number, day: number): Lab {
  const p = chiefs[i]
  const sites = [p.home]
  for (let j = 1; j < Math.min(4, r.offices ?? 1); j++) {
    const id = regions[(i * 5 + j * 3) % regions.length].id
    if (!sites.includes(id)) sites.push(id)
  }
  const cap = clamp(r.valuation ?? (12 - i) * 4e6, 1e6, 1e12)
  return {
    name: r.name,
    family: r.model,
    cash: Math.round(clamp(cap * 0.16, 1e6, 20e6)),
    sites,
    subscribers: Math.round(12800 * sites.length),
    reputation: clamp(Math.round(r.scores.elo / 15), 35, 94),
    accounts: [],
    suppliers: 0,
    progress: 0,
    generation: 1,
    price: r.price ?? 20,
    revenue: 0,
    profit: 0,
    dividend: 0,
    history: [cap],
    last: 'Opening accounts in ' + p.home.toUpperCase(),
    day,
    units: 0,
    basis: 0,
  }
}

export function newEconomy(s: GameState): EconomyState {
  return {
    seed: (s.seed ^ 0xa01abfed) >>> 0,
    cycle: 0,
    remaining: 60,
    competition: 1,
    inflation: 2.5,
    rate: 4,
    index: 1,
    power: 1,
    demand: 0,
    foundry: 1,
    shortage: 0,
    districts: Object.fromEntries(regions.map((p) => [p.id, { fx: 1, upgrade: 0, policy: 1 }])),
    labs: s.rivals.map((r, i) => enter(r, i, s.day)),
    branches: [],
    loan: null,
    lastIssue: 0,
    partner: null,
    tape: [],
  }
}

// Existing teams, scores and IPOs survive migration. New contenders fill empty
// slots. Keep the slot order stable when the board acquires a rival.
export function initializeEconomy(s: GameState) {
  const e = (s.economy ??= newEconomy(s))
  while (s.rivals.length < core) {
    const i = s.rivals.length
    const [name, model] = entrants[Math.max(0, i - 7)]
    const challenger =
      i >= 4 && i < 7
        ? challengers[i - 4]
        : {
            name,
            model,
            scores: { elo: 1150 - (i % 5) * 37, mmlu: 69 - (i % 6), swe: 39 - (i % 7), gpqa: 46 - (i % 6) },
          }
    let candidate = challenger.name
    for (let suffix = 2; s.rivals.some((r) => r.name === candidate); suffix++)
      candidate = challenger.name + ' ' + suffix
    s.rivals.push({
      ...challenger,
      name: candidate,
      scores: { ...challenger.scores },
      price: 14 + (i % 6),
      offices: 1,
      valuation: (17 - i) * 1e6,
    })
  }
  s.rivals.forEach((r, i) => {
    r.price ??= 20
    r.valuation = clamp(r.valuation ?? (12 - i) * 4e6, 1e6, 1e12)
    r.offices ??= 1
    e.labs[i] ??= enter(r, i, s.day)
  })
}

const between = (x: number, min = 0, max = 1e50) => Number.isFinite(x) && x >= min && x <= max
const count = (x: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(x) && between(x, min, max)
const label = (x: string, max = 100) => typeof x === 'string' && x.length > 0 && x.length <= max
const distinct = (a: string[], max: number, valid: (v: string) => boolean) =>
  Array.isArray(a) && a.length <= max && new Set(a).size === a.length && a.every(valid)
export function validEconomy(x: unknown, s: GameState): boolean {
  const e = x as EconomyState
  if (
    !e ||
    !count(e.seed, 0, 0xffffffff) ||
    !count(e.cycle, 0, 3) ||
    !count(e.remaining, 1, 120) ||
    !between(e.competition, 0, 2) ||
    !between(e.inflation, -4, 18) ||
    !between(e.rate, 0, 18) ||
    !between(e.index, 0.7, 1.8) ||
    !between(e.power, 0.6, 1.8) ||
    !between(e.demand, -0.4, 0.4) ||
    !between(e.foundry, 0.7, 1.6) ||
    !count(e.shortage, 0, 60) ||
    !count(e.lastIssue, 0, s.day) ||
    !e.districts ||
    Array.isArray(e.districts) ||
    typeof e.districts !== 'object' ||
    Object.keys(e.districts).length !== regions.length ||
    !regions.every((p) => {
      const d = e.districts[p.id]
      return d && between(d.fx, 0.65, 1.4) && count(d.upgrade, 0, 18) && between(d.policy, 0.75, 1.4)
    }) ||
    !Array.isArray(e.labs) ||
    e.labs.length !== (s.race ? chiefs.length : core) ||
    s.rivals?.length !== e.labs.length || !validRace(s) ||
    !Array.isArray(e.branches) ||
    e.branches.length > regions.length ||
    !Array.isArray(e.tape) ||
    e.tape.length > 16 ||
    !e.tape.every((a) => a && count(a.day, 1, s.day) && label(a.text, 300))
  )
    return false
  if (e.loan !== null) {
    const l = e.loan
    if (
      !l ||
      !count(l.original, 1, 1e10) ||
      !count(l.principal, 1, l.original) ||
      ![180, 360].includes(l.term) ||
      !count(l.days, 1, l.term) ||
      l.principal !== Math.ceil((l.original * l.days) / l.term) ||
      !between(l.apr, 1, 30)
    )
      return false
  }
  if (
    e.partner !== null &&
    (!e.partner ||
      !count(e.partner.until, s.day, s.day + 90) ||
      !label(e.partner.name) ||
      !e.labs.some((l) => l?.name === e.partner!.name))
  )
    return false
  if (
    !e.branches.every(
      (b) =>
        b &&
        places.has(b.id) &&
        count(b.start, 1, s.day) &&
        count(b.build, 1, 30) &&
        count(b.paid, 1, 1e7) &&
        (b.link === '' || (places.has(b.link) && b.link !== b.id)),
    ) ||
    new Set(e.branches.map((b) => b.id)).size !== e.branches.length
  )
    return false
  const customers = new Set<string>()
  return (
    new Set(e.labs.map((l) => l?.name)).size === e.labs.length &&
    e.labs.every(
      (l, i) =>
        l &&
        label(l.name) &&
        (l.name === s.rivals[i]?.name || s.empire?.holdings.some((h) => h.name === l.name)) &&
        label(l.family) &&
        count(l.day, 1, s.day) &&
        label(l.last, 240) &&
        between(l.cash, 0, 1e12) &&
        distinct(l.sites, regions.length, (v) => places.has(v)) &&
        l.sites.length > 0 &&
        count(l.subscribers, 0, 2e6) &&
        between(l.reputation, 0, 100) &&
        distinct(l.accounts, 10, (v) => {
          if (!buyers.has(v) || customers.has(v)) return false
          customers.add(v)
          return true
        }) &&
        count(l.suppliers, 0, acquisitions.length) &&
        between(l.progress, 0, 1) &&
        count(l.generation, 1) &&
        count(l.price, 5, 100) &&
        between(l.revenue, 0, 1e10) &&
        between(l.profit, -1e10, 1e10) &&
        between(l.dividend, 0, 1e10) &&
        Array.isArray(l.history) &&
        l.history.length >= 1 &&
        l.history.length <= 30 &&
        l.history.every((n: number) => count(n, 1, 1e12)) &&
        count(l.units, 0, 25) &&
        count(l.basis, 0, 1e11) &&
        !!l.units === !!l.basis,
    )
  )
}
