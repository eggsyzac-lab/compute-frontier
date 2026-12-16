import {readFileSync} from 'node:fs'
import {describe,it,expect} from 'vitest'
import {parseSave,exportSave} from '../saves'
import {createGame,tick,stats,reason} from '../sim'
import {legacyFounder} from '../expansion'
import {defaultMode,scenarios,startCompany,upgradeSave} from '.'
import {newFleet} from '../fleet'
import {interrupt} from '../sim/clock'

describe('Advanced careers',()=>{
 it('does not replay the Classic campus autopilot or spend the inherited construction allowance',()=>{
  const s=createGame()
  s.users={free:17_000_000,pro:980000,ultra:20000}
  s.fleet={...newFleet(),capex:5e7}
  s.cash=1e9
  const raw=exportSave({state:s,audio:false,speed:5}).replace('"version":5','"version":4')
  const migrated=upgradeSave(parseSave(raw)!.state)
  expect(migrated.hardware).toEqual(s.hardware)
  expect(migrated.cash).toEqual(s.cash)
  expect(migrated.users).toEqual(s.users)
  expect(migrated.works?.manager.mode).toBe('review')
  expect(migrated.rivals).toHaveLength(12)
  expect(upgradeSave(migrated)).toBe(migrated)
  const after=tick(migrated,30)
  expect(after.fleet?.sites).toHaveLength(0)
  expect(after.works?.manager.spent).toBe(0)
  expect(stats(after).users).toBeGreaterThanOrEqual(18e6)
  expect(parseSave(exportSave({state:after,audio:false,speed:0}))).toBeTruthy()
 })
 it('preserves an existing v2 model library and rejects broken Advanced data',()=>{
   const a=parseSave(readFileSync(new URL('../fixtures/v2.0.0-company.json',import.meta.url),'utf8'))!
   const initial=structuredClone(a.state.models)
   upgradeSave(a.state)
   expect(a.state.models).toEqual(initial)
   expect(parseSave(exportSave(a))?.state.models).toEqual(initial)
   a.state.campaign!.scenario=99
   expect(parseSave(exportSave(a))).toBeNull()
 })
 it('starts with no assets, no paying users and a manager with bounded authority',()=>{
   const s=startCompany(legacyFounder)
   expect(s.models).toEqual([])
   expect(s.hardware).toEqual([])
   expect(stats(s).users).toBe(0)
   expect(s.works?.manager).toMatchObject({mode:'auto',reserve:40000,budget:8000})
   expect(parseSave(exportSave({state:s,audio:false,speed:0}))).toBeTruthy()
 })
 it('keeps a limited sandbox balance and supports an unlimited sandbox',()=>{
   for(const funds of [0,450000]){
     const s=startCompany(legacyFounder,{...defaultMode,mode:'sandbox',funds,cycle:2,competition:0,unlock:true})
     expect(s.economy?.cycle).toBe(2)
     expect(s.economy?.competition).toBe(0)
     expect(s.research).toHaveLength(3)
     const after=tick(s)
     if(funds) expect(after.cash).toBeLessThan(500000)
     else expect(after.cash).toBeGreaterThanOrEqual(1e12)
     expect(parseSave(exportSave({state:after,audio:true,speed:0}))).toBeTruthy()
   }
 })
 it.each(scenarios.map((q,i)=>[q.name,i] as const))('plays %s through a finite decision and loads after the deadline',(_,scenario)=>{
   const s=startCompany(legacyFounder,{...defaultMode,mode:'challenge',scenario})
   expect(reason(s,{type:'rescue'})).toBeTruthy()
   const after=tick(s,scenarios[scenario].days)
   expect(after.campaign!.result).not.toEqual('active')
   expect(interrupt(s,after)).toBeTruthy()
   expect(parseSave(exportSave({state:after,audio:false,speed:0}))).toBeTruthy()
 })
})
