import {retained} from '../council/effects'
import type { GameState, Stats, Size, ModelConfig, Role } from '../sim/types'
import { news } from '../sim/world'
import { science, parameters } from '../sim/data'
import { checkProfile } from './model'

export type Department = 'research'|'safety'|'cuda'
export const faculty = {
  research:{label:'AI scientists',skill:8,salary:18000,summary:'Unlock larger models and improve training speed.'},
  safety:{label:'Safety reviewers',skill:6,salary:14000,summary:'Qualify for safety studies and experimental trials.'},
  cuda:{label:'Kernel engineers',skill:2,salary:16000,summary:'Speed up inference and reduce memory overhead.'},
} as const
export const departments=Object.keys(faculty) as Department[]
export type Institute = {
  campuses:number
  staff: Record<Department,number>
  stage:number
  remaining:number
}
export const emptyInstitute=():Institute=>({campuses:0,staff:{research:0,safety:0,cuda:0},stage:0,remaining:0})
export const campusCost=25e6
export const campusUpkeep=350000
export const campusLimit=8
export const seats=100
export const groupSize=10
export const trials = [
  {name:'Distributed reasoning',size:'250T',base:'100T',cost:3e9,days:30,count:40,safety:240,brief:'Complete the AGI demonstration, then verify cross-campus reasoning with an aligned 100T model.'},
  {name:'Long memory audit',size:'500T',base:'250T',cost:8e9,days:50,count:100,safety:360,brief:'Test an aligned 250T model with at least 128K context for long-document recall.'},
  {name:'Agent coordination',size:'1Q',base:'500T',cost:18e9,days:75,count:200,safety:540,brief:'Validate an aligned 500T model with at least four agents before scaling up.'},
] as const
export const enrollment=(i:Institute)=>departments.reduce((n,r)=>n+i.staff[r],0)
export const facultyCost=(i:Institute)=>departments.reduce((n,r)=>n+i.staff[r]*faculty[r].salary,0)
export function instituteSkill(s:GameState,r:Role) {
  return s.institute && (r==='research'||r==='safety'||r==='cuda')?s.institute.staff[r]*faculty[r].skill*(1+.25*retained(s,10)):0
}
export function validInstitute(s:GameState) {
  const i=s.institute
  if(i===undefined)return true
  const int=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max
  return !!i && int(i.campuses,campusLimit) && i.campuses>0 && !!i.staff &&
    departments.every(r=>int(i.staff[r],seats*campusLimit)&&i.staff[r]%groupSize===0) && enrollment(i)<=i.campuses*seats &&
    int(i.stage,trials.length) && int(i.remaining,trials[i.stage]?.days??0)
}
export function openInstitute(s:GameState) {
  const i=s.institute??emptyInstitute()
  if(i.campuses>=campusLimit)return 'All eight university charters are in use.'
  if(s.cash<campusCost)return 'Save $25 million for a new university.'
  s.cash-=campusCost
  s.institute=i
  i.campuses++
  news(s,'AI university '+i.campuses+' opened with 100 faculty seats. Hire teams to start research.','good')
}
export function staffInstitute(s:GameState,r:Department,delta:number) {
  const i=s.institute
  if(!i)return 'Open a university first.'
  if(!departments.includes(r) || ![groupSize,-groupSize].includes(delta)) return 'Choose one group of ten.'
  if(enrollment(i)+delta>i.campuses*seats) return 'Open another university or release an existing team.'
  if(i.staff[r]+delta<0)return 'No team to release.'
  const fee=faculty[r].salary*Math.abs(delta)
  if(s.cash<fee)return 'Reserve a month of salary for this change.'
  i.staff[r]+=delta
  s.cash-=fee
  news(s,faculty[r].label+' · '+i.staff[r]+' now on the university payroll.')
}
export function trialRequirements(s:GameState,m:Stats) {
  const i=s.institute??emptyInstitute()
  const t=trials[i.stage]
  if(!t)return []
  const aligned=s.models.some(x=>x.size===t.base&&x.rlhf&&(i.stage!==1||(x.profile?.context??8)>=128)&&(i.stage!==2||(x.profile?.agents??0)>=4))
  const memory=parameters[t.base]
  return [
    {pass:(s.frontier?.stage??0)>=4,why:'Complete all four AGI studies',key:'frontier'},
    {pass:aligned,why:t.base+' with RLHF'+(i.stage===1?' and 128K+ context':i.stage===2?' and 4+ agents':''),key:'models'},
    {pass:i.staff.research>=t.count,why:t.count+' university scientists',key:'staffing'},
    {pass:m.skill.safety>=t.safety,why:t.safety+' total safety skill',key:'staffing'},
    {pass:m.skill.research>=science[t.size],why:science[t.size]+' total research skill',key:'staffing'},
    {pass:m.memory>=memory,why:memory.toLocaleString('en-US')+' GB for evaluation',key:'fleet'},
    {pass:m.compute>=10000,why:'10,000 working compute units',key:'fleet'},
  ]
}
export function startTrial(s:GameState,m:Stats) {
  const i=s.institute
  if(!i)return 'Open a university first.'
  const t=trials[i.stage]
  if(!t)return 'All trials completed.'
  if(i.remaining)return 'A trial is already running.'
  const issue=trialRequirements(s,m).find(x=>!x.pass)
  if(issue)return issue.why
  if(s.cash<t.cost)return 'Insufficient research funds.'
  s.cash-=t.cost
  i.remaining=t.days
  news(s,t.name+' started. Validation uses 10% of training throughput.')
}
export function dailyInstitute(s:GameState,m:Stats) {
  const i=s.institute
  if(!i?.remaining||trialRequirements(s,m).some(x=>!x.pass))return
  if(--i.remaining===0){
    const t=trials[i.stage++]
    news(s,t.name+' passed. Train an experimental '+t.size+' model in Models.','good')
  }
}
export function experimentalGate(s:GameState,size:Size) {
  const index=trials.findIndex(x=>x.size===size)
  if(index>=0&&(s.institute?.stage??0)<=index)return 'Complete '+trials[index].name+' at the AI university.'
}
export function runDesignError(s:GameState, c:ModelConfig) {
  return experimentalGate(s,c.size)??checkProfile(s,c)
}
