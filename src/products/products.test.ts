import { describe, expect, it } from 'vitest'
import { createGame, stats, tick, type GameState } from '../sim'
import { exportSave, parseSave } from '../saves'
import {
  configure,
  dailyProducts,
  productEffects,
  services,
  productKinds,
  devPay,
  fabricate,
  robotCost,
  robotPrice,
  pauseProduct,
  retireProduct,
  validProducts,
  setRoute,
  routingPreview,
  type ProductDraft,
  type ProductKind,
} from './index'

const draft = (s: GameState, kind: ProductKind): ProductDraft => ({
  kind,
  name: 'Atlas ' + services[kind].suffix,
  team: 1,
  color: 0,
  price: services[kind].price,
  model: s.liveId,
})
function simulate(s: GameState, days: number) {
  const m = { ...stats(s), tokens: 1e9, uptime: 100 }
  for (let i = 0; i < days; i++) {
    s.day++
    dailyProducts(s, m)
  }
}
function biggerModel(s: GameState) {
  const base = s.models[0]
  const flagship = {
    ...base,
    id: s.nextId++,
    size: '400B' as const,
    name: 'Titan',
    scores: { ...base.scores, elo: base.scores.elo + 300 },
  }
  s.models.push(flagship)
  s.liveId = flagship.id
  return flagship
}
describe('Product studio', () => {
  it('leaves v2 companies unchanged until the owner chooses an app or route', () => {
    const s = createGame(),
      cash = s.cash
    expect(productEffects(s)).toEqual({ demand: 0, expenses: 0, income: 0, users: 0, freeSavings: 0 })
    expect(configure(s, draft(s, 'robotics'))).toBeTruthy()
    expect(configure(s, { ...draft(s, 'assistant'), price: 0 })).toBeTruthy()
    expect(s.products).toBeUndefined()
    expect(s.cash).toBe(cash)
  })
  it('keeps app subscriptions separate, charges developers and does not lose users on edits', () => {
    const s = createGame()
    const users = { ...s.users }
    const cash = s.cash
    const chat = draft(s, 'assistant')
    expect(configure(s, chat)).toBeUndefined()
    expect(configure(s, draft(s, 'business'))).toBeUndefined()
    expect(configure(s, chat)).toBeTruthy()
    expect(productEffects(s).expenses).toBe(devPay * 2)
    expect(productEffects(s).income).toBe(0)
    simulate(s, 30)
    const [a, b] = s.products!.apps
    expect(a.users).toBeGreaterThan(0)
    expect(b.users).toBeGreaterThan(0)
    expect(a.history.length).toBe(14)
    expect(s.users).toEqual(users)
    expect(productEffects(s).income).toBe(a.users * a.price + b.users * b.price)
    const original = a.users,
      demand = productEffects(s).demand
    const flagship = biggerModel(s)
    const light = productEffects(s).demand
    expect(light).toBeLessThan(demand)
    expect(configure(s, { ...chat, model: flagship.id, name: 'Version 2', team: 10 }, a.id)).toBeUndefined()
    expect(productEffects(s).demand).toBeGreaterThan(light)
    expect(a.users).toBe(original)
    expect(s.cash).toBe(cash - services.assistant.setup - services.business.setup)
    expect(pauseProduct(s, a.id)).toBeUndefined()
    expect(productEffects(s).users).toBe(b.users)
    expect(productEffects(s).expenses).toBe(devPay * 11)
    simulate(s, 1)
    expect(a.users).toBeLessThan(original)
    expect(retireProduct(s, a.id)).toBeUndefined()
    expect(productEffects(s).expenses).toBe(devPay)
  })
  it('routes 18M free users with lower demand and an explicit quality cost', () => {
    const s = createGame()
    s.users.free = 18000000
    const lighter = s.liveId
    const route = { model: lighter, percent: 100 }
    expect(setRoute(s, route)).toBeTruthy()
    biggerModel(s)
    const before = stats(s)
    expect(setRoute(s, route)).toBeUndefined()
    const preview = routingPreview(s)
    expect(preview.switched).toBe(18000000)
    expect(preview.savings).toBeGreaterThan(600000)
    expect(preview.churn).toBeGreaterThan(0)
    expect(stats(s).demand).toBeCloseTo(before.demand - preview.savings, 0)
    const original = { ...s.users }
    simulate(s, 1)
    expect(s.users).toEqual({ ...original, free: original.free - preview.churn })
    s.liveId = lighter
    expect(productEffects(s).freeSavings).toBe(0)
    expect(setRoute(s, { model: 0, percent: 0 })).toBeUndefined()
  })
  it('ships only produced robots and separates hardware sales and recurring subscriptions', () => {
    const s = createGame()
    s.cash = 1e9
    configure(s, draft(s, 'robotics'))
    const a = s.products!.apps[0],
      cash = s.cash
    simulate(s, 35)
    expect(a.users).toBe(0)
    expect(fabricate(s, a.id, 1)).toBeUndefined()
    expect(s.cash).toBe(cash - robotCost)
    simulate(s, 1)
    expect(a.inventory).toBe(0)
    expect(a.sold).toBe(1)
    expect(productEffects(s).income).toBe(a.price)
    expect(s.cash).toBe(cash - robotCost + robotPrice)
    simulate(s, 1)
    expect(a.users).toBe(1)
    expect(s.cash).toBe(cash - robotCost + robotPrice)
  })
  it('round-trips all categories and rejects corrupted references', () => {
    const s = createGame()
    s.cash = 1e9
    for (const k of productKinds) expect(configure(s, draft(s, k))).toBeUndefined()
    simulate(s, 45)
    const p = s.products!
    expect(validProducts(p, s)).toBe(true)
    expect(parseSave(exportSave({ state: s, speed: 1, audio: false }))?.state.products).toEqual(p)
    expect(tick(s, 3).products?.apps.length).toBe(productKinds.length)
    expect(validProducts({ ...p, apps: [p.apps[0], p.apps[0]] }, s)).toBe(false)
    p.apps[1].model = 500000
    expect(validProducts(p, s)).toBe(false)
    expect(parseSave(exportSave({ state: s, speed: 1, audio: false }))).toBeNull()
  })
})
