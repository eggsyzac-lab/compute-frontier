import {createGuidance,coaching,allowedRelaxed,type Level} from "../guided/state"
import type {GameState,Stats,Founder} from '../sim/types'
import {foundCompany,createGame,news} from '../sim/world'
import {newWorks} from '../works/site'
import {initializeEconomy} from '../economy/state'
import {newDiscovery} from '../discovery'
import {modes,type GameMode,type Campaign} from './types'

export const stages=[
 ['Garage computing startup','Install a rack or lab rig and launch a public model.','Starter checkpoint and first rig discount'],
 ['Commercial server room','Reach 10,000 subscribers and positive monthly income.','Starter maintenance extends to your entire original lab'],
 ['Regional data center','Operate a second site or complete 3 dispatch jobs.','An inference buffer redirects idle training capacity'],
 ['Enterprise cloud provider','Reach 1 million users and 100,000 tokens per second.','Automatic emergency routing during grid failures'],
 ['Hyperscale corporation','Operate in 3 countries with at least 1 campus.','Bulk utilities rebate on high-volume load'],
 ['International AI network','Finish 12 research projects and design a chip.','Specialist secondments add research and safety skills'],
 ['Technology research group','Enter the public markets and reach 20 million users.','Proprietary chips raise your research ceiling'],
 ['Global conglomerate','Build a fab, earn 5 patents and complete the AGI program.','Predictive maintenance for severely degraded machines'],
 ['Experimental computing','Defend your position or pursue a new goal.','Research compute dividend for experimental scale models'],
] as const
export const scenarios=[
 {name:'Brownout',days:60,goal:25,brief:'Protect a live API through rolling outages. Keep 99% uptime, 30,000 users and positive cash for 25 consecutive days.'},
 {name:'One last rig',days:120,goal:7,brief:'Start with $2,500. Sustain 1,000 users, a profit and $5,000 cash for 7 days.'},
 {name:'Restructuring',days:90,goal:10,brief:'Inherit a $280,000 deficit. Return to positive cash, profit and 95% uptime for 10 days.'},
 {name:'Inference race',days:365,goal:10,brief:'Serve 1 million subscribers with 99.5% uptime and 250,000 tokens/s for 10 days.'},
 {name:'Clean current',days:180,goal:7,brief:'Complete a dispatch job. Power a nonempty dispatch room with 100% renewable electricity for 7 days without shortages.'},
 {name:'The incumbent',days:540,goal:10,brief:'Beat the incumbent in Arena. Hold first place and 250,000 paying subscribers for 10 days.'},
] as const
export type Options={assistance?:Level;relaxed?:boolean;guidance?:import('../progression').Guidance;mode:GameMode;scenario:number;funds:number;cycle:number;competition:number;unlock:boolean}
export const defaultMode:Options={mode:'career',scenario:0,funds:0,cycle:0,competition:1,unlock:false}
export function regions(s:GameState){
 return new Set([s.founder.country,...s.business.centers,...s.fleet?.sites.map(x=>x.country)??[],...s.economy?.branches.filter(b=>s.day>=b.start+b.build&&(s.business.offices.includes(b.id)||b.id===s.founder.country)).map(b=>b.id)??[]]).size
}
export function reached(s:GameState,m:Stats){
 const gates=[!!s.liveId,m.users>=10000&&m.net>0,!!m.fleetSites|| (s.infra?.wins??0)>=3,
   m.users>=1e6&&m.tokens>=1e5,regions(s)>=3&&!!m.fleetSites,
   (s.discovery?.completed.length??0)>=12&&!!s.silicon?.designs.length,
   !!s.business.listingDay&&m.users>=20e6,
   !!s.silicon?.fabs&&(s.discovery?.patents.length??0)>=5&&s.frontier?.stage===4]
 const i=gates.indexOf(false)
 return i<0?8:i
}
function initialize(s:GameState,o:Options,migrating=false){
 const unlimited=o.mode==='sandbox'&&!o.funds
 s.campaign={mode:o.mode,stage:0,scenario:o.scenario,start:s.day,result:'active',streak:0,
    importedUntil:migrating?s.day+30:0,unlimited,unlocked:o.mode==='sandbox'&&o.unlock,
    tutorial:!migrating,startCash:s.cash,history:[]}
 s.works=newWorks(s)
 if(migrating)s.works.manager.mode='review'
 initializeEconomy(s)
 const e=s.economy!
 s.discovery=newDiscovery(s)
 if(o.mode==='sandbox'){
   e.cycle=o.cycle;e.competition=o.competition
   if(o.unlock){
     s.research=['fp8','int4','speculative']
     s.frontier={stage:4,auto:false,remaining:0}
   }
 }
 if(migrating)news(s,'Classic company copied safely. 30 days of subscriber and SLA protection. Review your construction budget to enable automatic spending.','good')
 return s
}
export function upgradeSave(s:GameState){
 if(s.campaign)return s
 return initialize(s,{...defaultMode,mode:s.founder.difficulty==='sandbox'?'sandbox':'endless'},true)
}
export function startCompany(profile:Founder,o:Options=defaultMode){
 const mission=o.mode==='challenge'?o.scenario:-1
 const turnKey=mission>=0&&mission!==1&&mission!==4
 const s=turnKey?createGame():foundCompany({...profile,difficulty:o.mode==='sandbox'?'sandbox':mission===1?'founder':mission===4?'easy':profile.difficulty})
 if(turnKey){
   s.founder={...profile,difficulty:'easy'}
   s.level=4
   s.news=[]; s.training=null; s.allocation=0
   s.models[0].name=s.founder.name.slice(0,22)+' Mini'
   s.cash=[230000,0,-280000,8000000,0,18000000][mission]
 }
 if(o.mode==='sandbox'&&o.funds)s.cash=o.funds
 initialize(s,o)
 s.journey={career:o.mode==='career',mode:o.guidance??(o.mode==='career'?'Guided':'Experienced'),peak:s.users.free+s.users.pro+s.users.ultra}
 if(o.assistance){
   const level=o.assistance
   s.guidance=createGuidance(s,level)
   s.guidance.relaxed=!!o.relaxed&&allowedRelaxed(s)
   s.journey.mode=coaching[level]
   s.works!.manager.mode=level==="beginner"?"auto":level==="standard"?"review":"manual"
 }
 if(mission>=0){
   if(mission===0){s.effects.outage=s.day+15;s.effects.heatwave=s.day+10;s.economy!.cycle=2}
   if(mission===5){
     s.economy!.competition=1.75
     s.rivals[0].scores.elo=1360
     s.economy!.labs[0].cash+=100e6
   }
   news(s,scenarios[mission].name+' · '+scenarios[mission].brief)
 }
 return s
}
export function scenarioStatus(s:GameState,m:Stats) {
 const report=s.infra?.last
 switch(s.campaign?.scenario){
 case 0:return m.uptime>=99&&m.users>=30000&&s.cash>0&&!!m.live.id
 case 1:return m.users>=1000&&m.net>0&&s.cash>=5000
 case 2:return s.cash>0&&m.net>0&&m.uptime>=95&&m.users>0
 case 3:return m.users>=1e6&&m.uptime>=99.5&&m.tokens>=250000
 case 4:return !!(s.infra?.wins&&report&&report.energy>0&&report.renewable>=99.999&&!report.shortage&&s.infra.units.length)
 case 5:return m.rank===1&&s.users.pro+s.users.ultra>=250000
 default:return false
 }
}
export function dailyCampaign(s:GameState,m:Stats){
 const c=s.campaign!
 const age=s.day-c.start
 if(age%7===1){
   c.history.push({day:s.day,cash:s.cash,revenue:m.mrr,profit:m.net,users:m.users,uptime:m.uptime})
   if(c.history.length>104)c.history.shift()
 }
 if(c.importedUntil===s.day)news(s,'Transfer protection has ended. Check Global for capacity, power and service levels.')
 const next=reached(s,m)
 if(next>c.stage){
   c.stage=next
   news(s,stages[next][0]+' · '+stages[next][2]+'.','good')
 }
 if(c.stage>=7&&age%15===0){
   const weak=s.hardware.find(h=>!h.fault&&h.health<45)
   if(weak)weak.health=Math.min(100,weak.health+15)
 }
 if(c.mode!=='challenge'||c.result!=='active')return
 const q=scenarios[c.scenario]
 if(c.scenario===0&&age%12===0)s.effects.outage=s.day+7
 c.streak=scenarioStatus(s,m)?c.streak+1:0
 if(c.streak>=q.goal)c.result='won'
 else if(age>=q.days)c.result='lost'
 if(c.result!=='active')news(s,q.name+(c.result==='won'?' complete!':' ended. You can keep this company in Endless.'),c.result==='won'?'good':'bad')
}
export function validCampaign(c:Campaign,s:GameState){
 const n=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
 return !!c&&modes.includes(c.mode)&&n(c.scenario,5)&&n(c.stage,8)&&n(c.start,s.day)&&c.start>0&&
   ['active','won','lost'].includes(c.result)&&n(c.streak,540)&&n(c.importedUntil,c.start+30)&&
   [c.unlimited,c.unlocked,c.tutorial].every(v=>typeof v==='boolean')&&Number.isFinite(c.startCash)&&
   (c.mode==='sandbox'||(!c.unlimited&&!c.unlocked))&&Array.isArray(c.history)&&c.history.length<=104&&
   c.history.every(h=>n(h.day,s.day)&&n(h.users,Number.MAX_SAFE_INTEGER)&&[h.revenue,h.cash,h.profit,h.uptime].every(Number.isFinite)&&h.uptime>=0&&h.uptime<=100)
}
