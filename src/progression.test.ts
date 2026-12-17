import { describe, expect, it } from 'vitest'
import { defaultMode, scenarios, startCompany, upgradeSave } from './campaign'
import { legacyFounder } from './expansion'
import { locked, milestones, modes, peak, rememberPeak, unlocked } from './progression'
import { exportSave, parseSave } from './saves'
import { act, createGame, tick, trainDays, type GameState, type ModelConfig } from './sim'
import { startStudy } from './sim/frontier'
import { openSite, upgradeSite } from './fleet'
import { decide } from './business'
import { order } from './economy/finance'
import { launch } from './discovery'
import { projects } from './discovery/catalog'
import { manage } from './marketing'
import { siliconAction } from './silicon'
import { configure } from './products'
import { build, quote } from './devices'
import { defaultOffer, submit } from './enterprise'
import { buyers } from './enterprise/catalog'

const founder = { ...legacyFounder, name: 'Harbor AI', ceo: 'Mira', legacy: false }
const roundTrip = (state: GameState) => parseSave(exportSave({ state, speed: 0, audio: false }))?.state

function launchCareer() {
  const config: ModelConfig = {
    name: 'Harbor One', size: '7B', architecture: 'Dense', lr: 1, rlhf: true,
    mix: { web: 35, code: 35, books: 20, synthetic: 10 },
  }
  const first = act(startCompany(founder), {type: 'build', kind: 'rig'})
  const trained = tick(act(first, {type: 'train', config}), trainDays(first, config) + 1)
  return act(trained, {type: 'launch', plan: {
    id: trained.models[0].id, day: trained.day, budget: 5000, access: 'open', price: 20, pitch: 'Meet Harbor',
  }})
}

describe('Career audience milestones', () => {
  it('opens a fresh lab with no progress and keeps audience rules independent of coaching', () => {
    expect(startCompany(founder).journey).toEqual({career:true, mode:'Guided', peak:0})
    for (const guidance of modes) {
      const s = startCompany(founder, {...defaultMode, guidance})
      expect(s.day).toBe(1)
      expect(s.models).toHaveLength(0)
      expect(s.hardware).toHaveLength(0)
      expect(peak(s)).toBe(0)
      expect(milestones.every(([k])=>!unlocked(s,k))).toBe(true)
      for(const k of ['works','lab','models','social','commissions']) expect(locked(s,k)).toBeUndefined()
      expect(roundTrip(s)?.journey).toEqual({career:true, mode:guidance, peak:0})
    }
  })

  it.each(milestones)('unlocks %s exactly at %i core accounts and retains the peak', (key, count) => {
    const s = startCompany(founder)
    s.social.channels.Pulse.followers = 2e9
    s.users = {free: count-3, pro:1, ultra:1}
    expect(unlocked(s,key)).toBe(false)
    expect(locked(s,key)).toContain(count.toLocaleString('en-US'))
    s.users.ultra++
    expect(locked(s,key)).toBeUndefined()
    rememberPeak(s)
    s.users = {free:0, pro:0, ultra:0}
    rememberPeak(s)
    expect(peak(s)).toBe(count)
    expect(unlocked(s,key)).toBe(true)
    const reloaded = roundTrip(s)!
    expect(reloaded.journey?.peak).toBe(count)
    expect(unlocked(reloaded,key)).toBe(true)
  })

  it('records a public launch immediately, even if the free tier closes before midnight', () => {
    const first = launchCareer()
    const launchUsers = first.users.free + first.users.pro + first.users.ultra
    expect(launchUsers).toBeGreaterThanOrEqual(1000)
    expect(first.journey?.peak).toBe(launchUsers)
    expect(first.news.filter(n=>n.title.includes('Marketing team unlocked'))).toHaveLength(1)
    const closed = act(first,{type:'tier',tier:'free',enabled:false})
    expect(closed.users.free).toBe(0)
    expect(peak(closed)).toBe(launchUsers)
    expect(roundTrip(closed)?.journey?.peak).toBe(launchUsers)
    const next=tick(closed)
    expect(next.journey?.peak).toBeGreaterThanOrEqual(launchUsers)
    expect(next.news.filter(n=>n.title.includes('Marketing team unlocked'))).toHaveLength(1)
  })

  it('keeps the opening audience when an underpowered service loses users by day end', () => {
    const s=launchCareer()
    s.users={free:1e6,pro:0,ultra:0}
    const next=tick(s)
    expect(next.users.free+next.users.pro+next.users.ultra).toBeLessThan(1e6)
    expect(next.journey?.peak).toBe(1e6)
    expect(unlocked(next,'devices')).toBe(true)
    expect(unlocked(next,'international')).toBe(true)
    expect(next.news.filter(n=>n.title.includes('1,000,000 core users'))).toHaveLength(2)
  })

  it('checks gated commands in the simulation before spending, including alternate expansion paths', () => {
    const s = launchCareer()
    s.cash = 1e12
    s.journey!.peak = 0
    s.users = {free:999, pro:0, ultra:0}
    const advanced = projects.find(p=>p.position===5)!
    const phone = {kind:'phone' as const,name:'Pier',price:549,model:s.liveId,local:false}
    const robot = {kind:'robotics' as const,name:'Dock',price:179,team:1,color:0,model:s.liveId}
    const offer = defaultOffer(buyers.get('tecno')!, s.liveId)
    const original=structuredClone(s)
    manage(s,{type:'connect'})
    expect(submit(s,offer)).toBe(locked(s,'enterprise'))
    expect(launch(s,advanced.id,1)).toBe(locked(s,'advanced'))
    expect(decide(s,{type:'site',kind:'office',country:'ca',exit:false})).toBe(locked(s,'international'))
    expect(order(s,{kind:'open',id:'ca'})).toBe(locked(s,'international'))
    expect(openSite(s,'ca',0)).toBe(locked(s,'international'))
    expect(build(s,phone,1,quote(s,phone,1).cost)).toMatch(/million core users/)
    expect(siliconAction(s,{type:'hire'})).toBe(locked(s,'silicon'))
    expect(configure(s,robot)).toBe(locked(s,'robotics'))
    expect(openSite(s,'us',4)).toBe(locked(s,'mega'))
    expect(s).toEqual(original)
    expect(openSite(s,'us',3)).toBeUndefined()
    const site = s.fleet!.sites[0]
    const before=s.cash
    expect(upgradeSite(s,site.id)).toBe(locked(s,'mega'))
    expect(site.tier).toBe(3)
    for(const stage of [2,3]){
      s.frontier={stage,auto:false,remaining:0}
      expect(startStudy(s)).toBe(locked(s,'trials'))
    }
    expect(s.cash).toBe(before)
    s.users.free = 1000
    manage(s,{type:'connect'})
    expect(s.social.channels.Pulse.account).toBeTruthy()
    s.users.free = 1e6
    expect(openSite(s,'ca',0)).toBeUndefined()
    expect(build(s,phone,1,quote(s,phone,1).cost)).toBeUndefined()
    s.users.free = 1e7
    expect(siliconAction(s,{type:'hire'})).toBeUndefined()
    s.users.free = 2e7
    expect(configure(s,robot)).toBeUndefined()
    s.users.free = 1e8
    expect(upgradeSite(s,site.id)).toBeUndefined()
    expect(site.tier).toBe(4)
  })

  it('preserves Classic imports, old Careers, Sandbox, Endless and all original Challenges', () => {
    const career=startCompany(founder)
    delete career.journey
    const games=[career,upgradeSave(createGame()),
      startCompany(founder,{...defaultMode,mode:'endless'}),
      startCompany(founder,{...defaultMode,mode:'sandbox',unlock:true}),
      ...scenarios.map((_,scenario)=>startCompany(founder,{...defaultMode,mode:'challenge',scenario}))]
    for (const game of games) {
      const s=roundTrip(game)!
      for (const [key] of milestones) expect(unlocked(s,key)).toBe(key!=='leader')
      expect(s.journey?.career).toBeFalsy()
      expect(s.campaign?.mode).toBe(game.campaign?.mode)
    }
  })

  it('rejects corrupt progression data during import', () => {
    const s=startCompany(founder)
    for(const peak of [-1,0.5,Number.MAX_SAFE_INTEGER+1]){
      s.journey!.peak=peak
      expect(roundTrip(s)).toBeUndefined()
    }
    s.journey!.peak=0
    s.campaign!.mode='endless'
    expect(roundTrip(s)).toBeUndefined()
  })
})
