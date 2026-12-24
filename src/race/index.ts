import type { GameState, Stats } from '../sim/types'
import { planPrices } from '../sim/metrics'
import { news } from '../sim/world'
import { chiefs, chipPolicy } from '../economy/profiles'
import { clamp, enter, roll, bulletin } from '../economy/state'
import {
  audience,
  beginRace,
  core,
  entrants,
  inferred,
  newRun,
  post,
  specialties,
  type Response,
} from './state'
export * from './state'

// Called on a draft on the first simulation day. Loading a previous save
// doesn't change its board, stock holdings, difficulty or current research.
export function openRace(s: GameState) {
  if (!s.campaign || !s.economy) return
  if (s.race) {
    const since = s.day - s.race.since
    if (since >= 720 && (since - 720) % 1440 === 0) incubate(s, Math.floor(since / 1440))
    return
  }
  const e = s.economy
  for (const [brand, family, elo, offices, price] of entrants) {
    let name: string = brand
    for (
      let i = 2;
      s.rivals.some((r) => r.name === name) || s.empire?.holdings.some((h) => h.name === name);
      i++
    )
      name = brand + ' ' + i
    const r = {
      name,
      model: family,
      offices,
      price,
      valuation: (10 + offices * 10) * 1e6,
      scores: {
        elo,
        mmlu: Math.round((elo - 305) / 13),
        gpqa: Math.round((elo - 695) / 10),
        swe: Math.round((elo - 746) / 10),
      },
    }
    const i = s.rivals.length,
      l = enter(r, i, s.day)
    l.progress = 0.05 + ((i * 17) % 51) / 100
    s.rivals.push(r)
    e.labs.push(l)
  }
  beginRace(s)
  for (let i = core; i < s.rivals.length; i += 3) {
    const r = s.rivals[i]
    post(
      s,
      i,
      'entry',
      'We are opening ' +
        r.model +
        ' to ' +
        specialties[i].toLowerCase() +
        ' teams. Plans start at $' +
        r.price +
        ' a month.',
    )
  }
  news(
    s,
    'The field now has ' +
      s.rivals.length +
      ' labs. See the AI race for their next moves. Extra switching starts after 60 days.',
  )
}
// A mature lab can close out a weak competitor's public listing. Preserve
// the original twelve slots and never retire a firm with a live player tie.
const seeds = [
  ['Cedar Labs', 'Juniper'],
  ['Iris Machine', 'Blossom'],
  ['Kite Works', 'Zephyr'],
  ['Halo Compute', 'Sundog'],
  ['Copper AI', 'Patina'],
  ['Argent', 'Sterling'],
]
function incubate(s: GameState, round: number) {
  const e = s.economy!
  if (!e.competition) return
  const firms = e.labs.map((lab, i) => ({ lab, i })).filter(({ lab, i }) => s.rivals[i].name === lab.name)
  const exits = firms.filter(
    ({ lab: l, i }) =>
      i >= 18 &&
      !l.units &&
      !l.accounts.length &&
      e.partner?.name !== l.name &&
      s.poach?.rival !== l.name &&
      s.empire?.bid?.name !== l.name &&
      !s.enterprise?.bids.some((b) => b.rival === l.name) &&
      !s.network?.wire?.following.includes(l.name) &&
      s.network?.wire?.poll?.lab !== l.name &&
      !s.silicon?.buyers.some((b) => b.name === l.name && b.week === Math.floor((s.day - 1) / 7)),
  )
  const target = exits.sort((a, b) => a.lab.profit - b.lab.profit)[0]
  if (!target) return
  const { lab, i } = target
  const price = Math.round(lab.cash * 0.35 + lab.revenue * 6 + lab.sites.length * 1.6e6)
  const buyer = firms
    .map(({ lab: l }) => l)
    .filter(
      (l) =>
        l !== lab &&
        l.profit > 2 * lab.profit &&
        l.cash > price * 1.7 &&
        (l.suppliers < 6 || lab.sites.some((id) => !l.sites.includes(id))),
    )
    .sort((a, b) => b.cash - a.cash)[0]
  if (!buyer) return
  buyer.cash -= price
  if (buyer.suppliers < 6) buyer.suppliers++
  else buyer.sites.push(lab.sites.find((id) => !buyer.sites.includes(id))!)
  const [brand, model] = seeds[round % seeds.length]
  let name = brand
  for (let k = 2; s.rivals.some((r) => r.name === name) || s.empire?.holdings.some((h) => h.name === name); k++)
    name = brand + ' ' + k
  s.rivals[i] = {
    name,
    model,
    offices: 1,
    price: 15,
    valuation: 10e6,
    scores: { elo: 1100, mmlu: 66, swe: 34, gpqa: 44 },
  }
  news(s, buyer.name + ' bought ' + lab.name + ' for its hardware. Startup ' + name + ' joined Arena.')
}
export function activity(s: GameState, i: number, text: string) {
  if (!s.race) return
  // Prevent routine enterprise procurement and daily tariff changes from
  // displacing the launch calendar. Announce deals on a rotating sample.
  if (text.startsWith('Won ') && s.day % 20 === 0)
    post(s, i, 'deal', text + '. Our team is now onboarding developers.')
  if (text.startsWith('Built ')) post(s, i, 'build', text + '. More capacity for training and faster replies.')
}
export function replacement(s: GameState, i: number) {
  if (!s.race) return
  const r = s.rivals[i]
  s.race.runs[i] = newRun(r, 12800)
  post(
    s,
    i,
    'entry',
    'New lab on the exchange. Try our debut model ' + r.model + ' for $' + r.price + ' a month.',
  )
}
export function active(s: GameState, t: Response) {
  const r = s.race?.response
  return !!r && r.type === t && r.until >= s.day
}
export const deskFee = 125000
export const strategy = {
  audit: {
    title: 'Publish evaluations',
    body: 'Cut switching by 40% if your live model is within 120 Elo of the challenger.',
    cost: 15000,
    per: 0.002,
  },
  loyalty: {
    title: 'Fund loyalty credits',
    body: 'Protect 75% of accounts at risk of switching.',
    cost: 25000,
    per: 0.008,
  },
  sprint: {
    title: 'Accelerate training',
    body: 'Gain 35% training speed. Each training day carries a 4% chance of a loss spike.',
    cost: 50000,
    per: 0.005,
  },
}
export function responseQuote(s: GameState, t: Response) {
  return strategy[t].cost + Math.round(audience(s) * strategy[t].per)
}
export function direct(s: GameState, action: Response | 'desk', max: number): void | string {
  const a = s.race
  if (!a) return 'Resume for one day to open the league.'
  if (s.business.removed) return 'Regain your CEO seat first.'
  if (action === 'desk') {
    if (a.desk) return 'Your intelligence team is already active.'
    if (!(max >= deskFee && s.cash >= deskFee)) return 'Keep $125,000 available.'
    s.cash -= deskFee
    a.desk = true
    return
  }
  if (!Object.prototype.hasOwnProperty.call(strategy, action)) return 'Select a strategy.'
  if (a.response && a.response.until > s.day) return 'Finish the current response first.'
  if (action === 'sprint' ? !s.training : !s.liveId)
    return action === 'sprint' ? 'Train a model first.' : 'Launch a public model first.'
  const cost = responseQuote(s, action)
  if (!(max >= cost)) return 'Audience changed. Review the quote again.'
  if (s.cash < cost) return 'Insufficient funds.'
  s.cash -= cost
  a.response = { type: action, until: s.day + 30 }
  news(s, strategy[action].title + ' · 30-day response started.')
}
export function pressure(s: GameState, level: number): string | void {
  if (!s.economy || ![0, 0.5, 1, 2].includes(level)) return 'Choose a competition level.'
  if (s.campaign?.mode === 'challenge' && s.campaign.result === 'active')
    return 'The scenario sets pressure until it ends.'
  if (level === 2 && !s.race) return 'Resume for one day before enabling Fierce.'
  s.economy.competition = level
  if (s.race) {
    if (level !== 2) delete s.race.insolvency
    else s.race.insolvency ??= 0
  }
}
export function estimate(s: GameState, i: number) {
  const run = s.race?.runs[i],
    l = s.economy?.labs[i]
  if (!run || !l || run.name !== s.rivals[i].name || !run.speed) return
  return Math.ceil((1 - l.progress) / run.speed)
}
export function pendingName(s: GameState, i: number) {
  const l = s.economy!.labs[i]
  const suffix = l.family.match(/ (\d{1,6})$/)
  const base = suffix ? l.family.slice(0, -suffix[0].length) : l.family
  return base.slice(0, 60) + ' ' + (l.generation + (suffix ? +suffix[1] : 1))
}
export function develop(s: GameState, i: number, research: number) {
  const e = s.economy!,
    l = e.labs[i],
    p = chiefs[i],
    r = s.rivals[i],
    run = s.race!.runs[i]
  run.budget = research
  // An expensive or idle lab has no guaranteed research floor. Earnings,
  // campus count and chip choice all limit the pace of the next launch.
  const maturity = clamp((l.generation - 1) / 20, 0, 1)
  const budget = (research * chipPolicy(p.chip).research) / (1 + maturity * 0.18)
  const compute = Math.sqrt(l.sites.length) + 0.085 * l.suppliers
  const pace = ((Math.sqrt(budget / 150000) * compute) / 190) * (0.7 + 0.3 * e.competition)
  const congestion = (e.shortage ? 1.32 : 1) * (l.cash < 350000 ? 1.6 : 1)
  // Labs with cash can move a near-complete launch ahead of the player's.
  const collision = s.launch && s.launch.day <= s.day + 14 && l.progress > 0.72 && l.cash > 2e6 && p.risk >= 60
  if (collision && research) l.cash -= 15000
  run.speed = clamp((pace * (collision ? 1.4 : 1)) / congestion, 0, 1 / 30)
  const old = l.progress
  l.progress += run.speed
  const remaining = estimate(s, i)
  const model = pendingName(s, i)
  if (!run.due && remaining !== undefined && remaining <= 14 && remaining > 0) {
    run.due = s.day + remaining
    post(
      s,
      i,
      'teaser',
      model +
        ' is in final evaluation. We plan to ship in ' +
        remaining +
        ' days.' +
        (collision ? ' We have added extra compute to move the date forward.' : ''),
      model,
      run.due,
    )
    if (
      s.race!.desk &&
      r.scores.elo >= Math.max(1250, (s.models.find((m) => m.id === s.liveId)?.scores.elo ?? 0) - 60)
    )
      news(s, 'Launch watch · ' + r.name + ' targets ' + model + ' in ' + remaining + ' days.')
  }
  if (old < 0.5 && l.progress >= 0.5) {
    const variant = r.model.slice(0, 75) + ' ' + (['Premium', 'Science'].includes(p.strategy) ? 'Pro' : 'Mini')
    const gain = p.strategy === 'Efficiency' ? 1 : 2
    if (r.scores.elo < 1750) r.scores.elo += gain
    run.last = [variant, ...run.last].slice(0, 4)
    post(
      s,
      i,
      'patch',
      variant + ' is available. Our latest evaluation reached ' + r.scores.elo + ' Arena Elo.',
      variant,
    )
  }
  if (l.progress < 1) {
    if (run.due && run.due <= s.day) {
      post(s, i, 'delay', 'We need more time for ' + model + '. The release date is under review.', model)
      run.due = 0
    }
    return
  }
  run.due = 0
  const risk = 0.025 + p.risk * 0.0008 + (e.shortage ? 0.055 : 0) + (collision ? 0.055 : 0)
  if (roll(e) < risk) {
    l.progress = 0.51
    l.reputation = clamp(l.reputation - 2, 0, 100)
    post(s, i, 'delay', model + ' missed our reliability target. We are restarting from a checkpoint.', model)
    return
  }
  l.progress -= 1
  l.generation++
  r.model = model
  const focus = specialties[i]
  const ceiling = 1450 + Math.min(235, l.sites.length * 19 + l.suppliers * 11) + p.research * 4
  // Mature releases can trade Elo against a specialty. A capped field must
  // continue to change rank even after several decades of play.
  const surprise = roll(e)
  const late = r.scores.elo >= ceiling - 24
  const gain = late
    ? Math.round((ceiling - r.scores.elo) * 0.26 + (surprise - 0.5) * 23)
    : Math.min(35, Math.round((ceiling - r.scores.elo) * (0.037 + surprise * 0.049)))
  r.scores.elo += gain
  for (const key of ['mmlu', 'swe', 'gpqa'] as const) {
    const main = focus === 'Coding' ? 'swe' : p.strategy === 'Science' ? 'gpqa' : 'mmlu'
    const limit = key === 'swe' ? 93 : key === 'gpqa' ? 96 : 99
    const shift = late && gain <= 0 && key === main ? 0.2 : gain * (key === main ? 0.13 : 0.068)
    r.scores[key] = clamp(Math.round((r.scores[key] + shift) * 10) / 10, 1, Math.max(limit, r.scores[key]))
  }
  l.reputation = clamp(l.reputation + 2, 0, 100)
  run.last = [model, ...run.last].slice(0, 4)
  run.released = s.day
  run.count++
  l.last = 'Released ' + model + ' · ' + r.scores.elo + ' Elo'
  l.day = s.day
  bulletin(s, r.name + ' · ' + l.last)
  const detail =
    focus === 'Coding'
      ? r.scores.swe + ' SWE-Bench'
      : p.strategy === 'Science'
        ? r.scores.gpqa + ' GPQA'
        : r.scores.mmlu + ' MMLU'
  const opening = [
    'Introducing ' + model + '.',
    'The wait is over. ' + model + ' has shipped.',
    'Meet ' + model + ', our latest ' + focus.toLowerCase() + ' model.',
    model + ' is rolling out today.',
  ][(l.generation + i) % 4]
  post(
    s,
    i,
    'release',
    opening +
      ' ' +
      detail +
      ' and ' +
      r.scores.elo +
      ' Arena Elo. ' +
      (gain > 0 ? 'Up ' + gain + ' Elo. ' : gain < 0 ? 'Down ' + -gain + ' Elo. ' : '') +
      'Pro costs $' +
      l.price +
      ' per month.',
  )
}
export function ramp(s: GameState) {
  const a = s.race
  if (!a || !s.economy) return 0
  const age = s.day - a.since
  if (age <= 60 || audience(s) < 10000 || !s.liveId) return 0
  const beginner = s.guidance?.level === 'beginner'
  return clamp((age - 60) / 120, 0, 1) * s.economy.competition * (beginner ? 0.35 : 1)
}
// The opt-in Fierce rules are independent of a preexisting Sandbox or
// Scenario difficulty setting. Never erase the player or dispose of assets.
export function solvency(s: GameState) {
  const a = s.race,
    b = s.business
  if (!a || a.insolvency === undefined) return
  if (b.removed || s.cash >= 0 || s.economy?.competition !== 2) {
    a.insolvency = 0
    return
  }
  a.insolvency++
  if (a.insolvency === 1 || a.insolvency === 23)
    news(
      s,
      'Fierce · Restore cash within ' +
        (30 - a.insolvency) +
        ' days to avoid bankruptcy protection. See Finance.',
      'bad',
    )
  if (a.insolvency < 30) return
  b.removed = true
  b.salary = 0
  b.confidence = 35
  b.reviewDay = s.day + 30
  b.target = 0
  a.insolvency = 0
  b.memo =
    'Bankruptcy protection. Return to profit by the next monthly review. At 45% confidence call a reinstatement vote in Investors.'
  news(s, b.memo, 'bad')
}
export function shiftAudience(s: GameState, m: Stats) {
  const a = s.race,
    e = s.economy
  if (!a || !e) return
  const weight = ramp(s)
  let strongest = -1,
    lead = 0
  const price = planPrices(s, m.live).pro
  a.switched = 0
  const own = inferred(m.live.scores, m.live.specialty)
  for (let i = 0; i < a.runs.length; i++) {
    const run = a.runs[i],
      l = e.labs[i],
      r = s.rivals[i]
    run.switched = 0
    // Regional paid seats seed international distribution through
    // licensees. Brand reach has a hard serving cap and follows demand.
    const cap = Math.min(1.8e9, l.sites.length * 47e6 + l.suppliers * 5e6)
    const installed = l.subscribers * Math.max(45, r.scores.elo - 930) * 2.15 * (l.reputation / 80)
    const buzz = run.released && s.day - run.released <= 14 ? 1 : 0
    const target = Math.min(cap, installed * (1 + buzz * 0.19))
    run.users = Math.round(clamp(run.users + (target - run.users) * 0.017, 0, cap))
    if (!weight) continue
    const fit =
      (r.scores.elo - m.live.scores.elo) / 390 +
      (0.85 - l.price / price) * 0.58 +
      (l.reputation - s.social.reputation) / 240 +
      (100 - m.uptime) / 120 +
      buzz * 0.25 +
      (specialties[i] === m.live.specialty ? 0.12 : 0)
    if (fit > lead && run.users < cap) {
      strongest = i
      lead = fit
    }
  }
  // Core accounts and rival licensees compete in a single eight-billion
  // account space. Displace licenses proportionately as the user base grows.
  const pool = Math.max(0, 8e9 - audience(s))
  const international = a.runs.reduce((sum, line) => sum + line.users, 0)
  if (international > pool)
    for (const line of a.runs) line.users = Math.floor((line.users * pool) / international)
  if (strongest < 0 || !weight) return
  const i = strongest,
    r = s.rivals[i],
    run = a.runs[i]
  const trust = s.social.reputation / 100
  const loyalty = clamp(
    1 - trust * 0.43 - m.skill.sales / 1200 - Math.min(0.23, (m.appUsers / Math.max(1, m.users)) * 0.2),
    0.2,
    1,
  )
  const defense = active(s, 'loyalty')
    ? 0.25
    : active(s, 'audit') && r.scores.elo <= m.live.scores.elo + 120
      ? 0.6
      : 1
  const advantage = inferred(r.scores, specialties[i]).Reasoning - own.Reasoning
  const rate = Math.min(0.002, Math.max(0, lead + advantage / 500) * 0.00062 * weight * loyalty * defense)
  const seats = e.labs[i].sites.length * 47e6 + e.labs[i].suppliers * 5e6
  for (const key of ['pro', 'ultra', 'free'] as const) {
    const delta = Math.min(
      Math.floor(s.users[key] * rate * (key === 'free' ? 0.55 : 1)),
      Math.max(0, seats - run.users),
    )
    s.users[key] -= delta
    run.users += delta
    run.switched += delta
    a.switched += delta
  }
  if (a.switched && s.day % 30 === 0)
    news(
      s,
      r.name +
        ' won ' +
        a.switched.toLocaleString('en-US') +
        ' accounts today. Compare prices and quality in AI race.',
    )
}
