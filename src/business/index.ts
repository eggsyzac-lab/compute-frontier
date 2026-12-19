import {privateAssets} from '../tower'
import {locked} from '../progression'
import {economicAssets,economyEffects} from '../economy/finance'
import {discoveryEffects} from '../discovery'
import {worksAssets} from '../works'
import {infraAssets} from '../infra'
import {campuses,inventory} from '../fleet'
import {foundries} from '../silicon'
import { market } from '../empire/market'
import type { GameState } from '../sim/types'
import { stats } from '../sim/metrics'
import { morale, news } from '../sim/world'

// These are game-balance assumptions, not real tax rules or market prices.
export const countries = [
  {
    id: 'us',
    name: 'United States',
    city: 'San Francisco',
    lon: -122.4,
    lat: 37.8,
    power: 1,
    salary: 1,
    tax: 20,
    regulation: 1,
  },
  {
    id: 'ca',
    name: 'Canada',
    city: 'Montréal',
    lon: -73.6,
    lat: 45.5,
    power: 0.68,
    salary: 0.94,
    tax: 25,
    regulation: 1.1,
  },
  {
    id: 'br',
    name: 'Brazil',
    city: 'São Paulo',
    lon: -46.6,
    lat: -23.6,
    power: 0.9,
    salary: 0.68,
    tax: 24,
    regulation: 0.85,
  },
  {
    id: 'gb',
    name: 'United Kingdom',
    city: 'London',
    lon: -0.1,
    lat: 51.5,
    power: 1.25,
    salary: 0.95,
    tax: 22,
    regulation: 1.1,
  },
  {
    id: 'de',
    name: 'Germany',
    city: 'Berlin',
    lon: 13.4,
    lat: 52.5,
    power: 1.36,
    salary: 0.84,
    tax: 26,
    regulation: 1.3,
  },
  {
    id: 'ng',
    name: 'Nigeria',
    city: 'Lagos',
    lon: 3.4,
    lat: 6.5,
    power: 1.2,
    salary: 0.47,
    tax: 18,
    regulation: 0.9,
  },
  {
    id: 'za',
    name: 'South Africa',
    city: 'Cape Town',
    lon: 18.4,
    lat: -33.9,
    power: 0.94,
    salary: 0.58,
    tax: 21,
    regulation: 1.1,
  },
  {
    id: 'ae',
    name: 'United Arab Emirates',
    city: 'Dubai',
    lon: 55.3,
    lat: 25.2,
    power: 0.74,
    salary: 1.15,
    tax: 9,
    regulation: 0.9,
  },
  {
    id: 'in',
    name: 'India',
    city: 'Bengaluru',
    lon: 77.6,
    lat: 13,
    power: 0.84,
    salary: 0.61,
    tax: 25,
    regulation: 1.1,
  },
  {
    id: 'sg',
    name: 'Singapore',
    city: 'Singapore',
    lon: 103.8,
    lat: 1.3,
    power: 1.15,
    salary: 0.9,
    tax: 17,
    regulation: 1,
  },
  {
    id: 'jp',
    name: 'Japan',
    city: 'Tokyo',
    lon: 139.7,
    lat: 35.7,
    power: 1.22,
    salary: 0.77,
    tax: 23,
    regulation: 0.8,
  },
  {
    id: 'au',
    name: 'Australia',
    city: 'Sydney',
    lon: 151.2,
    lat: -33.9,
    power: 0.92,
    salary: 1.04,
    tax: 21,
    regulation: 0.95,
  },
  {
    id: 'gh',
    name: 'Ghana',
    city: 'Accra',
    lon: -0.2,
    lat: 5.6,
    power: 0.95,
    salary: 0.51,
    tax: 17,
    regulation: 0.86,
  },
  {
    id: 'ke',
    name: 'Kenya',
    city: 'Nairobi',
    lon: 36.8,
    lat: -1.3,
    power: 0.85,
    salary: 0.56,
    tax: 19,
    regulation: 0.87,
  },
  {
    id: 'eg',
    name: 'Egypt',
    city: 'Cairo',
    lon: 31.2,
    lat: 30,
    power: 0.86,
    salary: 0.52,
    tax: 18,
    regulation: 0.95,
  },
  {
    id: 'et',
    name: 'Ethiopia',
    city: 'Addis Ababa',
    lon: 38.8,
    lat: 9,
    power: 0.72,
    salary: 0.48,
    tax: 22,
    regulation: 1.2,
  },
  {
    id: 'sn',
    name: 'Senegal',
    city: 'Dakar',
    lon: -17.4,
    lat: 14.7,
    power: 1.18,
    salary: 0.53,
    tax: 16,
    regulation: 0.84,
  },
  {
    id: 'ma',
    name: 'Morocco',
    city: 'Casablanca',
    lon: -7.6,
    lat: 33.6,
    power: 0.87,
    salary: 0.58,
    tax: 19,
    regulation: 0.94,
  },
  {
    id: 'ao',
    name: 'Angola',
    city: 'Luanda',
    lon: 13.2,
    lat: -8.8,
    power: 0.8,
    salary: 0.62,
    tax: 24,
    regulation: 1,
  },
  {
    id: 'mg',
    name: 'Madagascar',
    city: 'Antananarivo',
    lon: 47.5,
    lat: -18.9,
    power: 1.34,
    salary: 0.41,
    tax: 18,
    regulation: 0.98,
  },
  {
    id: 'mx',
    name: 'Mexico',
    city: 'Mexico City',
    lon: -99.1,
    lat: 19.4,
    power: 0.87,
    salary: 0.64,
    tax: 22,
    regulation: 0.93,
  },
  {
    id: 'cl',
    name: 'Chile',
    city: 'Santiago',
    lon: -70.7,
    lat: -33.5,
    power: 0.75,
    salary: 0.72,
    tax: 23,
    regulation: 0.96,
  },
  {
    id: 'es',
    name: 'Spain',
    city: 'Madrid',
    lon: -3.7,
    lat: 40.4,
    power: 0.82,
    salary: 0.81,
    tax: 23,
    regulation: 1.21,
  },
  {
    id: 'se',
    name: 'Sweden',
    city: 'Stockholm',
    lon: 18.1,
    lat: 59.3,
    power: 0.65,
    salary: 1.1,
    tax: 20,
    regulation: 1.24,
  },
  {
    id: 'kr',
    name: 'South Korea',
    city: 'Seoul',
    lon: 127,
    lat: 37.5,
    power: 0.89,
    salary: 0.93,
    tax: 21,
    regulation: 1,
  },
  {
    id: 'id',
    name: 'Indonesia',
    city: 'Jakarta',
    lon: 106.8,
    lat: -6.2,
    power: 0.8,
    salary: 0.54,
    tax: 22,
    regulation: 1,
  },
  {
    id: 'ph',
    name: 'Philippines',
    city: 'Manila',
    lon: 121,
    lat: 14.6,
    power: 1.07,
    salary: 0.51,
    tax: 18,
    regulation: 0.89,
  },
  {
    id: 'cn',
    name: 'China',
    city: 'Shenzhen',
    lon: 114.1,
    lat: 22.5,
    power: 0.8,
    salary: 0.73,
    tax: 19,
    regulation: 1.45,
  },
]
export type Country = (typeof countries)[number]
export const countryById = (id: string) => countries.find((c) => c.id === id) ?? countries[0]

export const lifestyle = [
  {
    id: 'studio',
    name: 'Downtown studio',
    category: 'Home',
    price: 18000,
    rent: 140,
    detail: 'A compact first apartment overlooking the train lines.',
  },
  {
    id: 'loft',
    name: 'Riverside loft',
    category: 'Home',
    price: 160000,
    rent: 1250,
    detail: 'Converted mill, reading room and a rooftop garden.',
  },
  {
    id: 'villa',
    name: 'Pacific retreat',
    category: 'Home',
    price: 2300000,
    rent: 14600,
    detail: 'Terraced pool and a glass office above the ocean.',
  },
  {
    id: 'ev',
    name: 'Volt E2',
    category: 'Car',
    price: 4600,
    rent: 0,
    detail: 'All-electric city hatchback with a panoramic roof.',
  },
  {
    id: 'gt',
    name: 'Linea GT',
    category: 'Car',
    price: 82000,
    rent: 0,
    detail: 'A two-seat performance coupé in sunset red.',
  },
  {
    id: 'track',
    name: 'Solstice S',
    category: 'Car',
    price: 660000,
    rent: 0,
    detail: 'Limited-run carbon roadster, chassis no. 07.',
  },
  {
    id: 'suite',
    name: 'Market Street offices',
    category: 'Property',
    price: 370000,
    rent: 5100,
    detail: 'Commercial leases across six flexible studios.',
  },
  {
    id: 'tower',
    name: 'Southbank Tower',
    category: 'Property',
    price: 4700000,
    rent: 64500,
    detail: 'City landmark with mixed-use retail and offices.',
  },
]
export type Possession = (typeof lifestyle)[number]

export const rounds = [
  { name: 'Seed', fund: 'Juniper Ventures', cash: 45000, stake: 15, goal: 'Finish your first model' },
  {
    name: 'Series A',
    fund: 'Heliotrope Capital',
    cash: 280000,
    stake: 22,
    goal: 'Reach $15K in monthly revenue',
  },
  {
    name: 'Series B',
    fund: 'Rainier Partners',
    cash: 1200000,
    stake: 20,
    goal: 'Reach $75K in monthly revenue',
  },
  {
    name: 'Series C',
    fund: 'Equinox Technology Fund',
    cash: 4500000,
    stake: 18,
    goal: 'Reach $300K in monthly revenue',
  },
  {
    name: 'Series D',
    fund: 'Eastport Equity',
    cash: 15000000,
    stake: 15,
    goal: 'Reach $1M in monthly revenue',
  },
]

export const ventures = [
  { name: 'Northline', product: 'Regional distribution', cost: 125000, detail: '+12% organic growth' },
  { name: 'Sundial Grid', product: 'Power broker', cost: 380000, detail: '12% lower local electricity bill' },
  { name: 'Tessera Systems', product: 'Cloud hardware', cost: 970000, detail: '+310 compute units' },
  { name: 'Cleartrace', product: 'Compliance audit', cost: 1190000, detail: '30% less regulatory risk' },
]

export interface BusinessState {
  wallet: number
  salary: number
  equity: number // Percent of outstanding shares held by founder.
  assets: string[]
  home: string
  car: string
  offices: string[]
  centers: string[]
  acquired: string[]
  funding: number[]
  listingDay: number
  confidence: number
  reviewDay: number
  target: number
  removed: boolean
  priceHistory: number[]
  lastBrief: number
  nextMeeting: number
  meeting: { id: number; until: number } | null
  inviteUsed: number
  publicityUntil: number
  focusUntil: number
  memo: string
}

export function createBusiness(): BusinessState {
  return {
    wallet: 0,
    salary: 0,
    equity: 100,
    assets: [],
    home: '',
    car: '',
    offices: [],
    centers: [],
    acquired: [],
    funding: [],
    listingDay: 0,
    confidence: 75,
    reviewDay: 0,
    target: 0,
    removed: false,
    priceHistory: [],
    lastBrief: 0,
    nextMeeting: 0,
    meeting: null,
    inviteUsed: 0,
    publicityUntil: 0,
    focusUntil: 0,
    memo: '',
  }
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const cents = (n: number) => Math.round(n * 100) / 100
const value = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1e50
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0
const sum = (items: number[]) => items.reduce((v, x) => v + x, 0)

export const MAX_CEO_SALARY = 5_000_000
export const CEO_REVENUE_PERCENT = 15

export function validBusiness(input: unknown): input is BusinessState {
  if (!input || typeof input !== 'object') return false
  const b = input as BusinessState
  const subset = (list: string[], choices: string[]) =>
    Array.isArray(list) &&
    list.length <= choices.length &&
    new Set(list).size === list.length &&
    list.every((i) => choices.includes(i))
  const places = countries.map((c) => c.id)
  return (
    [b.wallet, b.equity, b.confidence, b.target].every(value) &&
    b.confidence <= 100 &&
    b.equity <= 100 &&
    b.equity >= 5 &&
    integer(b.salary) && b.salary <= MAX_CEO_SALARY &&
    [
      b.lastBrief,
      b.nextMeeting,
      b.inviteUsed,
      b.publicityUntil,
      b.focusUntil,
      b.listingDay,
      b.reviewDay,
    ].every(integer) &&
    typeof b.removed === 'boolean' &&
    (!b.removed || !b.salary) &&
    typeof b.memo === 'string' &&
    b.memo.length <= 500 &&
    subset(b.offices, places) &&
    subset(b.centers, places) &&
    subset(
      b.acquired,
      ventures.map((v) => v.name),
    ) &&
    subset(
      b.assets,
      lifestyle.map((a) => a.id),
    ) &&
    (b.home === '' ||
      (b.assets.includes(b.home) && lifestyle.some((a) => a.id === b.home && a.category === 'Home'))) &&
    (b.car === '' ||
      (b.assets.includes(b.car) && lifestyle.some((a) => a.id === b.car && a.category === 'Car'))) &&
    Array.isArray(b.priceHistory) &&
    b.priceHistory.length <= 30 &&
    b.priceHistory.every(value) &&
    Array.isArray(b.funding) &&
    b.funding.length <= rounds.length &&
    b.funding.every(value) &&
    (b.meeting === null || (!!b.meeting && integer(b.meeting.id) && integer(b.meeting.until)))
  )
}

export function sitePrice(country: Country, kind: 'office' | 'center') {
  return kind === 'office'
    ? Math.round(50000 * country.salary)
    : Math.round(290000 * (0.6 + country.power * 0.4))
}
export function siteRent(country: Country, kind: 'office' | 'center') {
  return Math.round(kind === 'office' ? 1700 * country.salary : 6800 * country.power)
}
export function businessEffects(s: GameState) {
  const b = s.business
  const main = countryById(s.founder.country)
  const cycle = market(s)
  const regional=economyEffects(s)
  const team = s.empire?.team
  const offices = b.offices.map(countryById)
  const centers = b.centers.map(countryById)
  const branches = [...offices, ...centers]
  const rates = (metric: 'regulation' | 'tax') => {
    const base = metric === 'tax' && s.founder.legacy && (!s.campaign || s.campaign.importedUntil>s.day) ? 0 : main[metric]
    return cents((base * 3 + sum(branches.map((c) => c[metric]))) / (3 + branches.length))
  }
  return {
    power:
      main.power *
      cycle.power * regional.power *
      (team?.includes('COO') ? 0.9 : 1) *
      (b.acquired.includes('Sundial Grid') ? 0.88 : 1),
    salary: cents((main.salary * 3 + sum(offices.map((c) => c.salary))) / (3 + offices.length)),
    tax: rates('tax'),
    regulation: rates('regulation') * (b.acquired.includes('Cleartrace') ? 0.7 : 1),
    compute:
      centers.length * (team?.includes('CTO') ? 245 : 140) +
      (b.acquired.includes('Tessera Systems') ? 310 : 0) +
      (b.focusUntil > s.day ? 12 : 0),
    growth: regional.growth * discoveryEffects(s).growth * cents(
      1 +
        cycle.demand +
        (team?.includes('CMO') ? 0.18 : 0) +
        0.04 * (s.empire?.directors.length ?? 0) +
        0.08 * offices.length +
        (b.publicityUntil > s.day ? 0.24 : 0) +
        (b.acquired.includes('Northline') ? 0.12 : 0),
    ),
    overhead: sum(offices.map((c) => siteRent(c, 'office'))) + sum(centers.map((c) => siteRent(c, 'center'))),
  }
}

export function rentIncome(b: BusinessState) {
  return sum(lifestyle.filter((a) => b.assets.includes(a.id) && a.id !== b.home).map((a) => a.rent))
}

export function valuation(s: GameState) {
  const m = stats(s)
  const inventoryTable=inventory(s)
  const capital=s.campaign ? economicAssets(s)+worksAssets(s)+infraAssets(s)+
    (s.silicon?.fabs??0)*foundries[2].fee*.55+
    (s.fleet?.sites.reduce((sum,site)=>sum+.35*campuses[site.tier].cost+
      site.lots.reduce((v,l)=>v+(inventoryTable.get(l.id)?.cost??0)*l.count*.0025*site.health,0),0)??0):0
  const assets =
    capital + s.hardware.length * 7000 +
    (s.empire?.holdings.reduce((sum, h) => sum + h.value, 0) ?? 0) +
    s.models.length * 42000 +
    s.business.centers.length * 190000 +
    s.business.offices.length * 32000 +
    sum(ventures.filter((v) => s.business.acquired.includes(v.name)).map((v) => v.cost * 0.7))
  return Math.max(15000, Math.round(s.cash + assets + 29 * m.mrr + 12 * Math.max(0, m.net)))
}
export function sharePrice(s: GameState) {
  const tide = market(s).price * (1 + 0.05 * Math.sin(s.day * 0.33) + 0.03 * Math.cos(s.day * 0.91))
  return Math.max(0.01, cents((valuation(s) / 1000000) * tide))
}
export function netWorth(s: GameState) {
  const b = s.business
  const market = b.listingDay ? sharePrice(s) * 1e6 : valuation(s)
  return Math.round(
    privateAssets(s) + b.wallet +
      sum(lifestyle.filter((a) => b.assets.includes(a.id)).map((a) => a.price)) +
      (b.equity / 100) * market,
  )
}

// All offers dilute existing holders proportionally, including the founder.
export function offer(s: GameState, terms: 'lean' | 'standard' | 'boost') {
  const b = s.business,
    i = b.funding.length
  const round = rounds[i]
  if (!round || b.listingDay) return null
  const m = stats(s)
  const milestone = i === 0 ? !!s.models.length : m.mrr >= [0, 15000, 75000, 300000, 1000000][i]
  const stake = round.stake + (terms === 'lean' ? -5 : terms === 'boost' ? 6 : 0)
  const cash = Math.round(round.cash * (terms === 'lean' ? 0.68 : terms === 'boost' ? 1.35 : 1))
  const equity = cents(b.equity * (1 - stake / 100))
  const wait = Math.max(0, b.lastBrief + 7 - s.day)
  const error = b.removed
    ? 'Regain the CEO role to raise funds.'
    : !milestone
      ? round.goal
      : i > 0 && wait
        ? 'Negotiations reopen in ' + wait + ' days.'
        : ''
  return { ...round, cash, stake, equity, error }
}
export function listing(s: GameState) {
  const b = s.business
  const error = b.removed
    ? 'Regain the CEO role first.'
    : b.listingDay
      ? 'Already listed.'
      : b.funding.length < 2
        ? 'Complete Series A.'
        : stats(s).mrr < 200000
          ? 'Reach $200K in monthly revenue.'
          : b.confidence < 60
            ? 'Raise board confidence to 60%.'
            : ''
  return { cash: Math.round(valuation(s) * 0.25), equity: cents(b.equity * 0.8), error }
}
export function salaryLimit(s: GameState) {
  return s.business.removed ? 0 : Math.min(MAX_CEO_SALARY, Math.floor(stats(s).mrr * CEO_REVENUE_PERCENT / 100))
}
export function offerDay(s: GameState) {
  return Math.floor((s.day - 1) / 20) + 1
}
export function invitation(s: GameState) {
  const cycle = offerDay(s)
  const events = [
    ['Founder roundtable', 'Join a panel on building an independent lab.'],
    ['Developer summit', 'Demo your work to an audience of software engineers.'],
    ['Lab partners day', 'Discuss shared infrastructure with a compute supplier.'],
    ['Studio interview', 'Explain how your team evaluates new releases.'],
  ]
  const [name, description] = events[(cycle - 1) % events.length]
  return { name, description, expires: cycle * 20, used: s.business.inviteUsed === cycle }
}

export function dailyBusiness(s: GameState) {
  const b = s.business
  if (b.meeting && (s.day >= b.meeting.until || !s.staff.some((p) => p.id === b.meeting!.id)))
    b.meeting = null
  // Distribute rounding cents across 30 installments. Rounding each day
  // independently would pay an extra ten cents per month at the $5M cap.
  const monthly = b.salary + rentIncome(b)
  const day = s.day % 30
  const installment = cents(monthly * (day + 1) / 30) - cents(monthly * day / 30)
  b.wallet = cents(b.wallet + installment)
  const m = stats(s)
  if (b.salary > 0 && s.cash <= 0) {
    b.salary = 0
    news(s, 'CEO salary suspended until the company has cash reserves.', 'bad')
  }
  if (b.listingDay) {
    b.priceHistory.push(sharePrice(s))
    if (b.priceHistory.length > 30) b.priceHistory.shift()
  }
  if (!b.reviewDay || s.day < b.reviewDay) return
  const met = m.mrr >= b.target && m.net >= 0
  b.confidence = clamp(b.confidence + (met ? 13 : m.net < 0 ? -22 : -12), 0, 100)
  if (!b.removed && b.confidence < 30 && (b.equity < 50 || !!b.listingDay)) {
    b.removed = true
    b.salary = 0
    b.memo =
      'Vote lost. An interim CEO has frozen your salary and deal authority. Earn a new vote in Investors.'
  } else {
    b.memo = met
      ? 'Board review passed. Investors approved this month’s results.'
      : 'Board review missed. Meet the revenue target and keep net income positive.'
  }
  news(s, b.memo, met ? 'good' : 'bad')
  b.reviewDay = s.day + 30
  b.target = Math.round(Math.max(1500, m.mrr * 1.05))
}

export type Decision =
  | { type: 'salary'; amount: number }
  | { type: 'lifestyle'; id: string; mode: 'buy' | 'sell' | 'use' }
  | { type: 'round'; terms: 'lean' | 'standard' | 'boost' }
  | { type: 'ipo' | 'reinstate' }
  | { type: 'trade'; buy: boolean }
  | { type: 'deal'; name: string }
  | { type: 'site'; country: string; kind: 'center' | 'office'; exit: boolean }
  | { type: 'meet'; id: number; style: 'coach' | 'listen' | 'reward' }
  | { type: 'attend'; goal: 'credits' | 'reach' | 'compute' }

// A rejected offer returns an explanation and cannot spend from either account.
export function decide(s: GameState, action: Decision): string {
  const b = s.business
  const spend = (cost: number) => s.cash >= cost
  let report = ''
  switch (action.type) {
    case 'salary':
      if (!integer(action.amount) || action.amount > salaryLimit(s)) return 'Salary exceeds the current cap.'
      b.salary = action.amount
      return ''
    case 'lifestyle': {
      const a = lifestyle.find((x) => x.id === action.id)
      if (!a) return 'Unknown asset.'
      const owned = b.assets.includes(a.id)
      if (action.mode === 'buy') {
        if (owned) return 'Already in your portfolio.'
        if (b.wallet < a.price) return 'Insufficient personal funds.'
        b.wallet = cents(b.wallet - a.price)
        b.assets.push(a.id)
        if (a.category === 'Home' && !b.home) b.home = a.id
        if (a.category === 'Car' && !b.car) b.car = a.id
      } else if (action.mode === 'sell') {
        if (!owned) return 'Not in your portfolio.'
        b.assets = b.assets.filter((id) => id !== a.id)
        if (b.home === a.id) b.home = ''
        if (b.car === a.id) b.car = ''
        b.wallet = cents(b.wallet + a.price * 0.8)
      } else {
        if (!owned || a.category === 'Property') return 'Choose a vehicle or home you own.'
        if (a.category === 'Home') b.home = a.id
        else b.car = a.id
      }
      return ''
    }
    case 'round': {
      const proposal = offer(s, action.terms)
      if (!proposal || proposal.error) return proposal?.error || 'No round available.'
      b.funding.push(proposal.cash)
      s.cash += proposal.cash
      b.equity = proposal.equity
      b.lastBrief = s.day
      if (!b.reviewDay) {
        b.reviewDay = s.day + 30
        b.target = Math.round(Math.max(1500, stats(s).mrr * 1.05))
      }
      report = proposal.fund + ' closed the ' + proposal.name + ' round for ' + proposal.stake + '% equity.'
      break
    }
    case 'ipo': {
      const ipo = listing(s)
      if (ipo.error) return ipo.error
      s.cash += ipo.cash
      b.equity = ipo.equity
      b.listingDay = s.day
      b.priceHistory.push(sharePrice(s))
      report = s.founder.name + ' is now publicly traded. Investors bought 20% of the company.'
      break
    }
    case 'trade': {
      if (!b.listingDay) return 'Go public first.'
      const amount = Math.round(sharePrice(s) * 10000)
      if (action.buy) {
        if (b.wallet < cents(amount * 1.01) || b.equity > 94) return 'Insufficient personal funds or shares.'
        b.wallet = cents(b.wallet - amount * 1.01)
        b.equity = cents(b.equity + 1)
      } else {
        if (b.equity < 6) return 'Keep at least 5% founder ownership.'
        b.wallet = cents(b.wallet + amount * 0.99)
        b.equity = cents(b.equity - 1)
      }
      return ''
    }
    case 'deal': {
      const v = ventures.find((a) => a.name === action.name)
      if (!v || b.acquired.includes(v.name)) return 'Unavailable.'
      if (b.removed) return 'Regain the CEO role first.'
      if (!spend(v.cost)) return 'Insufficient company cash.'
      s.cash -= v.cost
      b.acquired.push(v.name)
      report = s.founder.name + ' acquired ' + v.name + '. ' + v.detail + '.'
      break
    }
    case 'site': {
      if(!action.exit && action.country!==s.founder.country && locked(s,'international')) return locked(s,'international')!
      const place = countries.find((c) => c.id === action.country)
      if (!place) return 'Choose a supported city.'
      const sites = action.kind === 'office' ? b.offices : b.centers
      const cost = sitePrice(place, action.kind)
      if (action.exit) {
        if (!sites.includes(place.id)) return 'No site in that city.'
        if (action.kind === 'office' && s.empire?.directors.includes(place.id))
          return 'Release the regional director in Global → Boardroom first.'
        sites.splice(sites.indexOf(place.id), 1)
        s.cash += Math.round(cost * 0.45)
      } else {
        if (sites.includes(place.id)) return 'This site already exists.'
        if (!spend(cost)) return 'Insufficient company cash.'
        s.cash -= cost
        sites.push(place.id)
      }
      report =
        (action.exit ? 'Closed' : 'Opened') +
        ' a ' +
        (action.kind === 'office' ? 'regional office' : 'data center') +
        ' in ' +
        place.city +
        '.'
      break
    }
    case 'meet': {
      const p = s.staff.find((p) => p.id === action.id)
      if (!p || s.day < b.nextMeeting) return 'Meeting unavailable.'
      const cost = action.style === 'reward' ? Math.ceil(p.salary * 0.2) : 0
      if (!spend(cost) && cost) return 'Insufficient company cash.'
      s.cash -= cost
      b.meeting = { id: p.id, until: s.day + 2 }
      b.nextMeeting = s.day + 5
      if (action.style === 'coach') p.skill = Math.min(100, p.skill + 3)
      morale(p, action.style === 'listen' ? 12 : action.style === 'reward' ? 25 : 3)
      if (action.style === 'reward' && s.poach?.id === p.id) s.poach = null
      report =
        p.name +
        (action.style === 'coach'
          ? ' completed a coaching session.'
          : action.style === 'listen'
            ? ' shared feedback with the founder.'
            : ' accepted a retention bonus.')
      break
    }
    case 'attend': {
      if (invitation(s).used) return 'You have already attended this event.'
      if (action.goal === 'compute' && !s.hardware.length)
        return 'Install equipment to accept compute credits.'
      b.inviteUsed = offerDay(s)
      if (action.goal === 'credits') {
        s.cash += 1500
        report = 'Your panel appearance brought in a $1,500 appearance fee.'
      } else if (action.goal === 'reach') {
        b.publicityUntil = s.day + 14
        b.confidence = Math.min(100, b.confidence + 10)
        report = 'A keynote lifted board confidence and user growth for two weeks.'
      } else {
        b.focusUntil = s.day + 10
        report = 'A partner committed 12 extra compute units for ten days.'
      }
      break
    }
    case 'reinstate':
      if (!b.removed || b.confidence < 45) return 'Reach 45% board confidence first.'
      b.removed = false
      b.memo = 'Shareholders voted to reinstate you as CEO.'
      report = b.memo
      break
  }
  if (report) news(s, report, 'good')
  return ''
}
