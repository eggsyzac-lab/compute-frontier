import type { GameState } from './sim/types'

export const modes = ['Guided','Experienced','Expert'] as const
export type Guidance = typeof modes[number]
// Absent on pre-4.3 saves. Never retroactively derive locks for those companies.
export type Journey = { mode: Guidance; peak: number; career:boolean }
export const milestones = [
 ['marketing',1000,'Marketing team','Delegate social posts and paid campaigns.'],
 ['enterprise',10000,'Enterprise bids','Bid for phone, cloud and government deals.'],
 ['advanced',100000,'Advanced Discovery','Fund projects beyond the first branches.'],
 ['international',1e6,'International sites','Open offices and campuses abroad.'],
 ['devices',1e6,'Consumer electronics','Build a line of phones, laptops or home devices.'],
 ['silicon',1e7,'Silicon division','Design and manufacture your own chips.'],
 ['robotics',2e7,'Robotics division','Launch a robot product and manufacture stock.'],
 ['mega',1e8,'Mega AI cities','Open and upgrade the largest campus tier.'],
 ['trials',5e8,'Experimental trials','Pursue the final two AGI studies.'],
 ['leader',1e9,'Global technology leader','Earn recognition for serving one billion accounts.']
] as const
export function peak(s:GameState){
 return Math.max(s.journey?.peak??0,s.users.free+s.users.pro+s.users.ultra)
}
export function validJourney(s:GameState){
 const j=s.journey
 return j===undefined || (!!j && modes.includes(j.mode) && Number.isSafeInteger(j.peak) && j.peak>=0 && j.peak<=Number.MAX_SAFE_INTEGER && typeof j.career==='boolean' && (!j.career||s.campaign?.mode==='career'))
}
export function unlocked(s:GameState,key:string){
 const need=milestones.find(([id])=>id===key)?.[1]??0
 return (key!=='leader'&&!s.journey?.career)||peak(s)>=need
}
export function locked(s:GameState,key:string) {
 const gate=milestones.find(([id])=>id===key)
 if(gate&&!unlocked(s,key))return gate[2]+' unlocks at '+gate[1].toLocaleString('en-US')+' core users.'
}
// Settle on both immediate actions and daily ticks. A company can gain users
// and lose them to a service interruption before its first daily settlement.
export function rememberPeak(s:GameState, announce?:(s:GameState,title:string,kind:'good')=>void, openingUsers=0){
 if(!s.journey)return
 const was=s.journey.peak
 s.journey.peak=Math.max(openingUsers,peak(s))
 if(!announce||was===s.journey.peak)return
 for(const [key,count,label] of milestones){
   if((s.journey.career||key==='leader')&&was<count&&s.journey.peak>=count)
     announce(s, label+' unlocked at '+count.toLocaleString('en-US')+' core users. See Menu → Milestones.','good')
 }
}
