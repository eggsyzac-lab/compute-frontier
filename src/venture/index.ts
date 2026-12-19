import type { GameState, Stats } from '../sim/types'
import { news } from '../sim/world'
import { unlocked } from '../progression'
import {
  type Venture,
  type AppKey,
  type Plant,
  type Service,
  appKeys,
  programs,
  service,
  active,
} from './platform'
export type { Venture } from './platform'

const whole = (x: number, min = 0, max = 1e10) => Number.isSafeInteger(x) && x >= min && x <= max
const named = (x: string) => typeof x === 'string' && x.length <= 26 && x.trim().length > 0
export function validVenture(s: GameState) {
  const v = s.venture
  if (v === undefined) return true
  if (
    !v ||
    !whole(v.retail, 0, 6) ||
    !whole(v.assembly, 0, 6) ||
    !Array.isArray(v.services) ||
    v.services.length > appKeys.length
  )
    return false
  const c = v.construction
  if (
    c !== undefined &&
    (!c || !['retail', 'assembly'].includes(c.kind) || v[c.kind] >= 6 || !whole(c.due, s.day + 1, s.day + 90))
  )
    return false
  const chip = v.chip
  if (
    chip !== undefined &&
    (!chip ||
      !Array.isArray(s.silicon?.designs) ||
      !s.silicon.designs.some(
        (d) =>
          d &&
          d.name === chip.name &&
          d.color === chip.color &&
          d.node === chip.node &&
          d.cores === chip.cores &&
          d.memory === chip.memory &&
          d.mode === chip.mode &&
          d.architecture === chip.architecture &&
          d.cooling === chip.cooling,
      ))
  )
    return false
  const catalog = new Set<AppKey>()
  for (const a of v.services) {
    if (
      !a ||
      !appKeys.includes(a.key) ||
      !named(a.name) ||
      catalog.has(a.key) ||
      typeof a.paused !== 'boolean' ||
      !whole(a.due, 1, s.day + 45) ||
      !whole(a.price, 1, programs[a.key][4] * 3) ||
      !whole(a.users, 0, 2_000_000_000) ||
      !whole(a.change, -2_000_000_000, 2_000_000_000) ||
      (a.due > s.day && (a.users || a.change || a.paused))
    )
      return false
    catalog.add(a.key)
  }
  return true
}
export const division = (s: GameState) =>
  s.venture ?? (s.venture = { services: [], assembly: 0, retail: 0 } as Venture)
export function gate(s: GameState, key?: AppKey) {
  if (!unlocked(s, 'devices')) return 'Reach one million core users first.'
  if (!s.liveId) return 'Release a public model first.'
  if (key === 'store' && !active(s, 'mobile') && !active(s, 'desktop'))
    return 'Launch your mobile or desktop OS first.'
}
export function startApp(s: GameState, key: AppKey, name: string, price: number) {
  if (!appKeys.includes(key) || service(s, key)) return 'Choose an available program.'
  const reason = gate(s, key)
  if (reason) return reason
  const [label, , cost, days, list] = programs[key]
  if (!named(name) || s.venture?.services.some((a) => a.name.toLowerCase() === name.trim().toLowerCase()))
    return 'Enter a unique name up to 26 characters.'
  if (!whole(price, 1, list * 3)) return 'Choose an available price.'
  if (s.cash < cost) return 'Insufficient funds.'
  s.cash -= cost
  division(s).services.push({
    key,
    name: name.trim(),
    due: s.day + days,
    price,
    users: 0,
    change: 0,
    paused: false,
  })
  news(s, label + ' development starts today. ' + name.trim() + ' launches in ' + days + ' days.')
}
export function adjustApp(s: GameState, key: AppKey, price: number, paused: boolean) {
  const a = service(s, key)
  if (!a || a.due > s.day || !whole(price, 1, programs[key][4] * 3) || typeof paused !== 'boolean')
    return 'Check your subscription settings.'
  if (price > a.price) {
    // Higher rates lose price-sensitive accounts before the first bill at the new rate.
    const lost = Math.ceil(a.users * (1 - a.price / price))
    a.users -= lost
    a.change = -lost
  }
  a.price = price
  a.paused = paused
}
export function expansion(s: GameState, k: Plant) {
  const level = s.venture?.[k] ?? 0
  return {
    cost: (k === 'assembly' ? 18e6 : 9e6) * 2 ** level,
    days: (k === 'assembly' ? 16 : 10) + level * 3,
    level,
  }
}
export function invest(s: GameState, k: Plant, agreed: number) {
  if (k !== 'retail' && k !== 'assembly') return 'Invalid facility.'
  const reason = gate(s)
  if (reason) return reason
  const { cost, days, level } = expansion(s, k)
  if (level >= 6 || s.venture?.construction) return 'No free construction slot.'
  if (s.cash < cost || cost !== agreed) return 'Check the quote and available funds.'
  s.cash -= cost
  division(s).construction = { kind: k, due: s.day + days }
  news(
    s,
    (k === 'retail' ? 'Retail expansion' : 'Assembly expansion') + ' started. Opening in ' + days + ' days.',
  )
}
export function audience(s: GameState, m: Stats, a: Service) {
  const [, , , , list, reach] = programs[a.key]
  const installed = (key: AppKey) => (active(s, key) ? service(s, key)!.users : 0)
  let users = a.key === 'store' ? installed('mobile') + installed('desktop') : m.users
  for (const line of s.devices?.lines ?? []) {
    const os = line.kind === 'laptop' || line.kind === 'desktop' ? 'desktop' : 'mobile'
    if (a.key === 'mobile' || a.key === 'desktop') {
      if (os === a.key && line.parts?.ownOS) users += line.active * 6
    } else if (a.key !== 'store')
      users += line.active * (a.key === 'streaming' && ['speaker', 'tv', 'earbuds'].includes(line.kind) ? 5 : 1)
  }
  if (a.key === 'search') users += installed('browser') * 2
  if (a.key === 'suite') users += installed('mail') + installed('drive')
  if (a.key === 'wallet') users += installed('store')
  const retention = Math.min(1.25, Math.max(0, 2 - a.price / list))
  const value = (0.54 + Math.min(1, m.live.scores.elo / 1700) * 0.46) * (0.75 + s.social.reputation * 0.005)
  return Math.min(
    2e9,
    Math.floor(users * retention * reach * value * Math.max(0, Math.min(1, m.uptime / 100)) ** 2),
  )
}
export function dailyVenture(s: GameState, m: Stats) {
  const v = s.venture
  if (!v) return
  if (v.construction && v.construction.due <= s.day) {
    const k = v.construction.kind
    v[k]++
    delete v.construction
    news(
      s,
      (k === 'retail' ? 'A new group of stores opened.' : 'An assembly wing is now online.') +
        ' Capacity tier ' +
        v[k] +
        '.',
      'good',
    )
  }
  for (const a of v.services) {
    if (a.due > s.day) continue
    if (a.due === s.day) news(s, a.name + ' launches today at $' + a.price + ' per month.', 'good')
    const desired = a.paused ? 0 : audience(s, m, a)
    const gap = desired - a.users
    a.change = gap > 0 ? Math.ceil(gap * 0.033) : Math.floor(gap * (a.paused ? 0.18 : 0.11))
    a.users += a.change
  }
}
