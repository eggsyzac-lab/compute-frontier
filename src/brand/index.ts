import type { GameState, Stats, Tier } from '../sim/types'
import { news } from '../sim/world'
import { planPrices } from '../sim/metrics'

export const options = {
  font: ['Space', 'Inter', 'serif', 'mono'],
  mark: ['Monogram', 'Orbit', 'Summit', 'Grid', 'Bolt', 'Bloom'],
  voice: ['Friendly', 'Direct', 'Expert'],
  packaging: ['Matte', 'Kraft', 'Foil'],
  uniform: ['Jacket', 'Polo', 'Suit'],
  layout: ['Showcase', 'Journal', 'Console'],
  journey: ['Plans first', 'Try chat', 'Read story'],
  format: ['Bubbles', 'Transcript'],
  theme: ['Day', 'Night'],
  focus: ['free', 'pro', 'ultra'],
} as const
export const desks = [
  'Headquarters',
  'Infrastructure',
  'AI laboratory',
  'Business',
  'Marketing',
  'Finance',
  'Research',
  'Global',
  'Academy',
]
export const tiers = ['free', 'pro', 'ultra'] as const
export const limits = {
  symbol: 6,
  slogan: 76,
  logo: 25000,
  assistant: 24,
  greeting: 98,
  headline: 68,
  pitch: 144,
  button: 24,
}
type Day = { day: number; visits: number; joins: number; focus: Tier }
export type Design = { -readonly [K in keyof typeof options]: (typeof options)[K][number] } & {
  [K in keyof typeof limits]: string
} & {
  primary: string
  secondary: string
  accent: string
  departments: string[]
  plans: string[]
  online: boolean
}
export type Brand = Design & {
  recognition: number
  revision: number
  visitors: number
  subscribers: number
  history: Day[]
}
export type Draft = Design & { name: string }
export const typeface = (font: Design['font']) =>
  ({ Space: 'Space,sans-serif', Inter: 'Inter,sans-serif', serif: 'Georgia,serif', mono: 'monospace' })[font]
export const shortCode = (name: string) =>
  name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'LAB'

export function newBrand(s: GameState): Brand {
  return {
    symbol: shortCode(s.founder.name),
    primary: s.founder.color,
    secondary: '#152d37',
    accent: '#ffb970',
    slogan: s.founder.mission.slice(0, 76).trim() || 'Technology for everyone',
    logo: '',
    font: 'Space',
    mark: 'Orbit',
    assistant: 'Astra',
    voice: 'Friendly',
    greeting: 'What would you like to explore today?',
    format: 'Bubbles',
    theme: 'Day',
    layout: 'Showcase',
    journey: 'Try chat',
    focus: tiers.find((t) => s.tiers[t]) ?? 'free',
    headline: 'What will you build next?',
    pitch: 'Meet our AI for writing, coding and exploring new ideas.',
    button: 'Try the assistant',
    online: false,
    departments: [...desks],
    plans: ['Free', 'Pro', 'Ultra'],
    uniform: 'Jacket',
    packaging: 'Matte',
    recognition: 100,
    revision: 0,
    visitors: 0,
    subscribers: 0,
    history: [],
  }
}
export function draftFor(s: GameState): Draft {
  const { recognition, revision, visitors, subscribers, history, ...design } = s.brand ?? newBrand(s)
  return { ...design, name: s.founder.name, plans: design.plans.slice(), departments: design.departments.slice() }
}

const plain = (x: unknown, n: number) =>
  typeof x === 'string' && !!x.trim() && x.length <= n && !/[\u0000-\u001f\u007f]/.test(x)
const list = (a: unknown, len: number, n: number) =>
  Array.isArray(a) &&
  a.length === len &&
  a.every((v) => plain(v, n)) &&
  new Set(a.map((v) => v.trim().toLowerCase())).size === len
const natural = (x: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max
// The only accepted image is the square, 64×64 PNG re-encoded by our own canvas.
// Reject URL references, SVG/XML and files declaring large bitmap dimensions.
export function validLogo(data: string): boolean {
  if (data === '') return true
  if (
    typeof data !== 'string' ||
    data.length > limits.logo ||
    data.length < 105 ||
    !/^data:image\/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABA[A-Za-z0-9+/]+=*$/.test(data)
  )
    return false
  try {
    const bytes = atob(data.slice(22))
    return bytes.slice(-8, -4) === 'IEND' && bytes.includes('IDAT') && bytes[24] === '\x08'
  } catch {
    return false
  }
}
export function designError(d: Design): string | undefined {
  if (!d || typeof d !== 'object') return 'Missing brand design.'
  if (!list(d.departments, desks.length, 22)) return 'Give each department its own name.'
  if (!list(d.plans, tiers.length, 16)) return 'Choose three different plan names.'
  if (typeof d.online !== 'boolean' || !validLogo(d.logo)) return 'Import a PNG, JPEG or WebP logo again.'
  if (![d.primary, d.secondary, d.accent].every((v) => typeof v === 'string' && /^#[\da-f]{6}$/i.test(v)))
    return 'Use six-digit hex colors.'
  if (typeof d.symbol !== 'string' || !/^[A-Z0-9]{1,6}$/.test(d.symbol))
    return 'Use 1–6 letters or digits as your symbol.'
  for (const k of Object.keys(options) as (keyof typeof options)[])
    if (!(options[k] as readonly unknown[]).includes(d[k])) return 'Choose a valid ' + k + '.'
  for (const k of Object.keys(limits) as (keyof typeof limits)[])
    if (k !== 'logo' && !plain(d[k], limits[k])) return 'Check the ' + k + ' field.'
}
export function validBrand(s: GameState) {
  const b = s.brand
  return (
    b === undefined ||
    (!designError(b) &&
      natural(b.revision) &&
      natural(b.recognition, 100) &&
      natural(b.visitors) &&
      natural(b.subscribers, b.visitors) &&
      Array.isArray(b.history) &&
      b.history.length <= 14 &&
      b.history.every(
        (r, i) =>
          !!r &&
          natural(r.day, s.day) &&
          r.day > (b.history[i - 1]?.day ?? 0) &&
          natural(r.visits, b.visitors) &&
          natural(r.joins, Math.min(r.visits, b.subscribers)) &&
          tiers.includes(r.focus),
      ))
  )
}
export function quoteBrand(s: GameState, d: Draft) {
  const b = s.brand
  const rename = d.name.trim() !== s.founder.name
  const visual =
    !!b && (d.symbol !== b.symbol || d.logo !== b.logo || (!d.logo && d.mark !== b.mark) || d.primary !== b.primary)
  const users = s.users.free + s.users.pro + s.users.ultra
  const major = users > 0 && (rename || visual)
  const cost = major ? Math.ceil(Math.min(8e6, Math.sqrt(users) * (rename ? 125 : 60))) : 0
  const recognition = Math.max(0, (b?.recognition ?? 100) - (major ? (rename ? 30 : 15) : 0))
  return { cost, recognition, major, rename }
}
export function applyBrand(s: GameState, d: Draft, fee: number) {
  if (!d || !plain(d.name, 32)) return 'Enter your company name.'
  const error = designError(d)
  if (error) return error
  const q = quoteBrand(s, d)
  if (q.cost !== fee) return 'The quote changed. Review the design again.'
  if (q.cost > s.cash && q.cost > 0) return 'Insufficient cash for this rebrand.'
  const { name, ...next } = d
  const b = s.brand ?? newBrand(s)
  if (!natural(b.revision + 1)) return 'Revision limit reached.'
  const old = s.founder.name
  s.cash -= q.cost
  s.founder = { ...s.founder, name: name.trim(), color: d.primary }
  s.brand = {
    ...b,
    ...next,
    plans: d.plans.slice(),
    departments: d.departments.slice(),
    recognition: q.recognition,
    revision: b.revision + 1,
    history: b.history,
    visitors: b.visitors,
    subscribers: b.subscribers,
  }
  news(
    s,
    q.rename
      ? old + ' is now ' + s.founder.name + '.'
      : s.founder.name + ' published brand revision ' + s.brand.revision + '.',
    'good',
  )
}

export function forecast(s: GameState, m: Stats, b: Design, recognition: number) {
  const active = b.online && !!s.liveId && s.tiers[b.focus]
  const base = Math.round(75 + Math.sqrt(m.users) * 7 + Math.min(m.users, 8e9) * 0.001)
  const price = b.focus === 'free' ? 0 : planPrices(s)[b.focus]
  const visits = b.online
    ? Math.floor(
        ((base * (0.5 + s.social.reputation / 100) * recognition) / 100) * (b.journey === 'Read story' ? 1.3 : 1),
      )
    : 0
  const fit =
    (b.voice === 'Expert' && ['Coding', 'Science', 'Reasoning'].includes(m.live.specialty ?? 'Language')) ||
    (b.voice === 'Friendly' && b.focus === 'free') ||
    (b.voice === 'Direct' && b.focus === 'pro')
  const journey =
    b.journey === 'Plans first' ? (price ? 1.22 : 0.85) : b.journey === 'Try chat' ? (price ? 1 : 1.18) : 0.7
  const scale = b.focus === 'free' ? 0.08 : b.focus === 'pro' ? 0.016 : 0.003
  const rate =
    (scale *
      journey *
      (fit ? 1.12 : 1) *
      Math.min(1, (m.live.scores.mmlu + 30) / 100) *
      Math.min(1, Math.max(0, m.uptime / 100)) ** 3) /
    Math.max(1, price / (b.focus === 'ultra' ? 200 : 20))
  const room = Math.max(0, 8e9 - s.users.free - s.users.pro - s.users.ultra)
  const joins = active ? Math.min(room, Math.floor(visits * rate)) : 0
  return { visits, joins, fit, price }
}
export function dailyBrand(s: GameState, m: Stats) {
  const b = s.brand
  if (!b || b.history.at(-1)?.day === s.day) return
  const { visits, joins } = forecast(s, m, b, b.recognition)
  b.recognition = Math.min(100, b.recognition + 3)
  if (!b.online && !b.history.length && b.recognition === 100) return
  b.visitors = Math.min(Number.MAX_SAFE_INTEGER, b.visitors + visits)
  b.subscribers = Math.min(Number.MAX_SAFE_INTEGER, b.subscribers + joins)
  s.users[b.focus] += joins
  b.history.push({ day: s.day, visits, joins, focus: b.focus })
  if (b.history.length > 14) b.history.shift()
}
