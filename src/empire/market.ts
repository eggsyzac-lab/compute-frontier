import type { GameState } from '../sim/types'

// A 120-day business cycle. Small, unlisted companies keep the original
// economy until their first million users. A finance chief hedges downside.
const phases = [
  { name: 'Recovery', price: 1, demand: 0, power: 1 },
  { name: 'Expansion', price: 1.17, demand: 0.18, power: 1.03 },
  { name: 'Inflation', price: 1.04, demand: 0.02, power: 1.16 },
  { name: 'Recession', price: 0.78, demand: -0.22, power: 0.96 },
]

export function market(s: GameState) {
  const active = !!s.business.listingDay || s.users.free + s.users.pro + s.users.ultra >= 1_000_000
  const index = Math.floor((s.day - 1) / 30) % phases.length
  const phase = active ? phases[index] : phases[0]
  const hedged = s.empire?.team.includes('CFO')
  return {
    ...phase,
    name: active ? phase.name : 'Private market',
    next: phases[(index + 1) % phases.length].name,
    remaining: 30 - ((s.day - 1) % 30),
    demand: hedged && phase.demand < 0 ? phase.demand / 2 : phase.demand,
    power: hedged && phase.power > 1 ? (phase.power + 1) / 2 : phase.power,
    active,
  }
}
