import {locked} from '../progression'
import { parameters, workloads } from '../sim/data'
import { news } from '../sim/world'
import type { GameState, Model, Specialization, Stats } from '../sim/types'

// A product's own paid seats are separate from the lab's Free, Pro and Ultra accounts.
function service(
  label: string,
  suffix: string,
  best: Specialization,
  setup: number,
  price: number,
  demand: number,
  days: number,
  dailyMarket: number,
  brief: string,
) {
  return { label, suffix, best, setup, price, demand, days, market: dailyMarket, brief }
}
export const services = {
  assistant: service(
    'AI assistant',
    'Chat',
    'Language',
    18000,
    12,
    0.12,
    4,
    300,
    'A personal companion for writing and everyday questions.',
  ),
  business: service(
    'Business plan',
    'Teams',
    'Reasoning',
    68000,
    48,
    0.35,
    7,
    92,
    'Workspaces for companies. Bill by paid employee seat.',
  ),
  code: service(
    'Coding assistant',
    'Code',
    'Coding',
    120000,
    32,
    0.45,
    8,
    110,
    'Suggest patches and review changes inside code editors.',
  ),
  search: service(
    'Search engine',
    'Search',
    'Reasoning',
    260000,
    9,
    0.15,
    11,
    450,
    'Answer questions using a live search index.',
  ),
  video: service(
    'Video studio',
    'Cinema',
    'Video',
    720000,
    65,
    1.65,
    14,
    48,
    'Create clips from prompts and storyboards. High GPU use.',
  ),
  music: service(
    'Music studio',
    'Music',
    'Audio',
    165000,
    18,
    0.36,
    9,
    93,
    'Turn humming into loops and full arrangements.',
  ),
  image: service(
    'Image studio',
    'Canvas',
    'Image',
    96000,
    19,
    0.29,
    6,
    190,
    'Give artists a visual workspace for ads and illustrations.',
  ),
  agents: service(
    'Automation agents',
    'Agents',
    'Agents',
    480000,
    94,
    1.4,
    13,
    35,
    'Automate multi-step workflows for operations teams.',
  ),
  voice: service(
    'Live voice',
    'Voice',
    'Audio',
    150000,
    24,
    0.32,
    8,
    122,
    'Provide real-time conversation and translation.',
  ),
  science: service(
    'Science tools',
    'Research',
    'Reasoning',
    1450000,
    320,
    1.9,
    18,
    12,
    'Sell research seats to university labs.',
  ),
  medical: service(
    'Medical simulation',
    'Sim',
    'Multimodal',
    3000000,
    480,
    2.2,
    24,
    6,
    'Simulated training cases for teaching hospitals.',
  ),
  api: service(
    'Developer API',
    'API',
    'Coding',
    300000,
    89,
    1.2,
    12,
    49,
    'Meter developer use through a monthly API plan.',
  ),
  cloud: service(
    'Cloud platform',
    'Cloud',
    'Multimodal',
    2400000,
    850,
    9.5,
    18,
    8,
    'Host managed model endpoints for software teams.',
  ),
  os: service(
    'AI operating system',
    'OS',
    'Multimodal',
    18500000,
    14,
    0.11,
    38,
    630,
    'License a model-native operating system by active device.',
  ),
  robotics: service(
    'Robotics division',
    'Robotics',
    'Agents',
    35000000,
    179,
    1.45,
    32,
    9,
    'Build home robots. Each shipment starts a support plan.',
  ),
}
export type ProductKind = keyof typeof services
export const productKinds = Object.keys(services) as ProductKind[]
export const colors = ['#53ebca', '#7bcaff', '#bcabff', '#ff95c7', '#ffc378', '#c3ed84']
export const teamSizes = [1, 3, 10, 25, 100, 500, 2000, 10000]
export const devPay = 5800
export const robotCost = 1900
export const robotPrice = 3300

export type ProductDraft = {
  kind: ProductKind
  name: string
  model: number
  color: number
  price: number
  team: number
}
export interface AppProduct extends ProductDraft {
  id: number
  progress: number
  started: number
  paused: boolean
  users: number
  delta: number
  pendingChurn?: number
  rating: number
  history: number[]
  inventory: number
  sold: number
}
export type Route = { model: number; percent: number }
export interface ProductState {
  nextId: number
  apps: AppProduct[]
  routing: Route
}
const state = (s: GameState): ProductState =>
  (s.products ??= { nextId: 1, apps: [], routing: { model: 0, percent: 0 } })
const whole = (n: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max
const limit = (n: number, max = 1) => Math.max(0, Math.min(n, max))
const named = (n: string) => typeof n === 'string' && !!n.trim() && n.length <= 32
const getModel = (s: GameState, id: number) => s.models.find((m) => m.id === id)
const coreUsers = (s: GameState) => s.users.free + s.users.pro + s.users.ultra
export const maxPrice = (kind: ProductKind) => services[kind].price * 5
export const minPrice = (kind: ProductKind) => Math.ceil(services[kind].price * 0.25)
export const buildDays = (p: ProductDraft, progress = 0) => Math.ceil((100 - progress) / speed(p))
const speed = (p: ProductDraft) => (100 * (1 + Math.log2(p.team) * 0.36)) / services[p.kind].days
const pricesValid = (p: ProductDraft) => whole(p.price, minPrice(p.kind), maxPrice(p.kind))

export function validProducts(raw: unknown, s: GameState): boolean {
  const p = raw as ProductState
  if (!p || !whole(p.nextId, 1) || !Array.isArray(p.apps) || !p.routing || !whole(p.routing.percent, 0, 100))
    return false
  const mids = new Set(s.models.map((m) => m.id))
  if (p.routing.percent === 0 ? p.routing.model !== 0 : !mids.has(p.routing.model)) return false
  const ids = new Set<number>(),
    names = new Set<string>()
  for (const a of p.apps) {
    if (
      !a ||
      !whole(a.id, 1, p.nextId - 1) ||
      ids.has(a.id) ||
      !named(a.name) ||
      names.has(a.name.trim().toLowerCase()) ||
      !productKinds.includes(a.kind) ||
      !pricesValid(a) ||
      !mids.has(a.model) ||
      !teamSizes.includes(a.team) ||
      !whole(a.color, 0, colors.length - 1) ||
      !whole(a.started, 1, s.day) ||
      typeof a.paused !== 'boolean' ||
      !Number.isFinite(a.progress) ||
      a.progress < 0 ||
      a.progress > 100 ||
      !whole(a.users, 0, 2e9) ||
      !Number.isFinite(a.rating) ||
      a.rating < 1 ||
      a.rating > 5 ||
      !whole(a.delta, -2e9, 2e9) ||
      (a.pendingChurn !== undefined &&
        (!Number.isFinite(a.pendingChurn) || a.pendingChurn < 0 || a.pendingChurn >= 1)) ||
      !whole(a.inventory, 0, 1e8) ||
      !whole(a.sold) ||
      (a.kind !== 'robotics' && (a.inventory || a.sold)) ||
      (a.progress < 100 && (a.users || a.paused)) ||
      (a.kind === 'robotics' && a.users > a.sold) ||
      !Array.isArray(a.history) ||
      a.history.length > 14 ||
      !a.history.every((n) => whole(n, 0, 2e9))
    )
      return false
    ids.add(a.id)
    names.add(a.name.trim().toLowerCase())
  }
  return true
}

// All app traffic uses the same inference pool. Convert its demand to the
// flagship's token units so switching the flagship cannot erase app load.
export function workload(m: Model) {
  return (
    (parameters[m.size] / 7) ** 0.48 *
    (m.architecture === 'MoE' ? 0.64 : 1) *
    workloads[m.specialty ?? 'Language'].demand
  )
}
export function routingPreview(s: GameState, route = s.products?.routing) {
  const live = getModel(s, s.liveId)
  const light = route && getModel(s, route.model)
  if (!live || !light || !route?.percent || workload(light) >= workload(live)) {
    return { savings: 0, switched: 0, churn: 0 }
  }
  const switched = Math.floor((s.users.free * route.percent) / 100)
  const qualityGap = limit((live.scores.elo - light.scores.elo) / 500)
  const savings = Math.floor(0.041 * switched * (1 - workload(light) / workload(live)))
  return { savings, switched, churn: Math.floor(switched * qualityGap * 0.001) }
}
export function setRoute(s: GameState, route: Route) {
  if (!whole(route.percent, 0, 100)) return 'Choose a share between 0% and 100%.'
  if (route.percent) {
    const m = getModel(s, route.model),
      live = getModel(s, s.liveId)
    if (!live || !m || workload(m) >= workload(live)) return 'Choose a smaller model than your live model.'
  }
  state(s).routing = { model: route.percent ? route.model : 0, percent: route.percent }
}

export function contribution(s: GameState, a: AppProduct, live = getModel(s, s.liveId)) {
  const model = getModel(s, a.model)
  const paying = live && model && !a.paused && a.progress >= 100 ? a.users : 0
  return {
    users: paying,
    income: paying * a.price,
    expenses: a.team * devPay,
    demand:
      live && model ? Math.ceil((paying * services[a.kind].demand * workload(model)) / workload(live)) : 0,
  }
}
export function productEffects(s: GameState) {
  const total = { users: 0, demand: 0, income: 0, expenses: 0, freeSavings: 0 }
  if (!s.products) return total
  total.freeSavings = routingPreview(s).savings
  const live = getModel(s, s.liveId)
  for (const a of s.products.apps) {
    const p = contribution(s, a, live)
    total.users += p.users
    total.demand += p.demand
    total.income += p.income
    total.expenses += p.expenses
  }
  return total
}
export function productError(s: GameState, draft: ProductDraft, existing?: number): string {
  if(draft.kind==='robotics'&&locked(s,'robotics'))return locked(s,'robotics')!
  if (!s.liveId) return 'Launch your first model in Models before developing an app.'
  if (!productKinds.includes(draft.kind)) return 'Select a product category.'
  if (!named(draft.name)) return 'Choose a product name, up to 32 characters.'
  if (
    s.products?.apps.some(
      (a) => a.id !== existing && a.name.toLowerCase() === draft.name.trim().toLowerCase(),
    )
  )
    return 'That product name is already taken.'
  if (!getModel(s, draft.model)) return 'Choose a trained model.'
  if (!teamSizes.includes(draft.team) || !whole(draft.color, 0, colors.length - 1))
    return 'Choose a team and a brand color.'
  if (!pricesValid(draft))
    return 'Set a whole monthly price from $' + minPrice(draft.kind) + ' to $' + maxPrice(draft.kind) + '.'
  if (!existing && s.cash < services[draft.kind].setup) return 'Insufficient cash for development.'
  return ''
}
export function configure(s: GameState, draft: ProductDraft, id?: number) {
  const error = productError(s, draft, id)
  if (error) return error
  const { kind, name, model, price, team, color } = draft
  const settings = { kind, name: name.trim(), model, price, team, color }
  if (id !== undefined) {
    const current = s.products?.apps.find((a) => a.id === id)
    if (!current || current.kind !== kind) return 'Select an existing product.'
    Object.assign(current, settings)
    return
  }
  const p = state(s)
  s.cash -= services[kind].setup
  p.apps.push({
    ...settings,
    id: p.nextId++,
    progress: 0,
    started: s.day,
    paused: false,
    users: 0,
    delta: 0,
    rating: 3.5,
    history: [],
    inventory: 0,
    sold: 0,
  })
  news(s, settings.name + ' enters development with a team of ' + team.toLocaleString('en-US') + '.')
}
export function retireProduct(s: GameState, id: number) {
  const a = s.products?.apps.find((a) => a.id === id)
  if (!a || !s.products) return 'Product unavailable.'
  s.products.apps = s.products.apps.filter((app) => app.id !== id)
  news(s, a.name + (a.progress < 100 ? ' development canceled.' : ' service closed.'))
}
export function pauseProduct(s: GameState, id: number) {
  const a = s.products?.apps.find((a) => a.id === id)
  if (!a || a.progress < 100) return 'Wait for launch first.'
  a.paused = !a.paused
  a.delta = 0
}
export function fabricate(s: GameState, id: number, units: number) {
  const a = s.products?.apps.find((a) => a.id === id && a.kind === 'robotics')
  if (!a) return 'Select a robotics division.'
  if (!whole(units, 1, 1000000) || a.inventory + units > 1e8) return 'Check the size of the order.'
  if (s.cash < units * robotCost) return 'Insufficient cash to produce these robots.'
  a.inventory += units
  s.cash -= units * robotCost
}
export function competitor(s: GameState, kind: ProductKind) {
  const rival = s.rivals[productKinds.indexOf(kind) % s.rivals.length]
  const price = Math.round(services[kind].price * ((rival.price ?? 20) / 20))
  return { name: rival.name, price, elo: rival.scores.elo }
}
export function dailyProducts(s: GameState, m: Stats) {
  const p = s.products
  if (!p) return
  s.users.free -= routingPreview(s).churn
  const counts = new Map<ProductKind, number>()
  for (const a of p.apps) {
    if (!a.paused && a.progress >= 100) counts.set(a.kind, (counts.get(a.kind) ?? 0) + 1)
  }
  const serviceRate = m.tokens > 0 ? limit(m.uptime / 100) : 0
  for (const a of p.apps) {
    if (a.progress < 100) {
      a.progress = Math.min(100, a.progress + speed(a))
      if (100 - a.progress < 1e-7) {
        a.progress = 100
        news(
          s,
          a.name +
            ' is live. ' +
            (a.kind === 'robotics' && !a.inventory
              ? 'Produce robots to start shipping.'
              : 'Review subscribers and ratings in Products.'),
          'good',
        )
      }
      continue
    }
    const model = getModel(s, a.model)
    if (!model) continue
    const spec = services[a.kind]
    const rival = competitor(s, a.kind)
    const fit = (model.specialty ?? 'Language') === spec.best
    const advantage = limit((model.scores.elo - rival.elo + 360) / 720)
    const value = Math.max(0.04, limit(rival.price / a.price, 1.65))
    const target = a.paused
      ? 1
      : Math.max(
          1,
          limit(
            1.4 +
              advantage * 1.15 +
              (fit ? 0.6 : 0) +
              serviceRate * 1.28 +
              Math.log2(a.team) * 0.083 +
              (value - 1) * 0.9,
            5,
          ),
        )
    a.rating = a.rating * 0.79 + target * 0.21
    const audience = 1 + Math.sqrt(coreUsers(s) / 100000)
    const rivalry = Math.max(1, counts.get(a.kind) ?? 1)
    const growth =
      (spec.market *
        audience *
        Math.sqrt(a.team) *
        (0.45 + advantage) *
        (0.55 + s.social.reputation / 100) *
        (fit ? 1.32 : 1) *
        (a.rating / 4) ** 2 *
        value ** 1.55 *
        serviceRate *
        (s.effects.viral ? 1.8 : 1)) /
      rivalry
    const reach = Math.min(2e9, 150000 * a.team) * Math.min(1, spec.market / 65)
    const incoming = a.paused ? 0 : Math.round(growth * limit(1 - a.users / reach))
    const loss = a.paused
      ? 0.05
      : 0.003 + (5 - a.rating) * 0.003 + (1 - serviceRate) * 0.09 + Math.max(0, 1 - value) * 0.018
    // Accumulate fractional departures so a single paid seat can last more than one day.
    const departures = a.users * loss + (a.pendingChurn ?? 0)
    const churned = Math.floor(departures)
    a.pendingChurn = departures - churned
    const gained = Math.min(2e9 - a.users, a.kind === 'robotics' ? Math.min(a.inventory, incoming) : incoming)
    if (a.kind === 'robotics' && gained > 0) {
      a.inventory -= gained
      a.sold += gained
      s.cash += gained * robotPrice
      if (!a.inventory) news(s, a.name + ' sold out. Manufacture more robots in Products.')
    }
    a.delta = gained - churned
    a.users += a.delta
    a.history.push(a.users)
    if (a.history.length > 14) a.history.shift()
  }
}
