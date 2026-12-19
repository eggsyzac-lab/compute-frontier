import { describe, expect, it } from 'vitest'
import { createGame, forkSimulation } from '../sim/world'
import { stats } from '../sim/metrics'
import { exportSave, parseSave } from '../saves'
import { applyBrand, dailyBrand, draftFor, forecast, quoteBrand, validBrand, validLogo } from './index'
import { localAnswer, trial } from './chat'

describe('Brand Studio', () => {
  it('keeps unbranded saves inert and preserves the founder after cancellation', () => {
    const s = createGame()
    const snapshot = forkSimulation(s)
    const d = draftFor(s)
    d.name = 'Infinite Machines'
    d.plans[1] = 'Launch'
    dailyBrand(s, stats(s))
    expect(validBrand(s)).toBe(true)
    expect(s).toEqual(snapshot)
    expect(draftFor(s).plans[1]).toBe('Pro')
    expect(applyBrand(s, d, 0)).toMatch(/quote/i)
    expect(s).toEqual(snapshot)
  })
  it('quotes changes once, keeps customers and rejects unaffordable changes atomically', () => {
    const s = createGame()
    const d = draftFor(s)
    d.primary = '#234567'
    expect(applyBrand(s, d, 0)).toBeUndefined()
    const previous = forkSimulation(s)
    d.name = 'Photon'
    const fee = quoteBrand(s, d).cost
    expect(fee).toBeGreaterThan(0)
    s.cash = fee - 1
    const poor = forkSimulation(s)
    expect(applyBrand(s, d, fee)).toMatch(/cash/)
    expect(s).toEqual(poor)
    s.cash = fee
    expect(applyBrand(s, d, fee)).toBeUndefined()
    expect(s.cash).toBe(0)
    expect(s.founder.name).toBe('Photon')
    expect(s.users).toEqual(previous.users)
    expect(s.brand?.recognition).toBe(70)
    d.mark = 'Summit'
    expect(quoteBrand(s, d).recognition).toBe(55)
  })
  it('adds signups only to the featured open tier and only once a day', () => {
    const s = createGame(),
      d = draftFor(s)
    d.online = true
    d.focus = 'pro'
    s.tiers.pro = true
    const before = { ...s.users }
    const m = stats(s)
    const { joins } = forecast(s, m, d, 100)
    expect(joins).toBeGreaterThan(0)
    expect(applyBrand(s, d, 0)).toBeUndefined()
    dailyBrand(s, m)
    dailyBrand(s, m)
    expect(s.users).toEqual({ ...before, pro: before.pro + joins })
    expect(s.brand?.subscribers).toBe(joins)
    expect(forecast(s, { ...m, uptime: 0 }, d, 100).joins).toBe(0)
    expect(forecast({ ...s, liveId: 0 }, m, d, 100).joins).toBe(0)
    s.tiers.pro = false
    expect(forecast(s, m, d, 100).joins).toBe(0)
  })
  it('holds the population ceiling and bounds history for a billion-user brand', () => {
    const s = createGame(),
      d = draftFor(s)
    s.users = { free: 1e9, pro: 0, ultra: 0 }
    d.online = true
    d.focus = 'free'
    s.tiers.free = true
    const m = { ...stats(s), uptime: 100 }
    expect(applyBrand(s, d, 0)).toBeUndefined()
    dailyBrand(s, m)
    expect(s.users.free).toBeGreaterThan(1e9)
    s.users.free = 8e9 - 1
    for (let i = 0; i < 100; i++) {
      s.day++
      dailyBrand(s, m)
    }
    expect(s.users.free).toBe(8e9)
    expect(s.brand?.history).toHaveLength(14)
    expect(validBrand(s)).toBe(true)
  })
  it('round-trips the optional brand and rejects invalid imported logos and histories', () => {
    const s = createGame(),
      d = draftFor(s)
    d.online = true
    expect(applyBrand(s, d, 0)).toBeUndefined()
    dailyBrand(s, stats(s))
    const save = { state: s, speed: 1 as const, audio: false }
    expect(parseSave(exportSave(save))).toEqual(save)
    expect(validLogo('data:image/svg+xml;base64,AA==')).toBe(false)
    expect(validLogo('data:image/png;base64,' + 'A'.repeat(25000))).toBe(false)
    s.brand!.logo = 'https://example.org/image.jpg'
    expect(validBrand(s)).toBe(false)
    s.brand!.logo = ''
    s.brand!.history[0].joins = 1e12
    expect(validBrand(s)).toBe(false)
  })
  it('keeps file answers, code and media separate from conversation recall', () => {
    const s = createGame(),
      m = stats(s).live
    const file = { name: 'Schedule', text: 'The launch begins on Thursday.' }
    const prompts = ['earlier private test']
    const reply = localAnswer(s, m, 'Recall', 'Chat', file, prompts)
    expect(reply.text).not.toContain(prompts[0])
    expect(localAnswer(s, m, 'Recall', 'Audio', undefined, prompts).text).not.toContain(prompts[0])
    expect(localAnswer(s, m, 'Sort numbers in Python', 'Chat', undefined, prompts).code).toContain('sorted(xs)')
  })
  it('honors memory scope and voice only in a simulated preview', () => {
    const s = createGame(),
      d = draftFor(s),
      m = stats(s)
    const turns = Array.from({ length: 8 }, (_, i) => ({ ask: 'number ' + i, answer: 'ok' }))
    const a = trial(s, d, m.live, 'What did I ask?', turns)
    expect(trial(s, d, m.live, 'Who are you?', turns)).toContain(d.assistant)
    expect(a).toContain('number 7')
    expect(a).not.toContain('number 6')
    const model = { ...m.live, profile: { voice: 'Socratic', memory: 'Archive', context: 8, agents: 0 } as const }
    expect(trial(s, d, model, 'Recall', turns)).toContain('number 2')
    expect(trial(s, d, model, 'What is 12 × 8?', turns)).toContain('96')
    expect(trial(s, d, model, 'What is 12 × 8?', turns)).toContain('assumption')
    expect(JSON.stringify(s)).not.toContain('number 7')
  })
})
