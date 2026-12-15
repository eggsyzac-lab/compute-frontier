import { decide } from '../business'
import { exportSave, parseSave } from '../saves'
import { describe, it, expect } from 'vitest'
import { difficulties, legacyFounder, siteLevel, type Difficulty } from '../expansion'
import {
  act,
  foundCompany,
  tick,
  reason,
  stats,
  bayLimit,
  buildCost,
  sellValue,
  trainDays,
  trainCost,
  validCareer,
  planPrices,
  leaderboard,
  specialties,
  rescueOffer,
  type Action,
  type GameState,
  type Launch,
  type ModelConfig,
} from '.'

function found(difficulty: Difficulty = 'normal', country = 'ng') {
  return foundCompany({ ...legacyFounder, name: 'Koru Labs', ceo: 'Jules', country, difficulty })
}

function apply(s: GameState, a: Action) {
  expect(reason(s, a), JSON.stringify(a)).toBeNull()
  const next = act(s, a)
  expect(validCareer(next), JSON.stringify(a)).toBe(true)
  return next
}

const config: ModelConfig = {
  name: 'Ako One',
  size: '7B',
  architecture: 'Dense',
  lr: 1,
  rlhf: true,
  family: 'Ako',
  version: '1.0',
  specialty: 'Coding',
  mix: { web: 35, code: 35, books: 20, synthetic: 10 },
}

function prototype(start: GameState = found(), changes: Partial<ModelConfig> = {}) {
  const s = apply(start, { type: 'build', kind: 'rig' })
  expect(trainCost(config, s)).toBeLessThan(400)
  const spec = { ...config, ...changes }
  const days = trainDays(s, spec)
  expect(days).toBeLessThan(12)
  const run = apply(s, { type: 'train', config: spec })
  const trained = tick(run, days + 1)
  expect(trained.models[0]).toMatchObject(spec)
  expect(trained.training).toBeNull()
  return trained
}
function plan(s: GameState, opts: Partial<Launch> = {}): Launch {
  return {
    id: s.models.at(-1)!.id,
    day: s.day,
    budget: 0,
    access: 'commercial',
    price: 20,
    pitch: 'Meet Ako',
    ...opts,
  }
}
function launch(s: GameState, opts: Partial<Launch> = {}) {
  return apply(s, { type: 'launch', plan: plan(s, opts) })
}

describe('Founding and first customers', () => {
  it.each(Object.keys(difficulties) as Difficulty[])('completes a public release from scratch in %s', (d) => {
    const s = found(d)
    expect(s).toMatchObject({
      founder: { name: 'Koru Labs', ceo: 'Jules' },
      day: 1,
      cash: difficulties[d].cash,
      users: { free: 0, pro: 0, ultra: 0 },
      models: [],
      hardware: [],
      staff: [],
      training: null,
      liveId: 0,
    })
    expect(stats(s)).toMatchObject({
      users: 0,
      mrr: 0,
      rank: 0,
      tokens: 0,
      requiredMemory: 0,
      live: { id: 0 },
    })
    expect(Object.values(s.social.channels).every((c) => c.followers === 0)).toBe(true)
    expect(leaderboard(s)).toHaveLength(7)
    expect(reason(s, { type: 'train', config })).toMatch(/GPU/)
    expect(reason(s, { type: 'sign', id: 1 })).toMatch(/Launch/)
    expect(buildCost(s, 'rig')).toBe(1200)
    const first = prototype(s)
    expect(first.cash).toBeGreaterThan(0)
    expect(stats(first).users).toBe(0)
    expect(first.hardware[0].starter).toBe(true)
    expect(sellValue(first.hardware[0])).toBeLessThan(1200)
    expect(buildCost(first, 'rig')).toBeGreaterThan(1200)
    const released = launch(first)
    expect(stats(released).users).toBeGreaterThan(0)
    expect(stats(released).mrr).toBeGreaterThan(0)
    expect(stats(released).net).toBeGreaterThan(0)
    expect(stats(released).rank).toBeGreaterThan(0)
    expect(leaderboard(released).some((row) => row.name === 'Koru Labs' && row.model === 'Ako One')).toBe(
      true,
    )
    expect(stats(tick(released, 10)).users).toBeGreaterThan(stats(released).users)
    if (d === 'sandbox') expect(released.cash).toBe(difficulties.sandbox.cash)
  })

  it('keeps the company unpublished and safe from customer or regulatory events before launch', () => {
    const empty = tick(found('founder'), 180)
    expect(empty.cash).toBe(2500)
    expect(stats(empty).users).toBe(0)
    const first = prototype(empty)
    const demo = launch(first, { access: 'private' })
    expect(demo.lastLaunch?.viewers).toBe(1)
    const later = tick(demo, 120)
    expect(stats(later).users).toBe(0)
    expect(stats(later).rank).toBe(0)
    expect(stats(later).mrr).toBe(0)
    expect(later.news.every((n) => !n.title.includes('No public model'))).toBe(true)
    expect(later.models[0].release).toBeUndefined()
    expect(later.rivals.some((r) => r.price !== 20)).toBe(true)
    expect(later.rivals.some((r) => r.model.match(/ \d+$/))).toBe(true)
    expect(validCareer(later)).toBe(true)
    expect(rescueOffer(later).amount).toBeLessThanOrEqual(2500)
  })

  it('grows to new premises on a build or hire and never shrinks after a sale', () => {
    const s = found('founder')
    expect(bayLimit(s)).toBe(2)
    expect(reason(s, { type: 'build', kind: 'rig', slot: 3 })).toMatch(/empty/)
    const first = apply(s, { type: 'build', kind: 'rig' })
    const grant = apply({ ...first, cash: 100000 }, { type: 'hire', id: first.candidates[0].id })
    expect(siteLevel(grant)).toBe(1)
    expect(bayLimit(grant)).toBe(4)
    expect(siteLevel(apply(grant, { type: 'sell', id: first.hardware[0].id }))).toBe(1)
  })
})

describe('Launch events and iteration', () => {
  it('schedules, cancels and refunds launch campaigns, and follows the event for three days', () => {
    const s = prototype()
    const scheduled = launch(s, { budget: 2000, day: s.day + 4 })
    expect(scheduled.cash).toBe(s.cash - 2000)
    expect(reason(scheduled, { type: 'launch', plan: plan(s) })).toMatch(/Cancel/)
    const canceled = apply(scheduled, { type: 'cancelLaunch' })
    expect(canceled.cash).toBe(s.cash - 500)
    expect(tick(canceled, 5).liveId).toBe(0)
    expect(tick(scheduled, 3).liveId).toBe(0)
    const day = tick(scheduled, 4)
    expect(day.launch).toBeUndefined()
    expect(day.liveId).toBe(s.models[0].id)
    const end = tick(day, 2)
    expect(end.lastLaunch!.viewers).toBeGreaterThan(day.lastLaunch!.viewers)
    expect(end.lastLaunch!.signups).toBeGreaterThan(day.lastLaunch!.signups)
    expect(end.models[0].release).toEqual(end.lastLaunch)
    expect(tick(end).lastLaunch).toEqual(end.lastLaunch)
    expect(tick(JSON.parse(JSON.stringify(scheduled)), 6)).toEqual(end)
    expect(validCareer(end)).toBe(true)
  })
  it('requires inference capacity at launch and refunds marketing if capacity goes offline', () => {
    const pending = launch(prototype(), { budget: 2000, day: 14 })
    const paused = apply(pending, { type: 'allocate', value: 100 })
    const later = tick(paused, 14 - paused.day)
    expect(later.liveId).toBe(0)
    expect(later.cash).toBeGreaterThan(paused.cash + 1900)
    expect(reason(later, { type: 'launch', plan: plan(later) })).toMatch(/inference/)
  })
  it('keeps public launch waves running through internal demos', () => {
    const debut = launch(prototype())
    const demo = launch(debut, { access: 'private' })
    const end = tick(demo, 2)
    expect(end.lastLaunch?.access).toBe('private')
    expect(end.models[0].release).toEqual(tick(debut, 2).models[0].release)
  })
  it('links price, specialty, audience, open weights and paid marketing with the simulation', () => {
    const s = prototype()
    const base = launch(s)
    const pricey = launch(s, { price: 60 })
    expect(planPrices(pricey)).toEqual({ free: 0.36, pro: 60, ultra: 600 })
    expect(stats(pricey).revenue.pro).toBe(pricey.users.pro * 60)
    expect(pricey.users.pro).toBeLessThan(base.users.pro)
    expect(launch(s, { access: 'open' }).lastLaunch!.viewers).toBeGreaterThan(base.lastLaunch!.viewers)
    expect(launch(s, { budget: 2000 }).lastLaunch!.viewers).toBeGreaterThan(base.lastLaunch!.viewers)
    expect(launch(s, { budget: 2000 }).cash).toBe(s.cash - 2000)
    const types = specialties.map((specialty) => launch(prototype(found(), { specialty })))
    const coding = types.find((t) => t.models[0].specialty === 'Coding')!
    const video = types.find((t) => t.models[0].specialty === 'Video')!
    expect(coding.models[0].scores.swe).toBeGreaterThan(video.models[0].scores.swe)
    expect(stats(coding).tokens).toBeGreaterThan(stats(video).tokens)
    expect(video.lastLaunch!.viewers).toBeGreaterThan(coding.lastLaunch!.viewers)
  })
  it('rates once a day, carries reviews across a family and renames a live model', () => {
    const s = launch(prototype(found('sandbox')))
    const id = s.liveId
    const rated = apply(s, { type: 'rate', id, helpful: true })
    expect(reason(rated, { type: 'rate', id, helpful: false })).toMatch(/tomorrow/)
    const updated = apply(tick(rated), { type: 'rate', id, helpful: false })
    const renamed = apply(updated, { type: 'rename', id, name: 'Ako Early Access' })
    expect(stats(renamed).live.name).toBe('Ako Early Access')
    expect(renamed.models[0].feedback).toEqual({ helpful: 1, flagged: 1 })
    let large = renamed
    for (const kind of ['transformer', 'chiller', 'switch', 'b200'] as const)
      large = apply(large, { type: 'build', kind })
    function run(family: string) {
      const b = apply(large, { type: 'train', config: { ...config, name: 'Second', family, version: '2.0' } })
      const next = tick(b, 12).models.at(-1)!
      expect(next.name).toBe('Second')
      return next
    }
    expect(run('Ako').scores.elo).toBeGreaterThan(run('Other').scores.elo)
  })
  it('checks references and prevents malformed saves from breaking progression', () => {
    const s = prototype()
    expect(validCareer(s)).toBe(true)
    expect(validCareer({ ...s, level: 999 })).toBe(false)
    expect(validCareer({ ...s, users: { ...s.users, pro: 500 } })).toBe(false)
    expect(validCareer({ ...s, launch: plan(s, { day: s.day + 2, id: 999 }) })).toBe(false)
    expect(validCareer({ ...s, launch: plan(s, { day: s.day + 2, budget: -1 }) })).toBe(false)
    const bad = structuredClone(s)
    bad.models[0].feedback = { helpful: -1, flagged: 5 }
    expect(validCareer(bad)).toBe(false)
  })
})

// Full founder route using only actions available to the player. No seeded
// inventory, edited balances, employee skill overrides or emergency financing.
it('can go from a $2,500 bedroom startup to first place via investors and B2B contracts', () => {
  let s = found('founder')
  function actOn(a: Action) {
    s = apply(s, a)
  }
  function build(...units: GameState['hardware'][number]['kind'][]) {
    for (const kind of units) actOn({ type: 'build', kind })
  }
  function hire(role: GameState['staff'][number]['role']) {
    actOn({ type: 'hire', id: s.candidates.find((p) => p.role === role)!.id })
  }
  function advance(n: number) {
    for (let i = 0; i < n; i++) {
      s = tick(s)
      for (const h of s.hardware) if (h.fault) actOn({ type: 'repair', id: h.id })
      if (s.poach) actOn({ type: 'counter', offer: 'raise' })
      expect(s.cash).toBeGreaterThan(0)
    }
  }
  const raise = () => expect(decide(s, { type: 'round', terms: 'standard' })).toBe('')
  const train = (size: '7B' | '400B') =>
    actOn({
      type: 'train',
      config: {
        ...config,
        size,
        lr: 1.2,
        name: 'Ako ' + size,
        version: size,
        mix: { web: 16, code: 50, books: 29, synthetic: 5 },
        architecture: size === '7B' ? 'Dense' : 'MoE',
      },
    })
  build('rig')
  train('7B')
  advance(8)
  s = launch(s)
  actOn({ type: 'allocate', value: 5 })
  raise()
  hire('sales')
  actOn({ type: 'sign', id: 1 })
  advance(8)
  raise()
  build('switch', 'transformer')
  advance(18)
  raise()
  build('chiller', 'h100')
  while (stats(s).skill.sales < 145) hire('sales')
  actOn({ type: 'sign', id: 2 })
  actOn({ type: 'sign', id: 3 })
  advance(9)
  raise()
  build('b200')
  hire('tech')
  hire('cuda')
  hire('safety')
  while (stats(s).skill.research < 295) hire('research')
  actOn({ type: 'allocate', value: 60 })
  train('400B')
  advance(100)
  s = launch(s, { budget: 25000 })
  expect(stats(s).live.name).toBe('Ako 400B')
  expect(stats(s).rank).toBe(1)
  expect(s.won).toBe(true)
  expect(stats(s).users).toBeGreaterThan(100000)
  expect(s.business.equity).toBeLessThan(50)
  const restored = parseSave(exportSave({ state: s, speed: 5, audio: false }))
  expect(restored?.state).toEqual(s)
})
