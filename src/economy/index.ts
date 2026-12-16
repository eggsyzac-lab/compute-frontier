import type { GameState, Stats } from '../sim/types'
import { countryById } from '../business'
import { news } from '../sim/world'
import { regions } from './profiles'
import { settle } from './finance'
import { compete } from './rivals'
import { clamp, pct, roll, bulletin } from './state'

export { initializeEconomy, newEconomy, validEconomy, type EconomyState } from './state'
export { economicAssets, economyEffects, equipmentPrice, localLand } from './finance'
export { rivalBid, bidPressure, switchCustomer } from './rivals'

function advanceMarkets(s: GameState) {
  const e = s.economy!
  if (--e.remaining === 0) {
    e.cycle = (e.cycle + 1) % 4
    e.remaining = 36 + Math.floor(roll(e) * 79)
    const text = [
      'Demand is recovering. Foundry lead times are easing.',
      'AI orders are climbing. Rising demand may tighten chip supply.',
      'Inflation is lifting power costs and borrowing rates.',
      'Recession is weakening demand. Equipment discounts may follow.',
    ][e.cycle]
    bulletin(s, text)
    news(s, text)
  }
  if (e.shortage) e.shortage--
  // Mean reversion keeps compounding bounded over multi-decade campaigns.
  const phase = e.cycle
  const approach = (current: number, target: number, speed: number) => current + (target - current) * speed
  e.inflation = approach(e.inflation, [2, 4.5, 9, -1.5][phase], 0.045)
  e.rate = approach(e.rate, Math.max(1.25, e.inflation + 1.7), 0.04)
  e.index = clamp(e.index * (1 + e.inflation / 36000) + (1 - e.index) * 0.0015, 0.8, 1.55)
  e.demand = clamp(
    approach(e.demand, [0, 0.22, 0.045, -0.22][phase], 0.074) + (roll(e) - 0.5) * 0.01,
    -0.32,
    0.32,
  )
  e.power = clamp(approach(e.power, [1, 1.07, 1.22, 0.94][phase], 0.08) + (roll(e) - 0.5) * 0.02, 0.78, 1.4)
  e.foundry = clamp(
    approach(e.foundry, [0.96, 1.04, 1.1, 0.88][phase], 0.055) + (roll(e) - 0.5) * 0.012,
    0.8,
    1.3,
  )
  if (s.day % 7 !== 0) return
  if (!e.shortage && roll(e) < (phase === 1 ? 0.18 : 0.038)) {
    e.shortage = 10 + Math.floor(roll(e) * 19)
    const text = 'Foundry shortage · equipment quotes rise 23% for ' + e.shortage + ' days.'
    bulletin(s, text)
    news(s, text, 'bad')
  }
  const quotes = new Map<string, number>()
  for (const p of regions) {
    const d = e.districts[p.id]
    if (p.currency !== 'USD') {
      d.fx = quotes.get(p.currency) ?? clamp(approach(d.fx, 1, 0.08) + (roll(e) - 0.5) * 0.054, 0.72, 1.34)
      quotes.set(p.currency, d.fx)
    }
  }
  const p = regions[Math.floor(roll(e) * regions.length)],
    d = e.districts[p.id],
    city = countryById(p.id).city
  if (d.upgrade < 18 && roll(e) < 0.52) {
    d.upgrade++
    bulletin(s, city + ' commissioned new fiber and grid capacity.')
  } else {
    d.policy = pct(clamp(d.policy + (roll(e) - 0.48) * (1 - p.stability * 0.008) * 0.55, 0.76, 1.38))
    bulletin(
      s,
      city + ' changed environmental compliance costs to ' + Math.round(d.policy * 100) + '% of base.',
    )
  }
}

export function dailyEconomy(s: GameState, m: Stats) {
  if (!s.economy) return
  settle(s)
  advanceMarkets(s)
  compete(s, m)
}
