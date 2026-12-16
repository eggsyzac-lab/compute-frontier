import { describe, expect, it } from 'vitest'
import { legacyFounder } from '../expansion'
import { jobs, manage } from '../marketing'
import { assign, mode } from '../operations'
import { exportSave, parseSave } from '../saves'
import { networks, profile, publish, message } from '../social'
import { act, createGame, foundCompany, stats, tick } from '.'
import { applyAction } from './commands'
import type { GameState, HardwareKind } from './types'

function freeze(value: unknown) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    Object.values(value).forEach(freeze)
  }
}

function accounts(s: GameState) {
  for (const app of networks) {
    profile(s, app, { handle: 'skyline', bio: 'Research lab', logo: 1 })
    publish(s, app, 'Join our launch today.', 'city')
    message(s, app, 1, 'Thanks for the feedback.')
  }
}

describe('Simulation stability', () => {
  it('keeps the old save intact when dragging controls and advancing through a launch', () => {
    const game = createGame()
    accounts(game)
    const s = act(game, {
      type: 'launch',
      plan: { id: game.liveId, day: game.day, pitch: '', budget: 100, access: 'open', price: 20 },
    })
    freeze(s)
    const allocated = act(s, { type: 'allocate', value: 48 })
    const tuned = act(allocated, { type: 'lr', value: 1.1 })
    expect(tuned.social).toBe(s.social)
    expect(tuned.models).toBe(s.models)
    expect(tuned.training?.loss).toBe(s.training?.loss)
    expect(tuned.training?.lr).toBe(1.1)
    expect(s.training?.lr).toBe(1)
    const next = tick(tuned, 2)
    expect(next.models[0].release!.viewers).toBeGreaterThan(s.models[0].release!.viewers)
    const post = (state: GameState) => state.social.channels.Frame.posts.find(p => p.author === -1)!
    expect(post(s).views).toBe(0)
    expect(post(next).views).toBeGreaterThan(0)
    const rated = act(next, { type: 'rate', id: s.liveId, helpful: true })
    freeze(rated)
    const updated = act(tick(rated), { type: 'rate', id: s.liveId, helpful: false })
    expect(updated.models[0].feedback?.flagged).toBe(1)
    expect(rated.models[0].feedback?.flagged).toBe(0)
  })

  it('uses the same hiring rules for delegated tasks and a manual action', () => {
    const initial = createGame()
    const automated = createGame()
    const hire = { type: 'hire', id: initial.candidates[0].id } as const
    expect(applyAction(automated, hire)).toBeNull()
    const manual = act(initial, hire)
    expect(automated).toEqual(manual)
    expect(applyAction(automated, hire)).toMatch(/unavailable/)
    expect(automated).toEqual(manual)
  })

  it('processes automatic marketing and department decisions once a day without changing the saved company', () => {
    const s = createGame()
    const payroll = stats(s).payroll
    for (const role of jobs) manage(s, { type: 'hire', role })
    manage(s, { type: 'connect' })
    manage(s, { type: 'mode', mode: 'auto' })
    assign(s, 'infrastructure', s.staff.find(p => p.role === 'tech')!.id)
    mode(s, 'infrastructure', 'auto')
    s.hardware[0].fault = 'offline'
    s.hardware[0].health = 10
    const salaries = s.marketing!.staff.reduce((sum, member) => sum + member.salary, 0)
    expect(stats(s).payroll).toBe(payroll + salaries)
    freeze(s)
    const day = tick(s)
    expect(day.hardware[0].fault).toBeNull()
    expect(day.marketing!.totals.posts).toBe(6)
    expect(s.marketing!.totals.posts).toBe(0)
    const saved = parseSave(exportSave({ state: day, speed: 5, audio: false }))
    expect(saved).not.toBeNull()
    const resumed = tick(saved!.state, 61)
    expect(resumed).toEqual(tick(s, 62))
    expect(resumed.marketing!.totals.posts).toBe(62 * 6)
    expect(resumed.operations!.reports).toHaveLength(8)
  })

  it('keeps a full site playable across staff turnover, repeated news cycles and save recovery', () => {
    let s = foundCompany({ ...legacyFounder, difficulty: 'sandbox', name: 'Skyline' })
    const units: HardwareKind[] = ['rig', 'switch', 'transformer', 'chiller', 'b200', 'backup']
    for (let i = 0; i < 24; i++) {
      s = act(s, { type: 'hire', id: s.candidates[i % 5].id })
      s = act(s, { type: 'build', kind: units[i % units.length] })
    }
    expect(s.hardware).toHaveLength(24)
    expect(s.staff).toHaveLength(24)
    s = act(s, { type: 'train', config: {
      name: 'Signal', size: '7B', architecture: 'Dense', lr: 1, rlhf: true,
      mix: { web: 30, code: 40, books: 20, synthetic: 10 },
    } })
    s = tick(s, 3)
    s = act(s, {
      type: 'launch',
      plan: { id: s.models[0].id, day: s.day, budget: 0, price: 15, access: 'commercial', pitch: '' },
    })
    expect(s.liveId).toBeGreaterThan(0)
    accounts(s)
    for (let month = 0; month < 60; month++) {
      s = tick(s, 30)
      if (s.staff.length < 24) s = act(s, { type: 'hire', id: s.candidates[month % 5].id })
      if (month % 12 === 11) {
        const recovered = parseSave(exportSave({ state: s, speed: 5, audio: false }))
        expect(recovered?.state).toEqual(s)
        s = recovered!.state
      }
    }
    expect(s.day).toBe(1804)
    expect(s.news).toHaveLength(100)
    expect(s.staff).toHaveLength(24)
    expect(new Set([...s.staff, ...s.candidates].map(p => p.name)).size).toBe(29)
    expect(Number.isFinite(stats(s).net)).toBe(true)
  })
})
