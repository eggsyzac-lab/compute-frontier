import { describe, expect, it } from 'vitest'
import {
  act,
  buildCost,
  catalog,
  contracts,
  createGame,
  leaderboard,
  memoryNeed,
  reason,
  repairCost,
  sellValue,
  stats,
  tick,
  trainCost,
  trainDays,
  type Action,
  type GameState,
  type HardwareKind,
  type ModelConfig,
  type Role,
} from '.'

function apply(s: GameState, a: Action) {
  expect(reason(s, a), JSON.stringify(a)).toBeNull()
  return act(s, a)
}
const build = (s: GameState, kind: HardwareKind) => apply(s, { type: 'build', kind })
const hire = (s: GameState, role: Role) =>
  apply(s, { type: 'hire', id: s.candidates.find((c) => c.role === role)!.id })
const config: ModelConfig = {
  name: 'Ion',
  size: '7B',
  architecture: 'Dense',
  mix: { web: 20, code: 45, books: 25, synthetic: 10 },
  lr: 1,
  rlhf: true,
}

describe('Daily simulation', () => {
  it('starts in a profitable warehouse with active users, a live model and an in-flight run', () => {
    const s = createGame(),
      m = stats(s)
    expect(s.hardware.map((h) => h.slot)).toEqual(Array.from({ length: 12 }, (_, i) => i))
    expect(s.cash).toBe(1250000)
    expect(m.mrr).toBe(235824)
    expect(m.net).toBeGreaterThan(0)
    expect(m.uptime).toBe(100)
    expect(m.temp).toBeLessThan(35)
    expect(m.power).toBeLessThan(m.powerCap)
    expect(s.training?.progress).toBe(42)
    expect(s.training?.loss.length).toBeGreaterThan(40)
    expect(s.training!.loss.at(-1)).toBeLessThan(s.training!.loss[0])
    expect(leaderboard(s)).toHaveLength(5)
    expect(m.rank).toBe(5)
    expect(tick(s).cash).toBeCloseTo(s.cash + m.net / 30, 2)
  })
  it('replays days deterministically across a serialized save and never mutates its arguments', () => {
    const initial = createGame()
    const s = tick(initial, 42)
    expect(initial).toEqual(createGame())
    const saved = JSON.stringify(s)
    expect(tick(s, 120)).toEqual(tick(JSON.parse(saved), 120))
    expect(tick(s, 120)).toEqual(tick(initial, 162))
    expect(JSON.stringify(s)).toBe(saved)
    expect(tick(s, 0)).toBe(s)
    expect(tick(s, -1)).toBe(s)
    expect(tick(s, Infinity)).toBe(s)
  })
  it('sustains years of time acceleration with a bounded feed and varied industry headlines', () => {
    const s = tick(createGame(), 1800)
    expect(s.news).toHaveLength(100)
    expect(s.news.every((n, i) => !i || n.id < s.news[i - 1].id)).toBe(true)
    expect(new Set(s.news.map((n) => n.title)).size).toBeGreaterThan(10)
    expect(new Set(s.recentEvents).size).toBe(3)
    expect(JSON.stringify(JSON.parse(JSON.stringify(s)))).toBe(JSON.stringify(s))
    expect(Number.isFinite(s.cash)).toBe(true)
    expect(s.rivals.some((r, i) => r.scores.elo > createGame().rivals[i].scores.elo)).toBe(true)
  })
})

describe('Infrastructure', () => {
  it('charges for a chosen bay, rejects double booking, and recovers resale value', () => {
    const s = createGame(),
      a = { type: 'build', kind: 'rig', slot: 21 } as const
    const next = apply(s, a),
      h = next.hardware.at(-1)!
    expect(h.slot).toBe(21)
    expect(next.cash).toBe(s.cash - catalog.rig.cost)
    expect(act(next, a)).toBe(next)
    expect(act(next, { ...a, slot: 24 })).toBe(next)
    expect(act(next, { ...a, slot: -1 })).toBe(next)
    expect(apply(next, { type: 'sell', id: h.id }).cash).toBe(next.cash + sellValue(h))
    expect(s.hardware).toHaveLength(12)
    let full = s
    for (let i = 12; i < 24; i++) full = build(full, 'rig')
    expect(reason(full, { type: 'build', kind: 'rig' })).toMatch(/full/)
  })
  it('makes switches and liquid cooling necessary for high-density builds', () => {
    const s = createGame()
    expect(reason(s, { type: 'build', kind: 'b200' })).toMatch(/chiller/)
    const b = build(build(s, 'chiller'), 'b200')
    expect(stats(b).compute).toBeGreaterThan(stats(s).compute * 4)
    const off = apply(b, { type: 'sell', id: b.hardware.find((h) => h.kind === 'switch')!.id })
    expect(stats(off).tokens).toBeLessThan(stats(b).tokens)
    expect(reason(off, { type: 'build', kind: 'h100' })).toMatch(/switch/)
    expect(reason(b, { type: 'build', kind: 'b200' })).toMatch(/cash/)
  })
  it('models grid outages, solar savings, backup power and supply shortages', () => {
    const s = createGame(),
      solar = build(s, 'solar')
    expect(stats(solar).utility).toBeLessThan(stats(s).utility)
    s.effects.outage = s.day + 4
    expect(stats(s).throttle).toBeGreaterThan(0)
    const backup = build(s, 'backup')
    expect(stats(backup).throttle).toBe(0)
    expect(stats(backup).utility).toBeGreaterThan(stats(solar).utility)
    s.effects.shortage = s.day + 4
    expect(buildCost(s, 'rig')).toBe(catalog.rig.cost * 1.35)
    expect(buildCost(s, 'solar')).toBe(catalog.solar.cost)
    expect(tick(s, 4).effects).toEqual({})
  })
  it('throttles overheated racks and permanently fries GPUs without sufficient cooling', () => {
    const s = createGame()
    s.hardware = s.hardware.filter((h) => h.kind !== 'crac')
    expect(stats(s).temp).toBeGreaterThan(70)
    expect(stats(s).throttle).toBeGreaterThan(50)
    const neglected = tick(s, 35)
    const fried = neglected.hardware.find((h) => h.fault === 'fried')!
    expect(fried).toBeDefined()
    expect(sellValue(fried)).toBe(0)
    expect(act(neglected, { type: 'repair', id: fried.id })).toBe(neglected)
  })
  it('allows expedited repairs or technician-led recovery from coolant leaks', () => {
    const s = createGame(),
      h = s.hardware[8]
    h.health = 35
    h.fault = 'leak'
    const fixed = apply(s, { type: 'repair', id: h.id })
    expect(fixed.cash).toBe(s.cash - repairCost(h))
    expect(fixed.hardware[8].health).toBe(100)
    expect(stats(fixed).temp).toBeLessThan(stats(s).temp)
    expect(tick(s, 5).hardware[8].fault).toBeNull()
    const understaffed = { ...s, staff: s.staff.filter((p) => p.role !== 'tech') }
    expect(stats(understaffed).pue).toBeGreaterThan(stats(s).pue)
    expect(tick(understaffed, 5).hardware[8].fault).toBe('leak')
  })
})

describe('R&D and deployment', () => {
  it('uses GPU allocation and learning rate to control loss, training time and API uptime', () => {
    const s = createGame()
    const paused = apply(s, { type: 'allocate', value: 0 })
    expect(stats(paused).daysLeft).toBe(Infinity)
    expect(tick(paused, 3).training).toEqual(s.training)
    const full = apply(s, { type: 'allocate', value: 100 })
    expect(stats(full).uptime).toBe(0)
    expect(stats(full).daysLeft).toBeLessThan(stats(s).daysLeft)
    expect(act(s, { type: 'allocate', value: 101 })).toBe(s)
    const fast = apply(s, { type: 'lr', value: 2 })
    expect(tick(fast, 15).news.some((n) => n.title.includes('spike'))).toBe(true)
    expect(tick(s, 15).training?.spikes).toBe(0)
  })
  it('validates research, architecture, data, names, funding and reliable estimates', () => {
    const s = apply(createGame(), { type: 'cancelTraining' })
    const train = (changes: Partial<ModelConfig>): Action => ({
      type: 'train',
      config: { ...config, ...changes },
    })
    expect(reason(s, train({ size: '1.8T' }))).toMatch(/MoE/)
    expect(reason(s, train({ size: '70B' }))).toMatch(/research/)
    expect(reason(s, train({ name: '  ' }))).toMatch(/name/)
    expect(reason(s, train({ mix: { ...config.mix, web: 10 } }))).toMatch(/100%/)
    expect(reason(s, train({ lr: 4 }))).toMatch(/learning rate/)
    expect(reason({ ...s, cash: 1 }, train({}))).toMatch(/cash/)
    const started = apply(s, train({}))
    expect(started.cash).toBe(s.cash - trainCost(config))
    expect(stats(started).daysLeft).toBe(trainDays(s, config))
    expect(stats(started).power).toBeGreaterThan(stats(s).power)
  })
  it('penalizes synthetic collapse and rewards better datasets and RLHF', () => {
    const s = build(build(apply(createGame(), { type: 'cancelTraining' }), 'chiller'), 'b200')
    function run(changes: Partial<ModelConfig>) {
      return tick(apply(s, { type: 'train', config: { ...config, ...changes } }), 10).models.at(-1)!.scores
    }
    const good = run({})
    const synthetic = run({ mix: { web: 0, code: 0, books: 0, synthetic: 100 } })
    expect(good.elo).toBeGreaterThan(synthetic.elo)
    expect(good.swe).toBeGreaterThan(run({ mix: { web: 55, code: 5, books: 40, synthetic: 0 } }).swe)
    expect(good.elo).toBeGreaterThan(run({ rlhf: false }).elo)
  })
  it('applies CUDA optimization, quantization and decoding to the deployed model', () => {
    const s = createGame()
    expect(reason(s, { type: 'research', tech: 'fp8' })).toMatch(/CUDA/)
    let next = hire(s, 'cuda')
    expect(memoryNeed(next, config)).toBeLessThan(memoryNeed(s, config))
    expect(reason(next, { type: 'research', tech: 'int4' })).toMatch(/FP8/)
    while (stats(next).skill.cuda < 140) next = hire(next, 'cuda')
    for (const tech of ['fp8', 'int4', 'speculative'] as const) {
      const optimized = apply(next, { type: 'research', tech })
      expect(stats(optimized).tokens).toBeGreaterThan(stats(next).tokens)
      if (tech !== 'speculative') expect(memoryNeed(optimized, config)).toBeLessThan(memoryNeed(next, config))
      expect(act(optimized, { type: 'research', tech })).toBe(optimized)
      next = optimized
    }
  })
})

describe('Specialists and monetization', () => {
  it('hires from every role, replenishes vacancies and gives raises', () => {
    let s = createGame()
    for (const p of s.candidates) {
      const next = apply(s, { type: 'hire', id: p.id })
      expect(stats(next).skill[p.role]).toBeGreaterThan(stats(s).skill[p.role])
      expect(next.cash).toBe(s.cash - p.salary)
      expect(next.candidates.some((c) => c.role === p.role && c.id !== p.id)).toBe(true)
      expect(act(next, { type: 'hire', id: p.id })).toBe(next)
      s = next
    }
    const p = s.staff[0],
      raised = apply(s, { type: 'raise', id: p.id })
    expect(raised.staff[0].morale).toBeGreaterThan(p.morale)
    expect(raised.staff[0].salary).toBe(Math.round(p.salary * 1.15))
    expect(apply(raised, { type: 'fire', id: p.id }).staff.some((x) => x.id === p.id)).toBe(false)
  })
  it('resolves competing offers by deadline or by raising pay, paying a bonus or dedicating compute', () => {
    const s = tick(createGame(), 29)
    const p = s.staff.find((p) => p.id === s.poach!.id)!
    expect(tick(s, 10).staff.some((m) => m.id === p.id)).toBe(false)
    expect(apply(s, { type: 'counter', offer: 'decline' }).staff).toHaveLength(s.staff.length - 1)
    const paid = apply(s, { type: 'counter', offer: 'bonus' })
    expect(paid.cash).toBe(s.cash - 2 * p.salary)
    expect(paid.poach).toBeNull()
    expect(apply(s, { type: 'counter', offer: 'raise' }).staff.find((m) => m.id === p.id)?.salary).toBe(
      Math.round(p.salary * 1.25),
    )
    const reserved = apply(s, { type: 'counter', offer: 'compute' })
    expect(reserved.computeGrants[p.id]).toBe(s.day + 60)
    expect(stats(reserved).compute).toBeCloseTo(stats(s).compute * 0.95, 1)
    expect(tick(reserved, 60).computeGrants).toEqual({})
  })
  it('prices consumer subscriptions and keeps closed tiers empty', () => {
    const s = createGame()
    expect(stats(s).revenue).toEqual({ free: 13824, pro: 6900 * 20, ultra: 420 * 200 })
    const proOnly = apply(apply(s, { type: 'tier', tier: 'ultra', enabled: false }), {
      type: 'tier',
      tier: 'free',
      enabled: false,
    })
    expect(reason(proOnly, { type: 'tier', tier: 'pro', enabled: false })).toBeTruthy()
    const later = tick(proOnly, 140)
    expect(later.users.free + later.users.ultra).toBe(0)
    expect(tick(apply(later, { type: 'tier', tier: 'free', enabled: true })).users.free).toBeGreaterThan(0)
  })
  it('applies monthly enterprise revenue, daily penalty and contract cancellation', () => {
    const s = createGame(),
      c = contracts[0]
    expect(reason(s, { type: 'sign', id: c.id })).toMatch(/sales/)
    const signed = apply(hire(s, 'sales'), { type: 'sign', id: c.id })
    expect(stats(signed).enterprise).toBe(c.fee)
    expect(stats(signed).penalties).toBe(0)
    const breach = apply(signed, { type: 'allocate', value: 100 })
    expect(stats(breach).penalties).toBe(c.penalty)
    expect(tick(breach).cash).toBeCloseTo(breach.cash + stats(breach).net / 30, 2)
    expect(stats(apply(breach, { type: 'cancelContract', id: c.id })).penalties).toBe(0)
  })
  it('supports emergency recovery while enforcing its cooldown', () => {
    const s = createGame()
    expect(act(s, { type: 'rescue' })).toBe(s)
    const rescue = apply({ ...s, cash: -140000 }, { type: 'rescue' })
    expect(rescue.cash).toBe(500000)
    expect(rescue.users.pro).toBe(s.users.pro * 0.8)
    expect(reason({ ...rescue, cash: 0 }, { type: 'rescue' })).toMatch(/30 days/)
  })
})

it('can reach #1 through normal play, receive the one-time surge and advance to 1.8T', () => {
  let s = build(build(createGame(), 'chiller'), 'h100')
  for (const role of ['cuda', 'sales', 'sales', 'safety', 'research', 'research'] as const) s = hire(s, role)
  s = apply(s, { type: 'research', tech: 'fp8' })
  s = apply(s, { type: 'sign', id: 1 })
  s = apply(s, { type: 'sign', id: 2 })
  let surge = 0
  function play(days: number) {
    for (let i = 0; i < days; i++) {
      s = tick(s)
      if (s.poach) s = apply(s, { type: 'counter', offer: 'bonus' })
      const latest = s.models.at(-1)!
      if (latest.id !== s.liveId) {
        const before = stats(s).users
        const deployed = apply(s, { type: 'deploy', id: latest.id })
        if (!s.won && deployed.won) surge = stats(deployed).users / before
        s = deployed
      }
    }
  }
  function train(size: ModelConfig['size']) {
    s = apply(s, {
      type: 'train',
      config: { ...config, name: 'Ion ' + size, size, lr: 1.2, architecture: 'MoE' },
    })
  }
  play(10)
  expect(stats(s).live.name).toBe('Nova-1')
  train('70B')
  play(60)
  expect(stats(s).live.size).toBe('70B')
  s = build(s, 'b200')
  s = hire(hire(s, 'cuda'), 'research')
  s = apply(s, { type: 'research', tech: 'int4' })
  play(30)
  train('400B')
  play(70)
  expect(stats(s).live.size).toBe('400B')
  expect(stats(s).rank).toBe(1)
  expect(s.won).toBe(true)
  expect(surge).toBeGreaterThan(2)
  s = apply(s, { type: 'research', tech: 'speculative' })
  play(20)
  train('1.8T')
  play(200)
  expect(stats(s).live.size).toBe('1.8T')
  expect(stats(s).rank).toBe(1)
  const original = stats(s).users
  s = apply(s, { type: 'deploy', id: s.models[0].id })
  s = apply(s, { type: 'deploy', id: s.models.at(-1)!.id })
  expect(stats(s).users).toBe(original)
})
