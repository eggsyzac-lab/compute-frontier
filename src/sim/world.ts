import type { GameState, HardwareKind, ModelConfig, Role, Staff, News } from './types'
import { family, given, profiles, rivals, roles, salaries, traitEffect } from './data'
import { clamp, round, stats } from './metrics'

export function copy<T>(value: T): T {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : (JSON.parse(JSON.stringify(value)) as T)
}

// Persist the generator in the save so reloading a day preserves its outcomes.
export function random(s: GameState) {
  s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export function pick<T>(s: GameState, items: T[]) {
  return items[Math.floor(random(s) * items.length)]
}

export function news(s: GameState, title: string, kind: News['kind'] = 'info') {
  s.news.unshift({ id: s.nextId++, day: s.day, title, kind })
  if (s.news.length > 100) s.news.pop()
}

export function candidate(s: GameState, role: Role): Staff {
  const id = s.nextId++
  const trait = pick(s, Object.keys(traitEffect))
  const skill = 54 + Math.floor(random(s) * 44)
  const salary = round(salaries[role] * (skill / 76) ** 1.4 * (trait === 'Efficient' ? 0.85 : 1), -2)
  let name: string
  do {
    name = pick(s, given) + ' ' + pick(s, family)
  } while (s.staff.some((p) => p.name === name) || s.candidates.some((p) => p.name === name))
  return { id, name, role, skill, trait, salary, resume: pick(s, profiles[role]), morale: 90 }
}

export function refresh(s: GameState) {
  s.candidates = []
  for (const role of roles) s.candidates.push(candidate(s, role))
  s.lastRefresh = s.day
}

export function lossAt(s: GameState, progress: number) {
  return round(1.34 + 3.25 * Math.exp(-progress / 25) + 0.12 * (random(s) - 0.5), 3)
}

export function createGame(): GameState {
  const config: ModelConfig = {
    name: 'Nova-1',
    size: '7B',
    architecture: 'Dense',
    mix: { web: 35, code: 40, books: 15, synthetic: 10 },
    rlhf: true,
    lr: 1,
  }
  const kinds: HardwareKind[] = [
    'rig',
    'rig',
    'rig',
    'rig',
    'rig',
    'rig',
    'rig',
    'rig',
    'crac',
    'crac',
    'transformer',
    'switch',
  ]
  const s: GameState = {
    day: 1,
    cash: 1250000,
    allocation: 60,
    hardware: kinds.map((kind, slot) => ({ id: slot + 1, kind, slot, health: 100, fault: null })),
    staff: [],
    candidates: [],
    training: { ...config, progress: 42, loss: [], spikes: 0 },
    liveId: 13,
    models: [
      {
        ...config,
        mix: { web: 75, code: 20, books: 5, synthetic: 0 },
        rlhf: false,
        name: 'Nova Mini',
        id: 13,
        scores: { mmlu: 56, swe: 18, gpqa: 25, elo: 995 },
        day: 1,
      },
    ],
    rivals: copy(rivals),
    news: [],
    tiers: { free: true, pro: true, ultra: true },
    users: { free: 38400, pro: 6900, ultra: 420 },
    contracts: [],
    research: [],
    poach: null,
    effects: {},
    won: false,
    seed: 0xa6b23cde,
    nextId: 14,
    computeGrants: {},
    recentEvents: [],
    lastPenalty: 0,
    lastRefresh: 1,
    lastRescue: -30,
  }
  for (const role of ['tech', 'tech', 'research', 'research'] as const) {
    const member = candidate(s, role)
    member.skill = role === 'tech' ? 68 : 75
    member.salary = salaries[role]
    member.trait = role === 'tech' ? 'Loyal' : 'Focused'
    s.staff.push(member)
  }
  refresh(s)
  for (let i = 0; i <= 42; i++) s.training!.loss.push(lossAt(s, i))
  news(s, 'Nova Mini launches to 45,720 users. Pro and Ultra subscriptions are live.', 'good')
  news(s, 'Meridian AI leads Arena at 1,375 Elo with its latest model, Apex.')
  news(s, 'Nova-1 is training. Deploy it from Models when the run finishes.')
  return s
}

export function leave(s: GameState, id: number) {
  s.staff = s.staff.filter((p) => p.id !== id)
  delete s.computeGrants[id]
  if (s.poach?.id === id) s.poach = null
}

export function signups(s: GameState, fraction: number) {
  const base = s.users.free + s.users.pro + s.users.ultra
  for (const tier of ['free', 'pro', 'ultra'] as const) {
    if (!s.tiers[tier]) continue
    const ratio = tier === 'free' ? 0.84 : tier === 'pro' ? 0.15 : 0.01
    s.users[tier] += Math.max(1, round(Math.max(base, 4000) * fraction * ratio))
  }
}

export function checkVictory(s: GameState) {
  if (s.won) return
  const m = stats(s)
  if (m.rank !== 1) return
  s.won = true
  signups(s, 1.4)
  news(s, 'Frontier takes #1 in Arena! ' + m.live.name + ' sparks a wave of organic signups.', 'good')
}

export function morale(p: Staff, delta: number) {
  p.morale = clamp(p.morale + delta, 0, 100)
}
