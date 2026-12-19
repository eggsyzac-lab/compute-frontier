import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { exportSave, parseSave } from '../saves'
import { openSite, install } from '../fleet'
import { act, stats, reason, tick, trainCost, trainDays, memoryNeed, type GameState, type Size, type ModelConfig } from '../sim'
import { openInstitute, staffInstitute, startTrial, trials, facultyCost, validInstitute, trialRequirements, campusUpkeep } from '.'
import { standard, design } from './model'

const fixture = readFileSync(new URL('../fixtures/v2.0.0-company.json',import.meta.url),'utf8')
const load = () => parseSave(fixture)!.state
const restore=(state:GameState)=>parseSave(exportSave({state,speed:0,audio:false}))?.state
function next(size:Size):ModelConfig {
  return {
    size,name:'Spire '+size,architecture:'MoE',rlhf:true,lr:1,
    mix:{web:35,books:15,code:35,synthetic:15},profile:{...standard,context:128,agents:4},
  }
}
function veteran() {
  const s=load()
  s.cash=1e12
  s.users={free:900e6,pro:90e6,ultra:10e6}
  s.frontier={auto:false,remaining:0,stage:4}
  s.allocation=80
  expect(openSite(s,'ng',4,'Island')).toBeUndefined()
  expect(install(s,1,'feynman',19999)).toBeUndefined()
  s.models.push({...s.models[0],...next('100T'),id:s.nextId++,release:undefined,specialty:'Language'})
  for(let n=0;n<4;n++)expect(openInstitute(s)).toBeUndefined()
  for(let n=0;n<27;n++)expect(staffInstitute(s,'research',10)).toBeUndefined()
  for(let n=0;n<10;n++)expect(staffInstitute(s,'safety',10)).toBeUndefined()
  return s
}
describe('AI university and model profiles',()=>{
  it('leaves archived saves unchanged and calculates campus costs and limits',()=>{
    const s=load()
    expect(restore(s)).toEqual(s)
    expect(s.institute).toBeUndefined()
    s.cash=1e9
    const base=stats(s)
    expect(openInstitute(s)).toBeUndefined()
    expect(staffInstitute(s,'research',0)).toBeTruthy()
    expect(staffInstitute(s,'research',-10)).toBeTruthy()
    for(let n=0;n<10;n++)expect(staffInstitute(s,'research',10)).toBeUndefined()
    expect(stats(s).payroll).toBe(base.payroll+facultyCost(s.institute!))
    expect(stats(s).expansionExpenses).toBe(base.expansionExpenses+campusUpkeep)
    expect(stats(s).skill.research).toBe(base.skill.research+800)
    expect(staffInstitute(s,'cuda',10)).toBeTruthy()
    expect(staffInstitute(s,'research',-10)).toBeUndefined()
    expect(staffInstitute(s,'cuda',10)).toBeUndefined()
    expect(stats(s).skill.cuda).toBe(base.skill.cuda+20)
    s.institute!.staff.safety=10
    expect(validInstitute(s)).toBe(false)
    expect(restore(s)).toBeUndefined()
  })
  it('advances a billion-user company through all three experiments, reloading at each trial',()=>{
    let s=veteran()
    expect(stats(s).users).toBe(1e9)
    expect(restore(s)).toEqual(s)
    for(const [j,t] of trials.entries()){
      const action={type:'train',config:next(t.size)} as const
      expect(reason(s,action)).toMatch(/university/)
      if(j){
        const m=s.models.at(-1)!
        const profile=m.profile
        m.profile={...standard}
        expect(startTrial(s,stats(s))).toMatch(j===1?/128K/:/agents/)
        m.profile=profile
      }
      expect(trialRequirements(s,stats(s)).filter(n=>!n.pass)).toEqual([])
      const pre=stats(s).trainingCompute
      expect(startTrial(s,stats(s))).toBeUndefined()
      expect(stats(s).trainingCompute).toBeCloseTo(pre*0.9,0)
      expect(startTrial(s,stats(s))).toMatch(/already/)
      const saved=restore(s)!
      expect(saved.institute?.remaining).toBe(t.days)
      const stalled=structuredClone(saved)
      stalled.institute!.staff.research=0
      expect(tick(stalled).institute?.remaining).toBe(t.days)
      s=tick(saved,t.days)
      expect(s.institute?.stage).toBe(j+1)
      expect(reason(s,action)).toBeNull()
      const days=trainDays(s,action.config)
      expect(days).toBeLessThan(200)
      s=tick(act(s,action),days+1)
      expect(s.training).toBeNull()
      const trained=s.models.at(-1)!
      expect(trained.size).toBe(t.size)
      expect(trained.profile).toEqual(action.config.profile)
      expect(Number.isFinite(trained.scores.elo)).toBe(true)
      expect(restore(s)).toEqual(s)
    }
  },15000)
  it('requires larger, same-specialty teachers and charges for added context, memory and agents',()=>{
    const s=veteran()
    const plain={...next('50T'),profile:undefined}
    const config=next('50T')
    const teacher=s.models.at(-1)!.id
    config.profile={...config.profile!,memory:'Archive',voice:'Concise',teacher}
    expect(trainCost(config,s)).toBeGreaterThan(trainCost(plain,s))
    expect(memoryNeed(s,config)).toBeGreaterThan(memoryNeed(s,plain))
    expect(design(config).duration).toBeCloseTo(design({...config,profile:{...config.profile,teacher:undefined}}).duration*.6)
    expect(reason(s,{type:'train',config:{...config,specialty:'Science'}})).toMatch(/teacher/)
    expect(reason(s,{type:'train',config:{...config,size:'100T'}})).toMatch(/teacher/)
    const d=act(s,{type:'train',config})
    expect(restore(d)).toEqual(d)
    d.training!.profile!.context=-1 as 8
    expect(restore(d)).toBeUndefined()
  })
})
