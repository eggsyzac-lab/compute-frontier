import { applyAction, reason } from '../sim/commands'
import { terms } from '../commissions/terms'
import { parameters, science, sizes } from '../sim/data'
import { buildingStarter, buildCost, memoryNeed, projectedRun, round, stats, trainCost } from '../sim/metrics'
import { forkSimulation, protectSandbox } from '../sim/world'
import type { Action, GameState, ModelConfig, Size, Specialization, Stats } from '../sim/types'
import type { Profile } from '../research/model'

/** A purchase preview uses exactly the validation and pricing used at checkout.
 * No advancing the calendar, spending live cash or rolling future events. */
export function project(s: GameState, actions: readonly Action[]) {
  const draft = forkSimulation(s)
  for (const action of actions) {
    if (applyAction(draft, action)) return null
  }
  return draft
}

export function forecast(s: GameState, m: Stats, after: GameState) {
  const current = stats(after)
  const days = after.training ? Math.min(current.daysLeft, 30) : 0
  const next = days > 0 && days < 30
    ? stats({ ...after, training: null, allocation: after.frontier?.auto ? 0 : after.allocation })
    : current
  const first = round(after.cash + days * round(current.net / 30, 2), 2)
  const result = { ...after, cash: first }
  protectSandbox(result)
  const low = result.cash
  result.cash = round(result.cash + (30 - days) * round(next.net / 30, 2), 2)
  protectSandbox(result)
  return {
    before: m.net,
    net: current.net,
    delta: current.net - m.net,
    cash: after.cash,
    outlay: round(s.cash - after.cash, 2),
    cash30: result.cash,
    shortage: Math.min(after.cash, low, result.cash) < 0,
    days,
    uptime: current.uptime,
  }
}

export const purposes: Record<Specialization, string> = {
  Language: 'Chat and writing',
  Reasoning: 'Math and logic',
  Coding: 'Coding assistant',
  Image: 'Illustration',
  Video: 'Video generation',
  Audio: 'Music and sound',
  Multimodal: 'Text, pictures and sound',
  Science: 'Science and discovery',
  Robotics: 'Robot control',
  Agents: 'Automate tasks',
}
export const budgets = ['Lean', 'Balanced', 'Ambitious', 'Custom'] as const
export type Budget = typeof budgets[number]

export const parseBudget = (value: string) => /^\d+$/.test(value.trim()) ? Number(value) : NaN

/** 1.2× stays below loss spikes. Keep human feedback and diverse examples
 * at every price point, even on the discounted first run. */
function design(name: string, specialty: Specialization, size: Size, tier: 0|1|2): ModelConfig {
  const tools = ['Agents', 'Robotics', 'Coding'].includes(specialty)
  const learning = ['Science', 'Reasoning', 'Language'].includes(specialty)
  const code = (tools ? 45 : learning ? 30 : 20) + 5 * tier
  const books = (learning ? 20 : 10) + 5 * tier
  const synthetic = 10
  const profile: Profile = {
    voice: tools ? 'Concise' : learning ? 'Socratic' : 'Creative',
    memory: tier === 2 ? 'Personal' : 'Session',
    context: tier === 2 ? 128 : tier === 1 ? 32 : 8,
    agents: !tier || !tools ? 0 : tier === 2 ? 4 : 1,
  }
  return {
    name, family: name.slice(0, 24), version: '1.0',
    architecture: size === '7B' ? 'Dense' : 'MoE', size, specialty, profile,
    lr: 1.2, rlhf: true, mix: { web: 100 - code - books - synthetic, code, books, synthetic },
  }
}
export function suggestName(s: GameState) {
  const prefix = s.founder.name.trim().slice(0, 20)
  const used = new Set(s.models.map(model => model.name.toLowerCase()))
  let suffix = s.models.length + 1
  while (used.has((prefix + ' ' + suffix).toLowerCase())) suffix++
  return prefix + ' ' + suffix
}

export type Plan = {
  config: ModelConfig
  fee: number
  cap: number
  days: number
  memory: number
  error: string | null
}
export function planRun(
  s: GameState, m: Stats, purpose: Specialization, budget: Budget, dollars = 0,
): Plan {
  const name = suggestName(s)
  const tier = budget === 'Lean' ? 0 : budget === 'Balanced' ? 1 : 2
  const base = design(name, purpose, '7B', 0)
  const minimum = trainCost(base, s)
  const custom = budget === 'Custom'
  const floor = trainCost(design(name, purpose, '7B', tier), s)
  const cap = custom ? (Number.isSafeInteger(dollars) && dollars > 0 ? dollars : 0)
    : Math.max(floor, Math.floor(s.cash * [0, .2, .45][tier]))
  const maxDays = custom ? Infinity : tier === 2 ? 365 : 90

  // The 7B grant is lost on the first larger run. Keep it for new founders,
  // and leave deliberate exceptions such as a 70B debut to the full editor.
  let issue = reason(s, { type: 'train', config: base })
  if (custom && !cap) issue = 'Enter a positive whole-dollar budget.'
  else if (cap < minimum) issue = 'Raise the budget to at least $' + minimum.toLocaleString('en-US') + '.'
  else if (s.cash < minimum) issue = 'You need $' + minimum.toLocaleString('en-US') + ' for the smallest quick run.'
  if (!issue) {
    for (const size of [...sizes].reverse()) {
      if (science[size] > m.skill.research || (size !== '7B' && (!tier || !s.models.length))) continue
      for (let t = tier; t >= 0; t--) {
        const config = design(name, purpose, size, t as 0|1|2)
        const fee = trainCost(config, s)
        if (fee > cap || fee > s.cash) continue
        const memory = memoryNeed(s, config, m.skill.cuda)
        if (budget === 'Balanced' && memory > m.memory && (size !== '7B' || t > 0)) continue
        if (reason(s, { type: 'train', config })) break // shared size / network / research gate
        const days = stats(projectedRun(s, config)).daysLeft
        if (days > maxDays && (size !== '7B' || t > 0)) continue
        if (Number.isFinite(days) && days > 0) return { config, fee, days, cap, memory, error: null }
      }
    }
  }
  return {
    config: base, fee: minimum, cap, days: Infinity, memory: memoryNeed(s, base, m.skill.cuda),
    error: issue ?? 'Add working GPUs or increase the training share in Models.',
  }
}

// A single low-cost hall rack can take longer than the first commission
// permits. The CEO may explicitly include a discounted lab rig in the quote.
export function starterOption(s: GameState, m: Stats) {
  if (s.training || s.models.length || m.compute >= 3 || !buildingStarter(s)) return null
  const action = { type: 'build', kind: 'rig' } as const
  const after = project(s, [action])
  if (!after || stats(after).compute <= m.compute) return null
  return { action, after, fee: buildCost(s, 'rig') }
}

export function hillcrest(s: GameState) {
  const order = s.commissions?.order
  if (order?.client !== 1 || order.status !== 'live' || order.days) return
  const { specialty, size, due, goal } = terms(order)
  return { specialty, size, days: due - s.day - goal + 1 }
}
export function briefWarning(s: GameState, plan: Plan) {
  const job = hillcrest(s)
  if (!job) return
  if (plan.config.specialty !== job.specialty || parameters[plan.config.size] < parameters[job.size])
    return 'Hillcrest needs ' + purposes[job.specialty] + ' at ' + job.size + ' or larger. This design won’t qualify.'
  if (job.days < 1) return 'Hillcrest’s deadline is too close for another review.'
  if (plan.days > job.days) return 'Hillcrest deadline at risk. Finish within ' +
    job.days + (job.days === 1 ? ' day.' : ' days.')
}

// Ephemeral, keyed by the exact snapshot, and cleared once the full editor
// mounts. A company switch or reload cannot carry a draft into another slot.
export const quickDraft = new WeakMap<GameState, ModelConfig>()
