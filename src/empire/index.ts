import { archive, validArchive, maintainGroup, type Archive } from '../race/group'
import type { GameState, Rival, Stats } from '../sim/types'
import { clamp, liveModel } from '../sim/metrics'
import { news } from '../sim/world'
import { mediaPost, totalFollowers } from '../social'
import { countries, countryById, sharePrice } from '../business'
import { market } from './market'

export const executives = {
  CFO: {
    name: 'Adwoa Mensah',
    salary: 90000,
    effect: 'Halves the demand hit in recessions and power surcharges during booms.',
  },
  CTO: { name: 'Hana Seo', salary: 110000, effect: 'Adds 105 compute per regional data center in Company.' },
  COO: { name: 'Ayo Bello', salary: 120000, effect: 'Cuts local energy rates by 10%.' },
  CMO: {
    name: 'Luz Campos',
    salary: 95000,
    effect: 'Adds 18 growth points and lifts conference audiences by 50%.',
  },
}
type Role = keyof typeof executives
export const roles = Object.keys(executives) as Role[]
export const conferences = {
  demo: {
    name: 'Developer summit',
    cost: 400000,
    reach: 0.16,
    base: 50000,
    detail: 'Live demos convert 4% of viewers at full uptime.',
  },
  sponsor: {
    name: 'Creator takeover',
    cost: 650000,
    reach: 0.36,
    base: 120000,
    detail: 'Louis Cruz presents a paid review. High reach, 2% conversion.',
  },
  press: {
    name: 'Open newsroom',
    cost: 150000,
    reach: 0.09,
    base: 25000,
    detail: 'Live CEO interview. Gain 10 reputation and 5 board confidence. Converts 1%.',
  },
}
type Format = keyof typeof conferences
export const formats = Object.keys(conferences) as Format[]
export const takeoverLimit = 12
type History = { day: number; users: number; mrr: number; profit: number }
type Entry = { day: number; text: string }
export type Holding = { name: string; model: string; value: number; lab?:Archive }
type Event = { format: Format; model: string; start: number; viewers: number; mode: 'demo' | 'qa' | null }
export interface EmpireState {
  team: Role[]
  directors: string[]
  holdings: Holding[]
  bid: { name: string; deadline: number; fee: number } | null
  event: Event | null
  nextEvent: number
  leakUntil: number
  history: History[]
  journal: Entry[]
  awards: Entry[]
}
export function newEmpire(): EmpireState {
  return {
    team: [],
    directors: [],
    holdings: [],
    bid: null,
    event: null,
    nextEvent: 0,
    leakUntil: 0,
    history: [],
    journal: [],
    awards: [],
  }
}
export function validEmpire(value: unknown, s: GameState): boolean {
  if (value === undefined) return true
  try {
    const p = value as EmpireState
    const int = (v: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max
    const str = (v: string, max = 100) => typeof v === 'string' && v.length > 0 && v.length <= max
    const day = (v: number) => int(v, s.day) && v > 0
    const list = <T>(a: T[], n: number, f: (x: T) => boolean) =>
      Array.isArray(a) && a.length <= n && a.every(f)
    const unique = (a: string[]) => new Set(a).size === a.length
    const entry = (x: Entry) => day(x.day) && str(x.text, 320)
    return (
      list(p.team, roles.length, (x) => roles.includes(x)) &&
      unique(p.team) &&
      list(p.directors, countries.length, (x) => s.business.offices.includes(x)) &&
      unique(p.directors) &&
      list(
        p.holdings,
        takeoverLimit,
        (h) => str(h.name) && str(h.model) && int(h.value, 2e12) && h.value >= 1e6 && validArchive(h.lab,s),
      ) &&
      unique(p.holdings.map((h) => h.name)) &&
      list(
        p.history,
        24,
        (h) => day(h.day) && int(h.users) && Number.isFinite(h.mrr) && Number.isFinite(h.profit),
      ) &&
      list(p.journal, 48, entry) &&
      list(p.awards, 24, entry) &&
      unique(p.awards.map((a) => a.text)) &&
      int(p.nextEvent, s.day + 14) &&
      int(p.leakUntil, s.day + 10) &&
      (p.bid === null || (str(p.bid.name) && int(p.bid.deadline, s.day + 14) && int(p.bid.fee))) &&
      (p.event === null ||
        (formats.includes(p.event.format) &&
          str(p.event.model) &&
          day(p.event.start) &&
          int(p.event.viewers, 1e10) &&
          [null, 'demo', 'qa'].includes(p.event.mode)))
    )
  } catch {
    return false
  }
}
export const directorPay = (id: string) => Math.round(countryById(id).salary * 35000)
export const royalty = (value: number, s: GameState) => Math.round(value * 0.011 * market(s).price)
export function empireEffects(s: GameState) {
  const p = s.empire
  if (!p) return { expenses: 0, income: 0 }
  return {
    expenses:
      p.team.reduce((n, r) => n + executives[r].salary, 0) +
      p.directors.reduce((n, id) => n + directorPay(id), 0),
    income: p.holdings.reduce((n, h) => n + royalty(h.value, s), 0),
  }
}
export function targetPrice(s: GameState, r: Rival) {
  const value = Math.min(2e12, Math.max(8e6, r.valuation ?? 20e6) + Math.max(0, r.scores.elo - 900) * 120000)
  // Pay for international model distribution in addition to the local stock
  // listing. Restrict royalties to the acquired operator's underlying book.
  const run=s.race?.runs.find(x=>x.name===r.name)
  const distribution=run?Math.round(run.users*clamp(r.scores.elo-850,60,720)):0
  return { value, cost: Math.round((value+distribution) * market(s).price * 1.25) }
}
// Tender for 2% of outstanding stock and restate the founder's percentage.
export function tender(s: GameState) {
  return {
    cost: Math.ceil(sharePrice(s) * 20000 * 1.03),
    equity: Math.round((s.business.equity / 0.98) * 100) / 100,
  }
}
export function votes(s: GameState) {
  return Math.floor(
    s.business.equity +
      s.business.confidence * 0.2 +
      (s.empire?.team.length ?? 0) * 2 +
      (s.empire?.directors.length ?? 0),
  )
}
export type Decision =
  | { type: 'exec'; role: Role }
  | { type: 'director'; id: string }
  | { type: 'acquire'; target: string; max: number }
  | { type: 'tender'; max: number }
  | { type: 'defend'; by: 'legal' | 'vote' }
  | { type: 'conference'; format: Format }
  | { type: 'stage'; mode: 'demo' | 'qa' }
  | { type: 'respond' }

function record(s: GameState, text: string, kind: 'info' | 'good' | 'bad' = 'info') {
  const p = s.empire!
  p.journal.unshift({ day: s.day, text })
  if (p.journal.length > 48) p.journal.pop()
  news(s, text, kind)
}

export function manage(s: GameState, a: Decision): string | void {
  const b = s.business
  if (b.removed) return 'Regain your CEO seat in Investors first.'
  const p = s.empire ?? newEmpire()
  const report = (text: string) => {
    s.empire = p
    record(s, text)
  }
  const low = 'Insufficient company cash.'
  const changed = 'The quote changed. Review the new price.'
  switch (a.type) {
    case 'exec': {
      if (!roles.includes(a.role)) return 'Choose a board seat.'
      const hired = p.team.includes(a.role)
      const person = executives[a.role]
      if (!hired && s.cash < person.salary) return low
      if (!hired) s.cash -= person.salary
      p.team = hired ? p.team.filter((r) => r !== a.role) : [...p.team, a.role]
      return report(person.name + (hired ? ' left the board.' : ' joined as ' + a.role + '.'))
    }
    case 'director': {
      if (!b.offices.includes(a.id)) return 'Open a regional office first.'
      const hired = p.directors.includes(a.id)
      if (!hired && s.cash < directorPay(a.id)) return low
      if (!hired) s.cash -= directorPay(a.id)
      p.directors = hired ? p.directors.filter((id) => id !== a.id) : [...p.directors, a.id]
      return report(
        countryById(a.id).city + (hired ? ' director stepped down.' : ' appointed a regional director.'),
      )
    }
    case 'tender': {
      if (!b.listingDay) return 'List your company in Investors first.'
      const { cost, equity } = tender(s)
      if (equity > 95) return 'Keep at least 5% of shares public.'
      if (!(cost <= a.max)) return changed
      if (s.cash < cost) return low
      s.cash -= cost
      b.equity = equity
      return report('Bought back 2% of outstanding shares. Founder ownership reached ' + equity + '%.')
    }
    case 'acquire': {
      if((s.council?.industry?.openUntil??0)>s.day)return 'An open access pledge pauses new acquisitions.'
      const i = s.rivals.findIndex((r) => r.name === a.target)
      if (i < 0 || (s.economy && s.economy.labs[i].name!==a.target) || p.holdings.length >= takeoverLimit) return 'No acquisition slot available.'
      const r = s.rivals[i]
      const { value, cost } = targetPrice(s, r)
      if (!(cost <= a.max)) return changed
      if (s.cash < cost) return low
      s.cash -= cost
      p.holdings.push({ name: r.name, model: r.model, value, ...(s.campaign && {lab:archive(s,i)}) })
      // Keep a full competitive field without reviving the acquired company.
      let n = p.holdings.length
      while ([...s.rivals, ...p.holdings].some((x) => x.name === 'Meridian Works ' + n)) n++
      const name = 'Meridian Works ' + n
      s.rivals[i] = {
        name,
        model: 'Orchid ' + n,
        offices: 1,
        price: 15,
        valuation: 8e6,
        scores: { mmlu: 54, swe: 29, gpqa: 34, elo: 1030 },
      }
      if (s.poach?.rival === a.target) s.poach = null
      if (p.bid?.name === a.target) p.bid = null
      return report(r.name + ' joined the group. ' + name + ' took its place on Arena.')
    }
    case 'defend': {
      if (!p.bid) return 'No active takeover.'
      if (a.by === 'legal') {
        if (s.cash < p.bid.fee) return low
        s.cash -= p.bid.fee
      } else if (votes(s) < 51) return 'Secure 51 votes first.'
      p.bid = null
      return report('The board blocked a hostile takeover.')
    }
    case 'conference': {
      if (!formats.includes(a.format) || p.event || s.day < p.nextEvent)
        return 'Wait for the next event window.'
      if (!s.liveId) return 'Deploy a model first.'
      const c = conferences[a.format]
      if (s.cash < c.cost) return low
      if (a.format === 'sponsor' && !Object.values(s.social.channels).some((c) => c.account))
        return 'Create a social account first.'
      s.cash -= c.cost
      const viewers = Math.round(c.base * 0.1)
      p.event = { format: a.format, start: s.day, viewers, mode: null, model: liveModel(s).name }
      mediaPost(
        s,
        'FounderLive',
        c.name + ' is live. Join us for a closer look at ' + p.event.model + ' and send your questions.',
        viewers,
      )
      p.nextEvent = s.day + 14
      return report(c.name + ' is live for three days.')
    }
    case 'stage': {
      if (!p.event || p.event.mode) return 'The program is locked.'
      p.event.mode = a.mode
      return report(
        a.mode === 'demo'
          ? 'A live demo will attract more viewers.'
          : 'Audience questions will improve public trust.',
      )
    }
    case 'respond': {
      if (p.leakUntil <= s.day) return 'The story has closed.'
      p.leakUntil = 0
      s.social.reputation = Math.min(100, s.social.reputation + 7)
      mediaPost(
        s,
        'FounderLive',
        'Our lab is testing a prototype. We will share results after safety review.',
        Math.max(1000, totalFollowers(s.social)),
      )
      return report('CEO addressed a leak and restored seven reputation points.')
    }
  }
}

function liveDay(s: GameState, m: Stats, p: EmpireState) {
  const e = p.event!
  const c = conferences[e.format]
  const reach = c.base * 0.9 + c.reach * (m.users + totalFollowers(s.social))
  const scale =
    (p.team.includes('CMO') ? 1.5 : 1) * (e.mode === 'demo' ? 1.35 : 1) * (0.5 + s.social.reputation / 200)
  e.viewers = Math.min(1e10, e.viewers + Math.floor((reach * scale) / 3))
  if (s.day - e.start < 3) return
  const count = Math.floor(
    (e.viewers * (e.format === 'demo' ? 0.04 : e.format === 'press' ? 0.01 : 0.02) * m.uptime) / 100,
  )
  let signed = 0
  if (s.liveId)
    for (const t of ['free', 'pro', 'ultra'] as const)
      if (s.tiers[t]) {
        const users = Math.floor(count * { free: 0.8, pro: 0.19, ultra: 0.01 }[t])
        s.users[t] += users
        signed += users
      }
  if (e.format === 'press') s.business.confidence = Math.min(100, s.business.confidence + 5)
  s.social.reputation = Math.min(
    100,
    s.social.reputation + (e.format === 'press' ? 10 : 2) + (e.mode === 'qa' ? 5 : 0),
  )
  const text =
    c.name +
    ' · ' +
    e.model +
    ' reached ' +
    e.viewers.toLocaleString('en-US') +
    ' viewers and ' +
    signed.toLocaleString('en-US') +
    ' signups.'
  mediaPost(
    s,
    e.format === 'sponsor' ? 'PaidPartner' : 'FounderLive',
    (e.format === 'sponsor' ? 'Sponsored by ' + s.founder.name + ' · ' : '') + text,
    e.viewers,
  )
  record(s, text, 'good')
  p.event = null
}

export function dailyEmpire(s: GameState, m: Stats) {
  // Leave small saves untouched until their first monthly snapshot.
  if (!s.empire && !s.business.listingDay && m.users < 1e6 && s.day % 30 !== 0) return
  const p = (s.empire ??= newEmpire())
  maintainGroup(s,p.holdings)
  const b = s.business
  if (s.day % 30 === 0) {
    p.history.unshift({ day: s.day, users: m.users, mrr: m.mrr, profit: m.net })
    if (p.history.length > 24) p.history.pop()
  }
  const award = (text: string, day = s.day) => {
    if (!p.awards.some((a) => a.text === text)) {
      p.awards.unshift({ day, text })
      if (p.awards.length > 24) p.awards.pop()
    }
  }
  if (s.models.length) award('First model', s.models[0].day)
  if (b.listingDay && b.listingDay <= s.day) award('First public listing', b.listingDay)
  if (b.offices.length >= 10) award('Ten regional offices')
  if (p.holdings.length) award('First takeover')
  if (p.team.length === roles.length) award('Full executive board')
  if (m.rank === 1 && s.liveId) award('Arena leader')
  for (const n of [1, 10, 25, 50, 100, 250, 500, 1000]) {
    if (m.users >= n * 1e6) award(n === 1000 ? 'One billion users' : n + ' million users')
  }
  if (m.mrr >= 1e9) award('Billion-dollar MRR')
  const cycle = market(s)
  if (cycle.active && cycle.remaining === 30)
    record(s, cycle.name + ' begins. Check demand and energy rates in Boardroom → Markets.')
  if (p.event) liveDay(s, m, p)
  if (p.bid) {
    if (b.removed || b.equity >= 51) p.bid = null
    else if (p.bid.deadline <= s.day) {
      b.confidence = Math.max(0, b.confidence - 25)
      b.removed = true
      b.salary = 0
      b.memo = 'Proxy battle lost. Win back your seat in Investors at 45% confidence.'
      record(s, b.memo, 'bad')
      p.bid = null
    }
  } else if (b.listingDay && !b.removed && b.equity < 50 && b.confidence < 65 && s.day % 120 === 100) {
    const name = s.rivals[Math.floor(s.day / 120) % s.rivals.length].name
    p.bid = { name, deadline: s.day + 14, fee: Math.max(150000, Math.floor(m.mrr * 0.08)) }
    record(
      s,
      name + ' launched a proxy battle. Defend your CEO seat in Boardroom → Markets within 14 days.',
      'bad',
    )
  }
  if (s.day % 67 === 0 && cycle.active && s.training && !b.removed) {
    p.leakUntil = s.day + 10
    s.social.reputation = Math.max(0, s.social.reputation - 7)
    mediaPost(
      s,
      'InsideAI',
      'A prototype from ' + s.founder.name + ' leaked before release. Will the CEO comment?',
      m.users * 0.15,
    )
    record(s, 'Prototype leak costs seven reputation. Respond in Boardroom → Events within ten days.', 'bad')
  }
}
