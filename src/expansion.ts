import type { GameState } from './sim/types'

export const difficulties = {
  sandbox:{label:'Sandbox',cash:1e12,room:'Private campus',level:4},
  easy:{label:'Easy',cash:500000,room:'Small office',level:3},
  normal:{label:'Normal',cash:100000,room:'Rented office',level:2},
  hard:{label:'Hard',cash:15000,room:'Garage',level:1},
  founder:{label:'Founder challenge',cash:2500,room:'Bedroom',level:0},
} as const
export type Difficulty = keyof typeof difficulties
export type Founder = {
  name:string
  ceo:string
  avatar:number
  color:string
  logo:number
  difficulty:Difficulty
  mission:string
  country:string
  legacy?:boolean
  interior?:'original'|'graphite'|'birch'|'lagoon'
}
export const legacyFounder:Founder = {
  name:'Frontier',ceo:'Alex Reed',avatar:0,color:'#49edc2',logo:0,
  difficulty:'normal',country:'us',mission:'Make AI accessible',legacy:true
}
export const siteNames = ['Bedroom','Garage','Rented office','Small office','Warehouse 01','Data center','Global campus']
export function siteLevel(s:GameState) {
  const units=Math.max(s.hardware.length+s.staff.length, ...s.hardware.map(h=>h.slot+1))
  return Math.max(s.level??0,s.founder.legacy?4:difficulties[s.founder.difficulty].level,
    units>=26?6:units>=18?5:units>=11?4:units>=7?3:units>=4?2:units>=2?1:0)
}
