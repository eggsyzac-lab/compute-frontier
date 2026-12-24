import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {startCompany,upgradeSave,defaultMode} from './campaign'
import {legacyFounder} from './expansion'
import {applyBrand,draftFor,quoteBrand} from './brand'
import {commission,delegate} from './council'
import {createOperations} from './operations'
import {unlocked} from './progression'
import {createGame, tick} from './sim'
import {backupLabels,exportSave,parseSave,requiresUpgrade,resumeSpeed,checkpoint, deleteSlot, loadSave, readBackups, readSlots, saveDirectory, saveGame, secureSlot, slotIds, weeklyBackup} from './saves'
import {pinUpgradeSnapshot, putSnapshot} from './vault'

const platform=vi.hoisted(()=>({
  android:true,
  files:new Map<string,string>(),
  bridge:new Map<string,string>(),
  write:vi.fn(),
}))

vi.mock('@capacitor/core',()=>({
  Capacitor:{getPlatform:()=>platform.android?'android':'web'},
  registerPlugin:()=>({
    read:async({key,previous}:{key:string;previous:boolean})=>({value:platform.bridge.get(key+(previous?'.before':''))}),
    write:platform.write,
    keys:async()=>({keys:[...platform.bridge.keys()]}),
    erase:async({key}:{key:string})=>{
      for(const k of platform.bridge.keys())if(k===key||k.startsWith(key+'.'))platform.bridge.delete(k)
    }
  })
}))
vi.mock('@capacitor/preferences',()=>({
  Preferences:{
    get:async({key}:{key:string})=>({value:platform.files.get(key)??null}),
    set:async({key,value}:{key:string;value:string})=>{platform.files.set(key,value)},
    remove:async({key}:{key:string})=>{platform.files.delete(key)},
    keys:async()=>({keys:[...platform.files.keys()]}),
  }
}))

const root='compute-frontier.advanced.v5.'
const key=root+'0'
const backup=key+'.upgrade46'
function legacy(id=0) {
  const state=upgradeSave(createGame())
  delete state.guidance
  state.founder.name='Company '+id
  state.users={free:16_500_000,pro:1_380_000,ultra:120_000}
  return {state,speed:2 as const,audio:false,savedAt:500+id,version:5}
}
beforeEach(()=>{
  platform.android=true
  platform.files.clear()
  platform.bridge.clear()
  platform.write.mockReset().mockImplementation(async({key,value}:{key:string;value:string})=>{
    const before=platform.bridge.get(key)
    if (before) platform.bridge.set(key+'.before',before)
    platform.bridge.set(key,value)
  })
  vi.stubGlobal('localStorage',{
    getItem:(k:string)=>platform.files.get(k)??null,
    setItem:(k:string,v:string)=>platform.files.set(k,v),
    removeItem:(k:string)=>platform.files.delete(k)
  })
})
afterEach(()=>vi.unstubAllGlobals())

describe('Advanced 4.6 update protection',()=>{
  it('pins a separate unmodified pre-update snapshot for all four companies, retaining each original checkpoint',async()=>{
    for(const id of slotIds) {
      const payload=JSON.stringify(legacy(id))
      platform.bridge.set(root+id,payload)
      platform.bridge.set(root+id+'.start',payload)
    }
    const {games}=await saveDirectory()
    for(const id of slotIds) {
      const before=platform.bridge.get(root+id)
      await secureSlot(id,games[id])
      const copy=platform.bridge.get(root+id+'.upgrade46')
      expect(copy).toBe(before)
      expect(platform.bridge.get(root+id)).toBe(before)
      await secureSlot(id,games[id])
      const s=games[id]!
      const next={...s,state:tick(s.state,7)}
      expect(await saveGame(next,id)).toBe(true)
      expect(await weeklyBackup(next,id)).toBe(true)
      await secureSlot(id,(await readSlots())[id])
      expect(await checkpoint(next,id,'replaced')).toBe(true)
      expect(platform.bridge.get(root+id+'.upgrade46')).toBe(before)
      expect(platform.bridge.get(root+id+'.start')).toBe(before)
      const old=(await readBackups(id)).find(x=>x.point==='upgrade46')
      expect(old?.data.state).toEqual(s.state)
      expect((await loadSave(id))?.state).toEqual(next.state)
    }
    expect(platform.write.mock.calls.filter(([c])=>c.key.endsWith('.upgrade46'))).toHaveLength(4)
    await deleteSlot(2,(await readSlots())[2])
    expect(platform.bridge.has(root+'2.upgrade46')).toBe(false)
    expect(platform.bridge.has(root+'3.upgrade46')).toBe(true)
  })
  it.each([['4.4.0',100e9], ['4.4.0',2e12], ['4.5.0',2e12]] as const)('opens a %s empire with %i dollars paused without changing authority, milestones, models or prior pins',async(writer,cash)=>{
    const source={...legacy(),writer,speed:5 as const}
    const s=source.state
    s.cash=150e9
    s.users={free:940000000,pro:55000000,ultra:5000000}
    s.models[0].name='GPT-6'
    s.journey={mode:'Expert',career:false,peak:1_050_000_000}
    s.works!.manager.mode='manual'
    s.operations=createOperations()
    s.operations.plans.research.mode='review'
    const design={...draftFor(s),name:'Custom Systems',primary:'#de3812',online:true}
    expect(applyBrand(s,design,quoteBrand(s,design).cost)).toBeUndefined()
    expect(delegate(s,{power:true,tech:false,limit:800000,reserve:9000000})).toBeUndefined()
    expect(commission(s,0)).toBeUndefined()
    s.cash=cash
    const saved=JSON.stringify(source)
    const previous=[JSON.stringify(legacy(1)),JSON.stringify({...legacy(2),writer:'4.3.0'}),JSON.stringify({...legacy(3),writer:'4.4.0'})]
    platform.bridge.set(key,saved)
    platform.bridge.set(key+'.upgrade43',previous[0])
    platform.bridge.set(key+'.upgrade44',previous[1])
    platform.bridge.set(key+'.upgrade45',previous[2])

    const selected=(await readSlots())[0]!
    expect(requiresUpgrade(selected)).toBe(true)
    expect(resumeSpeed(selected)).toBe(0)
    await secureSlot(0,selected)
    const opened=(await loadSave())!
    expect(opened.speed).toBe(0)
    expect(opened.state.guidance).toBeUndefined()
    expect(JSON.stringify(opened.state)).toBe(JSON.stringify(s))
    expect(await saveGame({...opened,speed:2})).toBe(true)
    const resumed=(await readSlots())[0]!
    expect(resumed.writer).toBe('4.6.0')
    expect(resumeSpeed(resumed)).toBe(2)
    expect(JSON.stringify(resumed.state)).toBe(JSON.stringify(s))
    expect(platform.bridge.get(backup)).toBe(saved)
    const labels=(await readBackups(0)).map(b=>backupLabels[b.point])
    expect(labels.sort()).toEqual(['Before 4.3 · Protected','Before 4.4 · Protected','Before 4.5 · Protected','Before 4.6 · Protected'])
    for(const [i,name] of ['upgrade43','upgrade44','upgrade45'].entries()){
      await expect(putSnapshot(key+'.'+name,saved)).rejects.toThrow('Protected')
      expect(platform.bridge.get(key+'.'+name)).toBe(previous[i])
    }
    await deleteSlot(0,resumed)
    expect((await readBackups(0))).toEqual([])
  })
  it('round-trips guided companies and refuses corrupt guidance or executive orders without changing their slot',async()=>{
    const original=startCompany(legacyFounder,{...defaultMode,assistance:'beginner',relaxed:true})
    const save={state:original,speed:1 as const,audio:true}
    expect(original.guidance?.relaxed).toBe(true)
    expect(await saveGame(save)).toBe(true)
    const copy=exportSave(save)
    const pristine=JSON.parse(copy)
    expect(parseSave(copy)).toEqual(save)
    for(const invalid of [
      null,
      {...original.guidance,level:'bogus'},
      {...original.guidance,relaxed:'yes'},
      {...original.guidance,reports:[{}]},
      {...original.guidance,lessons:-1},
      {...original.guidance,cabinet:{...original.guidance!.cabinet,reserve:-1}},
    ]){
      const broken={...pristine,state:{...pristine.state,guidance:invalid}}
      expect(parseSave(JSON.stringify(broken))).toBeNull()
      expect(await saveGame(broken)).toBe(false)
    }
    expect(await loadSave()).toEqual(save)
    expect((await readBackups(0))).toEqual([])
  })
  it('blocks upgrades if the archive is unreadable instead of overwriting it or the company',async()=>{
    const saved=JSON.stringify({...legacy(),writer:'4.4.0'})
    platform.bridge.set(key,saved)
    platform.bridge.set(backup,'unreadable')
    await expect(secureSlot(0,(await readSlots())[0])).rejects.toThrow()
    expect(platform.bridge.get(backup)).toBe('unreadable')
    expect(platform.bridge.get(key)).toBe(saved)
    expect(platform.write).not.toHaveBeenCalled()
  })
  it('does not pin a fresh company and fails closed for a stale menu or a corrupt slot',async()=>{
    await secureSlot(0,null)
    await saveGame(legacy())
    const current=(await readSlots())[0]
    await secureSlot(0,current)
    expect(platform.bridge.has(backup)).toBe(false)
    await saveGame(legacy(1))
    await expect(secureSlot(0,current)).rejects.toThrow('Save changed')
    await expect(secureSlot(0,null)).rejects.toThrow('Save changed')
    platform.bridge.set(root+'3','truncated')
    await expect(secureSlot(3,null)).rejects.toThrow('Save changed')
  })
  it('recovers a valid older generation with the clock paused and keeps it through storage failures',async()=>{
    const old=legacy()
    platform.bridge.set(key,'truncated')
    platform.bridge.set(key+'.before',JSON.stringify(old))
    const selected=(await readSlots())[0]
    platform.write.mockRejectedValueOnce(new Error('No space'))
    await expect(secureSlot(0,selected)).rejects.toThrow('No space')
    expect(JSON.parse(platform.bridge.get(key+'.before')!)).toEqual(old)
    await secureSlot(0,selected)
    const archived=JSON.parse(platform.bridge.get(backup)!)
    expect(archived.state).toEqual(old.state)
    expect(archived.speed).toBe(0)
    platform.bridge.delete(key+'.before')
    const restored=await loadSave()
    expect(restored?.state).toEqual(old.state)
    expect(restored?.speed).toBe(0)
  })
  it('withholds permission to continue on a failed readback and rejects overwriting an existing upgrade copy',async()=>{
    const payload=JSON.stringify(legacy())
    platform.bridge.set(key,payload)
    const current=(await readSlots())[0]
    platform.write.mockResolvedValueOnce(undefined)
    await expect(secureSlot(0,current)).rejects.toThrow('verify')
    expect(platform.bridge.get(key)).toBe(payload)
    await secureSlot(0,current)
    await expect(pinUpgradeSnapshot(backup,'new')).rejects.toThrow()
    await expect(pinUpgradeSnapshot(key,'new')).rejects.toThrow()
    expect(platform.bridge.get(backup)).toBe(payload)
    expect(platform.bridge.get(key)).toBe(payload)
  })
  it('protects the browser fallback and erases the protected key only with its own slot',async()=>{
    platform.android=false
    const payload=JSON.stringify(legacy())
    platform.files.set(key,payload)
    const selected=(await readSlots())[0]
    await secureSlot(0,selected)
    expect(platform.files.get(backup)).toBe(payload)
    expect(await checkpoint(legacy(1),0,'upgrade46' as never)).toBe(false)
    expect(platform.files.get(backup)).toBe(payload)
    await saveGame(legacy(1))
    await deleteSlot(0,(await readSlots())[0])
    expect(platform.files.has(backup)).toBe(false)
  })
  it('prevents overlapping native writes and regular saves from replacing the protected copy',async()=>{
    const first=JSON.stringify(legacy(1))
    const second=JSON.stringify(legacy(2))
    const pinned=pinUpgradeSnapshot(backup,first)
    await expect(pinUpgradeSnapshot(backup,second)).rejects.toThrow('in progress')
    await pinned
    await expect(putSnapshot(backup,second)).rejects.toThrow('Protected')
    expect(platform.bridge.get(backup)).toBe(first)
    expect(platform.write).toHaveBeenCalledTimes(1)
  })
  it('keeps old Career companies exempt from new audience gates after saving and reloading',async()=>{
    const state=startCompany(legacyFounder)
    expect(unlocked(state,'robotics')).toBe(false)
    delete state.journey // Advanced 4.2 did not have Career audience gates.
    platform.bridge.set(key,JSON.stringify({...legacy(),state}))
    const old=(await readSlots())[0]!
    await secureSlot(0,old)
    expect(await saveGame({...old,state:tick(old.state)})).toBe(true)
    for(const company of [(await loadSave())!.state,JSON.parse(platform.bridge.get(backup)!).state]){
      expect(company.campaign.mode).toBe('career')
      expect(company.journey).toBeUndefined()
      expect(unlocked(company,'robotics')).toBe(true)
    }
  })
})

it('keeps the billion-user 4.3 company, previous protected archive and two demolition days independently',async()=>{
  const {beforeDemolition}=await import('./saves')
  const old={...legacy(),writer:'4.3.0'}
  old.state.users={free:940000000,pro:55000000,ultra:5000000}
  old.state.cash=100e9
  const prior=JSON.stringify(legacy())
  platform.bridge.set(key+'.upgrade43',prior)
  platform.bridge.set(key,JSON.stringify(old))
  await secureSlot(0,(await readSlots())[0])
  expect(platform.bridge.get(backup)).toEqual(JSON.stringify(old))
  expect(await beforeDemolition(old,0)).toBe(true)
  old.state.cash+=111
  expect(await beforeDemolition(old,0)).toBe(true)
  const first=(await readBackups(0)).find(x=>x.point==='demolition')!
  expect(first.data.state.cash).toBe(100e9)
  for(let i=0;i<2;i++){
    old.state.day++
    expect(await beforeDemolition(old,0)).toBe(true)
  }
  expect((await readBackups(0)).filter(x=>x.point.startsWith('demolition')).map(x=>x.data.state.day)).toEqual([3,2])
  expect(platform.bridge.get(key+'.upgrade43')).toBe(prior)
  expect(JSON.parse(platform.bridge.get(backup)!).state.cash).toBe(100e9)
})
