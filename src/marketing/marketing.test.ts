import { describe, expect, it } from 'vitest'
import { act, createGame, stats, tick } from '../sim'
import { exportSave, parseSave } from '../saves'
import { networks, official, profile, totalFollowers } from '../social'
import { campaigns, campaignError, dailyMarketing, manage, remaining, validMarketing } from './index'

function prepared() {
  const s = createGame()
  manage(s, { type: 'hire', role: 'social' })
  manage(s, { type: 'connect' })
  return s
}
function launch(day: number, access: 'commercial' | 'private' = 'commercial') {
  const s = prepared()
  return act(s, {
    type: 'launch',
    plan: { day, id: s.liveId, access, price: 20, budget: 0, pitch: 'Bring a question.' },
  })
}

describe('Marketing department', () => {
  it('preserves existing handles, works with non-Latin company names and never spends by default', () => {
    const s = createGame()
    s.founder.name = '星星'
    const base = stats(s).payroll
    profile(s, 'Loop', { handle: 'custom', logo: 2, bio: 'Video' })
    manage(s, { type: 'hire', role: 'social' })
    manage(s, { type: 'hire', role: 'social' })
    manage(s, { type: 'connect' })
    expect(s.social.channels.Loop.account?.handle).toBe('custom')
    expect(networks.every((app) => s.social.channels[app].account)).toBe(true)
    expect(s.marketing?.staff).toHaveLength(1)
    expect(stats(s).payroll).toBe(base + 480)
    const next = tick(s, 9)
    expect(next.marketing?.totals.spend).toBe(0)
    expect(next.marketing?.totals.posts).toBe(0)
    manage(next, { type: 'promote', role: 'social' })
    expect(next.marketing?.staff[0].level).toBe(2)
    expect(next.marketing?.staff[0].salary).toBeGreaterThan(480)
    manage(next, { type: 'dismiss', role: 'social' })
    expect(next.marketing?.staff).toHaveLength(0)
  })

  it('approves real posts without publishing rejected work or duplicating it', () => {
    const s = prepared()
    manage(s, { type: 'mode', mode: 'review' })
    manage(s, { type: 'prepare' })
    const [a, b] = s.marketing!.drafts
    expect(a.network).toBe('Pulse')
    expect(s.social.channels.Pulse.lastPost).toBe(0)
    manage(s, { type: 'approve', id: a.id })
    manage(s, { type: 'approve', id: a.id })
    manage(s, { type: 'reject', id: b.id })
    manage(s, { type: 'prepare' })
    expect(s.social.channels.Pulse.posts[0]).toMatchObject({ author: official, text: a.text })
    expect(s.social.channels.Frame.lastPost).toBe(0)
    expect(s.marketing?.drafts).toHaveLength(0)
    expect(s.marketing?.totals.posts).toBe(1)
  })

  it('rotates media posts and replies on active profiles while respecting manual overrides', () => {
    const s = prepared()
    manage(s, { type: 'mode', mode: 'auto' })
    manage(s, { type: 'enable', app: 'Frame' })
    const next = tick(s, 6)
    expect(next.social.channels.Frame.lastPost).toBe(0)
    for (const network of networks.filter((n) => n !== 'Frame'))
      expect(next.social.channels[network].lastPost).toBeGreaterThan(1)
    expect(next.social.channels.Loop.posts.find((p) => p.author === official)?.subject).toBeTruthy()
    expect(next.marketing!.totals.replies).toBeGreaterThan(0)
    expect(
      networks.some((app) =>
        next.social.channels[app].posts.some((p) => p.comments.some((c) => c.author === official)),
      ),
    ).toBe(true)
    dailyMarketing(next)
    expect(next.marketing?.totals.posts).toBe(12)
    expect(totalFollowers(next.social)).toBeGreaterThan(0)
  })

  it('only charges approved ads and checks the current limit before every publication', () => {
    const s = launch(1)
    const cash = s.cash
    manage(s, { type: 'mode', mode: 'review' })
    manage(s, { type: 'budget', value: 100 })
    manage(s, { type: 'paid', allowed: true })
    manage(s, { type: 'prepare' })
    const proposal = s.marketing!.drafts.find((d) => d.campaign)!
    expect(proposal.campaign).toBe('ads')
    expect(s.cash).toBe(cash)
    manage(s, { type: 'budget', value: 50 })
    manage(s, { type: 'approve', id: proposal.id })
    expect(s.cash).toBe(cash)
    manage(s, { type: 'budget', value: 100 })
    manage(s, { type: 'approve', id: proposal.id })
    expect(s.cash).toBe(cash - campaigns.ads.price)
    expect(remaining(s, s.marketing!)).toBe(0)
    expect(s.marketing!.totals.signups).toBeGreaterThan(0)
    manage(s, { type: 'mode', mode: 'auto' })
    expect(s.marketing!.paid).toBe(false)
    expect(s.marketing!.drafts).toHaveLength(0)
  })

  it('respects both the per-cycle cap and cash on hand, even through reloads and fast-forward', () => {
    const s = prepared()
    manage(s, { type: 'mode', mode: 'auto' })
    manage(s, { type: 'goal', goal: 'sales' })
    manage(s, { type: 'budget', value: 250 })
    manage(s, { type: 'paid', allowed: true })
    const month = tick(s, 29)
    expect(month.marketing?.totals.spend).toBe(200)
    const loaded = parseSave(exportSave({ state: month, audio: false, speed: 5 }))!
    const next = tick(loaded.state, 30)
    expect(next.marketing?.totals.spend).toBe(400)
    expect(next.marketing!.trend).toHaveLength(14)
    next.day++
    next.cash = 0
    expect(campaignError(next, next.marketing!, 'ads', 'Pulse')).toMatch(/cash/)
    expect(validMarketing({ ...next.marketing, limit: -200 })).toBe(false)
    expect(validMarketing({ ...next.marketing, enabled: ['Frame', 'Frame'] })).toBe(false)
  })

  it('protects private models and converts public waitlists once on launch', () => {
    const privateGame = launch(3, 'private')
    expect(campaignError(privateGame, privateGame.marketing!, 'teaser', 'Pulse')).toMatch(/public/)
    let s = launch(3)
    manage(s, { type: 'budget', value: 150 })
    manage(s, { type: 'campaign', key: 'countdown', app: 'Frame' })
    expect(s.marketing?.waitlist?.count).toBeGreaterThan(0)
    expect(s.marketing?.totals.signups).toBe(0)
    s = tick(s, 2)
    expect(s.marketing?.waitlist).toBeNull()
    expect(s.marketing!.totals.signups).toBeGreaterThan(0)
    expect(tick(s).marketing!.totals.signups).toBe(s.marketing!.totals.signups)
  })

  it('previews scheduled public models on the organic plan and drops drafts if the release is canceled', () => {
    const s = prepared()
    const model = { ...s.models[0], id: s.nextId++, name: 'Umbra' }
    s.models.push(model)
    s.launch = {
      day: 8,
      id: model.id,
      price: 20,
      pitch: 'Test drive our new features.',
      access: 'commercial',
      budget: 0,
    }
    manage(s, { type: 'mode', mode: 'review' })
    manage(s, { type: 'prepare' })
    const proposal = s.marketing!.drafts[0]
    expect(proposal.text).toContain('Umbra')
    expect(proposal.campaign).toBeUndefined()
    delete s.launch
    manage(s, { type: 'approve', id: proposal.id })
    expect(s.social.channels.Pulse.lastPost).toBe(0)
    expect(tick(s).marketing!.drafts.every((d) => !d.text.includes('Umbra'))).toBe(true)
    s.launch = { day: 8, id: model.id, price: 20, pitch: 'Private project', access: 'private', budget: 0 }
    manage(s, { type: 'mode', mode: 'auto' })
    const current = tick(s)
    expect(
      networks.every((app) => current.social.channels[app].posts.every((p) => !p.text.includes('Umbra'))),
    ).toBe(true)
  })
})
