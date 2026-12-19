import { describe, it, expect } from 'vitest'
import { createGame, tick, stats } from '../sim'
import { build, buyers, quote as deviceQuote } from '../devices'
import { validSocial } from '../social'
import { parseSave, exportSave } from '../saves'
import {
  account,
  feed,
  posted,
  followers,
  write,
  reply,
  flagged,
  toggle,
  validNetwork,
  dailyNetwork,
  platforms,
  deals,
  partner,
  keynote,
  quote,
  question,
  type Keynote,
} from '.'

function restore(s: ReturnType<typeof createGame>) {
  return parseSave(exportSave({ state: s, speed: 1, audio: false }))?.state
}

describe('Social desk', () => {
  it('keeps old feeds in place and stores distinct replies and reactions for each identity', () => {
    const s = createGame()
    expect(validNetwork(s)).toBe(true)
    const before = JSON.stringify(s.social)
    expect(account(s, 'Pulse', 'ceo', 'pilot', 'CEO')).toBeUndefined()
    expect(JSON.stringify(s.social)).toBe(before)
    expect(account(s, 'Pulse', 'company', 'PILOT', 'Company')).toBeTruthy()
    account(s, 'Pulse', 'company', 'myHQ', 'Company')
    expect(write(s, 'Pulse', 'company', 'Hello everyone!', null)).toBeUndefined()
    const p = s.social.channels.Pulse.posts[0]
    expect(feed(s, 'Pulse')[0]).toBe(p)
    expect(p.comments.length).toBe(1)
    expect(write(s, 'Pulse', 'company', 'Again?', null)).toBeTruthy()
    expect(posted(s, 'Pulse', 'ceo')).toBe(false)
    expect(write(s, 'Frame', 'ceo', 'Hello', null)).toBeTruthy()
    expect(write(s, 'Pulse', 'ceo', 'New model!', null)).toBeUndefined()
    reply(s, 'Pulse', 'ceo', p.id, 'Tell me about the pricing.')
    expect(p.comments.at(-2)?.author).toBe(-2)
    expect(validSocial(s.social)).toBe(true)
    toggle(s, 'Pulse', 'ceo', p.id, true)
    expect(flagged(s, p, 'ceo')).toBe(true)
    expect(flagged(s, p, 'company')).toBe(false)
    expect(restore(s)?.network).toEqual(s.network)
    expect(followers(tick(s, 1), 'Pulse', 'ceo')).toBeGreaterThan(0)
    expect(followers(s, 'Pulse', 'ceo')).toBe(0)
  })
  it('limits developer chat storage, prevents double rewards, rejects malformed journals', () => {
    const s = createGame()
    account(s, 'Relay', 'company', 'my_lab', 'Relay lab')
    account(s, 'Pulse', 'ceo', 'ceo_here', 'Hello')
    for (let i = 0; i < 150; i++) {
      for (const a of platforms) write(s, a, 'ceo', 'Our team is hiring', 'city')
      write(s, 'Relay', 'company', 'Try the new model!', null, 'Beta lab')
      s.day++
      dailyNetwork(s, stats(s))
    }
    const n = s.network!
    expect(n.history.length).toBe(20)
    expect(n.posts.length).toBeLessThanOrEqual(42)
    expect(validNetwork(s)).toBe(true)
    const before = [...n.personal]
    dailyNetwork(s, stats(s))
    expect(n.personal).toEqual(before)
    n.posts[0].id = s.social.nextId
    expect(validNetwork(s)).toBe(false)
    expect(restore(s)).toBeUndefined()
  })
  it('charges the current offer once then enforces a seven-day cooldown', () => {
    const s = createGame()
    const [offer] = deals(s, 'Frame')
    const cash = s.cash
    expect(partner(s, 'Frame', offer.id, offer.price)).toBeTruthy()
    account(s, 'Frame', 'company', 'public', '')
    expect(partner(s, 'Frame', offer.id, -1)).toBeTruthy()
    expect(partner(s, 'Frame', offer.id, offer.price)).toBeUndefined()
    expect(partner(s, 'Frame', offer.id, offer.price)).toBeTruthy()
    expect(s.cash).toBe(cash - offer.price)
    expect(feed(s, 'Frame')[0].tag).toBe('Partner')
    expect(restore(s)?.network).toEqual(s.network)
  })
})
describe('Developer conferences', () => {
  it('charges one production, supports one encore and protects against a duplicate launch', () => {
    const s = createGame()
    const k: Keynote = {
      title: 'Build Together',
      target: 'model-' + s.liveId,
      venue: 0,
      host: 0,
      production: 0,
      theme: 1,
      price: 20,
      demo: true,
      press: 0,
    }
    const cash = s.cash
    expect(keynote(s, k, 0)).toBeTruthy()
    expect(keynote(s, k, quote(k))).toBeUndefined()
    expect(keynote(s, k, quote(k))).toBeTruthy()
    expect(s.cash).toBe(cash - quote(k))
    const initial = s.network!.event!.views
    expect(question(s, 'show')).toBeUndefined()
    expect(question(s, 'qa')).toBeTruthy()
    expect(s.network!.event!.views).toBeGreaterThan(initial)
    expect(restore(s)?.network).toEqual(s.network)
  })
  it('applies device preorder demand on the next seven sales days, including after a save', () => {
    let s = createGame()
    s.cash = 10e9
    const d = { name: 'Beacon', kind: 'phone', price: 900, model: s.liveId, local: false } as const
    expect(build(s, d, 1000, deviceQuote(s, d, 1000).cost)).toBeUndefined()
    const k: Keynote = {
      title: 'Beacon live',
      target: 'device-phone',
      venue: 3,
      host: 0,
      production: 1,
      theme: 0,
      price: 20,
      demo: false,
      press: 2,
    }
    expect(keynote(s, k, quote(k))).toBeUndefined()
    const extra = s.network!.event!.preorders
    expect(extra).toBeGreaterThan(0)
    for (let day = 1; day <= 8; day++) {
      s = restore(tick(s))!
      const m = stats(s)
      const baseline = buyers({ ...s, network: undefined }, m, d)
      expect(buyers(s, m, d) - baseline).toBe(day <= 7 ? extra : 0)
    }
  })
  it('can commercially debut a model with an explicit subscription price', () => {
    const s = createGame()
    s.liveId = 0
    delete s.models[0].release
    const k: Keynote = {
      title: 'Developer day',
      target: 'model-' + s.models[0].id,
      venue: 0,
      host: 0,
      production: 0,
      theme: 2,
      price: 52,
      demo: false,
      press: 0,
    }
    expect(keynote(s, k, quote(k))).toBeUndefined()
    expect(s.liveId).toBe(s.models[0].id)
    expect(s.lastLaunch?.price).toBe(52)
    expect(s.network?.event?.debut).toBe(true)
    s.day += 3
    expect(question(s, 'qa')).toBeTruthy()
  })
})
