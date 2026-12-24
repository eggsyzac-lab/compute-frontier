// All accounts, posts and inboxes live only in the active company save.
// There is no social network API, upload or online dependency.
import type { GameState, Model } from '../sim/types'
import { rivals } from '../sim/data'
import { stats } from '../sim/metrics'
import {
  answer,
  creators,
  fanReply,
  mix,
  networks,
  pick,
  story,
  subjects,
  type Network,
  type Subject,
} from './stories'

export type Profile = { handle: string; bio: string; logo: number }
export type Comment = { author: number; text: string }
export type Post = {
  id: number
  day: number
  author: number
  text: string
  tag: string
  subject: Subject | null
  format?: number
  mentions: boolean
  critical: boolean
  liked: boolean
  reposted: boolean
  likes: number
  shares: number
  views: number
  comments: Comment[]
}
export type Message = { contact: number; day: number; sent: boolean; text: string; read: boolean }
export type Alert = { day: number; text: string; postId: number; read: boolean }
export type Channel = {
  account: Profile | null
  followers: number
  following: number[]
  posts: Post[]
  alerts: Alert[]
  messages: Message[]
  lastPost: number
  conversions: number
  lastReply: number
}
export type SocialState = {
  reputation: number
  nextId: number
  lastLive: number
  lastDay: number
  channels: Record<Network, Channel>
}
export const official = -1
const feedLimit = 12,
  officialLimit = 8,
  alertLimit = 10,
  messageLimit = 30
const count = (value: number) => Math.round(Math.max(0, Math.min(1e10, value)))
const channelOf = (s: GameState, app: Network) => s.social.channels[app]
const isContact = (n: number) => Number.isInteger(n) && n >= 0 && n < creators.length

function blankChannel(): Channel {
  return {
    account: null,
    followers: 0,
    following: [],
    posts: [],
    messages: [],
    alerts: [],
    lastPost: 0,
    conversions: 0,
    lastReply: 0,
  }
}

export function createSocial(): SocialState {
  const channels = {} as Record<Network, Channel>
  const social: SocialState = { reputation: 50, nextId: 1, lastLive: 0, lastDay: 0, channels }
  for (const app of networks) {
    channels[app] = blankChannel()
    for (let i = 0; i < 4; i++) {
      addStory(social, app, 1, undefined, rivals[(i + networks.indexOf(app)) % rivals.length], null)
    }
  }
  return social
}

export function totalFollowers(social: SocialState) {
  return networks.reduce((n, app) => n + social.channels[app].followers, 0)
}
export function channelUnread(channel: Channel) {
  let count = 0
  for (const m of channel.messages) if (!m.read) count++
  for (const a of channel.alerts) if (!a.read) count++
  return count
}
export function unreadCount(social: SocialState) {
  return networks.reduce((n, app) => n + channelUnread(social.channels[app]), 0)
}

function notify(c: Channel, day: number, text: string, postId = 0) {
  if (!c.account) return
  c.alerts.unshift({ day, text, postId, read: false })
  if (c.alerts.length > alertLimit) c.alerts.pop()
}

function insert(c: Channel, item: Post) {
  c.posts.unshift(item)
  // Keep the recent company timeline even when the public feed is very busy.
  let ours = 0,
    others = 0
  c.posts = c.posts.filter((post) =>
    post.author === official ? ++ours <= officialLimit : ++others <= feedLimit,
  )
}
function addStory(
  social: SocialState,
  app: Network,
  day: number,
  model: Model | undefined,
  rival: GameState['rivals'][number],
  issue: Parameters<typeof story>[4],
  headline?: string,
) {
  const c = social.channels[app]
  const id = social.nextId++
  const previous = c.posts.filter((p) => p.author !== official).slice(0, 3)
  const topic = story(app, id, model, rival, issue, previous)
  if (headline) {
    topic.tag = 'IndustryNews'
    topic.text = headline
  }
  const views = 100 + (mix(id + 71) % 48000)
  const likes = Math.ceil(views * (0.01 + (mix(id + 82) % 12) / 100))
  const count = 1 + (mix(id + 234) % 3)
  const reactions = [
    'I’m curious what the other labs will do next.',
    'This came up at our morning meeting.',
    'I’ll be following the next benchmark report closely.',
  ]
  const comments = Array.from({ length: count }, (_, i) => ({
    author: (topic.author + i + 1) % creators.length,
    text: headline ? reactions[i] : fanReply(id, !!issue, i),
  }))
  insert(c, {
    ...topic,
    id,
    day,
    mentions: !!model,
    critical: !!issue,
    liked: false,
    reposted: false,
    views,
    likes,
    shares: Math.round(likes * 0.12),
    comments,
  })
  if (model) notify(c, day, `@${creators[topic.author][1]} mentioned ${model.name}.`, id)
}

export function validHandle(handle: string) {
  return (
    /^[a-z0-9_]{2,22}$/i.test(handle) && !creators.some((p) => p[1].toLowerCase() === handle.toLowerCase())
  )
}
export function profile(s: GameState, app: Network, info: Profile) {
  const c = channelOf(s, app)
  const handle = info.handle.trim().replace(/^@/, '')
  if (
    !validHandle(handle) ||
    info.bio.trim().length > 120 ||
    !Number.isInteger(info.logo) ||
    info.logo < 0 ||
    info.logo > 5
  )
    return
  const fresh = !c.account
  c.account = { handle, bio: info.bio.trim(), logo: info.logo }
  if (fresh) {
    notify(c, s.day, `Welcome to ${app}! Your company can now publish, follow and reply.`)
    incoming(
      c,
      s.day,
      networks.indexOf(app),
      s.liveId
        ? 'Glad you joined! Can I feature your model in my next post?'
        : 'Welcome! What are you working on for your first launch?',
    )
  }
}

export function publish(s: GameState, app: Network, text: string, subject: Subject | null) {
  const c = channelOf(s, app)
  if (
    !c.account ||
    c.lastPost >= s.day ||
    !text.trim() ||
    text.trim().length > 280 ||
    (subject && !subjects.includes(subject))
  )
    return
  if (!subject && (app === 'Loop' || app === 'Streamly' || app === 'Frame')) return
  c.lastPost = s.day
  insert(c, {
    id: s.social.nextId++,
    author: official,
    day: s.day,
    text: text.trim(),
    subject,
    tag: 'Company',
    mentions: false,
    liked: false,
    reposted: false,
    critical: false,
    likes: 0,
    shares: 0,
    comments: [],
    views: 0,
  })
}

export function follow(s: GameState, app: Network, contact: number) {
  const c = channelOf(s, app)
  if (!c.account || !isContact(contact)) return
  c.following = c.following.includes(contact)
    ? c.following.filter((n) => n !== contact)
    : [...c.following, contact]
}

export function interact(s: GameState, app: Network, id: number, action: 'liked' | 'reposted') {
  const c = channelOf(s, app)
  const p = c.posts.find((item) => item.id === id)
  if (c.account && p) p[action] = !p[action]
}

function reward(s: GameState, c: Channel) {
  if (c.lastReply === s.day) return
  c.lastReply = s.day
  if (s.liveId) s.social.reputation = Math.min(100, s.social.reputation + 1)
}

export function comment(s: GameState, app: Network, id: number, text: string) {
  const c = channelOf(s, app)
  const p = c.posts.find((item) => item.id === id)
  if (!c.account || !p || !text.trim() || text.trim().length > 160) return
  p.comments.push({ author: official, text: text.trim() })
  if (p.comments.length > 10) p.comments.shift()
  if (p.author !== official) reward(s, c)
}

export function readAlerts(s: GameState, app: Network) {
  channelOf(s, app).alerts.forEach((m) => (m.read = true))
}

export function readChat(s: GameState, app: Network, contact: number) {
  channelOf(s, app).messages.forEach((m) => {
    if (m.contact === contact) m.read = true
  })
}
function incoming(c: Channel, day: number, contact: number, text: string, read = false) {
  c.messages.unshift({ contact, day, sent: false, text, read })
  c.messages = c.messages.slice(0, messageLimit)
}
export function message(s: GameState, app: Network, contact: number, text: string) {
  const c = channelOf(s, app)
  if (!c.account || !isContact(contact) || !text.trim() || text.trim().length > 180) return
  const live = s.models.find((m) => m.id === s.liveId)
  readChat(s, app, contact)
  c.messages.unshift({ contact, day: s.day, sent: true, text: text.trim(), read: true })
  incoming(
    c,
    s.day,
    contact,
    answer(text, live?.name, live?.release?.price ?? 20, s.day + c.messages.length),
    true,
  )
  reward(s, c)
}

function appeal(app: Network, model: Model) {
  const fit = {
    Pulse: ['Language', 'Reasoning'],
    Frame: ['Image', 'Multimodal'],
    Loop: ['Video', 'Audio'],
    Streamly: ['Video', 'Multimodal'],
    Threadline: ['Coding', 'Reasoning'],
    Connect: ['Agents', 'Coding'],
  }
  return fit[app].includes(model.specialty ?? 'Language') ? 1.45 : 1
}

// Follower growth converts to in-game signups only for launched models. High
// prices lower conversion. Outages and safety issues can lose existing followers.
export function dailySocial(s: GameState) {
  const social = s.social
  if (!social || s.day <= social.lastDay) return
  social.lastDay = s.day
  const live = s.models.find((m) => m.id === s.liveId)
  const launch = !!live && live.id !== social.lastLive
  social.lastLive = live?.id ?? 0
  const metrics = live ? stats(s) : null
  const users = metrics?.users ?? 0
  const served = metrics ? (metrics.tokens > 0 ? metrics.uptime / 100 : 0) : 0
  const price = live?.release?.price ?? 20
  const tooExpensive = price > 30
  const scandal = s.news.some(
    (item) =>
      item.day === s.day &&
      item.kind === 'bad' &&
      /hallucinat|copyright|safety|jailbreak|scandal/i.test(item.title),
  )
  const headline = s.news.find(
    (item) => item.day === s.day && s.rivals.some((r) => item.title.startsWith(r.name + ' ')),
  )
  if (headline) addStory(social, 'Pulse', s.day, undefined, rivals[0], null, headline.title)
  const quality = live ? Math.max(0, Math.min(1, (live.scores.elo - 860) / 540)) : 0
  const engagement =
    Math.min(1.4, quality * 0.7 + served * 0.6) * Math.min(1.2, Math.sqrt(20 / Math.max(1, price)))
  if (live) {
    const target = Math.round(12 + quality * 37 + served * 38 - (tooExpensive ? 12 : 0))
    const impact = launch ? Math.round((target - 50) * 0.2) : Math.sign(target - social.reputation)
    social.reputation = Math.max(0, Math.min(100, social.reputation + impact - (scandal ? 9 : 0)))
  }
  for (const [i, app] of networks.entries()) {
    const c = social.channels[app]
    const roll = mix(s.day * 17 + i)
    const active = c.lastPost === s.day - 1 && c.lastPost > 0
    // Keep each network fresh every three days. On a launch, all six react.
    if (launch || (s.day + i) % 3 === 0 || (scandal && i === 0)) {
      const mention = live && (launch || scandal || roll % 4 !== 0)
      const issue = !mention
        ? null
        : scandal
          ? 'trust'
          : served < 0.85
            ? 'slow'
            : tooExpensive && roll % 2 === 0
              ? 'price'
              : roll % 100 < Math.round(21 * (1 - quality))
                ? 'quality'
                : null
      addStory(social, app, s.day, mention ? live : undefined, pick(s.rivals, roll) ?? rivals[0], issue)
    }
    if (!c.account) continue
    const trending = roll % 19 === 0 || s.effects.viral !== undefined
    const visibility = active && trending ? 4 : 1
    const audience = Math.sqrt(users) * 0.055 + c.followers * 0.007
    const fit = live ? appeal(app, live) : 1
    if (active) {
      const p = c.posts.find((item) => item.author === official && (item.tag === 'Company' || item.tag === 'Quote') && item.day === c.lastPost)
      if (p) {
        p.views = count((45 + audience * 12 + c.followers * 0.8) * visibility * fit)
        p.likes = count(p.views * (0.03 + 0.001 * social.reputation))
        p.shares = count(p.likes * 0.14)
        p.comments.push({ author: roll % creators.length, text: fanReply(roll, !!live && served < 0.8) })
        if (p.comments.length > 10) p.comments.shift()
        notify(
          c,
          s.day,
          `${trending ? 'Trending! ' : ''}Your post reached ${p.views.toLocaleString('en-US')} people.`,
          p.id,
        )
      }
    }
    if (!live) continue
    const growth =
      (audience + (launch ? 35 : 1) + (active ? 22 : 0) + (c.lastReply === s.day - 1 ? 3 : 0)) *
      visibility *
      fit *
      engagement *
      (0.35 + social.reputation / 100)
    const loss = c.followers * ((1 - served) * 0.085 + (scandal ? 0.06 : 0.001))
    const before = c.followers
    c.followers = count(before + growth - loss)
    if (before < 1000 && c.followers >= 1000)
      notify(c, s.day, '1,000 followers! Your profile earned a verification badge.')
    if (launch || roll % 21 === 0) {
      const contact = roll % creators.length
      incoming(
        c,
        s.day,
        contact,
        pick(
          [
            `I’m reviewing ${live.name} for my channel. Can you share a tip for new users?`,
            `What’s the starting price for ${live.name}?`,
            `Do you accept feedback on ${live.name}? I have notes from my latest project.`,
          ],
          roll + 20,
        ),
      )
    }
    if (c.followers <= before || served < 0.55) continue
    const signups = Math.round(Math.min(1500, (c.followers - before) * 0.34 + c.followers * 0.00045) * served)
    if (!signups) continue
    const free = s.tiers.free ? Math.round(signups * 0.85) : 0
    const pro = s.tiers.pro ? Math.round(signups * (app === 'Connect' ? 0.22 : 0.14)) : 0
    const ultra = s.tiers.ultra ? Math.round(signups * 0.01) : 0
    s.users.free += free
    s.users.pro += pro
    s.users.ultra += ultra
    c.conversions = count(c.conversions + free + pro + ultra)
  }
}

export { networks, creators, subjects }
export type { Network, Subject }

export function validSocial(value: unknown): value is SocialState {
  const n = (v: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(v) && v >= 0 && v <= max
  const t = (v: string, max: number) => typeof v === 'string' && v.length <= max
  const b = (v: boolean) => typeof v === 'boolean'
  const list = <T>(a: T[], max: number, check: (v: T) => boolean) =>
    Array.isArray(a) && a.length <= max && a.every(check)
  const author = (v: number) => v === official || isContact(v)
  try {
    const s = value as SocialState
    return (
      n(s.reputation, 100) &&
      n(s.lastDay) &&
      n(s.nextId) &&
      s.nextId > 0 &&
      n(s.lastLive) &&
      networks.every((app) => {
        const c = s.channels[app]
        return (
          (c.account === null ||
            (t(c.account.handle, 22) &&
              validHandle(c.account.handle) &&
              t(c.account.bio, 120) &&
              n(c.account.logo, 5))) &&
          n(c.followers, 1e10) &&
          n(c.conversions, 1e10) &&
          n(c.lastPost) &&
          n(c.lastReply) &&
          list(c.following, creators.length, isContact) &&
          list(
            c.posts,
            feedLimit + officialLimit,
            (p) =>
              n(p.id, s.nextId - 1) &&
              n(p.day) &&
              author(p.author) &&
              (p.format === undefined || n(p.format, 8)) &&
              t(p.text, 320) &&
              t(p.tag, 40) &&
              (p.subject === null || subjects.includes(p.subject)) &&
              n(p.views) &&
              n(p.likes) &&
              n(p.shares) &&
              b(p.mentions) &&
              b(p.critical) &&
              b(p.liked) &&
              b(p.reposted) &&
              list(p.comments, 10, (reply) => (author(reply.author) || reply.author === -2) && t(reply.text, 160)),
          ) &&
          list(c.alerts, alertLimit, (a) => n(a.day) && n(a.postId) && t(a.text, 220) && b(a.read)) &&
          list(
            c.messages,
            messageLimit,
            (m) => n(m.day) && isContact(m.contact) && b(m.sent) && b(m.read) && t(m.text, 180),
          )
        )
      })
    )
  } catch {
    return false
  }
}

// Conferences run separately from the daily marketing post. Use the normal
// feed limits and alerts, including when an account joins midway through a tour.
export function mediaPost(
  s: GameState,
  tag: 'FounderLive' | 'PaidPartner' | 'InsideAI',
  text: string,
  reach: number,
) {
  const accounts = networks.map((app) => s.social.channels[app]).filter((c) => c.account)
  const views = Math.min(1e10, Math.ceil(reach / Math.max(1, accounts.length)))
  const leak = tag === 'InsideAI'
  for (const c of accounts) {
    const id = s.social.nextId++
    if (!leak) c.followers = Math.min(1e10, c.followers + Math.floor(views * 0.015))
    insert(c, {
      id,
      day: s.day,
      author: leak ? 10 : tag === 'PaidPartner' ? 3 : official,
      text: text.slice(0, 320),
      tag,
      subject: null,
      mentions: true,
      critical: leak,
      liked: false,
      reposted: false,
      views,
      likes: Math.floor(views * 0.08),
      shares: Math.floor(views * 0.016),
      comments: [
        {
          author: 1,
          text: leak
            ? 'Can someone at the lab confirm this?'
            : 'Will the replay include the developer questions?',
        },
      ],
    })
    notify(c, s.day, '#' + tag + ' · ' + text.slice(0, 150), id)
  }
}
