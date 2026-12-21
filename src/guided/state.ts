import type { GameState, Stats } from '../sim/types'
import { peak, type Guidance } from '../progression'
import { createCabinet, validCabinet, setAuthority, type Cabinet } from './executives'

export const levels = ['beginner','standard','expert'] as const
export type Level = typeof levels[number]
export const coaching:Record<Level,Guidance> = {beginner:'Guided', standard:'Experienced', expert:'Expert'}
export const levelName = {beginner:'Beginner', standard:'Standard', expert:'Expert'}
export const explanation = {
  beginner:'ARIA guides your first year. Construction and basic repairs run within limits. Staffed HR and science seats can help automatically.',
  standard:'Review recommendations before your managers act. You approve construction and executive plans.',
  expert:'Direct construction and the executive team manually. Ask ARIA for help anytime.',
}
export type Summary = { day:number, cash:number, users:number, net:number, revenue:number, team:number, uptime:number, models:number, support:number }
export type GuidanceState = {
  level:Level, compact:boolean, plain:boolean, tutorial:boolean, relaxed:boolean,
  cabinet:Cabinet, reports:Summary[], support:number, start:number, lessons:number
}
export function allowedRelaxed(s:GameState){
  return s.campaign?.mode==='career'||s.campaign?.mode==='endless'
}
export function createGuidance(s:GameState,level:Level):GuidanceState{
  const simple=level==='beginner'
  return {level,compact:simple,plain:simple,tutorial:simple&&s.campaign?.mode!=='challenge',
    relaxed:false,cabinet:createCabinet(level),reports:[],support:0,start:s.day,lessons:0}
}
// Upgrades are opt-in. Even opening Practice or reading reports must not
// confer any new approval. Preserve old guidance and every manager mandate.
export function optIn(s:GameState){
  if(!s.guidance){
    const g=createGuidance(s,'expert')
    g.level=s.journey?.mode==='Guided'?'beginner':s.journey?.mode==='Experienced'?'standard':'expert'
    s.guidance=g
  }
  return s.guidance
}
export function chooseLevel(s:GameState,level:Level){
  const g=optIn(s)
  g.level=level
  g.compact=g.plain=level==='beginner'
  g.tutorial=g.compact&&s.campaign?.mode!=='challenge'
  if(s.journey)s.journey.mode=coaching[level]
  else s.journey={mode:coaching[level],peak:peak(s),career:false}
  setAuthority(s,level)
  if(s.works)s.works.manager.mode=level==='beginner'?'auto':level==='standard'?'review':'manual'
}
const natural=(n:number)=>Number.isSafeInteger(n)&&n>=0
export function validGuidance(value:unknown):boolean{
  if(value===undefined)return true
  const g=value as GuidanceState
  return !!g&&levels.includes(g.level)&&[g.compact,g.plain,g.tutorial,g.relaxed].every(x=>typeof x==='boolean')
    &&natural(g.start)&&natural(g.lessons)&&g.lessons<=4095&&Number.isFinite(g.support)&&g.support>=0&&validCabinet(g.cabinet)
    &&Array.isArray(g.reports)&&g.reports.length<=12&&g.reports.every(r=>r&&[r.day,r.users,r.team,r.models].every(natural)&&
      [r.net,r.cash,r.revenue,r.uptime,r.support].every(Number.isFinite)&&r.support>=0)
}
export function monthly(s:GameState,m:Stats):Summary{
  return {day:s.day,cash:s.cash,users:m.users,net:m.net,revenue:m.mrr,team:s.staff.length,models:s.models.length,
    uptime:s.liveId?m.uptime:0,support:s.guidance?.support??0}
}
export function safetyNet(s:GameState){
  if(s.guidance?.relaxed&&allowedRelaxed(s)&&s.cash<0){
    s.guidance.support+=2500-s.cash
    s.cash=2500
  }
}
