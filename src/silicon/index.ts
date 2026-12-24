import {retained} from '../council/effects'
import { ventureLedger } from '../venture/platform'
import { division } from '../venture'
import { locked } from '../progression'
import type { GameState, Stats } from '../sim/types'
import { news } from '../sim/world'

// Balance values are for complete accelerator racks, not individual chips.
export const nodes = [
  { name: 'Core', peak: 1000, watts: 0.24, price: 600000, cost: 0, work: 0, design: 580000, days: 6 },
  {
    name: 'Chiplets',
    peak: 3500,
    watts: 0.44,
    price: 1650000,
    cost: 8500000,
    work: 15,
    design: 2800000,
    days: 10,
  },
  {
    name: '3D stack',
    peak: 7800,
    watts: 0.68,
    price: 3200000,
    cost: 42000000,
    work: 40,
    design: 9800000,
    days: 15,
  },
  {
    name: 'Wafer scale',
    peak: 14500,
    watts: 0.9,
    price: 5150000,
    cost: 165000000,
    work: 88,
    design: 33000000,
    days: 22,
  },
] as const
export const engineers = [
  {
    name: 'Leila Park',
    title: 'Chip architect',
    fee: 70000,
    salary: 15000,
    perk: 'Opens the design lab and leads research.',
  },
  {
    name: 'Elio Cruz',
    title: 'Systems engineer',
    fee: 160000,
    salary: 22500,
    perk: 'Doubles research and design speed.',
  },
  {
    name: 'Tomi Bello',
    title: 'Process engineer',
    fee: 290000,
    salary: 28000,
    perk: 'Triples lab speed and cuts manufacturing costs by 12%.',
  },
] as const
export const foundries = [
  { name: 'Lumen Foundry', fee: 260000, days: 6, speed: 24, rate: 1, color: '#55edce' },
  { name: 'Quartz Micro', fee: 5500000, days: 2, speed: 300, rate: 1.19, color: '#e9b476' },
  { name: 'Company fab', fee: 165000000, days: 1, speed: 1000, rate: 0.58, color: '#bcaaff' },
] as const
export const profiles = [
  { label: 'Eco', speed: 0.78, power: 0.64, cost: 0.91 },
  { label: 'Balanced', speed: 0.91, power: 0.96, cost: 1 },
  { label: 'Boost', speed: 1, power: 1.38, cost: 1.11 },
] as const
export const fabDays = 26,
  fabOverhead = 480000,
  maxBatch = 100000
const maxDesigns = 96
const isInt = (n: number, min: number, max: number) => Number.isSafeInteger(n) && n >= min && n <= max
const positive = (n: number) => isInt(n, 0, Number.MAX_SAFE_INTEGER)
const named = (s: string) => typeof s === 'string' && s.trim().length > 0 && s.length <= 26
export type Blueprint = {
  name: string
  node: number
  mode: number
  cores: number
  memory: number
  architecture?: number
  cooling?: number
  color?: string
}
type Design = Blueprint & { made: number; stock: number; sold: number }
type Project = { spec: Blueprint | null; left: number; total: number }
type Batch = { design: number; line: number; count: number; total: number; left: number }
export type SiliconState = {
  team: number
  node: number
  project: Project | null
  designs: Design[]
  partners: number[]
  fabs: number
  building: number
  orders: Batch[]
  buyers: { name: string; week: number; units: number }[]
  receipts: number
}
export const createSilicon = (): SiliconState => ({
  team: 0,
  node: 0,
  project: null,
  designs: [],
  partners: [],
  fabs: 0,
  building: 0,
  orders: [],
  buyers: [],
  receipts: 0,
})
export type CustomChip = {
  id: string
  name: string
  compute: number
  memory: number
  power: number
  cost: number
  stock: number
}
export function memoryOptions(node: number) {
  return [1024, 2048, 4096].map((gb) => gb * 2 ** node)
}
function validSpec(c: Blueprint, level: number) {
  return (
    !!c &&
    named(c.name) &&
    (c.architecture === undefined || isInt(c.architecture, 0, 2)) &&
    (c.cooling === undefined || isInt(c.cooling, 0, 2)) &&
    (c.color === undefined || (typeof c.color === 'string' && /^#[0-9a-f]{6}$/i.test(c.color))) &&
    isInt(c.node, 0, level) &&
    isInt(c.mode, 0, profiles.length - 1) &&
    isInt(c.cores, 50, 100) &&
    memoryOptions(c.node).includes(c.memory)
  )
}
function timer(p: Project | Batch) {
  return !!p && isInt(p.total, 1, 1000000) && isInt(p.left, 1, p.total)
}
export function validSilicon(f: unknown): boolean {
  const z = f as SiliconState
  if (
    !z ||
    !isInt(z.team, 0, engineers.length) ||
    !isInt(z.node, 0, nodes.length - 1) ||
    !isInt(z.fabs, 0, 1000) ||
    !isInt(z.building, 0, fabDays) ||
    (z.fabs === 1000 && z.building > 0) ||
    !Array.isArray(z.designs) ||
    z.designs.length > maxDesigns ||
    !z.designs.every(
      (c) =>
        validSpec(c, z.node) &&
        positive(c.made) &&
        positive(c.sold) &&
        positive(c.stock) &&
        c.stock + c.sold <= c.made,
    ) ||
    !Array.isArray(z.partners) ||
    z.partners.length > 2 ||
    !z.partners.every((n) => isInt(n, 0, 1)) ||
    new Set(z.partners).size !== z.partners.length ||
    !positive(z.receipts) ||
    !Array.isArray(z.buyers) ||
    z.buyers.length > 26 ||
    !z.buyers.every(
      (b) =>
        b &&
        typeof b.name === 'string' &&
        b.name.length <= 100 &&
        positive(b.week) &&
        isInt(b.units, 1, maxBatch),
    )
  )
    return false
  const p = z.project
  if (
    p !== null &&
    (z.team === 0 ||
      !timer(p) ||
      (p.spec === null
        ? z.node >= nodes.length - 1
        : !validSpec(p.spec, z.node) || z.designs.length >= maxDesigns))
  )
    return false
  return (
    Array.isArray(z.orders) &&
    z.orders.length <= 3 &&
    z.orders.every(
      (o) =>
        timer(o) &&
        isInt(o.line, 0, 2) &&
        (o.line === 2 ? z.fabs > 0 : z.partners.includes(o.line)) &&
        isInt(o.design, 0, z.designs.length - 1) &&
        isInt(o.count, 1, maxBatch),
    ) &&
    new Set(z.orders.map((o) => o.line)).size === z.orders.length
  )
}
export function rating(c: Blueprint) {
  const t = nodes[c.node],
    p = profiles[c.mode],
    fraction = c.cores / 100,
    arch = c.architecture ?? 0,
    cool = c.cooling ?? 0,
    density = [1, 1.23, 0.9][arch] * [1, 1.05, 1.1][cool],
    energy = [1, 1.31, 0.7][arch] * [1, 0.94, 0.88][cool],
    premium = [1, 1.18, 1.09][arch] * [1, 1.13, 1.26][cool]
  return {
    compute: Math.round(t.peak * fraction * p.speed * density),
    power: Math.max(
      0.08,
      Math.round((t.watts * fraction ** 1.4 * p.power + c.memory / 165000) * energy * 1000) / 1000,
    ),
    memory: c.memory,
    base: Math.round(((t.price * (0.35 + 0.65 * fraction) * p.cost + c.memory * 44) * premium) / 1000) * 1000,
    fee: Math.round(((t.design * (0.52 + 0.48 * fraction) * p.cost + c.memory * 35) * premium) / 1000) * 1000,
    work: Math.ceil(t.days * fraction * premium) + Math.log2(c.memory / memoryOptions(c.node)[0]),
  }
}
export function customChips(s: GameState): CustomChip[] {
  return (
    s.silicon?.designs.map((c, i) => {
      const { compute, power, memory } = rating(c)
      return { id: 'silicon-' + (i + 1), name: c.name, compute, power, memory, cost: 0, stock: c.stock }
    }) ?? []
  )
}
export function consumeChips(s: GameState, id: string, quantity: number): string | void {
  if (typeof id !== 'string') return 'Unknown accelerator design.'
  const i = Number(id.slice(8)) - 1
  const c = s.silicon?.designs[i]
  if (!c || id !== 'silicon-' + (i + 1)) return 'Unknown accelerator design.'
  if (!isInt(quantity, 1, c.stock)) return 'Make more racks of this design in Silicon first.'
  c.stock -= quantity
}
export function siliconEffects(s: GameState) {
  const z = s.silicon,
    books = ventureLedger(s)
  return {
    expenses:
      books.expenses +
      (z ? engineers.slice(0, z.team).reduce((v, h) => v + h.salary, 0) + z.fabs * fabOverhead : 0),
    income: books.income,
  }
}
export function orderQuote(z: SiliconState, spec: Blueprint, line: number, n: number,s?:GameState) {
  const f = foundries[line]
  const volume = f.speed * (line === 2 ? z.fabs*(1+(s?retained(s,7):0)) : 1)
  const unit = Math.round(
    rating(spec).base * f.rate * (1 - 0.08 * (z.node - spec.node)) * (z.team >= 3 ? 0.88 : 1),
  )
  return { unit, price: unit * n, days: f.days + Math.ceil(n / Math.max(1, volume)), volume }
}
const weekOf = (day: number) => Math.floor((day - 1) / 7)
export function bid(s: GameState, spec: Blueprint, rival: number) {
  const week = weekOf(s.day),
    z = s.silicon!,
    r = s.rivals[rival]
  const used = z.buyers.find((b) => b.week === week && b.name === r.name)?.units ?? 0
  const index = (week * 3 + rival * 5) % 11
  const limit = [10, 35, 100, 240][rival % 4] * (1 + ((week + rival) % 3))
  const appetite = 1.04 + index * 0.045
  const { base } = rating(spec)
  const unit = Math.round(base * appetite * (1 - 0.15 * (z.node - spec.node)))
  return {
    unit,
    remaining: Math.max(0, limit - used),
    elo: used || r.scores.elo >= 1460 ? 0 : Math.min(1460 - r.scores.elo, spec.node + 1),
  }
}
type Action =
  | { type: 'hire' | 'release' | 'research' }
  | { type: 'design'; spec: Blueprint }
  | { type: 'partner'; line: number }
  | { type: 'order'; design: number; line: number; count: number }
  | { type: 'sale'; design: number; rival: number; count: number }

export function siliconAction(s: GameState, a: Action): string | void {
  const limit = locked(s, 'silicon')
  if (limit) return limit
  const z = s.silicon ?? createSilicon()
  const pay = (cash: number) => {
    if (!positive(cash) || s.cash < cash) return false
    s.cash -= cash
    return true
  }
  const insufficient = 'Not enough company cash.'
  switch (a.type) {
    case 'hire': {
      const person = engineers[z.team]
      if (!person) return 'The chip team is fully staffed.'
      if (!pay(person.fee)) return insufficient
      z.team++
      news(s, person.name + ' joined the chip team as ' + person.title.toLowerCase() + '.', 'good')
      break
    }
    case 'release':
      if (!z.team) return 'No chip engineers employed.'
      if (z.project && z.team === 1) return 'Complete the lab project before releasing the architect.'
      z.team--
      break
    case 'research': {
      const next = nodes[z.node + 1]
      if (!next) return 'All architectures unlocked.'
      if (!z.team || z.team < z.node + 1) return 'Hire the next engineer first.'
      if (z.project) return 'The chip lab is busy.'
      if (!pay(next.cost)) return insufficient
      z.project = { spec: null, left: next.work, total: next.work }
      break
    }
    case 'design': {
      if (!z.team) return 'Hire a chip architect first.'
      if (z.project) return 'Complete the current project first.'
      if (!validSpec(a.spec, z.node)) return 'Check the chip name, architecture and settings.'
      if (z.designs.length >= maxDesigns) return 'The design library is full.'
      const spec = { ...a.spec, name: a.spec.name.trim() }
      if (z.designs.some((d) => d.name.toLowerCase() === spec.name.toLowerCase()))
        return 'Choose a different chip name.'
      const { work, fee } = rating(spec)
      if (!pay(fee)) return insufficient
      z.project = { spec, left: work, total: work }
      break
    }
    case 'partner': {
      const line = a.line
      if (!isInt(line, 0, 2)) return 'Choose an available foundry.'
      if (line === 2) {
        if (z.node < 2) return 'Research 3D stack before building a fab.'
        if (z.fabs >= 1000 || z.building) return 'No more construction slots available.'
      } else if (z.partners.includes(line)) return 'Already signed.'
      if (!pay(foundries[line].fee)) return insufficient
      if (line === 2) z.building = fabDays
      else z.partners.push(line)
      news(
        s,
        line === 2
          ? 'Construction began on your next chip fab.'
          : 'Signed a production agreement with ' + foundries[line].name + '.',
        'good',
      )
      break
    }
    case 'order': {
      const { design, line, count } = a
      if (!isInt(design, 0, z.designs.length - 1)) return 'Finish a design first.'
      if (!isInt(line, 0, 2) || !(line === 2 ? z.fabs : z.partners.includes(line)))
        return 'Open a production line first.'
      if (z.orders.some((o) => o.line === line)) return 'That production line is busy.'
      if (!isInt(count, 1, maxBatch)) return 'Enter a whole quantity between 1 and 100,000.'
      const spec = z.designs[design],
        quote = orderQuote(z, spec, line, count,s)
      if (!Number.isSafeInteger(spec.made + z.orders.reduce((n, o) => n + o.count, count)))
        return 'Order too large.'
      if (!pay(quote.price)) return insufficient
      z.orders.push({ line, design, count, total: quote.days, left: quote.days })
      break
    }
    case 'sale': {
      const { design, rival, count } = a
      if (!isInt(design, 0, z.designs.length - 1) || !isInt(rival, 0, s.rivals.length - 1))
        return 'Choose a product and customer.'
      const c = z.designs[design],
        r = s.rivals[rival],
        offer = bid(s, c, rival)
      if (!isInt(count, 1, Math.min(c.stock, offer.remaining)))
        return 'Check the buyer’s limit and available stock.'
      const value = count * offer.unit
      if (!Number.isSafeInteger(z.receipts + value)) return 'Sales ledger full.'
      const week = weekOf(s.day)
      z.buyers = z.buyers.filter((b) => b.week === week && s.rivals.some((r) => r.name === b.name))
      const b = z.buyers.find((b) => b.name === r.name)
      if (b) b.units += count
      else z.buyers.push({ name: r.name, week, units: count })
      c.stock -= count
      c.sold += count
      z.receipts += value
      s.cash += value
      r.scores.elo += offer.elo
      news(
        s,
        r.name +
          ' bought ' +
          count.toLocaleString('en-US') +
          ' racks of ' +
          c.name +
          ' for $' +
          value.toLocaleString('en-US') +
          '.',
        'good',
      )
      break
    }
    default:
      return 'Invalid chip operation.'
  }
  s.silicon = z
}

export function dailySilicon(s: GameState, _m: Stats): void {
  const z = s.silicon
  if (!z) return
  if (z.building && --z.building === 0) {
    z.fabs++
    news(
      s,
      'Your new fab is online. Company capacity reached ' +
        (z.fabs * foundries[2].speed).toLocaleString('en-US') +
        ' racks per day.',
      'good',
    )
  }
  const p = z.project
  if (p && (p.left -= z.team) <= 0) {
    if (p.spec) {
      z.designs.push({ ...p.spec, stock: 0, made: 0, sold: 0 })
      if (p.spec.color) division(s).chip = { ...p.spec }
      news(s, p.spec.name + ' passed validation. Place a manufacturing order in Silicon.', 'good')
    } else {
      z.node++
      news(s, nodes[z.node].name + ' research complete. Earlier generations now cost less to make.', 'good')
    }
    z.project = null
  }
  for (let i = z.orders.length - 1; i >= 0; i--) {
    const o = z.orders[i]
    if (--o.left > 0) continue
    const c = z.designs[o.design]
    c.stock += o.count
    c.made += o.count
    z.orders.splice(i, 1)
    news(
      s,
      'Delivered ' +
        o.count.toLocaleString('en-US') +
        ' racks of ' +
        c.name +
        '. Deploy in a data center or sell to a rival.',
      'good',
    )
  }
}
