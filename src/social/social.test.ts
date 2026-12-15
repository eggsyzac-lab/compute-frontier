import { describe, expect, it } from 'vitest'
import { createGame, foundCompany, tick } from '../sim'
import { legacyFounder } from '../expansion'
import {
  comment,
  createSocial,
  dailySocial,
  follow,
  interact,
  message,
  networks,
  official,
  profile,
  publish,
  readAlerts,
  readChat,
  totalFollowers,
  unreadCount,
  validSocial,
} from '.'

const company = { handle: 'myownlab', logo: 2, bio: 'Independent lab' }

describe('Offline social simulation', () => {
  it('rotates creators and relays rival announcements in Pulse', () => {
    const s = foundCompany({ ...legacyFounder, name: 'Cloud Bloom' })
    for (const app of networks) {
      const posts = s.social.channels[app].posts
      expect(new Set(posts.map((p) => p.author)).size).toBe(posts.length)
      expect(new Set(posts.map((p) => p.format)).size).toBe(posts.length)
    }
    s.news.unshift({ id: 5000, day: s.day, title: s.rivals[0].name + ' announces a new lab.', kind: 'info' })
    dailySocial(s)
    expect(s.social.channels.Pulse.posts.some((p) => p.text === s.news[0].title)).toBe(true)
    expect(validSocial(s.social)).toBe(true)
  })

  it('supports a separate account on each app and locks signups until a public deployment', () => {
    const s = foundCompany({ ...legacyFounder, name: 'Cloud Bloom' })
    expect(totalFollowers(s.social)).toBe(0)
    expect(unreadCount(s.social)).toBe(0)
    for (const app of networks) {
      profile(s, app, { ...company, handle: 'cloud_' + app })
      publish(s, app, 'Hello, ' + app + '!', 'fox')
    }
    expect(unreadCount(s.social)).toBe(12)
    const next = tick(s, 9)
    expect(totalFollowers(next.social)).toBe(0)
    expect(next.users).toEqual({ free: 0, pro: 0, ultra: 0 })
    expect(validSocial(next.social)).toBe(true)
    for (const app of networks) {
      const c = next.social.channels[app]
      expect(c.account?.handle).toBe('cloud_' + app)
      expect(c.posts.find((p) => p.author === official)?.likes).toBeGreaterThan(0)
      expect(c.posts.some((p) => p.mentions)).toBe(false)
    }
  })

  it('reacts to the live model on launch, acquires customers and respects subscription availability', () => {
    const s = createGame()
    s.models[0].name = 'Cobalt 7B'
    s.tiers.ultra = false
    for (const app of networks) {
      profile(s, app, company)
      publish(s, app, 'Launch day!', 'city')
    }
    const withPosts = tick(s)
    const withoutPosts = tick({ ...s, social: createSocial() })
    expect(totalFollowers(withPosts.social)).toBeGreaterThan(0)
    expect(withPosts.users.free).toBeGreaterThan(withoutPosts.users.free)
    expect(withPosts.users.ultra).toEqual(withoutPosts.users.ultra)
    for (const app of networks) {
      const post = withPosts.social.channels[app].posts.find((p) => p.mentions)
      expect(post?.text).toContain('Cobalt 7B')
      if (app === 'Loop' || app === 'Frame' || app === 'Streamly') expect(post?.subject).toBeTruthy()
    }
    const before = JSON.stringify(withPosts)
    dailySocial(withPosts)
    expect(JSON.stringify(withPosts)).toBe(before)
  })

  it('requires an account, disallows spam and keeps interaction state across serialization', () => {
    const s = createGame()
    const c = s.social.channels.Pulse
    const p = c.posts[0]
    publish(s, 'Pulse', 'No account', null)
    profile(s, 'Pulse', { ...company, handle: 'invalid name' })
    expect(c.account).toBeNull()
    profile(s, 'Pulse', company)
    readAlerts(s, 'Pulse')
    readChat(s, 'Pulse', 0)
    expect(unreadCount(s.social)).toBe(0)
    publish(s, 'Pulse', 'Model launch', null)
    publish(s, 'Pulse', 'Duplicate', null)
    expect(c.posts.filter((post) => post.author === official)).toHaveLength(1)
    interact(s, 'Pulse', p.id, 'liked')
    interact(s, 'Pulse', p.id, 'reposted')
    follow(s, 'Pulse', p.author)
    comment(s, 'Pulse', p.id, 'Thank you!')
    message(s, 'Pulse', p.author, 'Hello!')
    expect(s.social.reputation).toBe(51)
    expect(p.liked && p.reposted).toBe(true)
    expect(c.following).toContain(p.author)
    expect(p.comments.at(-1)?.text).toBe('Thank you!')
    expect(c.messages[0].sent).toBe(false)
    const restored = JSON.parse(JSON.stringify(s))
    expect(validSocial(restored.social)).toBe(true)
    expect(tick(restored, 5)).toEqual(tick(s, 5))
    restored.social.channels.Pulse.posts[0].author = 720
    expect(validSocial(restored.social)).toBe(false)
  })

  it('limits offline memory and safely handles degraded service', () => {
    const s = createGame()
    s.allocation = 100
    profile(s, 'Frame', company)
    const c = s.social.channels.Frame
    c.followers = 5000
    const start = s.users.free
    for (let i = 0; i < 100; i++) {
      s.day++
      publish(s, 'Frame', 'A new architecture', 'mountains')
      message(s, 'Frame', 1, 'hello')
      dailySocial(s)
    }
    expect(c.followers).toBeLessThan(5000)
    expect(s.users.free).toEqual(start)
    expect(c.posts.length).toBeLessThanOrEqual(20)
    expect(c.alerts.length).toBeLessThanOrEqual(10)
    expect(c.messages.length).toBeLessThanOrEqual(30)
    expect(validSocial(s.social)).toBe(true)
  })
})
