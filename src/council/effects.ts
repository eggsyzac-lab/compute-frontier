import type {GameState} from '../sim/types'

// Costs, output and upkeep are monthly USD except capex and CU. These plants
// include their own power, unlike a normal rack drawing on a hall panel.
export const schemes = [
 {name:'Tidevault',feature:'Submerged inference pods',cost:1.2e9,days:60,cu:740000,gb:2.2e6,rent:28e6,run:7e6,needs:-1,market:'Media'},
 {name:'Helios',feature:'Modular fission reserve',cost:2.8e9,days:105,cu:0,gb:0,rent:42e6,run:9e6,needs:-1,market:'Energy'},
 {name:'Farlink',feature:'Satellite relays',cost:4e9,days:90,cu:620000,gb:3e6,rent:93e6,run:24e6,needs:0,market:'Telecom'},
 {name:'Parallax',feature:'Orbital cloud ring',cost:12e9,days:180,cu:7.5e6,gb:24e6,rent:260e6,run:61e6,needs:2,market:'Orbital'},
 {name:'Catalyst',feature:'Experimental fusion campus',cost:18e9,days:210,cu:10e6,gb:38e6,rent:410e6,run:85e6,needs:1,market:'Energy'},
 {name:'Frostline',feature:'Quantum research campus',cost:28e9,days:240,cu:17e6,gb:70e6,rent:640e6,run:131e6,needs:4,market:'Research'},
 {name:'Meridian',feature:'Distributed AI city',cost:65e9,days:300,cu:55e6,gb:200e6,rent:1.6e9,run:335e6,needs:3,market:'Cloud'},
 {name:'Enamel',feature:'Continental semiconductor fabs',cost:110e9,days:360,cu:70e6,gb:320e6,rent:2.6e9,run:640e6,needs:6,market:'Processors'},
 {name:'Starwake',feature:'Global satellite mesh',cost:165e9,days:420,cu:142e6,gb:560e6,rent:3.8e9,run:980e6,needs:3,market:'Connectivity'},
 {name:'Baseload',feature:'Nuclear data center corridor',cost:240e9,days:540,cu:220e6,gb:760e6,rent:5.2e9,run:1250e6,needs:4,market:'Utilities'},
 {name:'Confluence',feature:'International research network',cost:350e9,days:630,cu:310e6,gb:1080e6,rent:7.5e9,run:1750e6,needs:5,market:'Science'}
] as const
export type Plant={id:number;open:number;lease:number;down:number}
export const running=(s:GameState,p:Plant)=>p.open<=s.day&&p.down<=s.day
export function retained(s:GameState,id:number){
 const p=s.council?.builds.find(b=>b.id===id)
 return p&&running(s,p)?1-p.lease/100:0
}
export function reserveMW(s:GameState){
 return 12*retained(s,1)+750*retained(s,9)
}
export function utilization(s:GameState,id:number){
 const cycle=Math.sin(s.day/58+id*1.7)*.12
 return Math.min(1,.78+cycle+(s.effects.viral?.1:0)+(s.council?.partners.some(k=>k.id===id&&k.until>s.day)?.17:0))
}
export function councilEffects(s:GameState){
 const totals={income:0,expenses:0,compute:0,memory:0}
 for(const p of s.council?.builds??[]){
   if(s.day<p.open)continue
   const d=schemes[p.id],a=p.lease/100
   totals.expenses+=d.run
   if(!running(s,p))continue
   totals.compute+=d.cu*(1-a)
   totals.memory+=d.gb*(1-a)
   totals.income+=Math.round(d.rent*a*utilization(s,p.id))
 }
 return totals
}
