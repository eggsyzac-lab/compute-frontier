import { describe, expect, it } from 'vitest'
import { createGame, stats, tick } from '../sim'
import { upgradeSave } from '../campaign'
import { exportSave, parseSave } from '../saves'
import { raceFeed } from '../race/state'
import {
  account,
  ballotPrice,
  dailyNetwork,
  feed,
  quoteLab,
  reactToLab,
  readBulletin,
  seenBulletins,
  startBallot,
  validNetwork,
  watchLab,
} from '.'
import { review, serviceFeed } from './wire'

function scenario() {
  const s = upgradeSave(createGame())
  s.cash = 2e12
  s.models[0].name = 'GPT-6'
  s.users = { free: 900000000, pro: 90000000, ultra: 10000000 }
  return s
}
const restored = (s: ReturnType<typeof scenario>) =>
  parseSave(exportSave({ state: s, speed: 0, audio: false }))?.state
describe('Lab wire', () => {
  it('reads the simulated launch log without writing to a v4.5 company, then round-trips both identities', () => {
    const s = scenario()
    const old = structuredClone(s)
    const p = raceFeed(s)[0]
    expect(review(s, p)).toEqual(review(s, p))
    expect(serviceFeed(raceFeed(s), 'Pulse')).toContainEqual(p)
    expect(s).toEqual(old)
    watchLab(s, p.name)
    readBulletin(s, p.id)
    reactToLab(s, p.id, 'heart')
    expect(quoteLab(s, p, 'ceo', 'Onstage this fall.')).toBeTruthy()
    account(s, 'Pulse', 'company', 'ourlab', '')
    account(s, 'Pulse', 'ceo', 'chief', '')
    reactToLab(s, p.id, 'reply', 'ceo', 'See you at the keynote.')
    expect(quoteLab(s, p, 'company', 'Test us too.')).toBeUndefined()
    expect(quoteLab(s, p, 'company', 'Second post.')).toBeTruthy()
    expect(quoteLab(s, p, 'ceo', 'Count us in!')).toBeUndefined()
    const answers = feed(s, 'Pulse').filter((x) => x.tag === 'Quote')
    expect(answers).toHaveLength(2)
    expect(answers[0].text).toContain(p.name)
    const t = restored(s)!
    expect(t).toEqual(s)
    expect(feed(tick(t), 'Pulse').filter((x) => x.tag === 'Quote' && x.views > 0)).toHaveLength(2)
    expect(t.network?.wire?.reactions[0]).toMatchObject({
      heart: true,
      boost: true,
      comments: [{ who: 'ceo' }],
    })
    expect(t.network?.wire?.following).toContain(p.name)
    seenBulletins(t, p.id)
    watchLab(t, p.name)
    expect(t.network?.wire?.opened).toEqual([])
    expect(t.network?.wire?.following).toEqual([])
  })
  it('limits reactions, reads and replies and rejects corrupt wire data', () => {
    const s = scenario()
    account(s, 'Pulse', 'company', 'ourlab', '')
    for (let j = 1; j <= 300; j++) {
      reactToLab(s, j, 'boost')
      readBulletin(s, j)
      for (let i = 0; i < 9; i++) reactToLab(s, j, 'reply', 'company', 'Testing ' + i)
    }
    const w = s.network!.wire!
    expect(w.reactions).toHaveLength(48)
    expect(w.reactions.every((r) => r.comments.length === 6)).toBe(true)
    expect(w.opened).toHaveLength(72)
    expect(restored(s)).toEqual(s)
    w.reactions[0].comments[1].text = 'q'.repeat(161)
    expect(validNetwork(s)).toBe(false)
    expect(restored(s)).toBeUndefined()
  })
  it('charges a poll once and settles exactly once after three days of service, even with reloads', () => {
    let s = scenario()
    const lab = s.rivals[0].name
    expect(startBallot(s, lab)).toBeTruthy()
    account(s, 'Pulse', 'company', 'ourlab', '')
    const before = s.cash
    expect(startBallot(s, lab)).toBeUndefined()
    expect(startBallot(s, lab)).toBeTruthy()
    expect(s.cash).toEqual(before - ballotPrice)
    const target = s.rivals[0].model
    for (let i = 0; i < 3; i++) {
      expect(s.network?.wire?.poll?.votes).toBeUndefined()
      s = restored(tick(s))!
    }
    const result = s.network!.wire!.poll!
    expect(result.rival).toBe(target)
    expect(result.votes).toBeGreaterThan(0)
    expect(result.votes).toBeLessThanOrEqual(1000)
    const beforeRetry = structuredClone(s)
    dailyNetwork(s, stats(s))
    expect(s).toEqual(beforeRetry)
    expect(s.social.channels.Pulse.alerts.some((a) => a.text.includes('1,000 votes'))).toBe(true)
    s = tick(s, 10)
    expect(startBallot(s, lab)).toBeTruthy()
    s = tick(s)
    expect(startBallot(s, lab)).toBeUndefined()
    expect(restored(s)).toEqual(s)
  })
  it('rewards a good showing and accounts for downtime during voting', () => {
    const s = scenario()
    s.models[0].scores.elo = s.rivals[0].scores.elo + 100
    account(s, 'Pulse', 'company', 'ourlab', '')
    startBallot(s, s.rivals[0].name)
    const dark = structuredClone(s)
    for (let i = 1; i <= 3; i++) {
      s.day++
      dark.day++
      dailyNetwork(s, { ...stats(s), uptime: 100, tokens: 10000 })
      dailyNetwork(dark, { ...stats(dark), uptime: 0, tokens: 0 })
    }
    expect(s.social.reputation - dark.social.reputation).toBe(4)
    expect(s.users.free).toBeGreaterThan(dark.users.free)
    expect(s.network?.history[0].leads).toBeGreaterThan(0)
  })
})
