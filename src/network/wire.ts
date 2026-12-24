import type { GameState } from '../sim/types'
import type { Persona, Service } from '.'
import { mix } from '../social/stories'

// The launch archive is the only copy of rival announcements. Interactions
// use its own ID space so a career post can't collide with a launch.
type Interaction = {
  id: number
  heart: boolean
  boost: boolean
  comments: { who: Persona; text: string }[]
}
export interface Wire {
  following: string[]
  seen: number
  opened?: number[]
  reactions: Interaction[]
  poll?: {
    day: number
    lab: string
    rival: string
    model: string
    gap: number
    value: number
    availability: number
    votes?: number
  }
}

export type Bulletin = import('../race/state').RacePost
export const labels: Record<Bulletin['kind'], string> = {
  release: 'Model launch',
  teaser: 'Coming soon',
  patch: 'Model update',
  delay: 'New date',
  price: 'Price change',
  deal: 'Partnership',
  research: 'Research',
  entry: 'New arrival',
  build: 'Expansion',
}
export const serviceFeed = (all: Bulletin[], service: Service) => {
  const kinds: Record<Service, Bulletin['kind'][]> = {
    Pulse: ['teaser', 'price', 'delay', 'release', 'patch', 'deal', 'entry', 'build', 'research'],
    Frame: ['build', 'teaser', 'entry', 'release'],
    Loop: ['teaser', 'release', 'patch'],
    Streamly: ['release', 'research', 'patch'],
    Threadline: ['release', 'delay', 'price', 'research'],
    Connect: ['entry', 'deal', 'build', 'price', 'release'],
    Relay: ['release', 'patch', 'research', 'delay'],
  }
  return all.filter((p) => kinds[service].includes(p.kind))
}

export function review(s: GameState, p: Bulletin) {
  const current = s.models.find((m) => m.id === s.liveId)
  const gap = current ? Math.round(p.elo - current.scores.elo) : 0
  const leader = gap > 0 ? p.model : current?.name
  const cheaper = p.price < (current?.release?.price ?? 20)
  const difference = Math.abs(gap).toLocaleString('en-US')
  const text = {
    release: !current
      ? 'I’d like to try this on a full day of client work. Who else is testing?'
      : Math.abs(gap) < 10
        ? 'Under ten Elo points between these two. I’d choose on price and uptime.'
        : leader +
          ' leads by ' +
          difference +
          ' Elo. ' +
          (cheaper && gap < 0
            ? 'Is the lower price enough to tempt you away?'
            : 'Time to rerun the head-to-head.'),
    teaser: 'I’m saving my hardest problems for launch day. What should we try first?',
    price: !current
      ? 'Can the smaller labs afford to compete at this price?'
      : cheaper
        ? 'Below ' + current.name + '’s monthly price. I’m comparing both with the same workload.'
        : 'No discount against ' + current.name + ' today. Show us the reliability numbers.',
    patch: 'I’m checking whether the latest update still handles my older projects.',
    delay: 'I’ll keep my current setup for now. I’d rather wait for a stable release.',
    research: 'Exciting early results. I’d like to see an independent replication.',
    build: 'Extra capacity could make a real difference during the evening rush.',
    deal: 'What will this mean for smaller teams already building on the platform?',
    entry: 'A new name on my watchlist. What should I benchmark first?',
  }[p.kind]
  // Saturating growth. Reopening the screen never rolls new engagement.
  const views = Math.round(
    (16000 + (mix(p.id) % 130000)) *
      (1 + Math.max(0, p.elo - 900) / 40) *
      (p.kind === 'release' ? 3 : 1) *
      (1 - 0.68 * Math.exp(-Math.max(0, s.day - p.day) / 3)),
  )
  return {
    text,
    author: p.kind === 'release' ? 3 : p.kind === 'research' || p.kind === 'patch' ? 4 : 10,
    views,
    likes: Math.floor(views * (0.02 + (mix(p.id + 1) % 7) / 100)),
    shares: Math.floor(views * 0.008),
  }
}

export function validWire(w: Wire | undefined, day: number) {
  if (w === undefined) return true
  const str = (x: unknown, n: number) => typeof x === 'string' && !!x.trim() && x.length <= n
  const n = (x: number, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= max
  const p = w?.poll
  return (
    !!w &&
    n(w.seen) &&
    (w.opened === undefined ||
      (Array.isArray(w.opened) && w.opened.length <= 72 && w.opened.every((id) => n(id)))) &&
    Array.isArray(w.following) &&
    w.following.length <= 40 &&
    w.following.every((x) => str(x, 100)) &&
    new Set(w.following).size === w.following.length &&
    Array.isArray(w.reactions) &&
    w.reactions.length <= 48 &&
    w.reactions.every(
      (r) =>
        r &&
        n(r.id) &&
        typeof r.heart === 'boolean' &&
        typeof r.boost === 'boolean' &&
        Array.isArray(r.comments) &&
        r.comments.length <= 6 &&
        r.comments.every((c) => c && str(c.text, 160) && ['ceo', 'company'].includes(c.who)),
    ) &&
    new Set(w.reactions.map((r) => r.id)).size === w.reactions.length &&
    (p === undefined ||
      (!!p &&
        n(p.day, day) &&
        p.day >= 1 &&
        str(p.lab, 100) &&
        str(p.rival, 120) &&
        str(p.model, 120) &&
        Number.isFinite(p.gap) &&
        Math.abs(p.gap) <= 1e6 &&
        Number.isFinite(p.value) &&
        Math.abs(p.value) <= 1e3 &&
        n(p.availability, 300) &&
        (p.votes === undefined || (day >= p.day + 3 && n(p.votes, 1000)))))
  )
}
