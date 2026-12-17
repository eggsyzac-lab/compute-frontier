import {locked} from '../progression'
import type { GameState, Stats } from './types'
import { stats, autoAllocation } from './metrics'
import { news } from './world'

export interface FrontierState {
  auto: boolean
  stage: number
  remaining: number
}

export const studies = [
  {
    name: 'Cross-domain reasoning',
    size: '5T',
    days: 30,
    cost: 20e6,
    safety: 50,
    research: 425,
    bonus: '5% more training throughput',
  },
  {
    name: 'Long-horizon planning',
    size: '10T',
    days: 60,
    cost: 120e6,
    safety: 100,
    research: 490,
    bonus: '10% more training throughput in total',
  },
  {
    name: 'Independent safety trials',
    size: '50T',
    days: 90,
    cost: 500e6,
    safety: 150,
    research: 565,
    bonus: 'Unlock 100T training and a 15% training bonus',
  },
  {
    name: 'AGI demonstration',
    size: '100T',
    days: 120,
    cost: 2e9,
    safety: 200,
    research: 650,
    bonus: '25% faster training and 10% more inference throughput',
  },
] as const
export const emptyFrontier = (): FrontierState => ({ auto: false, stage: 0, remaining: 0 })
export function validFrontier(f: FrontierState) {
  return (
    !!f &&
    typeof f.auto === 'boolean' &&
    Number.isInteger(f.stage) &&
    f.stage >= 0 &&
    f.stage <= studies.length &&
    Number.isInteger(f.remaining) &&
    f.remaining >= 0 &&
    f.remaining <= (studies[f.stage]?.days ?? 0)
  )
}
export function studyGate(s: GameState, m: Stats) {
  const f = s.frontier ?? emptyFrontier()
  const project = studies[f.stage]
  if (!project) return 'Research complete.'
  if(f.stage>=2 && locked(s,'trials'))return locked(s,'trials')
  if (m.skill.safety < project.safety || m.skill.research < project.research)
    return 'Needs ' + project.research + ' research and ' + project.safety + ' safety skill.'
  if (f.remaining) return
  if (!s.models.some((model) => model.size === project.size && model.rlhf))
    return 'Complete a ' + project.size + ' model with RLHF.'
  if (s.cash < project.cost) return 'Insufficient funds.'
}
export function startStudy(s: GameState) {
  const reason = studyGate(s, stats(s))
  if (reason) return reason
  const f = (s.frontier ??= emptyFrontier())
  if (f.remaining) return 'Research already underway.'
  const project = studies[f.stage]
  f.remaining = project.days
  s.cash -= project.cost
  news(s, project.name + ' has started. Maintain staffing for ' + project.days + ' days.')
}

// Reserve 10% for sudden demand and use the rest for training. Dedicated
// campuses are independent of this slider. Never spend cash on this policy.
export function balance(s: GameState) {
  if (s.frontier?.auto) s.allocation = autoAllocation(s)
}
export function dailyFrontier(s: GameState, m: Stats) {
  const f = s.frontier
  if (!f) return
  if (f.remaining && !studyGate(s, m) && --f.remaining === 0) {
    const project = studies[f.stage++]
    news(s, project.name + ' completed. ' + project.bonus + '.', 'good')
  }
  balance(s)
}
