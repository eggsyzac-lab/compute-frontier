// Simulated design trade-offs. No transcripts, prompts or user data are kept.
import type { GameState, ModelConfig, Model } from '../sim/types'
import { parameters } from '../sim/data'

export const voices = ['Neutral','Concise','Socratic','Creative'] as const
export const memories = ['Session','Personal','Archive'] as const
export const contexts = [8,32,128,512,2048] as const
export const agents = [0,1,4,16] as const
export interface Profile {
  voice: typeof voices[number]
  memory: typeof memories[number]
  context: typeof contexts[number]
  agents: typeof agents[number]
  teacher?: number
}
export const standard: Profile = {voice:'Neutral',memory:'Session',context:8,agents:0}
export function eligibleTeacher(m:Model, c:ModelConfig) {
  return parameters[m.size] > parameters[c.size] && (m.specialty??'Language')===(c.specialty??'Language')
}
export function checkProfile(s:GameState,c:ModelConfig) {
  const p = c.profile
  if (p===undefined) return
  if (!p || !voices.includes(p.voice) || !memories.includes(p.memory) || !contexts.includes(p.context) || !agents.includes(p.agents)) return 'Invalid model settings.'
  if (p.teacher!==undefined && !s.models.some(m=>m.id===p.teacher && eligibleTeacher(m,c))) return 'Choose a larger teacher in the same specialty.'
}
export function design(config:ModelConfig) {
  const p=config.profile??standard
  const span=contexts.indexOf(p.context), recall=memories.indexOf(p.memory), tools=agents.indexOf(p.agents)
  const specialty=config.specialty??'Language'
  const fit=(p.voice==='Creative'&&['Image','Video','Audio','Multimodal'].includes(specialty))
    || (p.voice==='Socratic'&&['Science','Reasoning','Language'].includes(specialty))
    || (p.voice==='Concise'&&['Coding','Agents','Robotics'].includes(specialty))
  // Larger attention windows use more memory and reduce decode throughput.
  const multiplier=1 + span*.1 + recall*.06 + tools*.12
  return {
    ram:1 + [0,.06,.2,.55,1.25][span]+recall*.1+tools*.04,
    load:multiplier*(p.voice==='Concise'?.92:p.voice==='Creative'?1.04:1),
    cost:multiplier+(p.teacher ? .18 : 0),
    duration:multiplier*(p.teacher ? .6:1),
    reach:1+recall*.03+(fit?.06:0),
    reasoning:span*.8+(p.voice==='Socratic'?1.5:0),
    coding:tools*(specialty==='Agents'||specialty==='Robotics'?3:1.4),
    science:recall*.8+span*.45,
    elo:tools*4+span*3+recall*3+(fit?9:0)
  }
}
// A smaller model can close part of the gap, never copy the larger scores outright.
export function transfer(s:GameState,c:ModelConfig) {
  if(!c.profile?.teacher) return 0
  const m=s.models.find(x=>x.id===c.profile?.teacher)
  return m?Math.min(6,Math.max(0,(m.scores.elo-800)/145)):0
}
