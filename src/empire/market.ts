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
  // Advanced saves keep a persistent macroeconomy. The phase changes its
  // direction while prices and demand converge over a number of weeks.
  if (s.economy) {
    const e = s.economy
    const regime = phases[e.cycle]
    return {
      name: regime.name,
      next: phases[(e.cycle + 1) % phases.length].name,
      active: true,
      remaining: e.remaining,
      demand: hedged && e.demand < 0 ? e.demand / 2 : e.demand,
      power: hedged && e.power > 1 ? (e.power + 1) / 2 : e.power,
      price: regime.price * (1 - (e.rate - 4) * 0.012),
    }
  }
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
