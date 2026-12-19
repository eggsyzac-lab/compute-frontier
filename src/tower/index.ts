// The original department routes remain available at any tower height.
import type { GameState, Stats, Role } from '../sim/types'

export const floors = [
  ['Reception','company','Company','Visitor services and building security',0],
  ['Human resources','team','Staff','Recruitment and talent reviews',0],
  ['Marketing','network','Social channels','Creator studio and campaign desk',18000],
  ['Customer support','finance','Subscriptions','Customer retention and subscriptions',46000],
  ['Software engineering','factory','Software','Software, OS and app development',128000],
  ['AI research','institute','Institute','Model research and academic partnerships',480000],
  ['Hardware engineering','factory','GPU designer','Chip design and prototyping',1500000],
  ['Finance','economy','World markets','Market data and treasury management',3600000],
  ['Executive offices','council','Executives','Directors and automation policies',12000000],
  ['CEO boardroom','meetings','Meetings','Board sessions and invitations',26000000],
] as const
export const skins = ['Glass','Stone','Terrace'] as const
export const layouts = ['Studio','Forum','Library'] as const
export const finishes = ['Ash','Walnut','Marble'] as const
export const extras = [
 {name:'Cliffside estate',cost:12_000_000,benefit:'Host a family dinner here for 10 extra bond.'},
 {name:'Aurora yacht',cost:27_000_000,benefit:'Family retreats earn 16 extra bond.'},
 {name:'Meridian jet',cost:55_000_000,benefit:'Public appearances earn 3 extra reputation.'},
] as const
export const relationships=['Partner','Family','Close friend'] as const
export type Floor = {layout:number; finish:number}
export type Tower = {
  style:number; rooms:Floor[]; assets:number[]
  contacts:{name:string;relation:number;bond:number}[]
  securityUntil:number; lastSocial:number; lastStaff:number; lastPayout:number
  fame:number; units:number; principal:number
}
export const initialTower=():Tower=>({
  style:0,rooms:[{layout:0,finish:0},{layout:0,finish:0}],assets:[],contacts:[],
  securityUntil:0,lastSocial:0,lastStaff:0,lastPayout:0,fame:0,units:0,principal:0
})
const int=(v:number,max:number)=>Number.isSafeInteger(v)&&v>=0&&v<=max
const nameOK=(name:string)=>typeof name==='string'&&name.length>0&&name.length<=24&&name.trim()===name
export function validTower(s:GameState){
  const t=s.tower
  if(t===undefined)return true
  return !!t && int(t.style,2)&&Array.isArray(t.rooms)&&t.rooms.length>=2&&t.rooms.length<=floors.length&&
    t.rooms.every(f=>!!f&&int(f.layout,2)&&int(f.finish,2))&&
    Array.isArray(t.assets)&&t.assets.length<=extras.length&&new Set(t.assets).size===t.assets.length&&t.assets.every(i=>int(i,extras.length-1))&&
    Array.isArray(t.contacts)&&t.contacts.length<=5&&t.contacts.every(c=>!!c&&nameOK(c.name)&&int(c.bond,100)&&int(c.relation,2))&&
    new Set(t.contacts.map(c=>c.name.toLowerCase())).size===t.contacts.length&&
    int(t.securityUntil,s.day+30)&&int(t.fame,100)&&int(t.units,1_000_000_000)&&int(t.principal,200_000_000_000)&&
    (t.units===0?t.principal===0:t.principal>=t.units*50&&t.principal<=t.units*200)&&
    [t.lastSocial,t.lastPayout,t.lastStaff].every(d=>int(d,s.day))
}
export const fundPrice=(s:GameState)=>Math.min(200,Math.max(50,Math.round(100*(s.economy?.index??1)+75*(s.economy?.demand??0)+6*Math.sin(s.day/25))))
export function privateAssets(s:GameState){
  if(!s.tower)return 0
  return Math.floor(s.tower.units*fundPrice(s)*.99)+s.tower.assets.reduce((n,i)=>n+extras[i].cost*.7,0)
}
export type Order =
  | {kind:'build';height:number}
  | {kind:'remodel';style:number;level:number;layout:number;finish:number}
  | {kind:'staff';level:number}
  | {kind:'buy'|'sell';id:number}
  | {kind:'contact';name:string;relation:number}
  | {kind:'dinner'|'holiday'|'forget';id:number}
  | {kind:'security'|'media'|'payout'|'exit'}
  | {kind:'invest';lots:number}

export type Quote={fee:number; wallet:boolean; label:string; description:string; blocked?:string}
const wait=(day:number,last:number,span:number)=>last&&last+span>day?'Available on day '+(last+span):undefined
const roles:(Role|'all')[]=['all','all','sales','sales','cuda','research','tech','safety','all','all']
function audience(s:GameState,n:number){return s.staff.filter(p=>roles[n]==='all'||p.role===roles[n])}
export function roomBoost(room:Floor,level:number){
  // Meeting rooms benefit teams. Libraries favor technical work.
  return 3+room.finish*2+(room.layout===1?2:room.layout===2&&[4,5,6].includes(level)?4:0)
}
export function quote(s:GameState,m:Stats,a:Order):Quote {
  const t=s.tower??initialTower(), b=s.business
  const result=(fee:number,wallet:boolean,label:string,description:string,error?:string):Quote=>({
    fee,wallet,label,description,
    blocked:error||(!wallet&&b.removed?'Company spending is frozen during board review.':
      fee>0 && (wallet?b.wallet:s.cash)<fee?('Insufficient '+(wallet?'personal':'company')+' cash.'):undefined)
  })
  const invalid:Quote={label:'Unavailable',description:'',fee:0,wallet:true,blocked:'Choose another option.'}
  const locked=wait(s.day,t.lastSocial,7)
  switch(a.kind){
    case 'build':{
      if(!int(a.height,floors.length)||a.height<=t.rooms.length)return invalid
      const count=a.height-t.rooms.length
      return result(floors.slice(t.rooms.length,a.height).reduce((n,f)=>n+f[4],0),false,'Add '+count+(count===1?' floor':' floors'),
      'Extend the building through '+floors[a.height-1][0]+'. Each floor adds a workplace to visit. No ongoing fees.')
    }
    case 'remodel':{
      if(!int(a.level,t.rooms.length-1)||![a.layout,a.finish,a.style].every(i=>int(i,2)))return invalid
      const r=t.rooms[a.level]
      const fee=(t.style===a.style?0:[30000,64000,120000][a.style]*t.rooms.length)+(a.layout===r.layout?0:7500)+(a.finish===r.finish?0:[3500,18000,95000][a.finish])
      return result(fee,false,'Apply design',skins[a.style]+' façade for all floors. '+layouts[a.layout]+' layout with '+finishes[a.finish]+' furniture in '+floors[a.level][0]+'.',fee?undefined:'Select a different design.')
    }
    case 'staff':{
      if(!int(a.level,t.rooms.length-1))return invalid
      const group=audience(s,a.level),n=group.length
      return result(n*450,false,'Host workshop','Up to +'+roomBoost(t.rooms[a.level],a.level)+' morale for '+n+' '+(roles[a.level]==='all'?'specialists':roles[a.level].toUpperCase()+' staff')+'. One workshop per week across HQ.',
         !n?'Recruit matching staff first.':group.every(p=>p.morale>=100)?'Everyone here is at full morale.':wait(s.day,t.lastStaff,7))
    }
    case 'buy':
    case 'sell':{
      if(!int(a.id,2)||t.assets.includes(a.id)!==(a.kind==='sell'))return invalid
      const asset=extras[a.id],sell=a.kind==='sell'
      return result(sell?-Math.floor(asset.cost*.7):asset.cost,true,(sell?'Sell ':'Buy ')+asset.name,sell?'Receive 70% of purchase price.':asset.benefit+' Resale returns 70%.')
    }
    case 'contact':
      return result(0,true,'Save contact','This fictional relationship stays in your save.',!nameOK(a.name)||!int(a.relation,2)?'Enter a name up to 24 characters.':
        t.contacts.length>=5?'Your circle is full.':t.contacts.some(c=>c.name.toLowerCase()===a.name.toLowerCase())?'This person is already in your circle.':undefined)
    case 'dinner':
    case 'holiday':
    case 'forget':{
      if(!int(a.id,t.contacts.length-1))return invalid
      const who=t.contacts[a.id].name
      if(a.kind==='forget')return result(0,true,'Remove '+who,'This also removes your bond history.')
      const holiday=a.kind==='holiday'
      return result(holiday?15000:200,true,(holiday?'Retreat':'Dinner')+' with '+who,'Gain up to '+connection(t,holiday)+' bond. Uses your weekly personal event.',locked)
    }
    case 'security':
      return result(12000,true,'Hire protection','Cover for 30 days. Appearances no longer reduce relationships. No auto-renewal.',s.day<t.securityUntil?'Covered through day '+(t.securityUntil-1):undefined)
    case 'media':
      return result(2500,true,'Speak at a summit','Gain '+(t.assets.includes(2)?8:5)+' reputation. '+(s.day<t.securityUntil?'Security protects your privacy.':'Without protection each bond loses 4 points.')+' Uses your weekly event.',locked)
    case 'invest':
      if(!int(a.lots,1000000)||a.lots===0||t.units+a.lots>1e9)return invalid
      return result(a.lots*fundPrice(s),true,'Buy '+a.lots.toLocaleString('en-US')+' units','This fund tracks inflation and computing demand. It can lose value. Selling costs 1%.')
    case 'exit':
      if(!t.units)return invalid
      return result(-Math.floor(t.units*fundPrice(s)*.99),true,'Sell entire fund','Receive the current price less 1%.')
    case 'payout':{
      const fee=Math.floor(Math.min(s.cash/20,m.net/20))
      return result(Math.max(0,fee),false,'Pay dividend','Your '+b.equity+'% share pays $'+Math.floor(Math.max(0,fee)*b.equity/100).toLocaleString('en-US')+' to your wallet. The remainder goes to other shareholders.',
        !b.listingDay?'List your company first.':fee<100?'Positive net income and sufficient cash required.':wait(s.day,t.lastPayout,30))
    }
  }
}
function connection(t:Tower,holiday:boolean){return holiday?(t.assets.includes(1)?42:26):(t.assets.includes(0)?24:14)}
const bump=(value:number,change:number)=>Math.min(100,Math.max(0,value+change))
// The confirmed price binds to the current quote, even if the clock advances.
export function applyOrder(s:GameState,m:Stats,a:Order,price:number):string|void {
  const q=quote(s,m,a)
  if(q.blocked)return q.blocked
  if(q.fee!==price)return 'The quote changed. Review your order.'
  const t=(s.tower??=initialTower()),b=s.business
  if(q.wallet)b.wallet=Math.round((b.wallet-q.fee)*100)/100
  else s.cash-=q.fee
  switch(a.kind){
    case 'build':while(t.rooms.length<a.height)t.rooms.push({layout:0,finish:0});break
    case 'remodel':t.style=a.style;t.rooms[a.level]={layout:a.layout,finish:a.finish};break
    case 'staff':
      for(const p of audience(s,a.level))p.morale=bump(p.morale,roomBoost(t.rooms[a.level],a.level))
      t.lastStaff=s.day;break
    case 'buy':t.assets.push(a.id);break
    case 'sell':t.assets.splice(t.assets.indexOf(a.id),1);break
    case 'contact':t.contacts.push({name:a.name,relation:a.relation,bond:30});break
    case 'forget':t.contacts.splice(a.id,1);break
    case 'dinner':
    case 'holiday':{
      const c=t.contacts[a.id]
      c.bond=bump(c.bond,connection(t,a.kind==='holiday'))
      t.lastSocial=s.day; break
    }
    case 'media':
      if(s.day>=t.securityUntil)for(const c of t.contacts)c.bond=bump(c.bond,-4)
      t.fame=bump(t.fame,t.assets.includes(2)?8:5);t.lastSocial=s.day; break
    case 'security':t.securityUntil=s.day+30;break
    case 'invest':t.units+=a.lots;t.principal+=q.fee;break
    case 'exit':t.units=0;t.principal=0;break
    case 'payout':b.wallet+=Math.floor(q.fee*b.equity/100);t.lastPayout=s.day;break
  }
}
export function dailyTower(s:GameState,_m:Stats) {
  const t=s.tower
  if(!t||s.day%30!==0)return
  const close=t.contacts.some(c=>c.bond>=75)
  if(close)for(const p of s.staff)p.morale=bump(p.morale,1)
  if(t.fame>=40)s.social.reputation=bump(s.social.reputation,1)
  for(const c of t.contacts)c.bond=bump(c.bond,-2)
  t.fame=bump(t.fame,-1)
}
