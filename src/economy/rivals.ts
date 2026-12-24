import { activity, develop, openRace, post, replacement, shiftAudience } from '../race'
import type { GameState, Rival, Stats } from '../sim/types'
import { news } from '../sim/world'
import { countryById } from '../business'
import { market } from '../empire/market'
import { buyers, customers } from '../enterprise/catalog'
import { chiefs, acquisitions, chipPolicy, regions, places } from './profiles'
import { clamp, pct, roll, bulletin, enter, type Lab } from './state'
import { tradeQuote, localLand } from './finance'

export function capacity(l: Lab, i: number) {
  return Math.round((l.sites.length * 23600 + l.suppliers * 950) * chipPolicy(chiefs[i].chip).capacity)
}

function report(s: GameState, l: Lab, text: string) {
  if(s.race) activity(s,s.economy!.labs.indexOf(l),text)
  l.last = text
  l.day = s.day
  bulletin(s, l.name + ' · ' + text)
}

// One persistent book per competitor. A competitor can be an incumbent
// on an enterprise brief but cannot also bill a player-held contract.
function win(s: GameState, i: number, id: string) {
  const e = s.economy!,
    l = e.labs[i]
  if (l.accounts.includes(id)) return
  for (const other of e.labs) {
    const k = other.accounts.indexOf(id)
    if (k >= 0) other.accounts.splice(k, 1)
  }
  if (l.accounts.length >= 10) l.accounts.shift()
  l.accounts.push(id)
  report(s, l, 'Won ' + buyers.get(id)!.name + ' procurement')
}

export function rivalBid(s: GameState, client: string, stage: number): Rival | undefined {
  const c = buyers.get(client),
    e = s.economy
  if (!c || !e || !e.competition) return
  const base = customers.indexOf(c) + Math.floor(s.day / 14)
  let best = -Infinity,
    winner: Rival | undefined
  for (let i = 0; i < e.labs.length; i++) {
    const l = e.labs[i],
      r = s.rivals[i],
      p = chiefs[i]
    if (l.name !== r.name || l.cash < 30000) continue
    const scarcity = Math.max(0, l.subscribers / capacity(l, i) - 0.85)
    // Cheap pilot bids favor efficient small operators. Larger buyers
    // weight reputation and capacity more heavily.
    const score =
      (l.accounts.includes(client) ? 5 : 0) +
      (p.sector === c.sector ? 10 : 0) +
      l.reputation * (0.035 + stage * 0.04) +
      r.scores.elo * (0.002 + stage * 0.001) +
      (20 - l.price) * (0.75 - stage * 0.23) +
      Math.min(5, l.sites.length) * stage -
      l.accounts.length * 0.85 -
      scarcity * 24 +
      ((base * 17 + i * 7) % 11)
    if (score > best) {
      best = score
      winner = r
    }
  }
  return winner
}

export function bidPressure(s: GameState, name?: string) {
  const e = s.economy,
    l = e?.labs.find((x) => x.name === name)
  if (!e || !l) return 0
  if (!e.competition) return -12
  return clamp(
    Math.round(
      (l.reputation - 67) / 12 +
        (20 - l.price) / 4 +
        5 * (e.competition - 1) -
        (e.partner?.name === l.name ? 2 : 0),
    ),
    -7,
    8,
  )
}

export function switchCustomer(
  s: GameState,
  d: { client: string; price: number; stage: number; service: number; misses: number },
  forced: boolean,
) {
  const rival = rivalBid(s, d.client, d.stage)
  if (!rival) return
  const i = s.rivals.indexOf(rival),
    e = s.economy!,
    l = e.labs[i]
  const loyalty = (s.enterprise?.trust ?? 50) - 50
  const ceiling =
    116 + Math.floor(loyalty / 6) + 4 * d.service - Math.min(8, d.misses * 2) - bidPressure(s, rival.name)
  if (!forced && d.price <= ceiling) return
  win(s, i, d.client)
  return rival.name
}

function procurement(s: GameState) {
  const e = s.economy!
  for (const d of s.enterprise?.deals ?? []) {
    for (const l of e.labs) {
      const j = l.accounts.indexOf(d.client)
      if (j >= 0) l.accounts.splice(j, 1)
    }
  }
  if (s.day % 5 !== 0) return
  const c = customers[Math.floor(s.day / 5) % customers.length]
  if (s.enterprise?.deals.some((d) => d.client === c.id)) return
  const rival = rivalBid(s, c.id, Math.floor(roll(e) * 3))
  if (rival) win(s, s.rivals.indexOf(rival), c.id)
}

function location(s: GameState, i: number) {
  const p = chiefs[i],
    e = s.economy!,
    l = e.labs[i]
  let choice: { id: string; score: number; cost: number } | undefined
  for (const place of regions) {
    const id = place.id
    if (l.sites.includes(id)) continue
    const c = countryById(id),
      d = e.districts[id]
    const occupied = e.labs.reduce((n, x) => n + Number(x.sites.includes(id)), 0)
    const price = localLand(s, id)
    const cost = Math.round(1e6 * price + 1.3e6 * e.foundry * (e.shortage ? 1.23 : 1))
    const energy = c.power * (1 + place.temperature / 100) * e.power
    const score =
      place.demand * 7 -
      occupied * 1.8 -
      c.tax * 0.07 -
      d.policy * c.regulation -
      price * (p.strategy === 'Efficiency' ? 5 : 2) -
      energy * (p.strategy === 'Renewable' ? 6 : 1) +
      (place.stability + place.fiber + place.grid + d.upgrade * 2) / 38 +
      (p.strategy === 'Science' ? place.talent / 22 : 0) +
      roll(e) * 3
    if (!choice || score > choice.score) choice = { id, score, cost }
  }
  return choice
}

// Each operator has a five-way capital choice. Forecast incremental subscription
// margin or cost savings per invested dollar. Cash buffers bind even for leaders.
function invest(s: GameState, i: number, demand: number) {
  const e = s.economy!,
    l = e.labs[i],
    p = chiefs[i]
  const reserve = Math.max(250000, (l.revenue - l.profit) * (2.4 - p.risk / 55))
  const budget = l.cash - reserve
  const capacityNow = capacity(l, i)
  const busy = l.subscribers / capacityNow
  const target =
    {
      Premium: 27,
      Science: 22,
      Efficiency: 14,
      Renewable: 19,
      Scale: 17,
    }[p.strategy] +
    (busy > 0.96 ? 2 : busy < 0.6 ? -2 : 0) +
    Math.round(e.demand * 12) +
    (e.rate > 8 ? 1 : 0)
  const newPrice = l.price + clamp(target - l.price, -2, 2)
  if (newPrice !== l.price) {
    if(s.race&&newPrice<l.price&&s.day%30<3){
      s.rivals[i].price=newPrice
      post(s,i,'price','We just cut Pro from $'+l.price+' to $'+newPrice+' per month. Includes '+s.rivals[i].model+'.')
    }
    l.price = newPrice
    report(s, l, 'Reset Pro to $' + l.price + ' at ' + Math.round(busy * 100) + '% load')
  }

  if (l.profit < 0 && l.sites.length > 1 && (busy < 0.48 || budget < 0)) {
    const id = l.sites.pop()!
    l.subscribers = Math.min(l.subscribers, capacity(l, i))
    // A distressed site returns only salvage, always below even the
    // cheapest possible acquisition price.
    l.cash += 260000
    report(s, l, 'Exited ' + countryById(id).city + ' to restore liquidity')
    return
  }
  if (budget < 200000) return
  const campus =
    busy > 0.94 - p.risk / 500 - (p.strategy === 'Scale' ? 0.08 : 0) && l.sites.length < regions.length
      ? location(s, i)
      : undefined
  const seats = Math.max(0, demand - capacityNow * 0.85)
  const siteYield =
    campus && budget >= campus.cost ? (Math.min(23000, seats) * (l.price - 6) - 35000) / campus.cost : 0
  const buyCost = Math.round((560000 + l.suppliers * 430000) * market(s).price)
  const margin = l.subscribers * (p.strategy === 'Efficiency' ? 0.62 : 0.42) + 2500 * l.sites.length
  const buyYield = l.suppliers < acquisitions.length && budget >= buyCost ? margin / buyCost : 0
  const hurdle = e.rate / 1200 + 0.002 + (100 - p.risk) * 0.00006
  if (campus && siteYield > Math.max(buyYield, hurdle)) {
    l.sites.push(campus.id)
    l.cash -= campus.cost
    report(s, l, 'Built a campus in ' + countryById(campus.id).city)
  } else if (buyYield > hurdle) {
    l.cash -= buyCost
    report(s, l, 'Acquired a ' + acquisitions[l.suppliers++])
  }
}

function publication(s: GameState, i: number) {
  const e = s.economy!,
    l = e.labs[i],
    r = s.rivals[i],
    p = chiefs[i]
  l.progress -= 1
  if (roll(e) < 0.06 + p.risk * 0.001) {
    l.reputation = clamp(l.reputation - 3, 0, 100)
    report(s, l, 'Cancelled a failed prototype')
    return
  }
  l.generation++
  r.model = l.family.slice(0, 72) + ' ' + l.generation
  const ceiling = p.strategy === 'Science' ? 1580 : p.strategy === 'Premium' ? 1530 : 1490
  const gain = Math.max(0, Math.round((ceiling - r.scores.elo) * (0.025 + roll(e) * 0.055)))
  r.scores.elo += gain
  for (const key of ['mmlu', 'swe', 'gpqa'] as const) {
    const focus = p.strategy === 'Science' ? 'gpqa' : p.sector === 'phones' ? 'mmlu' : 'swe'
    r.scores[key] = pct(Math.min(99, r.scores[key] + gain * (key === focus ? 0.125 : 0.075)))
  }
  l.reputation = clamp(l.reputation + 2, 0, 100)
  report(s, l, 'Released ' + r.model + ' · ' + r.scores.elo + ' Elo')
  if (gain >= 12 && s.day % 5 === 0)
    news(s, l.name + ' released ' + r.model + ' at ' + r.scores.elo + ' Elo.')
}

function service(s: GameState, i: number, demand: number) {
  const e = s.economy!,
    l = e.labs[i],
    r = s.rivals[i],
    p = chiefs[i]
  const settings = chipPolicy(p.chip),
    capacityNow = capacity(l, i)
  l.subscribers = Math.round(
    clamp(l.subscribers + (Math.min(capacityNow, demand) - l.subscribers) * 0.085, 0, capacityNow),
  )
  let tax = 0,
    sites = 0,
    power = 0
  for (const id of l.sites) {
    const c = countryById(id),
      d = e.districts[id],
      a = places.get(id)!
    sites += d.fx * (31500 * c.salary + 12000 * c.regulation * d.policy)
    power += c.power * (1 + a.temperature * 0.009) * (0.95 + (92 - a.grid - d.upgrade) / 200)
    tax += c.tax
  }
  const n = l.sites.length
  const electricity = (power / n) * settings.power * (p.strategy === 'Renewable' ? 0.76 : 1) * e.power
  const costs = Math.round(
    sites * e.index + l.subscribers * (3.5 + electricity * 2.3) * (1 - 0.065 * l.suppliers),
  )
  l.revenue =
    l.subscribers * l.price + l.accounts.reduce((sum, id) => sum + (buyers.get(id)!.tier + 1) * 8700, 0)
  const research = Math.round(Math.min(Math.max(0, l.revenue - costs), (l.revenue * p.research) / 100))
  const margin = l.revenue - costs - research
  l.profit = margin - Math.round((Math.max(0, margin) * tax) / (n * 100))
  // Fund training from the current R&D line. Larger iterations cost more
  // and cannot be finished in fewer than 30 days.
  const trial = (340000 + 185000 * l.generation) * (e.shortage ? 1.2 : 1)
  if(s.race)develop(s,i,research)
  else{
    l.progress += Math.min(1, (research * settings.research) / trial) / 30
    if (l.progress >= 1) publication(s, i)
  }
  const shortfall = demand > capacityNow * 1.5 ? 8 : 0
  const quality = clamp((r.scores.elo - 900) * 0.075 + 46 - shortfall + l.suppliers, 30, 98)
  l.reputation = pct(l.reputation + (quality - l.reputation) * 0.016)
  // A cautious CEO retains a larger reserve. Cash-rich mature firms
  // distribute the surplus rather than compounding idle balances forever.
  const reserve = 15e6 + (100 - p.risk) * 340000 + n * 1.8e6 + research * 12
  const payout = clamp(0.18 + 0.82 * (l.cash / reserve) ** 2, 0.18, 1)
  l.dividend = Math.floor(Math.max(0, l.profit) * payout)
  l.cash = clamp(l.cash + Math.round((l.profit - l.dividend) / 30), 0, 1e12)
  if ((s.day + 3 * i) % 10 === 0) invest(s, i, demand)
  r.price = l.price
  r.offices = l.sites.length
  const fundamental = l.cash + n * 1.4e6 + l.revenue * 19 + Math.max(0, l.profit) * 10 + l.suppliers * 350000
  const fair = fundamental * market(s).price
  // Move in small steps so migrated private appraisals do not immediately
  // produce windfall trades at the old price.
  // An opening auction reconciles inherited appraisals over several
  // sessions. Riskier strategies widen the range of daily market orders.
  const previous = r.valuation ?? fair
  const noise = (roll(e) - 0.5) * (0.03 + p.risk * 0.0004)
  const change = clamp((fair / Math.max(1, previous) - 1) * 0.12, -0.035, 0.035) + noise
  const price = clamp(Math.round(previous * (1 + change)), 1e6, 1e12)
  r.valuation = price
  l.history.push(price)
  if (l.history.length > 30) l.history.shift()
}

export function compete(s: GameState, m: Stats) {
  const e = s.economy!
  openRace(s)
  const appeal = e.labs.map((prev, i) => {
    const r = s.rivals[i]
    if (r.name !== prev.name) {
      // A player takeover retires the old security. Cash out the old
      // holding exactly once. Never inherit a position in the newcomer.
      if (prev.units) s.cash += tradeQuote(prev).bid * prev.units
      e.labs[i] = enter(r, i, s.day)
      replacement(s,i)
    }
    const l = e.labs[i],
      p = chiefs[i]
    const quality = clamp((r.scores.elo - 760) / 490, 0.48, 1.65)
    return (
      quality *
      (0.45 + l.reputation / 100) *
      (20 / l.price) ** 1.15 *
      (1 + Math.min(0.4, l.sites.length * 0.05)) *
      (p.strategy === 'Premium' ? 1.18 : 1)
    )
  })
  procurement(s)
  const player = m.live?.id ? Math.min(5, ((m.users / 5e6 + 0.25) * m.uptime) / 100) : 0
  const total = appeal.reduce((n, a) => n + a, player)
  const buyersPool = (540000 + Math.min(950000, Math.sqrt(s.day) * 13200)) * (1 + e.demand) * (e.labs.length / 12)
  for (let i = 0; i < e.labs.length; i++) service(s, i, (buyersPool * appeal[i]) / total)
  shiftAudience(s,m)
}
