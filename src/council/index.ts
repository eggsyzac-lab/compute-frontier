import {industryDay,validIndustry,type Industry} from './industry'
import type {GameState,Stats} from '../sim/types'
import {news} from '../sim/world'
import {applyAction} from '../sim/commands'
import {build,quote} from '../works/orders'
import {estateOf,siteExists,siteName,type Order} from '../works/site'
import {analyze} from '../works/grid'
import {unlocked} from '../progression'
import {running,schemes,type Plant} from './effects'

export type Mandate={power:boolean;tech:boolean;limit:number;reserve:number}
type Entry=[number,string]
export type Council=Mandate&{
 industry?:Industry;period:number;spent:number;builds:Plant[];partners:{id:number;until:number}[]
 ledger:Entry[];quarters:[number,number,number,number][];last:number;peak:number;record:number
}
const defaults=():Council=>({power:false,tech:false,limit:250000,reserve:500000,spent:0,period:0,builds:[],partners:[],ledger:[],quarters:[],last:0,peak:0,record:0})
export const board=(s:GameState)=>s.council??defaults()
const take=(s:GameState)=>s.council??=defaults()
const period=(s:GameState)=>Math.floor((s.day-1)/30)
export const used=(s:GameState)=>s.council?.period===period(s)?s.council.spent:0
const amount=(v:number)=>Number.isSafeInteger(v)&&v>=0&&v<=1e14
const validId=(i:number)=>Number.isInteger(i)&&!!schemes[i]
const validLease=(n:number)=>Number.isInteger(n)&&n>=0&&n<=100&&n%25===0
export function validCouncil(s:GameState){
 const c=s.council
 if(c===undefined)return true
 return !!c&&validIndustry(c.industry)&&typeof c.power==='boolean'&&typeof c.tech==='boolean'&&[c.period,c.limit,c.reserve,c.last,c.spent].every(amount)&&
 [c.record,c.peak].every(v=>Number.isFinite(v)&&v>=0)&&
 Array.isArray(c.builds)&&c.builds.length<=schemes.length&&new Set(c.builds.map(p=>p?.id)).size===c.builds.length&&c.builds.every(p=>p&&validId(p.id)&&amount(p.open)&&amount(p.down)&&validLease(p.lease))&&
 Array.isArray(c.partners)&&c.partners.length<=schemes.length&&new Set(c.partners.map(p=>p?.id)).size===c.partners.length&&c.partners.every(p=>p&&validId(p.id)&&amount(p.until))&&
 Array.isArray(c.ledger)&&c.ledger.length<=96&&c.ledger.every(e=>Array.isArray(e)&&e.length===2&&amount(e[0])&&typeof e[1]==='string'&&e[1].length<=220)&&
 Array.isArray(c.quarters)&&c.quarters.length<=40&&c.quarters.every(q=>Array.isArray(q)&&q.length===4&&q.every(Number.isFinite))
}
export function delegate(s:GameState,{power,tech,limit,reserve}:Mandate){
 if(!amount(limit)||!amount(reserve))return 'Use positive whole dollar amounts, up to $100T.'
 Object.assign(take(s),{power,tech,limit,reserve})
 news(s,'Council mandate updated · '+([power&&'backup generators',tech&&'first technician'].filter(Boolean).join(' and ')||'approval only'))
}
// Quote the final, occupied lot. Empty grass has no service connection until built.
export function generator(s:GameState,id:number){
 if(!siteExists(s,id)||s.works?.proposal?.order.site===id)return
 const e=estateOf(s,id)
 for(const lot of e.land){
   if(e.map.some(t=>t.i===lot))continue
   const order:Order={site:id,room:null,kind:'generator',indices:[lot],dir:0}
   const q=quote(s,order)
   if(typeof q!=='string'&&analyze(s,q.after,false).cells[lot].reachable)return {order,cost:q.amount}
 }
}
export function addBackup(s:GameState,id:number,auto=false){
 const plan=generator(s,id)
 if(!plan)return 'Review the pending build or clear a roadside lot on owned land first.'
 if(auto&&!canSpend(s,plan.cost))return 'Mandate limit reached.'
 const r=build(s,plan.order)
 if(typeof r==='string')return r
 if(auto)take(s).spent+=plan.cost
 news(s,(auto?'Council':'CEO')+' installed 2 MW of emergency capacity at '+siteName(s,id)+'.','good')
}
function canSpend(s:GameState,cost:number){
 const c=board(s)
 const w=s.works?.manager
 return cost+used(s)<=c.limit&&s.cash-cost>=Math.max(c.reserve,w?.reserve??0)
}
export function prerequisite(s:GameState,id:number){
 const d=schemes[id]
 if(!validId(id)||!d)return 'Unknown project.'
 if(id>=7&&!unlocked(s,'leader')&&(s.council?.peak??0)<1e9)return 'Reach one billion core users to lead a consortium.'
 if(!unlocked(s,'mega'))return 'Reach 100 million core users in Career.'
 if(s.council?.builds.some(p=>p.id===id))return 'Already commissioned.'
 if(d.needs!==-1&&!s.council?.builds.some(p=>p.id===d.needs&&p.open<=s.day))return 'Complete '+schemes[d.needs].name+' first.'
 if(id===6&&!s.council?.builds.some(p=>p.id===5&&p.open<=s.day))return 'Complete Frostline first.'
 if(s.cash<d.cost)return 'Insufficient company funds.'
}
export function commission(s:GameState,id:number){
 const why=prerequisite(s,id)
 if(why)return why
 const d=schemes[id]
 s.cash-=d.cost
 take(s).builds.push({id,open:s.day+d.days,lease:id===1?0:50,down:0})
 news(s,'Construction started on '+d.name+' · '+d.feature+'.','good')
}
export function lease(s:GameState,id:number,value:number){
 const p=s.council?.builds.find(b=>b.id===id)
 if(!p||!validLease(value))return 'Invalid lease share.'
 p.lease=value
}
export function partner(s:GameState,id:number){
 const p=s.council?.builds.find(b=>b.id===id),d=schemes[id]
 if(!p||!running(s,p)||!p.lease||!d)return 'Offer capacity from an operating site first.'
 const c=take(s),cost=d.rent*.15
 if(c.partners.some(k=>k.id===id&&k.until>s.day))return 'Already under contract.'
 if(s.cash<cost)return 'Insufficient funds.'
 s.cash-=cost
 c.partners=c.partners.filter(k=>k.id!==id)
 c.partners.push({id,until:s.day+90})
 news(s,'Signed a 90-day '+d.market+' partnership at '+d.name+'.')
}
function log(c:Council,day:number,title:string){
 c.ledger.unshift([day,title.slice(0,220)])
 c.ledger.length=Math.min(c.ledger.length,96)
}
export function chronicle(s:GameState){
 if(!s.campaign)return
 const c=take(s)
 if(c.last===s.news[0]?.id)return
 const entries=[]
 for(const v of s.news){
   if(v.id<=c.last)break
   if(v.kind==='good'||/milestone|unlocked|merger|acquir|launch|university|partnership|council|record|campus|began|founde|filed|tower|announc|construct/i.test(v.title))entries.push(v)
 }
 for(const v of entries.reverse())log(c,v.day,v.title)
 c.last=s.news[0]?.id??0
}
export function dailyCouncil(s:GameState,m:Stats){
 const c=take(s)
 industryDay(s,m)
 if(c.period!==period(s)){c.period=period(s);c.spent=0}
 if(c.power&&s.effects.outage){
   for(const id of [0,...(s.works?.sites??[]).map(e=>e.id).filter(i=>i!==0)]){
     const a=analyze(s,estateOf(s,id),false)
     if(a.load>a.cap&&!addBackup(s,id,true))break
   }
 }
 if(c.tech&&!s.staff.some(p=>p.role==='tech')&&m.net>0){
   const p=s.candidates.filter(a=>a.role==='tech'&&canSpend(s,a.salary)&&m.net>=a.salary).sort((a,b)=>b.skill-a.skill)[0]
   if(p&&!applyAction(s,{type:'hire',id:p.id}))c.spent+=p.salary
 }
 for(const p of c.builds){
   const d=schemes[p.id],age=s.day-p.open
   if(!age)news(s,d.name+' is online. Review capacity and leases in Frontier projects.','good')
   if(age>0&&age%(360+p.id*14)===0){
     p.down=s.day+3
     news(s,d.name+' entered scheduled maintenance. Capacity returns in 3 days.','bad')
   }
 }
 c.partners=c.partners.filter(k=>k.until>s.day)
 chronicle(s)
 if(!c.quarters.length||s.day%90===0){
   c.quarters.unshift([s.day,Math.round(s.cash),Math.round(m.net),Math.round(m.users)])
   c.quarters.length=Math.min(c.quarters.length,40)
 }
 c.peak=Math.max(c.peak,m.users)
 c.record=Math.max(c.record,s.cash)
}
