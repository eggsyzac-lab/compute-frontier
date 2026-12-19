import { validParts, changed, engineering, osFor } from './parts'
import { active } from '../venture/platform'
import type { GameState, Stats } from '../sim/types'
import { news } from '../sim/world'
import { valuation } from '../business'
import { unlocked } from '../progression'
import { lineFor, kinds, specs, cloudLoad, type Kind, type Draft, type DevicesState } from './load'
export type { DevicesState } from './load'

export const maxOrder = 1000000
const cap = 500000000000
const whole = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max
const textOk = (v: string) => typeof v === 'string' && v.trim().length > 0 && v.trim() === v && v.length <= 28
const validPrice = (k: Kind, price: number) => whole(price, Math.floor(specs[k].cost * 0.5), specs[k].price * 3)
function supports(s: GameState, d: Draft) {
  const m = s.models.find((x) => x.id === d.model)
  return !!m && (!d.local || (s.research.includes('int4') && (m.size === '7B' || m.size === '70B')))
}
export function validDevices(value: unknown, s: GameState): boolean {
  if (value === undefined) return true
  const a = value as DevicesState
  if (!a || !Array.isArray(a.lines) || a.lines.length < 1 || a.lines.length > kinds.length) return false
  const made = new Set<Kind>(),
    names = new Set<string>()
  return a.lines.every((d) => {
    if (
      !d ||
      !kinds.includes(d.kind) ||
      made.has(d.kind) ||
      !textOk(d.name) ||
      names.has(d.name.toLowerCase()) ||
      typeof d.local !== 'boolean' ||
      typeof d.paused !== 'boolean' ||
      !supports(s, d) ||
      (d.parts !== undefined && !validParts(s, d.parts)) ||
      !validPrice(d.kind, d.price) ||
      !whole(d.firstDay, 1, s.day) ||
      !whole(d.sold, 0, cap) ||
      !whole(d.stock, 0, 3 * maxOrder) ||
      !whole(d.today, 0, Math.min(d.sold, 3 * maxOrder)) ||
      !whole(d.cost, 1) ||
      !whole(d.receipts) ||
      !whole(d.active, 0, d.sold) ||
      !Array.isArray(d.activations) ||
      d.activations.length > 360 ||
      d.activations.length > s.day - d.firstDay ||
      !d.activations.every((n: number) => whole(n, 0, 3 * maxOrder)) ||
      d.activations.reduce((x: number, y: number) => x + y, 0) !== d.active ||
      (d.activations.at(-1) ?? 0) !== d.today
    )
      return false
    const o = d.order
    if (o !== null && (!o || !whole(o.units, 1, maxOrder) || !whole(o.due, s.day + 1, s.day + 180))) return false
    if (d.stock + (o?.units ?? 0) > 3 * maxOrder || d.sold + d.stock + (o?.units ?? 0) > cap) return false
    names.add(d.name.toLowerCase())
    made.add(d.kind)
    return true
  })
}
export function quote(s: GameState, d: Draft, units: number) {
  const spec = specs[d.kind],
    old = lineFor(s, d.kind)
  const material = (s.economy?.foundry ?? 1) * (s.effects.shortage ? 1.22 : 1)
  const volume = units >= 100000 ? 0.88 : units >= 10000 ? 0.94 : 1
  const assembly = s.venture?.assembly ?? 0
  const details = engineering(s, d.kind, d.parts)
  const retool = !!old && changed(old.parts, d.parts)
  const unit = Math.ceil(
    spec.cost *
      details.cost *
      (1 - assembly * 0.03) *
      material *
      volume *
      (d.local ? 1.26 : 1) *
      (s.silicon?.fabs ? 0.91 : 1),
  )
  const setup = old ? (retool ? Math.ceil(spec.setup * 0.3) : 0) : spec.setup
  const cost = setup + unit * units
  const days =
    (old && !retool ? 1 : spec.days + details.extra) +
    Math.ceil(units / (spec.throughput * (1 + assembly * 0.2))) +
    (s.effects.shortage ? 4 : 0)
  const gain = Math.floor(d.price * 0.9) - unit
  return { unit, setup, cost, days, gain, margin: gain * units - setup, demand: cloudLoad(s, d, units) }
}
export function availability(s: GameState, d: Draft, units: number) {
  if (!kinds.includes(d.kind)) return 'Choose an available product.'
  if (d.parts !== undefined && !validParts(s, d.parts)) return 'Choose valid parts and a completed processor.'
  if (d.parts?.ownOS && !active(s, osFor(d.kind)))
    return 'Launch or resume your operating system in Software first.'
  const old = lineFor(s, d.kind),
    q = quote(s, d, units)
  if (!old && !unlocked(s, 'devices')) return 'Reach one million core users to open a line.'
  if (!s.liveId) return 'Launch a public AI model first.'
  if (!textOk(d.name)) return 'Give this product a name up to 28 characters.'
  if (s.devices?.lines.some((l) => l.kind !== d.kind && l.name.toLowerCase() === d.name.toLowerCase()))
    return 'Choose a different product name.'
  if (typeof d.local !== 'boolean' || !supports(s, d))
    return d.local ? 'On-device AI needs INT4 and a 7B or 70B model.' : 'Choose a trained model.'
  if (old && (d.name !== old.name || d.model !== old.model || d.local !== old.local || d.price !== old.price))
    return 'Save price or model changes first.'
  if (old && changed(old.parts, d.parts) && (old.stock || old.order || !d.parts))
    return 'Sell through inventory before changing hardware.'
  if (old?.order) return 'Production is already running.'
  if (!validPrice(d.kind, d.price)) return priceHint(d.kind)
  if (!whole(units, 1, maxOrder)) return 'Enter 1 to 1,000,000 whole units.'
  if ((old?.stock ?? 0) + units > 3 * maxOrder) return 'Make room for this batch by selling existing stock.'
  if ((old?.sold ?? 0) + (old?.stock ?? 0) + units > cap) return 'This line has reached its production limit.'
  if (s.cash < q.cost) return 'Insufficient company cash for this order.'
}
export const priceHint = (k: Kind) =>
  'Set a whole price of $' + Math.floor(specs[k].cost * 0.5) + ' to $' + specs[k].price * 3 + '.'
export function build(s: GameState, d: Draft, units: number, agreedCost: number) {
  const why = availability(s, d, units)
  if (why) return why
  const q = quote(s, d, units)
  if (q.cost !== agreedCost) return 'The supplier quote has changed. Review the new cost.'
  const records = (s.devices ??= { lines: [] } as DevicesState)
  let line = lineFor(s, d.kind)
  if (!line) {
    line = {
      kind: d.kind,
      name: d.name,
      model: d.model,
      local: d.local,
      price: d.price,
      firstDay: s.day,
      cost: 0,
      receipts: 0,
      paused: false,
      stock: 0,
      sold: 0,
      today: 0,
      active: 0,
      activations: [],
      order: null,
    }
    records.lines.push(line)
  }
  if (d.parts) line.parts = { ...d.parts }
  line.cost += q.cost
  s.cash -= q.cost
  line.order = { units, due: s.day + q.days }
  news(s, d.name + ' · ' + units.toLocaleString('en-US') + ' devices ordered. Delivery in ' + q.days + ' days.')
}
export function settingsError(s: GameState, d: Draft) {
  const line = lineFor(s, d.kind)
  if (!line || line.local !== d.local || line.name !== d.name) return 'Open the line to edit it.'
  if (!validPrice(d.kind, d.price)) return priceHint(d.kind)
  if (!supports(s, d))
    return d.local ? 'On-device AI needs INT4 and a 7B or 70B model.' : 'Choose a trained model.'
}
export function configure(s: GameState, d: Draft) {
  const reason = settingsError(s, d)
  if (reason) return reason
  const line = lineFor(s, d.kind)!
  line.price = d.price
  line.model = d.model
}
export function toggle(s: GameState, kind: Kind) {
  const line = lineFor(s, kind)
  if (line) line.paused = !line.paused
}
// A forecast is an estimate of willing buyers. Receipts are capped by available
// stock, and repeated purchases have diminishing returns as the market fills.
export function buyers(s: GameState, m: Stats, d: Draft) {
  const spec = specs[d.kind],
    model = s.models.find((x) => x.id === d.model)
  if (!model || !s.liveId || !validPrice(d.kind, d.price)) return 0
  const fit = spec.match.includes(model.specialty ?? 'Language') ? 1.22 : 0.85
  const rival = Math.max(1000, ...s.rivals.map((r) => r.scores.elo))
  const rating = Math.min(1.45, Math.max(0.35, 1 + (model.scores.elo - rival) / 1100))
  const pool = Math.min(1e6, 140 + Math.sqrt(m.users) * 1.65)
  const reliability = d.local ? 1.08 : (Math.max(0, m.uptime) / 100) ** 2
  const saturation = 1 / (1 + (lineFor(s, d.kind)?.active ?? 0) / (pool * 100))
  const appeal = engineering(s, d.kind, d.parts).appeal
  const price = Math.max(0, 2.75 - (1.75 * d.price) / (spec.price * appeal))
  const event = s.network?.event
  const boost = event?.target === 'device-' + d.kind && event.until >= s.day ? event.preorders : 0
  const sentiment = 0.6 + s.social.reputation / 125
  return Math.floor(
    boost +
      pool *
        (1 + (s.venture?.retail ?? 0) * 0.08) *
        spec.reach *
        price *
        fit *
        rating *
        reliability *
        sentiment *
        saturation *
        (1 + (s.economy?.demand ?? 0)),
  )
}
export function dailyDevices(s: GameState, m: Stats) {
  if (!s.devices) return
  for (const l of s.devices.lines) {
    if (l.order && l.order.due <= s.day) {
      l.stock += l.order.units
      news(s, l.name + ' · ' + l.order.units.toLocaleString('en-US') + ' units delivered.', 'good')
      l.order = null
    }
    const n = l.paused || !l.stock ? 0 : Math.min(l.stock, buyers(s, m, l))
    l.today = n
    l.activations.push(n)
    l.active += n
    if (l.activations.length > 360) l.active -= l.activations.shift()!
    if (!n) continue
    l.sold += n
    l.stock -= n
    const income = n * Math.floor(l.price * 0.9)
    l.receipts += income
    s.cash += income
    if (l.stock === 0) news(s, l.name + ' sold out. Order another batch in Devices.', 'good')
  }
}
export const goal = 100_000_000_000_000
export function ranking(s: GameState, m: Stats) {
  const player = { name: s.founder.name, value: valuation(s), self: true, users: m.users }
  const field = s.rivals.map((r) => {
    const lab = s.economy?.labs.find((l) => l.name === r.name)
    return { name: r.name, value: r.valuation ?? lab?.history.at(-1) ?? 0, self: false, users: lab?.subscribers }
  })
  return [player, ...field].sort((a, b) => b.value - a.value)
}
