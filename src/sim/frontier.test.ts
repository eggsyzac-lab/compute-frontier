import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { exportSave, parseSave } from '../saves'
import { readBackup, zipBackup } from '../backup'
import { openSite, install, routeSite } from '../fleet'
import { submit } from '../enterprise'
import { balance, emptyFrontier, startStudy, studies } from './frontier'
import { act, stats, reason, tick, type GameState, type Size, type ModelConfig } from '.'

const fixture = readFileSync(new URL('../fixtures/v2.0.0-company.json', import.meta.url), 'utf8')
function veteran() {
  const s = parseSave(fixture)!.state
  s.users = { free: 16500000, pro: 1380000, ultra: 120000 }
  s.cash = 5e9
  return s
}
function run(size: Size): ModelConfig {
  return {
    name: 'Atlas ' + size,
    size,
    mix: { web: 25, code: 35, books: 25, synthetic: 15 },
    architecture: 'MoE',
    rlhf: true,
    lr: 1,
  }
}
function encode(state: GameState) {
  return exportSave({ state, speed: 0, audio: false })
}
describe('Global expansion end to end', () => {
  it('restores service for 18 million users, signs a phone pilot, runs a year and reloads', () => {
    const s = veteran()
    expect(stats(s).users).toBe(18e6)
    expect(stats(s).uptime).toBeLessThan(100)
    expect(openSite(s, 'ng', 0, 'Lagos East', 'inference')).toBeUndefined()
    expect(install(s, 1, 'feynman', 16)).toBeUndefined()
    const m = stats(s)
    expect(m.uptime).toBe(100)
    expect(m.net).toBe(m.mrr - m.expansionExpenses - m.upkeep - m.utility - m.payroll - m.tax - m.penalties)
    expect(
      submit(s, { client: 'tecno', model: s.liveId, stage: 0, route: 0, service: 0, price: 90 }),
    ).toBeUndefined()
    const snapshot = encode(s)
    const day = tick(s)
    expect(day.enterprise?.wins).toBe(1)
    expect(stats(day).enterprise).toBeGreaterThan(m.enterprise)
    expect(encode(s).split('"savedAt"')[0]).toBe(snapshot.split('"savedAt"')[0])
    const year = tick(day, 364)
    const restored = parseSave(encode(year))
    expect(restored?.state).toEqual(year)
    expect(restored?.state.fleet?.sites[0].name).toBe('Lagos East')
    expect(restored?.state.empire?.history.length).toBe(12)
    expect(Number.isFinite(stats(year).net)).toBe(true)
  }, 30000)
  it('trains and evaluates all four tiers, funds research, protects traffic and honors manual override', () => {
    let s = veteran()
    s.cash = 1e12
    s.staff = Array.from({ length: 17 }, (_, i) => ({
      ...s.candidates[0],
      id: s.nextId++,
      skill: 100,
      morale: 100,
      trait: 'Focused',
      role: i < 12 ? 'research' : 'safety',
    }))
    s.poach = null
    expect(openSite(s, 'ng', 4, 'Island')).toBeUndefined()
    expect(install(s, 1, 'feynman', 19999)).toBeUndefined()
    expect(reason(s, { type: 'train', config: run('100T') })).toMatch(/safety trials/)
    s.frontier = { ...emptyFrontier(), auto: true }
    balance(s)
    for (const [i, p] of studies.entries()) {
      const job = { type: 'train', config: run(p.size) } as const
      expect(reason(s, job)).toBeNull()
      s = act(s, job)
      expect(s.allocation).toBeGreaterThan(0)
      expect(stats(s).tokens).toBeGreaterThanOrEqual(stats(s).demand * 1.1)
      s = tick(s, 2)
      expect(s.training).toBeNull()
      expect(s.allocation).toBe(0)
      const model = s.models.find((m) => m.size === p.size)!
      expect(model.scores.elo).toBeGreaterThan(1500)
      expect(startStudy(s)).toBeUndefined()
      expect(parseSave(encode(s))?.state.frontier?.remaining).toBe(p.days)
      // Keep staff on payroll during the accelerated research fixture.
      for (let d = 0; d < p.days; d++) {
        s.poach = null
        s = tick(s)
      }
      expect(s.frontier?.stage).toBe(i + 1)
    }
    s = act(s, { type: 'allocate', value: 40 })
    expect(s.frontier?.auto).toBe(false)
    expect(routeSite(s, 1, 'training')).toBeUndefined()
    expect(stats(s).uptime).toBeLessThan(100)
    expect(parseSave(encode(s))?.state).toEqual(s)
  }, 30000)
  it('reads both GZ and JSON, including v2.1 file format, and rejects invalid stages', async () => {
    const s = veteran()
    const legacy = encode(s).replace('"version":4', '"version":3')
    const plain = new Blob([legacy])
    const small = await zipBackup(plain)
    expect(small.size).toBeLessThan(plain.size)
    for (const file of [plain, small]) expect(parseSave(await readBackup(file))?.state).toEqual(s)
    s.frontier = { stage: 5, auto: false, remaining: 0 }
    expect(parseSave(encode(s))).toBeNull()
  })
})
