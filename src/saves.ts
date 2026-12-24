import {validGuidance} from './guided/state'
import {validBrand} from './brand'
import {validNetwork} from './network'
import {validInstitute} from './research'
import {validCouncil} from './council'
import {validVenture} from './venture'
import {validTower} from './tower'
import {validDevices} from './devices'
import {validJourney} from './progression'
import {validCommissions} from './commissions'
import {validCampaign} from './campaign'
import {validWorks} from './works'
import {validInfra} from './infra'
import {validEconomy} from './economy'
import {validDiscovery} from './discovery'
import {inventory} from './fleet'
import {getSnapshot,putSnapshot,hasVault,snapshotKeys,eraseSnapshots,pinUpgradeSnapshot} from './vault'
import {interruptedSlot,running} from './recovery'
import { validFleet } from './fleet'
import { validProducts } from './products'
import { validSilicon } from './silicon'
import { validEnterprise } from './enterprise'
import { validEmpire } from './empire'
import { validFrontier } from './sim/frontier'
import { validMarketing } from './marketing'
import { validOperations } from './operations'
import { Preferences } from '@capacitor/preferences'
import { validCareer } from './sim/world'
import { createBusiness, validBusiness, countries } from './business'
import { createSocial, validSocial } from './social'
import { difficulties, legacyFounder } from './expansion'
import { catalog, contracts, parameters, rivals, roles, sizes, technologies, traitEffect } from './sim/data'
import type { GameState, ModelConfig, Scores, Staff } from './sim/types'

export type Save = {
  state: GameState
  speed: 0 | 1 | 2 | 5
  audio: boolean
}

type Snapshot = Save & { version: number; savedAt: number; writer?: string; recovered?:boolean }

export const slotIds = [0,1,2,3] as const
export type Slot = (typeof slotIds)[number]
const prefix='compute-frontier.advanced.v5.'
const keyFor = (id:Slot) => prefix + id
const classicKey = (id:Slot) => 'compute-frontier.save.v4.' + id
const legacyKey = (id:Slot) => 'compute-frontier.save.v2.' + id
const previousKey = (id:Slot) => 'compute-frontier.save.v3.' + id
const version = 5
const writer = '4.6.0'
export const upgradePoint = 'upgrade46'
export const requiresUpgrade = (snapshot: Snapshot) => snapshot.writer !== writer
export const resumeSpeed = (snapshot: Snapshot) => requiresUpgrade(snapshot) || snapshot.recovered ? 0 : snapshot.speed
export const checkpoints = ['start','weekA','weekB','replaced'] as const
type Checkpoint = typeof checkpoints[number]
// Read-only in the normal checkpoint API. Neither the weekly rotation nor a
// subsequent Restore / Replace action can overwrite this slot's upgrade copy.
const allPoints = [...checkpoints, 'upgrade43','upgrade44','upgrade45',upgradePoint,'demolition','demolitionB'] as const
export const backupLabels: Record<typeof allPoints[number], string> = {
  start:'Original', weekA:'Weekly', weekB:'Weekly', replaced:'Before replacement',
  upgrade43:'Before 4.3 · Protected', upgrade44:'Before 4.4 · Protected', upgrade45:'Before 4.5 · Protected', upgrade46:'Before 4.6 · Protected',
  demolition:'Before demolition', demolitionB:'Before demolition',
}
const checkpointKey = (slot:Slot, point:typeof allPoints[number]) => keyFor(slot)+'.'+point
let latestTime = 0
let pending = Promise.resolve(true)

const range = (n: number, low = 0, high = 100) => Number.isFinite(n) && n >= low && n <= high
const integer = (n: number, low = 0, high = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= low && n <= high
const text = (s: string, max = 100) => typeof s === 'string' && s.length <= max && !!s.trim()
const has = (table: object, k: string) =>
  typeof k === 'string' && Object.prototype.hasOwnProperty.call(table, k)
const record = (o: unknown) => o !== null && typeof o === 'object' && !Array.isArray(o)
const distinct = (values: unknown[]) => new Set(values).size === values.length

function validConfig(m: ModelConfig) {
  const parts = [m.mix.web, m.mix.code, m.mix.books, m.mix.synthetic]
  return text(m.name, 32) && sizes.includes(m.size) && range(m.lr, 0.5, 2) &&
    (m.architecture === 'MoE' || (m.architecture === 'Dense' && parameters[m.size] < 1800)) &&
    typeof m.rlhf === 'boolean' && parts.every(n => range(n)) &&
    Math.abs(parts.reduce((a, b) => a + b) - 100) <= 1e-6
}

function validScores(scores: Scores) {
  return range(scores.mmlu) && range(scores.swe) && range(scores.gpqa) && integer(scores.elo, 1, 10000)
}

// Imported text is untrusted. Check references as well as individual fields:
// a missing live model, an invalid bay or a dangling poaching target can break play.
function valid({ state: s, speed, audio }: Save): boolean {
  if (![0, 1, 2, 5].includes(speed) || typeof audio !== 'boolean' || !record(s) ||
    !integer(s.day, 1, 10_000_000) || !range(s.cash, -1e50, 1e50) || !range(s.allocation) ||
    !integer(s.nextId, 1) || !integer(s.seed, 0, 0xffffffff) || typeof s.won !== 'boolean' ||
    !integer(s.lastPenalty) || !integer(s.lastRefresh, 1, s.day) || !integer(s.lastRescue, -30, s.day)) return false

  const ids = new Set<number>()
  function newId(id: number) {
    if (!integer(id, 1, s.nextId - 1) || ids.has(id)) return false
    ids.add(id)
    return true
  }
  function person(p: Staff) {
    return newId(p.id) && text(p.name) && text(p.resume, 500) && has(traitEffect, p.trait) &&
      roles.includes(p.role) && range(p.skill) && range(p.morale) && range(p.salary, 0, 1e50)
  }

  if (!Array.isArray(s.hardware) || s.hardware.length > 24 ||
    !s.hardware.every(h => newId(h.id) && integer(h.slot, 0, 23) && has(catalog, h.kind) &&
      range(h.health) && [null, 'offline', 'leak', 'fried'].includes(h.fault)) ||
    !distinct(s.hardware.map(h => h.slot))) return false

  if (!Array.isArray(s.staff) || s.staff.length > 24 || !s.staff.every(person) ||
    !Array.isArray(s.candidates) || s.candidates.length !== roles.length || !s.candidates.every(person) ||
    !record(s.computeGrants) || !Object.entries(s.computeGrants).every(([id, until]) =>
      s.staff.some(p => String(p.id) === id) && integer(until, s.day)) ||
    (s.poach !== null && (!text(s.poach.rival) || !integer(s.poach.deadline, s.day) ||
      !s.staff.some(p => p.id === s.poach!.id)))) return false

  const run = s.training
  if (run !== null && (!validConfig(run) || !range(run.progress) || !integer(run.spikes) ||
    !Array.isArray(run.loss) || !run.loss.length || run.loss.length > 180 ||
    !run.loss.every(n => range(n)))) return false

  if (!Array.isArray(s.models) || !s.models.every(m => newId(m.id) && validConfig(m) &&
      validScores(m.scores) && integer(m.day, 1, s.day)) || (s.liveId!==0 && !s.models.some(m => m.id === s.liveId)) ||
    !Array.isArray(s.rivals) || (s.rivals.length<rivals.length || s.rivals.length>26) ||
    !s.rivals.every(r => text(r.name) && text(r.model) && validScores(r.scores)) ||
    !distinct(s.rivals.map(r => r.name))) return false
  if ((s.race!==undefined || s.rivals.length>12) && (!s.campaign || !s.economy || !s.race)) return false

  if (!Array.isArray(s.news) || !s.news.length || s.news.length > 100 ||
    !s.news.every(n => newId(n.id) && text(n.title, 500) && integer(n.day, 1, s.day) &&
      ['good', 'info', 'bad'].includes(n.kind)) ||
    !record(s.effects) || !Object.entries(s.effects).every(([name, until]) =>
      ['shortage', 'heatwave', 'viral', 'outage', 'open'].includes(name) && integer(until, s.day))) return false

  const f = s.founder
  if (!f || !text(f.name,32) || !text(f.ceo,32) || !text(f.mission,100) ||
      !integer(f.avatar,0,5) || !integer(f.logo,0,5) || !/^#[0-9a-f]{6}$/i.test(f.color) ||
      (f.interior!==undefined&&!['original','graphite','birch','lagoon'].includes(f.interior)) ||
      !has(difficulties, f.difficulty) || !countries.some(country=>country.id===f.country) ||
      (f.legacy!==undefined && typeof f.legacy!=='boolean') || !validCareer(s) ||
      (s.marketing!==undefined && !validMarketing(s.marketing)) ||
      (s.operations!==undefined && !validOperations(s.operations)) ||
      (s.frontier!==undefined && !validFrontier(s.frontier)) ||
      (s.fleet!==undefined && !validFleet(s.fleet)) ||
      (s.products!==undefined && !validProducts(s.products,s)) ||
      (s.silicon!==undefined && !validSilicon(s.silicon)) ||
      (s.enterprise!==undefined && !validEnterprise(s.enterprise,s)) ||
      (s.empire!==undefined && !validEmpire(s.empire,s)) ||
      !validBusiness(s.business) || !validSocial(s.social)) return false
  if(s.fleet){
    const table=inventory(s)
    if(s.fleet.sites.some(site=>site.lots.some(l=>!table.has(l.id))))return false
  }
  if(s.commissions!==undefined&&(!s.campaign||!validCommissions(s.commissions,s)))return false
  if(!validBrand(s)||!validNetwork(s)||!validInstitute(s)||!validCouncil(s)||!validVenture(s)||!validTower(s))return false
  if(!validGuidance(s.guidance)||!validJourney(s)||!validDevices(s.devices,s)) return false
  if(s.campaign!==undefined&&(!validCampaign(s.campaign,s)||!s.works||!s.economy||!s.discovery))return false
  if((s.works!==undefined&&!validWorks(s.works,s))||(s.infra!==undefined&&!validInfra(s.infra,s))||
     (s.discovery!==undefined&&!validDiscovery(s.discovery,s))||(s.economy!==undefined&&!validEconomy(s.economy,s)))return false
  const tiers = ['free', 'pro', 'ultra'] as const
  return tiers.every(t => typeof s.tiers[t] === 'boolean' && integer(s.users[t])) &&
    tiers.some(t => s.tiers[t]) && Array.isArray(s.research) && distinct(s.research) &&
    s.research.every(tech => has(technologies, tech)) && Array.isArray(s.contracts) &&
    distinct(s.contracts) && s.contracts.every(id => contracts.some(c => c.id === id))
}

function decode(value: string | null): Snapshot | null {
  if (!value) return null
  try {
    const snapshot: Snapshot = JSON.parse(value, (field, item) => {
      if (field === '__proto__' || field === 'constructor' || field === 'prototype')
        throw new Error('Unexpected key')
      return item
    })
    // A v1 save already owns hardware and a live model. Preserve it verbatim
    // and initialize just the new systems, even when imported into a fresh app.
    if (snapshot.version === 1 && !snapshot.state.founder && snapshot.state.liveId > 0) {
      snapshot.state.founder = {...legacyFounder}
      snapshot.state.social = createSocial()
      snapshot.state.business = createBusiness()
      snapshot.version = version
    }
    // V2 companies keep all original fields. Departments appear on first use.
    if (snapshot.version === 2 || snapshot.version === 3 || snapshot.version === 4) snapshot.version=version
    if (snapshot.version === version && integer(snapshot.savedAt, 1, 8.64e15) && valid(snapshot)) return snapshot
  } catch {
    // Ignore invalid data from this store and try the other copy.
  }
  return null
}

export function exportSave(save: Save): string {
  return JSON.stringify({ ...save, version, writer, savedAt: Date.now() })
}

export function parseSave(value: string): Save | null {
  const data = decode(value.trim())
  if (!data) return null
  // Ignore the other device's clock when writing the restored game locally.
  return { state: data.state, speed: data.speed, audio: data.audio }
}

async function readKey(key: string): Promise<Snapshot | null> {
  await pending
  if(key.startsWith(prefix)&&hasVault()){
    try{
      const primary=decode(await getSnapshot(key))
      const previous=primary?null:decode(await getSnapshot(key,true))
      const found=primary??previous
      if(found)latestTime=Math.max(latestTime,found.savedAt)
      return primary??(previous?{...previous,speed:0 as const,recovered:true}:null)
    }catch{ throw new Error('Company storage is unavailable. Reopen the game to retry.') }
  }
  let local: Snapshot | null = null
  let backup: Snapshot | null = null
  try { local = decode(localStorage.getItem(key)) } catch { /* Storage disabled */ }
  try { backup = decode((await Preferences.get({ key })).value) } catch { /* Bridge unavailable */ }

  const newest = local && (!backup || local.savedAt >= backup.savedAt) ? local : backup
  if (!newest) return null
  latestTime = Math.max(latestTime, newest.savedAt)
  return newest
}

export async function readBackups(slot:Slot) {
  const copies=await Promise.all(allPoints.map(async point=>{
    const data=await readKey(checkpointKey(slot,point))
    return data?{slot,point,data}:null
  }))
  return copies.filter(c=>c!==null).sort((a,b)=>b.data.savedAt-a.data.savedAt)
}

async function readSlot(slot:Slot) {
  const latest=await readKey(keyFor(slot))
  if(latest)return latest
  const recovery=(await readBackups(slot))[0]
  return recovery?{...recovery.data,speed:0 as const,recovered:true}:null
}

// Classic is a read-only import source, even on a shared web origin.
export function readClassicSlots(){
  return Promise.all(slotIds.map(async slot=>{
    for(const base of [classicKey(slot),previousKey(slot),legacyKey(slot)]){
      let found=await readKey(base)
      if(!found)for(const point of checkpoints){
        const backup=await readKey(base+'.'+point)
        if(backup&&(!found||backup.savedAt>found.savedAt))found=backup
      }
      if(found)return {...found,speed:0 as const}
    }
    const v1=slot===0?await readKey('compute-frontier.save.v1'):null
    return v1?{...v1,speed:0 as const}:null
  }))
}
export function readSlots() {
  return Promise.all(slotIds.map(readSlot))
}

function fallbackKeys(slot:Slot) {
  return [keyFor(slot),...allPoints.map(point=>checkpointKey(slot,point))]
}

async function occupiedSlots() {
  const keys = new Set(hasVault() ? await snapshotKeys() : [])
  try {for(const k of (await Preferences.keys()).keys) keys.add(k)} catch { /* optional fallback */ }
  return slotIds.filter(slot => {
    const root = keyFor(slot)
    if (Array.from(keys).some(key => key === root || key.startsWith(root+'.'))) return true
    try {return fallbackKeys(slot).some(k => localStorage.getItem(k) != null)}
    catch {return false} // Browser storage may be disabled.
  })
}

// Preserve slots with unrecognized or corrupt data until the player chooses
// to clear them. The normal recovery path still tries both generations first.
export async function saveDirectory() {
  const games = await readSlots()
  const damaged = games.includes(null) ? (await occupiedSlots()).filter(id => !games[id]) : []
  return {games,damaged}
}

const erasing=new Set<Slot>()

// The title screen calls this before mounting the autosaving game or replacing
// a company. Validate the disk snapshot again rather than backing up an old
// menu selection. Keep the original savedAt so archiving never changes which
// company Continue opens. A verified archive is required before proceeding.
export async function secureSlot(slot: Slot, expected: Snapshot|null) {
  if (!slotIds.includes(slot) || erasing.has(slot)) throw new Error('Save changed')
  const data = await readSlot(slot)
  if (data?.savedAt !== expected?.savedAt || data?.state.founder.name !== expected?.state.founder.name)
    throw new Error('Save changed')
  if (!data) {
    if ((await occupiedSlots()).includes(slot)) throw new Error('Save changed')
    return
  }
  if (!requiresUpgrade(data)) return
  const key = checkpointKey(slot,upgradePoint)
  if (await readKey(key)) return
  const value = JSON.stringify(data)
  if (hasVault()) {
    await pinUpgradeSnapshot(key,value)
  } else {
    // A browser without IndexedDB may only support one of these stores.
    let verified = false
    try {
      if (localStorage.getItem(key) == null) {
        localStorage.setItem(key,value)
        verified = localStorage.getItem(key) === value
      }
    } catch { /* Try Preferences below. */ }
    try {
      if ((await Preferences.get({key})).value == null) {
        await Preferences.set({key,value})
        verified ||= (await Preferences.get({key})).value === value
      }
    } catch { /* A verified local copy is sufficient. */ }
    if (!verified) throw new Error('Could not verify upgrade backup')
  }
}

export async function deleteSlot(slot:Slot,expected:Snapshot|null) {
  if(!slotIds.includes(slot)||erasing.has(slot))throw new Error('Invalid save slot')
  erasing.add(slot)
  try {
    // Drain older writes before checking for a changed slot. Refuse new
    // writes for this slot until all storage operations have completed.
    await pending
    const latest=await readSlot(slot)
    if(latest?.savedAt!==expected?.savedAt||latest?.state.founder.name!==expected?.state.founder.name)
      throw new Error('Save changed')
    const keys=fallbackKeys(slot)
    for(const key of keys) {
      // Web Preferences and localStorage can hold independent copies.
      // Remove the fallbacks first, preserving the vault on bridge errors.
      await Preferences.remove({key})
      localStorage.removeItem(key)
    }
    if(hasVault())await eraseSnapshots(keyFor(slot))
    if(interruptedSlot()===slot)running(null)
  } finally {
    erasing.delete(slot)
  }
}

export async function loadSave(id:Slot=0):Promise<Save|null>{
  const data=await readSlot(id)
  return data?{state:data.state,speed:resumeSpeed(data),audio:data.audio}:null
}

// Limit a slow Android bridge to the active write and the newest queued value
// for each key. A fresh local snapshot is captured before returning to the UI.
type WaitingWrite = {value:string; local:boolean; resolve:((ok:boolean)=>void)[]}
const waiting=new Map<string,WaitingWrite>()
let writing=false
async function flush() {
  while(waiting.size){
    const [key,item]=waiting.entries().next().value!
    waiting.delete(key)
    try {
      if(hasVault())await putSnapshot(key,item.value)
      else await Preferences.set({key,value:item.value})
      item.resolve.forEach(f=>f(true))
    } catch {item.resolve.forEach(f=>f(item.local))}
  }
  writing=false
  return true
}

function storeSave(save:Save,key:string):Promise<boolean>{
  if(erasing.size&&Array.from(erasing).some(id=>key===keyFor(id)||key.startsWith(keyFor(id)+'.')))return Promise.resolve(false)
  let value:string
  try{
    if(!valid(save))return Promise.resolve(false)
    latestTime=Math.max(Date.now(),latestTime+1)
    value=JSON.stringify({state:save.state,speed:save.speed,audio:save.audio,version,writer,savedAt:latestTime})
  }catch{return Promise.resolve(false)}
  let local=false
  if(!hasVault())try{localStorage.setItem(key,value);local=true}catch{}
  const result=new Promise<boolean>(resolve=>{
    const prev=waiting.get(key)
    waiting.set(key,{value,local,resolve:[...(prev?.resolve??[]),resolve]})
  })
  if(!writing){
    writing=true
    pending=flush()
  }
  return result
}
export function saveGame(save:Save,id:Slot=0){
  return storeSave(save,keyFor(id))
}
export function checkpoint(save:Save,id:Slot,point:Checkpoint){
  // The localStorage fallback has no vault guard of its own.
  if(!checkpoints.includes(point))return Promise.resolve(false)
  return storeSave({...save,speed:0},checkpointKey(id,point))
}
export function weeklyBackup(save:Save,id:Slot){
  return checkpoint(save,id,Math.floor((save.state.day-1)/7)%2?'weekA':'weekB')
}

// Preserve the beginning of each demolition session, including a whole sequence
// of same-day removals. Alternate between the last two days and verify readback.
export async function beforeDemolition(save:Save, slot:Slot):Promise<boolean>{
  try {
    const keys = [checkpointKey(slot,'demolition'),checkpointKey(slot,'demolitionB')]
    const copies=await Promise.all(keys.map(readKey))
    const start=await readKey(checkpointKey(slot,'start'))
    if(copies.some(c=>c && c.savedAt>(start?.savedAt??0) && c.state.day===save.state.day &&
      c.state.founder.name===save.state.founder.name && c.state.founder.ceo===save.state.founder.ceo))return true
    const key=keys[!copies[0]||copies[1]&&copies[0].savedAt<copies[1].savedAt?0:1]
    const before=JSON.stringify(save.state)
    if(!await storeSave({...save,speed:0},key))return false
    const copy=await readKey(key)
    return !!copy && copy.speed===0 && JSON.stringify(copy.state)===before
  } catch { return false }
}
