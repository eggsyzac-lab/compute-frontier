import {locked} from '../progression'
import type { GameState, Model } from '../sim/types'
import { businessEffects } from '../business'
import { planPrices, stats } from '../sim/metrics'
import { news } from '../sim/world'
import {
  comment,
  networks,
  official,
  profile,
  publish,
  subjects,
  totalFollowers,
  validHandle,
  type Network,
  type Subject,
} from '../social'

// Salaries are monthly. Even the part-time social manager can cover every
// enabled network by rotating assignments, without buying any advertising.
export const marketingRoles = {
  social: {
    title: 'Social Media Manager',
    name: 'Ada Okeke',
    salary: 480,
    skill: 71,
    creativity: 81,
    years: 2,
    detail:
      'Runs a daily posting schedule and answers mentions across all six networks. Covers two feeds a day.',
  },
  creator: {
    title: 'Content Creator',
    name: 'Luca Mori',
    salary: 1200,
    skill: 78,
    creativity: 94,
    years: 4,
    detail: 'Produces clips and photo posts. Covers two feeds a day and improves engagement on paid campaigns.',
  },
  community: {
    title: 'Community Manager',
    name: 'Nia Otieno',
    salary: 1650,
    skill: 84,
    creativity: 74,
    years: 5,
    detail: 'Answers three extra mentions a day, prioritizing customers with complaints.',
  },
  growth: {
    title: 'Marketing Specialist',
    name: 'Iris Chen',
    salary: 2950,
    skill: 89,
    creativity: 79,
    years: 6,
    detail: 'Finds likely buyers and improves the signup rate of paid campaigns.',
  },
  pr: {
    title: 'PR Manager',
    name: 'Samira Patel',
    salary: 3550,
    skill: 85,
    creativity: 83,
    years: 7,
    detail: 'Handles public criticism, increasing trust when the team responds to a negative review.',
  },
  cmo: {
    title: 'Chief Marketing Officer',
    name: 'Ellis Wright',
    salary: 8900,
    skill: 96,
    creativity: 87,
    years: 13,
    detail: 'Coordinates the entire department. Covers all six feeds daily and increases paid reach.',
  },
} as const
export type Job = keyof typeof marketingRoles
export const jobs = Object.keys(marketingRoles) as Job[]
export const goals = {
  launch: 'Promote models',
  followers: 'Gain followers',
  sales: 'Find subscribers',
  trust: 'Repair reputation',
}
export type Goal = keyof typeof goals
export const modes = { manual: 'Manual', review: 'Approval', auto: 'Automatic' }
export type Mode = keyof typeof modes

// Paid campaigns are additional to the launch event's own marketing budget.
// Each runs once, uses one enabled profile and charges exactly the listed price.
export const campaigns = {
  teaser: {
    title: 'Teaser',
    price: 50,
    early: true,
    views: 1100,
    rate: 1,
    detail: 'Reveal a first look and recruit a waitlist.',
  },
  countdown: {
    title: 'Countdown',
    price: 100,
    early: true,
    views: 2650,
    rate: 1.12,
    detail: 'Promote the final three days before launch.',
  },
  beta: {
    title: 'Early access',
    price: 250,
    early: true,
    views: 3800,
    rate: 2.15,
    detail: 'Invite prospective testers to the waitlist.',
  },
  ads: {
    title: 'Paid ads',
    price: 100,
    early: false,
    views: 2600,
    rate: 1,
    detail: 'Run a targeted ad to find new users.',
  },
  sponsor: {
    title: 'Creator sponsorship',
    price: 500,
    early: false,
    views: 15200,
    rate: 0.9,
    detail: 'Partner with a creator to grow your following.',
  },
  demo: {
    title: 'Live demo',
    price: 1000,
    early: false,
    views: 16400,
    rate: 1.95,
    detail: 'Show your model in action to attract paying customers.',
  },
  world: {
    title: 'Global campaign',
    price: 5000,
    early: false,
    views: 115000,
    rate: 1.1,
    detail: 'Run multilingual ads. Overseas offices increase reach.',
  },
} as const
export type Campaign = keyof typeof campaigns
export const offers = Object.keys(campaigns) as Campaign[]

export interface Marketer {
  id: number
  name: string
  role: Job
  salary: number
  skill: number
  creativity: number
  years: number
  level: number
  joined: number
}
export interface Draft {
  id: number
  day: number
  network: Network
  model: number
  text: string
  subject: Subject | null
  reply?: number
  previewDay?: number
  campaign?: Campaign
}
type Result = { day: number; note: string }
export interface MarketingState {
  staff: Marketer[]
  mode: Mode
  goal: Goal
  enabled: Network[]
  limit: number
  month: number
  spent: number
  paid: boolean
  nextId: number
  cursor: number
  drafts: Draft[]
  workDay: number
  lastDay: number
  lastAd: number
  waitlist: { model: number; count: number; launchDay: number } | null
  history: Result[]
  trend: number[]
  totals: {
    posts: number
    replies: number
    campaigns: number
    spend: number
    views: number
    engaged: number
    followers: number
    signups: number
    paid: number
    mrr: number
  }
}
export function createMarketing(): MarketingState {
  return {
    staff: [],
    mode: 'manual',
    goal: 'launch',
    enabled: [...networks],
    limit: 0,
    month: 0,
    spent: 0,
    paid: false,
    nextId: 1,
    cursor: 0,
    drafts: [],
    workDay: 0,
    lastDay: 0,
    lastAd: 0,
    waitlist: null,
    history: [],
    trend: [],
    totals: {
      posts: 0,
      replies: 0,
      campaigns: 0,
      spend: 0,
      views: 0,
      engaged: 0,
      followers: 0,
      signups: 0,
      paid: 0,
      mrr: 0,
    },
  }
}

export const maxBudget = 250000
const period = (day: number) => Math.floor((day - 1) / 30)
const count = (n: number) => Math.min(1e10, Math.max(0, Math.round(n)))
const has = (obj: object, key: string) => Object.prototype.hasOwnProperty.call(obj, key)
const distinct = (items: unknown[]) => items.length === new Set(items).size
export function validMarketing(input: unknown): input is MarketingState {
  const n = (v: number, max = Number.MAX_SAFE_INTEGER, min = 0) =>
    Number.isSafeInteger(v) && v >= min && v <= max
  const t = (v: string, max: number) => typeof v === 'string' && v.length > 0 && v.length <= max
  const list = <T>(a: T[], max: number, check: (v: T) => boolean) =>
    Array.isArray(a) && a.length <= max && a.every(check)
  try {
    const m = input as MarketingState
    return (
      list(
        m.staff,
        6,
        (p) =>
          n(p.id) &&
          p.id > 0 &&
          t(p.name, 60) &&
          jobs.includes(p.role) &&
          n(p.salary, 500000) &&
          n(p.skill, 100) &&
          n(p.creativity, 100) &&
          n(p.years, 100) &&
          n(p.level, 3, 1) &&
          n(p.joined),
      ) &&
      distinct(m.staff.map((p) => p.id)) &&
      distinct(m.staff.map((p) => p.role)) &&
      typeof m.mode === 'string' &&
      has(modes, m.mode) &&
      typeof m.goal === 'string' &&
      has(goals, m.goal) &&
      list(m.enabled, 6, (a) => networks.includes(a)) &&
      distinct(m.enabled) &&
      typeof m.paid === 'boolean' &&
      n(m.limit, maxBudget) &&
      n(m.month) &&
      n(m.spent, maxBudget) &&
      n(m.cursor, 5) &&
      n(m.nextId) &&
      m.nextId > 0 &&
      n(m.workDay) &&
      n(m.lastAd) &&
      n(m.lastDay) &&
      (m.waitlist === null || (n(m.waitlist.model) && n(m.waitlist.count, 1e10) && n(m.waitlist.launchDay))) &&
      list(m.trend, 14, (v) => n(v, 6e10)) &&
      list(m.history, 12, (e) => n(e.day) && t(e.note, 220)) &&
      list(
        m.drafts,
        12,
        (d) =>
          n(d.id, m.nextId - 1, 1) &&
          n(d.day) &&
          networks.includes(d.network) &&
          n(d.model) &&
          t(d.text, d.reply ? 160 : 280) &&
          (d.subject === null || subjects.includes(d.subject)) &&
          (d.reply === undefined || (!d.campaign && n(d.reply) && d.reply > 0)) &&
          (d.previewDay === undefined || n(d.previewDay)) &&
          (d.campaign === undefined || offers.includes(d.campaign)),
      ) &&
      distinct(m.drafts.map((d) => d.id)) &&
      Object.keys(createMarketing().totals).every((key) => n(m.totals[key as keyof MarketingState['totals']]))
    )
  } catch {
    return false
  }
}

export function recruit(s: GameState, role: Job): Marketer {
  const { name, salary, skill, creativity, years } = marketingRoles[role]
  return {
    id: s.nextId,
    role,
    name,
    salary: Math.round(salary * businessEffects(s).salary),
    skill,
    creativity,
    years,
    joined: s.day,
    level: 1,
  }
}
export const promotedSalary = (p: Marketer) => Math.ceil(p.salary * 1.18)
export const effectiveness = (p: Marketer) =>
  Math.min(100, Math.round(0.6 * p.skill + 0.35 * p.creativity + 0.5 * p.years + 3 * (p.level - 1)))
export const hasRole = (m: MarketingState, job: Job) => m.staff.some((p) => p.role === job)
export const channels = (s: GameState, m: MarketingState) =>
  m.enabled.filter((a) => s.social.channels[a].account)
export const capacity = (m: MarketingState) =>
  hasRole(m, 'cmo')
    ? 6
    : Math.min(
        6,
        m.staff.length +
          Number(hasRole(m, 'social')) +
          Number(hasRole(m, 'creator')) +
          m.staff.filter((p) => p.level === 3).length,
      )
export const used = (s: GameState, m: MarketingState) => (m.month === period(s.day) ? m.spent : 0)
export const remaining = (s: GameState, m: MarketingState) => Math.max(0, m.limit - used(s, m))
export function rivalAd(s: GameState) {
  if (!s.rivals.length || s.day % 14 < 8 || s.day % 14 > 11) return
  return s.rivals[Math.floor(s.day / 14) % s.rivals.length]
}

function log(s: GameState, m: MarketingState, note: string) {
  m.history.unshift({ day: s.day, note })
  if (m.history.length > 12) m.history.pop()
}
function earlyModel(s: GameState) {
  return s.launch && s.launch.access !== 'private' && s.launch.day > s.day ? s.launch.id : 0
}
export function campaignTarget(s: GameState, key: Campaign) {
  const id = campaigns[key].early ? earlyModel(s) : s.liveId
  return id ? s.models.find((p) => p.id === id) : undefined
}
export function campaignError(s: GameState, m: MarketingState, key: Campaign, app: Network): string {
  const offer = campaigns[key]
  if (!m.staff.length) return 'Hire a marketer first.'
  if (!channels(s, m).includes(app)) return 'Connect and enable a profile in Strategy.'
  if (!campaignTarget(s, key))
    return offer.early ? 'Schedule a public launch in Models first.' : 'Launch a public model first.'
  if (key === 'countdown' && s.launch!.day - s.day > 3) return 'Countdown opens three days before launch.'
  if (m.lastAd >= s.day) return 'One paid campaign per day. Try again tomorrow.'
  if (s.social.channels[app].lastPost >= s.day) return 'Already posted here today. Try another network.'
  if (remaining(s, m) < offer.price) return 'Raise the 30-day ad limit in Strategy.'
  if (s.cash < offer.price) return 'Insufficient company cash.'
  if (!offer.early && !stats(s).tokens) return 'Restore inference before advertising.'
  return ''
}

// Attribute only direct paid signups, at the price on their first day.
// The MRR estimate is diagnostic. The simulation bills actual users normally.
function convert(s: GameState, m: MarketingState, leads: number, app?: Network) {
  const metrics = stats(s)
  const price = planPrices(s)
  const service = metrics.tokens ? metrics.uptime / 100 : 0
  const signups = leads * service * (hasRole(m, 'growth') ? 1.32 : 1)
  const intent = Math.min(1.5, 20 / price.pro) * (m.goal === 'sales' ? 1.5 : 1)
  const free = s.tiers.free ? Math.round(signups * 0.87) : 0
  const pro = s.tiers.pro ? Math.round(signups * 0.12 * intent) : 0
  const ultra = s.tiers.ultra ? Math.round(signups * 0.01 * intent) : 0
  const total = free + pro + ultra
  s.users.free += free
  s.users.pro += pro
  s.users.ultra += ultra
  m.totals.paid += pro + ultra
  m.totals.signups += total
  m.totals.mrr += Math.round(free * price.free + pro * price.pro + ultra * price.ultra)
  if (app) {
    const c = s.social.channels[app]
    c.conversions = count(c.conversions + total)
  }
  return total
}
function runAd(s: GameState, m: MarketingState, app: Network, key: Campaign, model: Model) {
  const offer = campaigns[key],
    t = m.totals,
    c = s.social.channels[app]
  const reach = m.staff.reduce((v, p) => v + effectiveness(p), 0) / Math.max(1, m.staff.length)
  const audience = (0.65 + reach / 180) * (hasRole(m, 'cmo') ? 1.25 : 1) * (rivalAd(s) ? 0.8 : 1)
  const views = Math.round(
    offer.views * audience * (key === 'world' ? 1 + s.business.offices.length * 0.09 : 1),
  )
  const trust = s.social.reputation / 100
  const engaged = Math.round(views * (0.024 + 0.052 * trust) * (hasRole(m, 'creator') ? 1.28 : 1))
  const fans = Math.round(engaged * (m.goal === 'followers' ? 0.72 : 0.48) * (key === 'sponsor' ? 1.3 : 1))
  const prospects = Math.round(engaged * offer.rate * (0.13 + Math.min(0.22, model.scores.elo / 8000)))
  if (m.month !== period(s.day)) {
    m.spent = 0
    m.month = period(s.day)
  }
  s.cash -= offer.price
  m.spent += offer.price
  m.lastAd = s.day
  t.campaigns++
  t.spend += offer.price
  t.views += views
  t.engaged += engaged
  t.followers += fans
  c.followers = count(c.followers + fans)
  const desc = offer.title + ' · ' + model.name + ' · ' + app
  if (offer.early) {
    const countBefore =
      m.waitlist?.model === model.id && m.waitlist.launchDay === s.launch!.day ? m.waitlist.count : 0
    m.waitlist = { model: model.id, count: count(countBefore + prospects), launchDay: s.launch!.day }
    log(s, m, desc + ' · ' + prospects + ' joined the waitlist')
  } else {
    const gained = convert(s, m, prospects, app)
    log(s, m, desc + ' · ' + gained + ' signups')
  }
}

const teasers: Record<Campaign, string> = {
  teaser: 'A first look at',
  countdown: 'The countdown is on for',
  beta: 'Join the early access list for',
  ads: 'Meet',
  sponsor: 'Our creator community is putting a new spin on',
  demo: 'Watch a live walkthrough of',
  world: 'Introducing more communities around the world to',
}
const calls: Record<Goal, string[]> = {
  launch: [
    'What would you build first?',
    'Tell us what to test next.',
    'Share a prompt we should try.',
    'Bring your toughest question.',
  ],
  followers: [
    'Follow for more field notes.',
    'Tag a friend who should see this.',
    'Follow along for tomorrow’s demo.',
    'What should our next post cover?',
  ],
  sales: [
    'Explore the plans that fit your workflow.',
    'Try it on your next project.',
    'See how much time you can save.',
    'Bring it into your daily routine.',
  ],
  trust: [
    'What could we do better?',
    'Share a bug report or a suggestion.',
    'Our team is listening to your feedback.',
    'Tell us where we can improve.',
  ],
}
const openers: Record<Network, string[]> = {
  Pulse: ['From the lab', 'Today’s focus', 'A note from our team'],
  Frame: ['From our sketchbook', 'A study in color', 'Today’s visual diary'],
  Loop: ['In the studio', 'A look behind the scenes', 'Our latest short'],
  Streamly: ['Watch the demo', 'Studio walkthrough', 'In today’s episode'],
  Threadline: ['A developer field note', 'An experiment from our lab', 'Today’s build log'],
  Connect: ['For teams building with AI', 'From the research desk', 'A company update'],
}
function draft(s: GameState, m: MarketingState, app: Network, key?: Campaign): Draft {
  const i = s.day + networks.indexOf(app)
  const planned = key ? campaigns[key].early : m.goal === 'launch' && !!earlyModel(s)
  const model = key
    ? campaignTarget(s, key)
    : s.models.find((p) => p.id === (planned ? earlyModel(s) : s.liveId))
  const subject = ['Frame', 'Loop', 'Streamly'].includes(app) ? subjects[i % subjects.length] : null
  const previewDay = planned ? s.launch?.day : undefined
  const teaser = ['Coming soon', 'In our next release', 'From the lab'][i % 3]
  const intro = key
    ? teasers[key] + ' ' + model?.name + '.'
    : (planned ? teaser : openers[app][i % 3]) + ' · ' + (model?.name ?? s.founder.name) + '.'
  const line = planned
    ? key
      ? 'Reserve your spot.'
      : s.launch?.pitch || 'Follow us for launch day updates.'
    : model?.release?.pitch || s.founder.mission
  const tag = key ? ' #Sponsored' : ''
  return {
    id: m.nextId++,
    day: s.day,
    network: app,
    model: model?.id ?? 0,
    subject,
    campaign: key,
    previewDay,
    text:
      (intro + ' ' + line + (/[.!?]$/.test(line) ? ' ' : '. ') + calls[m.goal][i % 4]).slice(
        0,
        280 - tag.length,
      ) + tag,
  }
}

function replyDraft(s: GameState, m: MarketingState, app: Network): Draft | undefined {
  const c = s.social.channels[app]
  if (c.lastReply === s.day) return
  const pending = c.posts.filter(
    (p) =>
      p.mentions &&
      p.author !== official &&
      !p.comments.some((t) => t.author === official) &&
      !m.drafts.some((d) => d.reply === p.id),
  )
  const post = pending.find((p) => p.critical) ?? pending[0]
  if (!post) return
  const text = post.critical
    ? [
        'Sorry we let you down. Can you share the steps so our team can investigate?',
        'Thank you for raising this. We’ll look into what went wrong.',
      ]
    : [
        'Thanks for giving the model a try. What would you like us to improve?',
        'We love seeing how people use our work. Thanks for sharing!',
      ]
  return {
    id: m.nextId++,
    day: s.day,
    network: app,
    model: 0,
    reply: post.id,
    text: text[post.id % 2],
    subject: null,
  }
}
function validDraft(s: GameState, m: MarketingState, d: Draft) {
  const c = s.social.channels[d.network]
  if (!m.staff.length || s.day - d.day > 3 || !m.enabled.includes(d.network) || !c.account) return false
  if (d.reply) return c.posts.some((p) => p.id === d.reply && !p.comments.some((t) => t.author === official))
  if (d.previewDay !== undefined) return d.model === earlyModel(s) && s.launch?.day === d.previewDay
  if (d.campaign) return d.model === campaignTarget(s, d.campaign)?.id
  return d.model === s.liveId
}
export function draftError(s: GameState, m: MarketingState, d: Draft): string {
  if (!validDraft(s, m, d)) return 'This draft expired. Dismiss it to prepare a new one.'
  const c = s.social.channels[d.network]
  if (d.reply) return c.lastReply >= s.day ? 'Your team has already replied on this network today.' : ''
  if (d.campaign) return campaignError(s, m, d.campaign, d.network)
  return c.lastPost >= s.day ? 'Already posted on this network today.' : ''
}

function publishDraft(s: GameState, m: MarketingState, d: Draft) {
  if (draftError(s, m, d)) return false
  if (d.reply) {
    const critical = s.social.channels[d.network].posts.find((p) => p.id === d.reply)?.critical
    comment(s, d.network, d.reply, d.text)
    if (critical && (hasRole(m, 'pr') || m.goal === 'trust'))
      s.social.reputation = Math.min(100, s.social.reputation + 1)
    m.totals.replies++
  } else {
    publish(s, d.network, d.text, d.subject)
    if (d.campaign) runAd(s, m, d.network, d.campaign, campaignTarget(s, d.campaign)!)
    m.totals.posts++
  }
  return true
}
function chooseAd(s: GameState, m: MarketingState, app: Network): Campaign | undefined {
  if (!m.paid || !m.limit || m.goal === 'trust' || m.drafts.some((d) => d.campaign)) return
  const launch = earlyModel(s)
  const latest = s.models.find((p) => p.id === s.liveId)
  const debut = latest?.release && s.day - latest.release.day <= 2
  if (!launch && !debut && (m.goal === 'launch' || s.day % 5 !== 0)) return
  if (launch && s.launch!.day - s.day > 3 && s.day % 5 !== 0) return
  const options: Campaign[] = launch
    ? ['countdown', 'beta', 'teaser']
    : m.goal === 'sales'
      ? ['demo', 'ads']
      : ['sponsor', 'ads']
  // Spread autonomous spend across the month, with an exception for launch week.
  const allowance = debut || launch ? remaining(s, m) : Math.max(campaigns.ads.price, Math.ceil(m.limit / 5))
  return options.find((k) => campaigns[k].price <= allowance && !campaignError(s, m, k, app))
}
function schedule(s: GameState, m: MarketingState) {
  const active = channels(s, m)
  if (!m.staff.length || m.mode === 'manual' || m.workDay >= s.day || !active.length) return
  m.workDay = s.day
  const tasks = capacity(m)
  let replies = hasRole(m, 'community') ? 4 : 1
  let posts = 0
  const submit = (d: Draft) => {
    if (m.mode === 'auto') return publishDraft(s, m, d)
    if (m.drafts.length >= 12) return false
    m.drafts.push(d)
    return true
  }
  for (let i = 0; i < active.length; i++) {
    const app = active[(m.cursor + i) % active.length]
    if (replies > 0) {
      const reply = replyDraft(s, m, app)
      if (reply && submit(reply)) replies--
    }
    if (
      posts >= tasks ||
      s.social.channels[app].lastPost === s.day ||
      m.drafts.some((d) => d.network === app && !d.reply)
    )
      continue
    if (submit(draft(s, m, app, chooseAd(s, m, app)))) posts++
  }
  m.cursor = (m.cursor + Math.max(1, posts)) % active.length
}

export type MarketingAction =
  | { type: 'hire' | 'promote' | 'dismiss'; role: Job }
  | { type: 'mode'; mode: Mode }
  | { type: 'goal'; goal: Goal }
  | { type: 'budget'; value: number }
  | { type: 'paid'; allowed: boolean }
  | { type: 'enable'; app: Network }
  | { type: 'connect' }
  | { type: 'prepare' }
  | { type: 'campaign'; key: Campaign; app: Network }
  | { type: 'approve' | 'reject'; id: number }

export function manage(s: GameState, a: MarketingAction) {
  if(locked(s,'marketing'))return
  const m = s.marketing ?? (s.marketing = createMarketing())
  switch (a.type) {
    case 'hire': {
      if (m.staff.some((p) => p.role === a.role) || s.cash < 0) return
      const p = recruit(s, a.role)
      s.nextId++
      m.staff.push(p)
      log(s, m, p.name + ' joined as ' + marketingRoles[p.role].title)
      return
    }
    case 'promote': {
      const p = m.staff.find((p) => p.role === a.role)
      if (!p || p.level >= 3 || s.day - p.joined < 7 * p.level) return
      p.level++
      p.salary = promotedSalary(p)
      p.skill = Math.min(100, p.skill + 6)
      p.creativity = Math.min(100, p.creativity + 5)
      log(s, m, p.name + ' promoted to level ' + p.level)
      return
    }
    case 'dismiss': {
      m.staff = m.staff.filter((p) => p.role !== a.role)
      if (!m.staff.length) {
        m.mode = 'manual'
        m.paid = false
        m.drafts = []
      }
      return
    }
    case 'mode': {
      if ((!m.staff.length && a.mode !== 'manual') || m.mode === a.mode) return
      m.mode = a.mode
      m.drafts = []
      m.paid = false
      return
    }
    case 'goal':
      m.goal = a.goal
      return
    case 'budget':
      if (Number.isInteger(a.value) && a.value >= 0 && a.value <= maxBudget) {
        m.limit = a.value
        if (!m.limit) {
          m.paid = false
          m.drafts = m.drafts.filter((d) => !d.campaign)
        }
      }
      return
    case 'paid':
      m.paid = m.mode !== 'manual' && m.limit > 0 && a.allowed
      if (!m.paid) m.drafts = m.drafts.filter((d) => !d.campaign)
      return
    case 'enable': {
      m.enabled = m.enabled.includes(a.app) ? m.enabled.filter((n) => n !== a.app) : [...m.enabled, a.app]
      m.drafts = m.drafts.filter((d) => d.network !== a.app)
      return
    }
    case 'connect': {
      let handle = s.founder.name
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '')
        .slice(0, 18)
      if (!validHandle(handle)) handle = 'lab_' + (handle || s.nextId)
      for (const app of networks) {
        if (!s.social.channels[app].account)
          profile(s, app, { handle, bio: s.founder.mission, logo: s.founder.logo })
      }
      return
    }
    case 'prepare':
      schedule(s, m)
      return
    case 'campaign': {
      if (campaignError(s, m, a.key, a.app)) return
      publishDraft(s, m, draft(s, m, a.app, a.key))
      return
    }
    case 'approve':
    case 'reject': {
      const d = m.drafts.find((x) => x.id === a.id)
      if (d && (a.type === 'reject' || publishDraft(s, m, d))) m.drafts = m.drafts.filter((x) => x.id !== a.id)
      return
    }
  }
}

export function dailyMarketing(s: GameState) {
  const m = s.marketing
  if (!m || m.lastDay >= s.day) return
  m.lastDay = s.day
  if (!m.staff.length && !m.waitlist) return
  if (m.month !== period(s.day)) {
    m.month = period(s.day)
    m.spent = 0
  }
  if (m.waitlist) {
    if (
      m.waitlist.model === s.liveId &&
      s.models.find((model) => model.id === s.liveId)?.release?.day === m.waitlist.launchDay
    ) {
      const newUsers = convert(s, m, m.waitlist.count)
      log(s, m, newUsers + ' users joined from the launch waitlist.')
      m.waitlist = null
    } else if (m.waitlist.model !== earlyModel(s) || m.waitlist.launchDay !== s.launch?.day) {
      log(s, m, 'Waitlist closed after a change of plans.')
      m.waitlist = null
    }
  }
  m.drafts = m.drafts.filter((d) => validDraft(s, m, d))
  const oldQueue = m.drafts.length
  schedule(s, m)
  if (!oldQueue && m.drafts.length) news(s, 'Marketing drafts are ready for approval.')
  if (s.day % 14 === 8 && rivalAd(s))
    news(s, rivalAd(s)!.name + ' is buying ads. Paid reach falls 20% for four days.')
  m.trend.push(totalFollowers(s.social))
  if (m.trend.length > 14) m.trend.shift()
}
