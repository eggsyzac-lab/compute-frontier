// The desk reads established company feeds in place. CEO posts and the developer
// community live in an optional bounded journal so old saves need no rewriting.
import type { GameState, Stats, Launch } from '../sim/types'
import { news, launchError, launchModel } from '../sim/world'
import { robotPrice } from '../products'
import { stats } from '../sim/metrics'
import {
  networks,
  creators,
  subjects,
  validHandle,
  profile,
  publish,
  mediaPost,
  totalFollowers,
  type Post,
  type Subject,
} from '../social'
import { validWire, type Wire, type Bulletin } from './wire'
import { mix, pick } from '../social/stories'
export const platforms = [...networks, 'Relay'] as const
export type Service = (typeof platforms)[number]
export const formats = [
  'Breaking news',
  'Photo story',
  'Short clip',
  'Video review',
  'Discussion',
  'Professional',
  'Developer chat',
]
export const rooms = ['Showcase', 'Support', 'Beta lab'] as const
export type Room = (typeof rooms)[number]
export type Persona = 'ceo' | 'company'
export const ceo = -2
type Addition = Post & { service: Service; room: Room }
type Journal = { day: number; note: string; views: number; leads: number; cost: number }
type Identity = { handle: string; bio: string }
export type Keynote = {
  title: string
  target: string
  venue: number
  host: number
  press: number
  production: number
  demo: boolean
  price: number
  theme: number
}
export type Broadcast = Keynote & {
  day: number
  name: string
  until: number
  cost: number
  views: number
  leads: number
  sentiment: number
  preorders: number
  debut: boolean
  presenter: string
  installs: number
  encore?: boolean
  choice?: 'qa' | 'show'
}
export interface Network {
  wire?: Wire
  ceo?: Identity
  personal: number[]
  posts: Addition[]
  relay?: Identity
  members: number
  history: Journal[]
  reactions: number[]
  boosts: number[]
  event?: Broadcast
  lastDeal: number
  delegated: boolean
  day: number
  lastReply: number
}
export const venues = [
  { name: 'Studio', cost: 4000, base: 600, scale: 0.04 },
  { name: 'Auditorium', cost: 90000, base: 7000, scale: 0.11 },
  { name: 'Stadium', cost: 650000, base: 55000, scale: 0.23 },
  { name: 'World tour', cost: 3700000, base: 350000, scale: 0.38 },
]
export const productions = [
  { name: 'Remote feed', cost: 0 },
  { name: 'Multi-camera', cost: 18000 },
  { name: 'Cinema stage', cost: 200000 },
]
export const hosts = ['Founder', 'Research lead', 'Creator panel']
export const guests = ['Community only', 'Tech reviewers', 'Global press']
export const themes = ['Aurora', 'Daybreak', 'Midnight']
export const tier = (s: GameState) => s.marketing?.staff.reduce((n, t) => n + t.skill / 500, 0) ?? 0
const count = (n: number) => Math.max(0, Math.min(1e10, Math.round(n)))
const goodwill = (s: GameState, x: number) =>
  (s.social.reputation = Math.min(100, Math.max(0, s.social.reputation + x)))
const setup = (s: GameState): Network =>
  (s.network ??= {
    personal: platforms.map(() => 0),
    members: 0,
    posts: [],
    history: [],
    reactions: [],
    boosts: [],
    lastDeal: 0,
    delegated: false,
    day: 0,
    lastReply: 0,
  })
function track(n: Network, day: number, note: string, views = 0, leads = 0, cost = 0) {
  n.history.unshift({ day, note, views, leads, cost })
  n.history.length = Math.min(n.history.length, 20)
}
export function identity(s: GameState, a: Service, who: Persona) {
  return who === 'ceo' ? s.network?.ceo : a === 'Relay' ? s.network?.relay : s.social.channels[a].account
}
export function followers(s: GameState, a: Service, who: Persona) {
  return who === 'ceo'
    ? (s.network?.personal[platforms.indexOf(a)] ?? 0)
    : a === 'Relay'
      ? (s.network?.members ?? 0)
      : s.social.channels[a].followers
}
export function feed(s: GameState, a: Service, room?: Room) {
  const all = (s.network?.posts ?? []).filter(
    (p) => p.service === a && (a !== 'Relay' || !room || p.room === room),
  )
  return ([...all, ...(a === 'Relay' ? [] : s.social.channels[a].posts)] as Post[]).sort(
    (x, y) => y.id - x.id,
  )
}
export function account(s: GameState, a: Service, who: Persona, handle: string, bio: string) {
  const h = handle.trim().replace(/^@/, '')
  if (!validHandle(h) || bio.trim().length > 120)
    return 'Choose 2–22 letters, numbers or underscores and up to 120 bio characters.'
  const id = { handle: h, bio: bio.trim() }
  if (who === 'ceo') {
    if (platforms.some((app) => identity(s, app, 'company')?.handle.toLowerCase() === h.toLowerCase()))
      return 'Choose another handle for the CEO.'
    setup(s).ceo = id
  } else {
    if (s.network?.ceo?.handle.toLowerCase() === h.toLowerCase())
      return 'Choose another handle for the company.'
    if (a === 'Relay') setup(s).relay = id
    else profile(s, a, { ...id, logo: s.social.channels[a].account?.logo ?? s.founder.logo })
  }
}
const liveName = (s: GameState) => s.models.find((m) => m.id === s.liveId)?.name ?? s.founder.name
export function respond(s: GameState, text: string, id: number, critical = false) {
  const m = s.models.find((m) => m.id === s.liveId)
  const name = liveName(s)
  const lines = critical
    ? /sorry|fix|investigat|update|repair|check|team|support|look into/i.test(text)
      ? [
          'Appreciate the update. I’ll retry after the service recovers.',
          'Thanks for taking this seriously. Can you post the next status update here?',
        ]
      : ['Is there a workaround in the meantime?', 'Could we get an ETA before my next demo?']
    : /price|cost|month|cheap|\$|free|afford/i.test(text)
      ? [
          m
            ? 'Can I keep my current $' + (m.release?.price ?? 20) + ' plan?'
            : 'Is there a trial for early users?',
          'Please consider student pricing. Some of us are still learning.',
        ]
      : /job|career|hire|hiring|apply/i.test(text)
        ? ['Are remote candidates eligible?', 'Does the team accept junior developers?']
        : /launch|releas|introduc|keynote|arriv|new model|announc/i.test(text)
          ? [
              'Will the keynote be available to watch later?',
              'I want to compare this with ' + name + ' on my existing prompts.',
            ]
          : /gpu|speed|latency|token|slow|capacity|outage/i.test(text)
            ? ['Could you publish peak-hour latency too?', 'Can we get a public service status page?']
            : /phone|laptop|device|glasses|battery/i.test(text)
              ? [
                  'Can I run it without a connection?',
                  'Please show us what battery life looks like during a call.',
                ]
              : /hello|welcome|hi\b/i.test(text)
                ? [
                    'Welcome! What’s the first project?',
                    'Following from our classroom. Hope we can try it soon.',
                  ]
                : [
                    'I’d like to try that with ' + name + ' in my workflow.',
                    'Do you have a short walkthrough for first-time builders?',
                    'Can I share this with our local developer group?',
                  ]
  return pick(lines, id).slice(0, 160)
}
function append(
  s: GameState,
  service: Service,
  room: Room,
  author: number,
  text: string,
  subject: Subject | null,
  tag: string,
  views = 0,
  critical = false,
) {
  const n = setup(s)
  const p: Addition = {
    service,
    room,
    id: s.social.nextId++,
    day: s.day,
    author,
    text: text.slice(0, 280),
    subject,
    tag,
    views,
    mentions: !!s.liveId,
    critical,
    liked: false,
    reposted: false,
    likes: Math.floor(views * 0.061),
    shares: Math.floor(views * 0.013),
    comments: [],
  }
  n.posts.unshift(p)
  n.posts = n.posts.filter(
    (x, i, all) =>
      i < 42 &&
      (x.service !== 'Relay' ||
        x.author < 0 ||
        all.slice(0, i).filter((t) => t.service === 'Relay' && t.author >= 0).length < 14),
  )
  return p
}
export function posted(s: GameState, a: Service, who: Persona) {
  return who === 'company' && a !== 'Relay'
    ? s.social.channels[a].lastPost >= s.day
    : feed(s, a).some((p) => p.day === s.day && p.author === (who === 'company' ? -1 : ceo))
}
export function write(
  s: GameState,
  a: Service,
  who: Persona,
  text: string,
  subject: Subject | null,
  room: Room = 'Showcase',
) {
  if (!identity(s, a, who)) return 'Create your profile first.'
  if (posted(s, a, who)) return 'This account has posted today. Resume time for another day.'
  if (
    !text.trim() ||
    text.trim().length > 280 ||
    !rooms.includes(room) ||
    (subject && !subjects.includes(subject))
  )
    return 'Check the post.'
  if (!subject && ['Frame', 'Loop', 'Streamly'].includes(a)) return 'Choose artwork for this channel.'
  let p: Post
  if (who === 'company' && a !== 'Relay') {
    publish(s, a, text, subject)
    p = s.social.channels[a].posts[0]
  } else
    p = append(s, a, room, who === 'ceo' ? ceo : -1, text.trim(), subject, who === 'ceo' ? 'Founder' : room)
  p.comments.push({ author: mix(p.id) % creators.length, text: respond(s, text, p.id) })
}
export function flagged(s: GameState, p: Post, who: Persona, like = true) {
  return who === 'ceo'
    ? ((like ? s.network?.reactions : s.network?.boosts)?.includes(p.id) ?? false)
    : like
      ? p.liked
      : p.reposted
}
export function toggle(s: GameState, a: Service, who: Persona, id: number, like: boolean) {
  const p = feed(s, a).find((x) => x.id === id)
  if (!p || !identity(s, a, who)) return 'Create your profile first.'
  if (who === 'company') {
    if (like) p.liked = !p.liked
    else p.reposted = !p.reposted
    return
  }
  const n = setup(s),
    k = like ? 'reactions' : 'boosts'
  n[k] = n[k].includes(id) ? n[k].filter((x) => x !== id) : [id, ...n[k]].slice(0, 80)
}
export function reply(s: GameState, a: Service, who: Persona, id: number, text: string) {
  const p = feed(s, a).find((x) => x.id === id)
  if (!p || !identity(s, a, who)) return 'Create your profile first.'
  if (!text.trim() || text.trim().length > 160) return 'Write up to 160 characters.'
  const addressed = p.comments.some((x) => x.author < 0)
  p.comments.push(
    { author: who === 'ceo' ? ceo : -1, text: text.trim() },
    {
      author: p.author >= 0 ? p.author : mix(id) % creators.length,
      text: respond(s, text, id + p.comments.length, p.critical),
    },
  )
  p.comments = p.comments.slice(-10)
  if (a !== 'Relay' && who === 'company') s.social.channels[a].lastReply = s.day
  if (p.critical && !addressed && s.liveId) {
    const n = setup(s)
    if (n.lastReply !== s.day) {
      n.lastReply = s.day
      goodwill(s, 1)
      track(n, s.day, a + ' · replied to a customer. +1 trust.')
    }
  }
}
function convert(s: GameState, m: Stats, interest: number) {
  if (!s.liveId || !m.tokens) return 0
  const n = Math.min(
    5e6,
    (interest * m.uptime) / 100,
    Math.max(0, 8e9 - s.users.pro - s.users.free - s.users.ultra),
  )
  let total = 0
  for (const k of ['free', 'pro', 'ultra'] as const) {
    if (!s.tiers[k]) continue
    const gained = Math.floor(n * (k === 'free' ? 0.86 : k === 'pro' ? 0.13 : 0.01))
    total += gained
    s.users[k] += gained
  }
  return total
}
export function deals(s: GameState, a: Service) {
  return [0, 1, 2].map((i) => {
    const id = (Math.floor(s.day / 7) * 3 + platforms.indexOf(a) + i) % creators.length
    return {
      id,
      price: [1800, 25000, 320000][i],
      reach: [19000, 380000, 5200000][i],
      subject: subjects[id % subjects.length],
      name: creators[id][0],
    }
  })
}
export function partner(s: GameState, a: Service, id: number, price: number) {
  const d = deals(s, a).find((x) => x.id === id)
  if (!d || price !== d.price) return 'This offer expired.'
  if (!identity(s, a, 'company')) return 'Open a company account on this channel first.'
  if (!s.liveId) return 'Launch an AI first.'
  if (s.network?.lastDeal && s.network.lastDeal + 7 > s.day) return 'Wait seven days between sponsorships.'
  if (s.cash < d.price) return 'Insufficient cash.'
  const n = setup(s),
    m = stats(s)
  s.cash -= d.price
  n.lastDeal = s.day
  const views = count(
    d.reach * (0.45 + s.social.reputation / 100 + tier(s) / 3) * (0.66 + (mix(s.day + id) % 68) / 100),
  )
  const gained = convert(s, m, views * 0.003)
  const p = append(
    s,
    a,
    'Showcase',
    d.id,
    'Paid partnership with ' +
      s.founder.name +
      '. I used ' +
      liveName(s) +
      ' to plan my latest project. Here’s a look behind the scenes.',
    d.subject,
    'Partner',
    views,
  )
  p.comments.push({
    author: (id + 1) % creators.length,
    text: 'Can we see your process from the first draft?',
  })
  if (a === 'Relay') n.members = count(n.members + views * 0.012)
  else {
    const c = s.social.channels[a]
    c.followers = count(c.followers + views * 0.012)
    c.conversions = count(c.conversions + gained)
  }
  track(n, s.day, a + ' · ' + d.name + ' partnership', views, gained, d.price)
}
export function portfolio(s: GameState) {
  return [
    ...s.models.map((m) => ({
      id: 'model-' + m.id,
      label: m.name,
      detail:
        m.size + ' · ' + (m.id === s.liveId ? 'Live model' : m.release ? 'Released' : 'Commercial debut'),
      model: m,
    })),
    ...(s.devices?.lines ?? []).map((d) => ({
      id: 'device-' + d.kind,
      label: d.name,
      detail: d.stock + ' units in stock',
      model: undefined,
    })),
    ...(s.products?.apps ?? [])
      .filter((a) => a.progress >= 100 && !a.paused)
      .map((a) => ({
        id: 'app-' + a.id,
        label: a.name,
        detail: 'Service · ' + a.users.toLocaleString('en-US') + ' users',
        model: undefined,
      })),
  ]
}
export const quote = (k: Keynote) =>
  venues[k.venue].cost +
  productions[k.production].cost +
  [0, 5500, 65000][k.host] +
  [0, 15000, 180000][k.press] +
  (k.demo ? 12000 : 0)
function plan(s: GameState, k: Keynote, id: number): Launch {
  return { id, access: 'commercial', day: s.day, price: k.price, budget: 0, pitch: k.title.trim() }
}
const whole = (x: number, limit = 1e10) => Number.isSafeInteger(x) && x >= 0 && x <= limit
const string = (v: string, max: number) => typeof v === 'string' && v.length <= max
const keyOk = (k: Keynote) =>
  string(k.title, 42) &&
  !!k.title.trim() &&
  string(k.target, 70) &&
  /^(device|model|app)-.+$/.test(k.target) &&
  whole(k.venue, 3) &&
  whole(k.host, 2) &&
  whole(k.press, 2) &&
  whole(k.production, 2) &&
  whole(k.price, 100) &&
  k.price >= 5 &&
  whole(k.theme, 2) &&
  typeof k.demo === 'boolean'
export function keynoteError(s: GameState, k: Keynote) {
  if (!keyOk(k)) return 'Name the event and choose a product. Model pricing must be $5–100.'
  if (s.network?.event && s.day - s.network.event.day < 30)
    return 'Your next production slot opens on day ' + (s.network.event.day + 30) + '.'
  if (s.empire?.event) return 'Finish your Boardroom broadcast first.'
  const item = portfolio(s).find((f) => f.id === k.target)
  if (!item) return 'Choose a trained model or a product.'
  if (k.host === 1 && !s.staff.some((x) => x.role === 'research'))
    return 'Hire a research scientist to lead the demonstration.'
  if (quote(k) > s.cash) return 'Insufficient company funds.'
  if (item.model && !item.model.release && s.liveId !== item.model.id)
    return launchError(s, plan(s, k, item.model.id)) ?? undefined
  if (!s.liveId) return 'Launch a public model first.'
}
export function keynote(s: GameState, k: Keynote, bill: number) {
  const error = keynoteError(s, k)
  if (error) return error
  if (bill !== quote(k)) return 'Check the updated price.'
  const target = portfolio(s).find((f) => f.id === k.target)!
  const debut = !!(target.model && !target.model.release && s.liveId !== target.model.id)
  const n = setup(s)
  if (debut) launchModel(s, plan(s, k, target.model!.id))
  const m = stats(s),
    v = venues[k.venue]
  s.cash -= bill
  const served = m.tokens ? m.uptime / 100 : 0
  const reach = (0.22 + served * 0.78) * (0.8 + tier(s) * 0.22 + (s.empire?.team.includes('CMO') ? 0.42 : 0))
  const views = count(
    (v.base + v.scale * (totalFollowers(s.social) + n.members + Math.min(8e8, m.users * 0.08))) *
      (1 + k.production * 0.16 + k.press * 0.31 + (k.host === 2 ? 0.24 : 0) + (k.demo ? 0.3 : 0)) *
      reach,
  )
  const sentiment = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        32 +
          s.social.reputation * 0.38 +
          k.production * 6 +
          (k.host === 1 ? 9 : 0) +
          (k.demo ? (served >= 0.97 ? 21 : -42) : 6) +
          served * 8,
      ),
    ),
  )
  const leads = convert(s, m, ((views * sentiment) / 100) * 0.028)
  const preorders = k.target.startsWith('device-')
    ? Math.min(100000, Math.round(((views * sentiment) / 100) * 0.004))
    : 0
  const presenter =
    k.host === 0
      ? s.founder.ceo
      : k.host === 1
        ? s.staff.find((p) => p.role === 'research')!.name
        : 'Mara & Theo'
  const app = s.products?.apps.find((a) => 'app-' + a.id === k.target)
  let installs = 0
  if (app) {
    installs = Math.min(
      2e9 - app.users,
      app.kind === 'robotics' ? app.inventory : 1e6,
      Math.floor(((views * sentiment) / 100) * 0.003 * served),
    )
    if (app.kind === 'robotics') {
      app.inventory -= installs
      app.sold += installs
      s.cash += installs * robotPrice
    }
    app.users += installs
  }
  const e = (n.event = {
    ...k,
    presenter,
    installs,
    title: k.title.trim(),
    day: s.day,
    // Sales settle on the next tick, after the clock advances. Include seven settlements.
    until: s.day + 7,
    name: target.label,
    cost: bill,
    views,
    leads,
    sentiment,
    preorders,
    debut,
  })
  const text =
    e.title +
    ' · ' +
    e.name +
    ' on stage. ' +
    (sentiment < 40 ? 'The feed stuttered during the demonstration.' : 'The broadcast is live for questions.')
  goodwill(s, sentiment < 40 ? -7 : sentiment >= 75 ? 3 : 0)
  mediaPost(s, 'FounderLive', text, views)
  track(n, s.day, e.title + ' · opening', views, leads, bill)
  news(s, text, sentiment < 40 ? 'bad' : 'good')
}
export function question(s: GameState, choice: 'qa' | 'show') {
  const e = s.network?.event
  if (!e || e.choice || s.day > e.day + 2) return 'The discussion has closed.'
  const m = stats(s)
  e.choice = choice
  const answer = choice === 'qa'
  const extra = count(e.views * (answer ? 0.11 : 0.29))
  const success = m.tokens > 0 && m.uptime >= 98
  if (!answer) e.encore = success
  const gained = convert(s, m, extra * (answer ? 0.021 : success ? 0.041 : 0.003))
  goodwill(s, answer ? 3 : success ? 2 : -6)
  e.views = count(e.views + extra)
  e.leads += gained
  track(
    s.network!,
    s.day,
    e.title + (answer ? ' · audience Q&A' : success ? ' · encore demo' : ' · interrupted demo'),
    extra,
    gained,
  )
}
export function dailyNetwork(s: GameState, m: Stats) {
  const n = s.network
  if (!n || n.day >= s.day) return
  n.day = s.day
  tallyBallots(s, m)
  for (const p of n.posts) {
    if (p.day !== s.day - 1 || p.author >= 0) continue
    const i = platforms.indexOf(p.service)
    const personal = p.author === ceo
    const v = personal ? n.personal[i] : n.members
    p.views = count(
      (80 + Math.sqrt(m.users) * 2 + v * 0.64) *
        (0.6 + s.social.reputation / 100) *
        (mix(p.id) % 11 === 0 ? 3 : 1),
    )
    p.likes = count(p.views * 0.068)
    p.shares = count(p.views * 0.011)
    const gain = Math.min(1e6, count(p.views * 0.015))
    if (personal) n.personal[i] = count(n.personal[i] + gain)
    else n.members = count(n.members + gain)
    const leads = convert(s, m, gain * 0.19)
    track(n, s.day, p.service + ' · ' + (personal ? 'founder post' : 'community post'), p.views, leads)
  }
  if (!n.relay) return
  const roll = mix(s.day)
  if (s.day % 2 === 0) {
    const subject = liveName(s)
    const critical = !!s.liveId && (!m.tokens || m.uptime < 96)
    const room = critical ? 'Support' : rooms[roll % 3]
    const body = critical
      ? 'We lost service while testing ' + subject + '. Any updates?'
      : room === 'Beta lab'
        ? pick(
            [
              'Can we get early access to the next ' + subject + ' update?',
              'I can bring a class of 20 students to test ' + subject + '. What do you need from us?',
              'Has anyone compared the new build against last week’s results?',
            ],
            roll,
          )
        : room === 'Support'
          ? pick(
              [
                'Can I export my workspace?',
                'How do I add a colleague on the same plan?',
                'Is there a community plan for our workshop?',
              ],
              roll,
            )
          : pick(
              [
                'I used ' + subject + ' to storyboard my first video game.',
                'My virtual rover’s navigation notes came from ' + subject + '.',
                'Made a short documentary about our city using ' + subject + '.',
              ],
              roll,
            )
    append(
      s,
      'Relay',
      room,
      roll % creators.length,
      s.liveId ? body : 'Looking for beta testers. What’s everyone working on?',
      room === 'Showcase' ? subjects[roll % subjects.length] : null,
      room,
      Math.max(5, count(n.members * 0.31)),
      critical,
    )
  }
  if (n.delegated && s.marketing?.staff.some((p) => ['community', 'pr', 'cmo'].includes(p.role))) {
    const pending = n.posts.find(
      (p) =>
        p.service === 'Relay' &&
        p.author >= 0 &&
        p.room !== 'Showcase' &&
        !p.comments.some((c) => c.author < 0),
    )
    if (pending)
      reply(
        s,
        'Relay',
        'company',
        pending.id,
        pending.critical
          ? 'Our team is checking service capacity. We’ll update this channel.'
          : 'Thanks for sharing. I’ve passed this on to the team.',
      )
  }
}
export function validNetwork(s: GameState) {
  try {
    const n = s.network
    if (n === undefined) return true
    const id = (i: Identity | undefined) =>
      i === undefined || (!!i && string(i.handle, 22) && validHandle(i.handle) && string(i.bio, 120))
    const e = n.event
    return (
      !!n &&
      validWire(n.wire, s.day) &&
      id(n.ceo) &&
      id(n.relay) &&
      typeof n.delegated === 'boolean' &&
      whole(n.members) &&
      whole(n.day, s.day) &&
      whole(n.lastDeal, s.day) &&
      whole(n.lastReply, s.day) &&
      Array.isArray(n.personal) &&
      n.personal.length === 7 &&
      n.personal.every((x) => whole(x)) &&
      [n.reactions, n.boosts].every(
        (a) => Array.isArray(a) && a.length <= 80 && a.every((i) => whole(i, s.social.nextId - 1)),
      ) &&
      Array.isArray(n.history) &&
      n.history.length <= 20 &&
      n.history.every(
        (h) =>
          whole(h.day, s.day) && string(h.note, 180) && whole(h.leads) && whole(h.views) && whole(h.cost),
      ) &&
      ((!e && e === undefined) ||
        (keyOk(e!) &&
          whole(e!.day, s.day) &&
          e!.until === e!.day + 7 &&
          string(e!.name, 80) &&
          whole(e!.views) &&
          whole(e!.leads) &&
          whole(e!.sentiment, 100) &&
          whole(e!.preorders, 100000) &&
          e!.cost === quote(e!) &&
          typeof e!.debut === 'boolean' &&
          string(e!.presenter, 100) &&
          whole(e!.installs, 2e9) &&
          (e!.choice === 'show' ? typeof e!.encore === 'boolean' : e!.encore === undefined) &&
          (e!.choice === undefined || ['qa', 'show'].includes(e!.choice)))) &&
      Array.isArray(n.posts) &&
      n.posts.length <= 42 &&
      new Set(n.posts.map((p) => p.id)).size === n.posts.length &&
      n.posts.every(
        (p) =>
          whole(p.id, s.social.nextId - 1) &&
          whole(p.day, s.day) &&
          platforms.includes(p.service) &&
          rooms.includes(p.room) &&
          Number.isInteger(p.author) &&
          p.author >= -2 &&
          p.author < creators.length &&
          string(p.text, 280) &&
          string(p.tag, 40) &&
          (p.subject === null || subjects.includes(p.subject)) &&
          [p.mentions, p.critical, p.liked, p.reposted].every((x) => typeof x === 'boolean') &&
          [p.likes, p.shares, p.views].every((x) => whole(x)) &&
          Array.isArray(p.comments) &&
          p.comments.length <= 10 &&
          p.comments.every(
            (x) =>
              Number.isInteger(x.author) &&
              x.author >= -2 &&
              x.author < creators.length &&
              string(x.text, 160),
          ),
      )
    )
  } catch {
    return false
  }
}

const wire = (s: GameState): Wire => (setup(s).wire ??= { following: [], reactions: [], seen: 0 })

export function watchLab(s: GameState, name: string) {
  if (!name.trim() || name.length > 100) return
  const w = wire(s)
  w.following = w.following.includes(name)
    ? w.following.filter((x) => x !== name)
    : [name, ...w.following].slice(0, 40)
}
export function readBulletin(s: GameState, id: number) {
  if (!Number.isSafeInteger(id) || id < 1) return
  const w = wire(s)
  w.opened = [id, ...(w.opened ?? []).filter((n) => n !== id)].slice(0, 72)
}
export function seenBulletins(s: GameState, latest: number) {
  if (Number.isSafeInteger(latest) && latest > 0) {
    const w = wire(s)
    w.seen = Math.max(latest, w.seen)
    w.opened = []
  }
}
export function reactToLab(
  s: GameState,
  id: number,
  kind: 'heart' | 'boost' | 'reply',
  who: Persona = 'company',
  text = '',
) {
  if (!Number.isSafeInteger(id) || id < 1) return
  if (kind === 'reply' && (!identity(s, 'Pulse', who) || !text.trim() || text.trim().length > 160)) return
  const w = wire(s)
  const item = w.reactions.find((r) => r.id === id) ?? { id, heart: false, boost: false, comments: [] }
  if (kind === 'reply') {
    item.comments.push({ who, text: text.trim() })
    item.comments = item.comments.slice(-6)
    if (who === 'company') s.social.channels.Pulse.lastReply = s.day
  } else item[kind] = !item[kind]
  w.reactions = [item, ...w.reactions.filter((r) => r.id !== id)].slice(0, 48)
}
export const quoteSource = (p: Bulletin) =>
  'Quote · ' +
  p.name.slice(0, 40) +
  ' · Day ' +
  p.day +
  '\n“' +
  p.text.slice(0, 72) +
  (p.text.length > 72 ? '…' : '') +
  '”'
export function quoteLab(s: GameState, p: Bulletin, who: Persona, text: string) {
  const source = quoteSource(p)
  if (!text.trim() || text.trim().length + source.length + 1 > 280) return 'Shorten your response.'
  const result = write(s, 'Pulse', who, text.trim() + '\n' + source, null)
  if (result) return result
  const post = feed(s, 'Pulse')[0]
  post.tag = 'Quote'
  if (!s.network?.wire?.reactions.find((r) => r.id === p.id)?.boost) reactToLab(s, p.id, 'boost')
}

export const ballotPrice = 10000
export function ballotError(s: GameState, lab: string) {
  if (s.business.removed) return 'Regain your CEO seat first.'
  if (!s.liveId) return 'Launch a model to enter a poll.'
  if (!s.social.channels.Pulse.account) return 'Join Pulse with your company to enter.'
  if (!s.rivals.some((r) => r.name === lab)) return 'Choose an active competitor.'
  const last = s.network?.wire?.poll
  if (last && s.day - last.day < 14) return 'Next poll in ' + (14 - s.day + last.day) + ' days.'
  if (s.cash < ballotPrice) return 'Not enough cash.'
}
export function startBallot(s: GameState, lab: string) {
  const error = ballotError(s, lab)
  if (error) return error
  const rival = s.rivals.find((r) => r.name === lab)!
  const live = s.models.find((m) => m.id === s.liveId)!
  s.cash -= ballotPrice
  wire(s).poll = {
    day: s.day,
    lab,
    rival: rival.model,
    model: live.name,
    availability: 0,
    gap: live.scores.elo - rival.scores.elo,
    value: (rival.price ?? 20) - (live.release?.price ?? 20),
  }
  track(
    s.network!,
    s.day,
    ('Blind poll · ' + live.name + ' vs ' + rival.model).slice(0, 180),
    0,
    0,
    ballotPrice,
  )
}

function tallyBallots(s: GameState, m: Stats) {
  const p = s.network?.wire?.poll
  if (!p || p.votes !== undefined || p.day >= s.day) return
  p.availability = Math.min(300, p.availability + (m.tokens ? Math.max(0, Math.round(m.uptime)) : 0))
  if (s.day - p.day < 3) return
  const score =
    500 +
    270 * Math.tanh(p.gap / 240) +
    100 * Math.tanh(p.value / 14) +
    1.5 * (p.availability - 294) +
    ((mix(p.day + p.lab.length) % 101) - 50)
  p.votes = Math.min(995, Math.max(5, Math.round(score)))
  const shift = Math.sign(p.votes - 500) * 2
  goodwill(s, shift)
  const conversions =
    shift > 0
      ? convert(
          s,
          m,
          Math.min(25000, Math.floor(p.votes * (1 + Math.sqrt(s.social.channels.Pulse.followers) / 100))),
        )
      : 0
  const result =
    p.model.slice(0, 58) +
    ' vs ' +
    p.rival.slice(0, 58) +
    ' · ' +
    p.votes +
    ' of 1,000 votes · ' +
    (shift > 0 ? '+' : '') +
    shift +
    ' trust'
  track(s.network!, s.day, result, 1000, conversions)
  news(s, result, shift > 0 ? 'good' : shift < 0 ? 'bad' : 'info')
  const c = s.social.channels.Pulse
  c.alerts.unshift({ day: s.day, text: result, read: false, postId: 0 })
  c.alerts = c.alerts.slice(0, 10)
}
