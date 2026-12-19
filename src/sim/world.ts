import { checkProfile, design } from '../research/model'
import type {
  GameState,
  HardwareKind,
  ModelConfig,
  Role,
  Staff,
  News,
  Launch,
  LaunchSummary,
  Founder,
  Model,
} from './types'
import {
  family,
  given,
  profiles,
  rivals,
  roles,
  salaries,
  traitEffect,
  challengers,
  specialties,
  workloads,
} from './data'
import { businessEffects, createBusiness } from '../business'
import { createSocial, networks } from '../social'
import { difficulties, legacyFounder, siteLevel, siteNames } from '../expansion'
import { clamp, round, stats } from './metrics'

export function copy<T>(value: T): T {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : (JSON.parse(JSON.stringify(value)) as T)
}

// A day updates counters, messages and current launches. Keep historical
// headlines, comment text, scores and dataset settings read-only. Copy the
// mutable containers without asking structuredClone to walk the entire archive.
export function forkSimulation(current: GameState): GameState {
  const { models, social, news, ...changing } = current
  const channels = { ...social.channels }
  for (const app of networks) {
    const c = channels[app]
    channels[app] = {
      ...c,
      posts: c.posts.map((post) => ({ ...post, comments: post.comments.slice() })),
      alerts: c.alerts.map((alert) => ({ ...alert })),
      messages: c.messages.map((message) => ({ ...message })),
    }
  }
  return {
    ...copy(changing),
    social: { ...social, channels },
    news: news.slice(),
    models: models.map((model) => ({
      ...model,
      ...(model.profile && { profile: { ...model.profile } }),
      ...(model.release && { release: { ...model.release } }),
      ...(model.feedback && { feedback: { ...model.feedback } }),
    })),
  }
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
  const salary = round(
    businessEffects(s).salary * salaries[role] * (skill / 76) ** 1.4 * (trait === 'Efficient' ? 0.85 : 1),
    -2,
  )
  const used = (name: string) =>
    s.staff.some((p) => p.name === name) || s.candidates.some((p) => p.name === name)
  let name = pick(s, given) + ' ' + pick(s, family)
  // A full team must never block the day on an unbounded name reroll.
  for (let attempt = 1; attempt < 8 && used(name); attempt++) {
    name = pick(s, given) + ' ' + pick(s, family)
  }
  if (used(name)) {
    const pool = given.length * family.length
    for (let i = 0; i < pool && used(name); i++) {
      name = given[Math.floor(i / family.length)] + ' ' + family[i % family.length]
    }
  }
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

// Keep the predecessor's opening scenario solely for migration and regression tests.
// The new-game menu always calls foundCompany, even for a Sandbox save.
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
    founder: copy(legacyFounder),
    social: createSocial(),
    business: createBusiness(),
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

export function foundCompany(config: Founder): GameState {
  const founder = { ...config, name: config.name.trim(), ceo: config.ceo.trim() }
  delete founder.legacy
  // Seed a reproducible labor market for each founder without consulting the network.
  let seed = 2166136261
  for (const char of [founder.name, founder.ceo, founder.country].join('|')) {
    seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0
  }
  const s: GameState = {
    founder,
    day: 1,
    cash: difficulties[founder.difficulty].cash,
    level: difficulties[founder.difficulty].level,
    allocation: 75,
    hardware: [],
    candidates: [],
    staff: [],
    training: null,
    models: [],
    liveId: 0,
    rivals: copy([...rivals, ...challengers]).map((r, i) => ({
      ...r,
      valuation: 10_000_000 * (7 - i),
      offices: 1 + Math.floor((6 - i) / 2),
      price: 15 + (i % 3) * 5,
    })),
    news: [],
    tiers: { free: true, pro: true, ultra: true },
    users: { free: 0, pro: 0, ultra: 0 },
    contracts: [],
    research: [],
    poach: null,
    effects: {},
    won: false,
    seed,
    nextId: 1,
    computeGrants: {},
    recentEvents: [],
    lastPenalty: 0,
    lastRefresh: 1,
    lastRescue: -30,
    social: createSocial(),
    business: createBusiness(),
  }
  refresh(s)
  news(s, 'A starter grant lowers the cost of your first 7B training run.')
  news(s, founder.ceo + ' founded ' + founder.name + '. Open Data center to install your first rack, or meet a client in Commissions.', 'good')
  return s
}

export function upgradeSite(s: GameState) {
  const prior = s.level ?? (s.founder.legacy ? 4 : 0)
  s.level = siteLevel(s)
  if (s.level > prior) {
    news(s, s.founder.name + ' expands into a new facility · ' + siteNames[s.level] + '.', 'good')
  }
}

export function protectSandbox(s: GameState) {
  if (s.campaign?.unlimited ?? s.founder.difficulty === 'sandbox') s.cash = Math.max(s.cash, difficulties.sandbox.cash)
}

export function leave(s: GameState, id: number) {
  s.staff = s.staff.filter((p) => p.id !== id)
  delete s.computeGrants[id]
  if (s.poach?.id === id) s.poach = null
}

export function signups(s: GameState, fraction: number) {
  if (!s.liveId) return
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
  news(
    s,
    s.founder.name + ' takes #1 in Arena! ' + m.live.name + ' sparks a wave of organic signups.',
    'good',
  )
}

export function morale(p: Staff, delta: number) {
  p.morale = clamp(p.morale + delta, 0, 100)
}

function validLaunch(p: Launch) {
  return (
    p &&
    Number.isSafeInteger(p.id) &&
    p.id > 0 &&
    Number.isSafeInteger(p.day) &&
    p.day >= 1 &&
    ['commercial', 'open', 'private'].includes(p.access) &&
    Number.isInteger(p.price) &&
    p.price >= 5 &&
    p.price <= 100 &&
    Number.isInteger(p.budget) &&
    p.budget >= 0 &&
    p.budget <= 1_000_000 &&
    (p.access !== 'private' || p.budget === 0) &&
    typeof p.pitch === 'string' &&
    p.pitch.length <= 120
  )
}

// Extra checks for data that did not exist in the original save format.
export function validCareer(s: GameState): boolean {
  const modelIds = new Set(s.models.map((model) => model.id))
  const day = (n: number) => Number.isInteger(n) && n > 0 && n <= s.day
  const count = (n: number) => Number.isSafeInteger(n) && n >= 0
  const summary = (p: LaunchSummary) =>
    validLaunch(p) &&
    day(p.day) &&
    count(p.viewers) &&
    count(p.signups) &&
    count(p.sentiment) &&
    p.sentiment <= 100 &&
    modelIds.has(p.id)
  const config = (m: ModelConfig) =>
    !checkProfile(s,m) &&
    (m.specialty === undefined || specialties.includes(m.specialty)) &&
    (m.family === undefined || (typeof m.family === 'string' && m.family.length <= 24)) &&
    (m.version === undefined || (typeof m.version === 'string' && m.version.length <= 12))
  if (
    s.rivals.some(
      (r) =>
        (r.price !== undefined && (!count(r.price) || r.price < 5 || r.price > 100)) ||
        (r.valuation !== undefined && !count(r.valuation)) ||
        (r.offices !== undefined && (!count(r.offices) || r.offices > 1000)),
    )
  )
    return false
  if (s.level !== undefined && (!count(s.level) || s.level >= siteNames.length)) return false
  if (
    s.hardware.filter((h) => h.starter).length > 1 ||
    s.hardware.some((h) => h.starter !== undefined && (h.starter !== true || h.kind !== 'rig'))
  )
    return false
  if (s.training && !config(s.training)) return false
  if (s.liveId === 0 && (s.contracts.length || s.won || Object.values(s.users).some((n) => n !== 0)))
    return false
  if (
    s.launch !== undefined &&
    (!validLaunch(s.launch) ||
      s.launch.day <= s.day ||
      s.launch.day > s.day + 30 ||
      !modelIds.has(s.launch.id))
  )
    return false
  if (s.lastLaunch !== undefined && !summary(s.lastLaunch)) return false
  return s.models.every(
    (m) =>
      config(m) &&
      (m.feedback === undefined || (m.feedback && count(m.feedback.helpful) && count(m.feedback.flagged))) &&
      (m.ratingDay === undefined || day(m.ratingDay)) &&
      (m.release === undefined ||
        (summary(m.release) && m.release.id === m.id && m.release.access !== 'private')),
  )
}

export function launchError(s: GameState, p: Launch) {
  if (s.launch) return 'Cancel the scheduled launch before planning another.'
  const model = s.models.find((m) => m.id === p.id)
  if (!model) return 'Choose a trained model.'
  if (!validLaunch(p)) return 'Check the price, budget and pitch. Internal demos have no ad budget.'
  if (p.day < s.day || p.day > s.day + 30) return 'Choose today or a date within the next 30 days.'
  if (p.budget > s.cash && p.budget > 0) return 'Not enough cash for this campaign.'
  if (p.access === 'private') return null
  if (!stats({ ...s, liveId: p.id }).tokens) return 'Allocate working GPUs to inference first.'
  if (model.release && p.day - model.release.day < 3) return 'Wait until this model’s three-day event ends.'
  return null
}

// A public debut drives three daily audience waves. Prices, prior feedback,
// model quality and capacity all matter, while a rerun needs paid promotion.
function audience(s: GameState, p: LaunchSummary, model: Model, reach: number) {
  const m = stats(s)
  const quality = clamp((model.scores.elo - 850) / 600, 0, 1)
  const served = m.tokens ? m.uptime / 100 : 0
  const price = Math.pow(20 / p.price, 0.8)
  const sentiment = clamp(
    round(
      28 +
        quality * 38 +
        served * 26 +
        (p.access === 'open' ? 10 : 0) +
        (s.social.reputation - 50) * 0.25 -
        (p.price - 20) * 0.3,
    ),
    0,
    100,
  )
  const views = round(
    reach *
      workloads[model.specialty ?? 'Language'].reach * design(model).reach *
      (p.access === 'open' ? 1.55 : 1) *
      (0.7 + quality * 0.7) *
      businessEffects(s).growth,
  )
  const intent = ((views * sentiment) / 100) * served
  const paid = price * (p.access === 'open' ? 0.61 : 1)
  const gains = {
    free: round(intent * 0.29),
    pro: round(intent * 0.035 * paid),
    ultra: round(intent * 0.002 * paid),
  }
  p.sentiment = sentiment
  p.viewers += views
  for (const tier of ['free', 'pro', 'ultra'] as const) {
    if (s.tiers[tier]) {
      s.users[tier] += gains[tier]
      p.signups += gains[tier]
    }
  }
  model.release = { ...p }
}

export function launchModel(s: GameState, plan: Launch) {
  delete s.launch
  const model = s.models.find((m) => m.id === plan.id)!
  const p: LaunchSummary = { ...plan, day: s.day, viewers: 0, signups: 0, sentiment: 0 }
  if (plan.access === 'private') {
    s.lastLaunch = p
    p.viewers = s.staff.length + 1
    p.sentiment = clamp(round((model.scores.elo - 500) / 11), 0, 100)
    news(s, model.name + ' demoed privately. Test it in the playground before a public launch.')
    return
  }
  if (!stats({ ...s, liveId: plan.id }).tokens) {
    s.cash += plan.budget
    news(
      s,
      model.name + ' launch canceled. Marketing refunded. Restore inference before trying again.',
      'bad',
    )
    return
  }
  s.lastLaunch = p
  const fresh = !model.release
  const base = fresh ? Math.min(200000, 1850 + stats(s).users * 0.12) : 0
  s.liveId = model.id
  audience(s, p, model, base + Math.sqrt(plan.budget) * 85)
  news(
    s,
    model.name +
      ' is live. ' +
      p.viewers.toLocaleString('en-US') +
      ' viewers and ' +
      p.signups.toLocaleString('en-US') +
      ' signups on opening day.',
    'good',
  )
  checkVictory(s)
  if (stats(s).uptime < 99) news(s, 'API demand exceeds capacity. Shift GPUs to inference.', 'bad')
}

export function launchDay(s: GameState) {
  if (s.launch && s.launch.day <= s.day) launchModel(s, s.launch)
  // A private demo can run alongside a public launch without cutting it short.
  const model = s.models.find((m) => m.id === s.liveId)
  if (!model?.release) return
  const p = model.release
  const age = s.day - p.day
  if (age !== 1 && age !== 2) return
  audience(s, p, model, p.viewers * (age === 1 ? 0.28 : 0.12))
  if (s.lastLaunch?.id === p.id && s.lastLaunch.day === p.day && s.lastLaunch.access !== 'private')
    s.lastLaunch = { ...p }
  if (age === 2) {
    news(
      s,
      model.name +
        ' launch wraps with ' +
        p.signups.toLocaleString('en-US') +
        ' signups and ' +
        p.sentiment +
        '% positive reactions.',
      p.sentiment >= 60 ? 'good' : 'info',
    )
  }
}
