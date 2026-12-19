import {useEffect,useRef,useState} from 'react'
import {ArrowUpRight,BookOpen,Building2,ChevronRight,DraftingCompass,Heart,Layers,Sun,Moon,Wallet,X} from 'lucide-react'
import type {GameState,Stats} from '../sim/types'
import {lifestyle,rentIncome,netWorth} from '../business'
import Mark from '../brand/Mark'
import {money} from '../ui/shared'
import {type Order,applyOrder,extras,finishes,floors,fundPrice,initialTower,layouts,quote,relationships,roomBoost,skins} from './index'
import Architecture from './Architecture'
import './tower.css'

type Props={
 s:GameState;m:Stats;update:(fn:(draft:GameState)=>string|void)=>void
 close:()=>void;guide:(topic:string)=>void;go:(key:string,detail?:string)=>void;initial?:string
}
const tabs=['Floors','Design','Personal'] as const, lifeTabs=['Overview','Circle','Assets'] as const
const label=(n:number)=>(n||'G')+' · '+floors[n][0]
const exact=(n:number)=>'$'+Math.abs(n).toLocaleString('en-US')
const cost=(n:number)=>n<0?'+'+money(-n):n>0?money(n):''

export default function Tower({s,m,update,close,guide,go,initial}:Props){
 const t=s.tower??initialTower(),b=s.business,h=t.rooms.length
 const [tab,setTab]=useState(initial==='life'?2:0),[life,setLife]=useState(0)
 const [inside,enter]=useState(initial==='life'),[sunset,dim]=useState(false)
 const [level,select]=useState(0),floor=Math.min(h-1,level)
 const [style,restyle]=useState(t.style),[room,refit]=useState(t.rooms[0])
 const [name,setName]=useState(''),[relation,relate]=useState(1)
 const [pending,review]=useState<{a:Order;fee:number}|null>(null)
 const [lots,trade]=useState(100)
 const scroll=useRef<HTMLDivElement>(null)
 useEffect(()=>{scroll.current?.scrollTo(0,0)},[tab,life,floor])
 function choose(v:number){setTab(v);restyle(t.style);refit(t.rooms[floor])}
 function visit(n:number){select(n);refit(t.rooms[n]);enter(true)}
 const current=floors[floor]
 const preview=tab===1?{...t,style,rooms:t.rooms.map((r,i)=>i===floor?room:r)}:t
 const order=({a,text,primary,brief}:{a:Order;text?:string;primary?:boolean;brief?:boolean})=>{
   const q=quote(s,m,a)
   return <div className="tw44-order">
     <button disabled={!!q.blocked} className={primary?'tw44-primary':''} onClick={()=>review({a,fee:q.fee})}>
       <span>{text||q.label}</span>{q.fee!==0&&<b>{cost(q.fee)}</b>}
     </button>
     {!brief&&q.blocked&&<small>{q.blocked}</small>}
   </div>
 }
 const chosen=pending&&quote(s,m,pending.a)
 function confirm(){
   if(!pending||chosen?.blocked)return
   const {a,fee}=pending
   update(d=>applyOrder(d,m,a,fee))
   review(null)
   if(a.kind==='build'){select(a.height-1);enter(false)}
   if(a.kind==='contact')setName('')
   if(a.kind==='remodel')setTab(0)
 }
 function options(list:readonly string[],v:number,change:(i:number)=>void){
   return <div className="tw44-options">{list.map((name,i)=><button key={name} aria-pressed={i===v} onClick={()=>change(i)}>{name}</button>)}</div>
 }
 const link=(title:string,key:string,detail?:string,primary=false)=>
   <button className={primary?'tw44-primary':''} onClick={()=>go(key,detail)}>{title}<ArrowUpRight/></button>
 const item=(title:string,value:string)=><div className="tw44-line"><span>{title}</span><strong>{value}</strong></div>
 const home=lifestyle.find(x=>x.id===b.home),car=lifestyle.find(x=>x.id===b.car)
 const meta={kind:'remodel',style,level:floor,...room} as const
 const showPreview=tab===1&&quote(s,m,meta).fee>0
 const staff={kind:'staff',level:floor} as const
 return <section className="tw44" aria-label="Executive tower">
  <header inert={!!pending}>
   <Mark s={s} size={32}/>
   <div className="tw44-title"><small>EXECUTIVE TOWER</small><strong>{s.founder.name}</strong></div>
   <div><small>Company</small><b>{money(s.cash)}</b></div>
   <div><small>Personal</small><b>{money(b.wallet)}</b></div>
   <button aria-label="Tower guide" onClick={()=>guide(String(tab===2?65+life:62+tab))}><BookOpen/></button>
   <button aria-label="Close executive tower" onClick={close}><X/></button>
  </header>
  <div className="tw44-split" inert={!!pending}>
   <div className="tw44-scene">
    <Architecture s={s} t={preview} focus={floor} inside={inside} sunset={sunset} onVisit={visit}/>
    <div className="tw44-tools">
     <button onClick={()=>enter(!inside)}>{inside?<Building2/>:<Layers/>}{inside?'Outside':'Enter'}</button>
     <select aria-label="Tower elevator" value={floor} onChange={e=>visit(+e.target.value)}>
       {t.rooms.map((_,n)=><option key={n} value={n}>{label(n)}</option>)}
     </select>
     <button aria-label="Change skyline lighting" onClick={()=>dim(!sunset)}>{sunset?<Sun/>:<Moon/>}</button>
    </div>
    <span className="tw44-hint">{showPreview?'Design preview · Changes pending':inside?'Tap the floor to walk':'Tap a floor to enter'}</span>
   </div>
   <div className="tw44-rail">
    <nav>{tabs.map((name,i)=>{const Icon=[Layers,DraftingCompass,Heart][i];return <button key={name} aria-pressed={tab===i} onClick={()=>choose(i)}><Icon/>{name}</button>})}</nav>
    <div className="tw44-scroll" ref={scroll}>
    {tab===0?<>

      <small>HQ / {h} FLOORS</small>
      <h2>{label(floor)}</h2>
      <p>{current[3]}</p>
      {!inside&&<button className="tw44-primary" onClick={()=>enter(true)}>Enter floor <ChevronRight/></button>}
      {link('Open '+current[2],current[1],floor===4?'software':floor===6?'gpu':undefined,inside)}
      {order({a:staff})}
      <p>{quote(s,m,staff).description}</p>
      {h<floors.length&&<>
        <h3>Expand headquarters</h3>
        {order({a:{kind:'build',height:h+1},text:'Add '+floors[h][0]})}
        {h<floors.length-1&&order({a:{kind:'build',height:floors.length},text:'Build all 10 floors'})}
        <p>Construction adds rooms and workshop locations. You can still reach departments from the main menu.</p>
      </>}
      <h3>Elevator</h3>
      {t.rooms.map((_,n)=><button key={n} aria-pressed={n===floor&&inside} onClick={()=>visit(n)}>{label(n)}<ChevronRight/></button>).reverse()}
      <h3>Elsewhere</h3>
      {link('Server halls · Data center','works')}
      {link('Company history','history')}
    </>:tab===1?<>
      <h2>Design studio</h2>
      <h3>Façade · all floors</h3>
      {options(skins,style,i=>{restyle(i);enter(false)})}
      <h3>{label(floor)}</h3>
      {options(layouts,room.layout,i=>{refit({...room,layout:i});enter(true)})}
      {options(finishes,room.finish,i=>{refit({...room,finish:i});enter(true)})}
      <p>{layouts[room.layout]} · Workshop morale +{roomBoost(room,floor)}. Forums help every team. Libraries work best for engineers and researchers.</p>
      {order({a:meta,primary:true})}
      {showPreview&&<button onClick={()=>choose(1)}>Reset preview</button>}
      <p>Switching floors resets the room preview. Use Brand studio for signage and uniforms.</p>
      {link('Brand studio','brand')}
    </>:<>
      {options(lifeTabs,life,setLife)}
      {life===0?<>
        <h2>{s.founder.ceo}</h2>
        {item('Net worth',money(netWorth(s)))}
        {item('Wallet',money(b.wallet))}
        {item('Monthly pay',money(b.salary))}
        {item('Rent / month',money(rentIncome(b)))}
        {item('Home',home?.name??'Unassigned')}
        {item('Vehicle',car?.name??'Unassigned')}
        {link('Salary, homes & garage','ceo',undefined,true)}
        <h3>Public life · {t.fame}/100</h3>
        <p>At 40 reputation your company gains 1 social reputation monthly. Personal reputation fades by 1 monthly.</p>
        {order({a:{kind:'media'}})}
        {order({a:{kind:'security'}})}
        <p>Security prevents bond losses from public appearances. One summit, dinner or retreat per week.</p>
        {link('CEO profile','personal')}
        {link('Conference desk','conference')}
      </>:life===1?<>
        <h2>Inner circle · {t.contacts.length}/5</h2>
        <p>At 75 bond with anyone, your staff gain 1 morale per month. Relationships lose 2 points monthly. Plan one personal event every seven days.</p>
        {t.contacts.map((c,id)=><div key={id} className="tw44-contact">
          <small>{relationships[c.relation]}</small>
          {item(c.name,c.bond+'/100')}
          <progress max={100} value={c.bond}/>
          <div className="tw44-options">
            {order({a:{kind:'dinner',id},text:'Dinner'})}
            {order({a:{kind:'holiday',id},text:'Retreat',brief:true})}
          </div>
          {order({a:{kind:'forget',id},text:'Remove'})}
        </div>)}
        {t.contacts.length<5&&<>
          <h3>Add a fictional contact</h3>
          <input placeholder="Name" aria-label="Contact name" value={name} maxLength={24} onChange={e=>setName(e.target.value)}/>
          {options(relationships,relation,relate)}
          {order({a:{kind:'contact',name:name.trim(),relation},primary:true,brief:!name})}
        </>}
      </>:<>
        <h2>Private portfolio</h2>
        {item('Company ownership',b.equity+'%')}
        {order({a:{kind:'payout'}})}
        <p>Distribute 5% of monthly profit, capped at 5% of cash, once every 30 days. Only your share enters your wallet.</p>
        {link('Investors','investors')}
        <h3>Compute index · {money(fundPrice(s))} / unit</h3>
        {item('Units',t.units.toLocaleString('en-US'))}
        {item('Cost basis',money(t.principal))}
        <p>The index moves with inflation and compute demand. You can lose money. Sales incur a 1% fee.</p>
        {options(['100','10K','1M'],[100,10000,1000000].indexOf(lots),i=>trade([100,10000,1000000][i]))}
        {order({a:{kind:'invest',lots}})}
        {t.units>0&&order({a:{kind:'exit'}})}
        <h3>Luxury assets</h3>
        {extras.map((asset,id)=><div key={id}>
          {order({a:{kind:t.assets.includes(id)?'sell':'buy',id}})}
          <p>{asset.benefit}</p>
        </div>)}
      </>}
    </>}
    </div>
   </div>
  </div>
  {pending&&chosen&&<div className="tw44-mask">
    <div role="dialog" onKeyDown={e=>{if(e.key==='Escape')review(null)}} aria-modal="true" aria-label={chosen.label}>
      <small>{chosen.wallet?'PERSONAL WALLET':'COMPANY FUNDS'}</small>
      <h2>{chosen.label}</h2>
      <p>{chosen.description}</p>
      {chosen.fee!==0&&item(chosen.fee>0?'Payment':'Proceeds',exact(chosen.fee))}
      {chosen.blocked&&<p>{chosen.blocked}</p>}
      {pending.fee!==chosen.fee&&<p>The price changed. Request a new quote.</p>}
      <div className="tw44-options">
        <button autoFocus onClick={()=>review(null)}>Cancel</button>
        <button disabled={!!chosen.blocked||pending.fee!==chosen.fee} className="tw44-primary" onClick={confirm}><Wallet/>Confirm</button>
      </div>
    </div>
  </div>}
 </section>
}
