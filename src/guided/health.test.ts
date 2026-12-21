import {describe, expect, it} from 'vitest'
import {defaultMode, startCompany} from '../campaign'
import {legacyFounder} from '../expansion'
import {createGame} from '../sim/world'
import {stats} from '../sim/metrics'
import {build, starterAt, W} from '../works'
import {health} from './health'
import {nextGoal} from './year'
import type {GameState} from '../sim/types'
import {answer,matchQuestion,topics,type Topic} from '../aria/advice'
import {groups,plainHint} from '../aria/ARIA'

const beginner=()=>startCompany({...legacyFounder,legacy:false},{...defaultMode,assistance:'beginner'})
const check=(s:GameState)=>health(s,stats(s))
const get=(s:GameState,title:string)=>check(s).areas.find(a=>a.title===title)!

describe('Company checkup',()=>{
  it('excludes empty departments from the score and preserves company data',()=>{
    const s=beginner()
    const before=JSON.stringify(s)
    const report=check(s)
    expect(report.areas).toHaveLength(6)
    expect(report.areas.filter(a=>a.active).map(a=>a.title)).toEqual(['Finances'])
    expect(report.score).toBe(100)
    expect(JSON.stringify(s)).toBe(before)
  })
  it('follows the real order and connection state as the player repairs a rack',()=>{
    const s=beginner()
    const order={site:0,dir:0,room:starterAt,indices:[W+4]}
    expect(typeof build(s,{...order,kind:'rack',sku:'vista-1'})).toBe('object')
    expect(get(s,'Infrastructure')).toMatchObject({score:100,urgency:'info'})
    build(s,{...order,kind:'strip'})
    expect(check(s).areas[0]).toMatchObject({title:'Infrastructure',score:0,urgency:'critical',dest:'engineer'})
    expect(answer(s,stats(s),'today').action.dest).toBe('engineer')
    build(s,{...order,kind:'wire'})
    expect(get(s,'Infrastructure')).toMatchObject({score:100,urgency:'info'})
    s.effects.outage=s.day+3
    expect(get(s,'Infrastructure')).toMatchObject({score:0,urgency:'critical',dest:'engineer'})
    expect(answer(s,stats(s),'outage').advice).toContain('Keep your racks')
    expect(answer(s,stats(s),'outage').action.dest).toBe('engineer')
    const legacy={...s,guidance:undefined}
    expect(answer(legacy,stats(legacy),'today').action.dest).toBe('council')
    delete s.effects.outage
    expect(get(s,'Infrastructure').score).toBe(100)
  })
  it('distinguishes a Lab failure from a disconnected hall and a customer shortfall',()=>{
    const s=createGame()
    s.hardware[1].fault='offline'
    expect(get(s,'Infrastructure')).toMatchObject({urgency:'critical',dest:'lab'})
    s.users.free=1e9
    expect(get(s,'Customers')).toMatchObject({urgency:'critical',dest:'global'})
    s.hardware[1].fault=null
    s.users.free=1
    expect(get(s,'Customers')).toMatchObject({urgency:'info',score:100})
  })
  it('estimates runway before approving new spending, without charging the company',()=>{
    const s=beginner()
    const measure=(cash:number,net:number)=>health({...s,cash},{...stats(s),net}).areas.find(a=>a.title==='Finances')
    expect(measure(0,-100)).toMatchObject({score:0,urgency:'critical'})
    expect(measure(150,-100)).toMatchObject({score:50,urgency:'recommended'})
    expect(measure(300,-100)).toMatchObject({score:100,urgency:'info'})
    expect(measure(-1,100)).toMatchObject({score:0,urgency:'critical'})
  })
  it('weights morale by headcount and routes fatigue, retention and reputation separately',()=>{
    const s=beginner()
    s.staff.push({...s.candidates[0],morale:90})
    Object.assign(s.discovery!.teams[0],{count:3,morale:50})
    expect(get(s,'Team')).toMatchObject({score:60,urgency:'recommended',dest:'discovery'})
    s.poach={id:s.staff[0].id,rival:'Another lab',deadline:6}
    expect(get(s,'Team')).toMatchObject({urgency:'critical',dest:'team'})
    const old=createGame()
    old.social.reputation=12
    expect(get(old,'Marketing')).toMatchObject({score:12,urgency:'recommended',dest:'social'})
    old.allocation=0
    expect(get(old,'AI technology')).toMatchObject({score:0,urgency:'recommended',dest:'models'})
  })
  it('uses finite values and supplies an actionable destination across challenge and legacy setups',()=>{
    for(const s of [createGame(),beginner(),...Array.from({length:6},(_,scenario)=>startCompany(legacyFounder,{...defaultMode,mode:'challenge',scenario}))]){
      const before=JSON.stringify(s)
      const result=check(s)
      for(const item of result.areas){
        expect(item.score).toBeGreaterThanOrEqual(0)
        expect(item.score).toBeLessThanOrEqual(100)
        expect(item.dest).toBeTruthy()
        expect(item.action).toBeTruthy()
        expect(item.why).not.toMatch(/undefined|NaN|Infinity/)
      }
      expect(JSON.stringify(s)).toBe(before)
    }
  })
})
describe('ARIA guided routes',()=>{
  it('keeps every original and new topic accessible',()=>{
    const keys=[...groups.flatMap(g=>g.keys),'health','glossary'].sort()
    expect(keys).toEqual(Object.keys(topics).sort())
    const s=beginner()
    for(const key of keys)expect(answer(s,stats(s),key as Topic).action.dest).toBeTruthy()
  })
  it('uses First year and checks actual research skill before suggesting 5T',()=>{
    const s=beginner(),m=stats(s)
    expect(answer(s,m,'today').heading).toBe(nextGoal(s,m).heading)
    const points=answer(s,m,'points')
    expect(points.heading).toContain('425')
    expect(points.action.dest).toBe('team')
    expect(answer(s,{...m,skill:{...m.skill,research:425}},'points').action.dest).toBe('fleet')
    expect(plainHint('Compare 5T MoE and 7B')).toContain('trillion')
    expect(plainHint('Ready to launch')).toBe('')
  })
  it('recognizes short phrases offline and keeps approval with the owner',()=>{
    for(const [q,key] of [
      ['diagnose company','health'],['fix my servers','engineer'],['my rack is offline','engineer'],
      ['quick create','quick'],['how to get 5 trillion','points'],['first year','coach'],
      ['autopilot','executives'],['practice','practice'],['no bankruptcy','relaxed'],
      ['monthly reports','inbox'],['power circuit offline','outage'],['plain English','assistance'],
    ])expect(matchQuestion(q).key,q).toBe(key)
    const s=beginner()
    const before=JSON.stringify(s)
    for(const topic of Object.keys(topics) as Topic[])answer(s,stats(s),topic)
    expect(JSON.stringify(s)).toBe(before)
  })
})
