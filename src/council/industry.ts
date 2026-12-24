import type {GameState,Stats} from '../sim/types'
import {news} from '../sim/world'
import {marketShare,league} from '../race/state'
import {running} from './effects'

export const prizes=['Model of the year','Best coding model','Consumer choice','Applied science','Infrastructure','Most trusted','CEO of the year'] as const
export const criteria=['Arena Elo','SWE-Bench','Service audience','GPQA','Operating sites and proprietary fabs','Public reputation','Audience, trust and Arena combined']
export const deals=[
 {brand:'Orion Mobile',kind:'Smartphones',project:7,fee:2e9,rate:500e6,goal:99},
 {brand:'Fable Motors',kind:'Automotive assistants',project:8,fee:3e9,rate:830e6,goal:99.5},
 {brand:'Solace Public Cloud',kind:'Government services',project:9,fee:4e9,rate:1200e6,goal:99.9},
 {brand:'Lyre Systems',kind:'Workstations',project:10,fee:5e9,rate:1500e6,goal:99.95}
] as const
export type Industry={
 years:{day:number;results:string[];wins:number[]}[]
 streak:number
 review:number
 openUntil?:number
 remedy:number
 contract?:{index:number;until:number;served:number}
}
export const industry=():Industry=>({years:[],streak:0,review:0,remedy:0})
export function validIndustry(v:Industry|undefined){
 if(v===undefined)return true
 const num=(a:number)=>Number.isSafeInteger(a)&&a>=0
 const d=v?.contract
 return !!v&&[v.streak,v.review,v.remedy,v.openUntil??0].every(num)&&v.streak<=90&&Array.isArray(v.years)&&v.years.length<=8&&v.years.every(y=>y&&num(y.day)&&Array.isArray(y.results)&&y.results.length===prizes.length&&y.results.every(n=>typeof n==='string'&&n.length>0&&n.length<=128)&&Array.isArray(y.wins)&&y.wins.length<=prizes.length&&y.wins.every(i=>num(i)&&i<prizes.length))&&
 (d===undefined||!!d&&num(d.index)&&d.index<deals.length&&num(d.until)&&num(d.served)&&d.served<=360)
}
function take(s:GameState){
 if(!s.council)throw Error('Open the council first')
 return s.council.industry??=industry()
}
export function ranking(s:GameState){
 const model=s.models.find(m=>m.id===s.liveId)
 const scores=(n:number,elo:number,code:number,science:number,sites:number,trust:number)=>[elo,code,n,science,sites,trust,Math.round(Math.log10(1+n)*10+trust+elo/15)]
 const field=league(s).map(({name,users,index,elo})=>{
   const r=s.rivals[index],lab=s.economy?.labs[index]
   return {name,you:false,results:scores(users,elo,r.scores.swe,r.scores.gpqa,lab?.sites.length??1,lab?.reputation??50)}
 })
 if(model)field.push({name:s.founder.name,you:true,results:scores(s.users.free+s.users.pro+s.users.ultra,model.scores.elo,model.scores.swe,model.scores.gpqa,1+(s.fleet?.sites.length??0)+(s.silicon?.fabs??0),s.social.reputation)})
 return prizes.map((_,i)=>field.reduce((winner,row)=>row.results[i]>winner.results[i]?row:winner))
}
export function canSign(s:GameState,i:number){
 const d=deals[i]
 if(!d||!Number.isInteger(i))return 'Unknown contract.'
 if(!s.liveId||s.business.removed)return 'Serve a live model as CEO first.'
 if(s.council?.industry?.contract)return 'Only one exclusive partnership at a time.'
 if(!operating(s,d.project))return 'Commission the required project first.'
 if(s.cash<d.fee)return 'Insufficient cash for setup.'
}
const operating=(s:GameState,id:number)=>s.council?.builds.some(p=>p.id===id&&running(s,p)&&p.lease<100)
export function sign(s:GameState,i:number){
 const error=canSign(s,i)
 if(error)return error
 const d=deals[i]
 take(s).contract={index:i,until:s.day+360,served:0}
 s.cash-=d.fee
 news(s,'Signed an exclusive deployment agreement with '+d.brand+' for 360 days.','good')
}
export const fine=(s:GameState)=>Math.min(3e9,Math.max(0,Math.round(s.cash*.002)))
export function answerReview(s:GameState,pledge:boolean,cap:number){
 const v=s.council?.industry
 if(!v?.review||s.business.removed)return 'No review to resolve.'
 const cost=pledge?0:fine(s)
 if(!Number.isFinite(cap)||cost>cap)return 'Check the settlement again.'
 s.cash-=cost
 v.review=0;v.streak=0;v.remedy=s.day+360
 if(pledge){
   s.social.reputation=Math.min(100,s.social.reputation+3)
   v.openUntil=s.day+180
 }
 news(s,pledge?'Open access pledge accepted. New buyouts pause for 180 days.':'Fair competition settlement paid. The review has closed.')
}
export function industryDay(s:GameState,m:Stats){
 if(!s.race||!s.council)return
 const v=take(s)
 if(s.day%360===0&&v.years[0]?.day!==s.day){
   const field=ranking(s),wins=field.flatMap((r,i)=>r.you?[i]:[])
   v.years.unshift({day:s.day,results:field.map(r=>r.name),wins})
   v.years.length=Math.min(v.years.length,8)
   s.social.reputation=Math.min(100,s.social.reputation+wins.length)
   news(s,'Industry awards · '+field[0].name+' took model of the year. Your company earned '+wins.length+' awards.',wins.length?'good':'info')
 }
 const c=v.contract
 if(c){
   const d=deals[c.index]
   const served=s.liveId&&m.uptime>=d.goal&&operating(s,d.project)
   s.cash+=Math.round(d.rate*(served?1:-.25)/30)
   if(served)c.served++
   if(s.day>=c.until){
     news(s,d.brand+' agreement ended with '+c.served+'/360 service days. Review new offers in Industry awards.',c.served>=330?'good':'bad')
     delete v.contract
   }
 }
 if(v.review&&s.day>=v.review){
   s.social.reputation=Math.max(0,s.social.reputation-8)
   v.review=0;v.remedy=s.day+360;v.streak=0
   news(s,'Competition review expired. Public reputation fell by eight points.','bad')
 }else if(!v.review&&s.day>=v.remedy&&s.day-s.race.since>=180){
   v.streak=m.users>=100e6&&marketShare(s)>=65?v.streak+1:0
   if(v.streak===90){
     v.review=s.day+30
     news(s,'Fair competition review · respond in Industry awards within 30 days.','bad')
   }
 }
}
