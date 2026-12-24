import {ArrowLeft,BookOpen,Trophy,Scale,Handshake} from 'lucide-react'
import {useState,useEffect} from 'react'
import type {GameState} from '../sim/types'
import {marketShare} from '../race/state'
import {dateLabel,money} from '../ui/shared'
import {ranking,prizes,deals,canSign,sign,criteria,industry,answerReview,fine} from './industry'
import {schemes} from './effects'
import './council.css'

type Props={s:GameState;update:(fn:(d:GameState)=>void|string)=>void;guide:(topic:string)=>void;go:(page:string,detail?:string)=>void;close:()=>void;initial?:string}
const tabs=[['results','Awards',Trophy],['deals','Partnerships',Handshake],['reviews','Fair play',Scale]] as const
export default function Accolades({s,update,guide,close,go,initial}:Props){
 const v=s.council?.industry??industry()
 const [tab,select]=useState(initial??(v.review?'reviews':'results'))
 const [choice,choose]=useState(v.contract?.index??0)
 const [year,view]=useState(-1)
 const [preview,confirm]=useState(false)
 const d=deals[choice],c=v.contract,why=canSign(s,choice)
 const rows=ranking(s)
 const winners=v.years[year]
 useEffect(()=>{window.dispatchEvent(new CustomEvent('cf:detail',{detail:tab}))},[tab])
 return <section className="co-panel gala" aria-label="Industry awards" role="dialog">
  <header><button onClick={close} aria-label="Back from awards"><ArrowLeft/></button><strong>Industry awards</strong><span>{dateLabel(s.day)}</span><b>{money(s.cash)}</b><button aria-label="Industry guide" onClick={()=>guide('105')}><BookOpen/></button></header>
  <nav>{tabs.map(([k,label,Icon])=><button key={k} onClick={()=>{select(k);confirm(false)}} aria-pressed={tab===k}><Icon/>{label}{k==='reviews'&&!!v.review?' !':''}</button>)}</nav>
  <div className="co-scroll" key={tab}>
  {tab==='results'?<>
    <article data-nav-scroll>
      <small>FRONTIER PRIZE · SIMULATED INDUSTRY</small>
      <h2>{360-(s.day%360)} days to judging</h2>
      <p>A live model enters automatically. Each win adds one reputation point, up to 100. We keep eight seasons.</p>
      <button className="co-row" aria-pressed={year===-1} onClick={()=>view(-1)}>Current leaders</button>
      {v.years.map((y,i)=><button className="co-row" key={y.day} aria-pressed={i===year} onClick={()=>view(i)}>{dateLabel(y.day)} <b>{y.wins.length} wins</b></button>)}
      <button onClick={()=>go('race')}>Compare with rivals</button>
    </article>
    <article data-nav-scroll key={year}><small>{winners?'FINAL RESULTS · '+dateLabel(winners.day):'IF THE VOTE WERE TODAY'}</small>
      {prizes.map((name,i)=><div className="prize" key={name} data-won={winners?winners.wins.includes(i):rows[i].you}>
      <Trophy/><div><small>{name}</small><b>{winners?winners.results[i]:rows[i].name}</b><p>{criteria[i]}</p></div></div>)}
    </article>
  </>:tab==='deals'?<>
   <article data-nav-scroll><small>EXCLUSIVE DEPLOYMENTS</small><h2>Choose one partner</h2>
   {deals.map((deal,i)=><button key={i} className="co-row" aria-pressed={choice===i} onClick={()=>{choose(i);confirm(false)}}><div>{deal.brand}<small>{deal.kind}</small></div>{c?.index===i?'Live':money(deal.rate)+'/mo'}</button>)}
   <button onClick={()=>go('projects')}>View Frontier projects</button></article>
   <article data-nav-scroll key={choice}><small>360 DAYS · {d.kind}</small><h2>{d.brand}</h2>
   <p>Keep a live model, at least {d.goal}% uptime and a working {schemes[d.project].name} project. Retain at least 25% of its capacity.</p>
   <dl><dt>Setup cost</dt><dd>{money(d.fee)}</dd><dt>Per service day</dt><dd>+{money(d.rate/30)}</dd><dt>Per missed day</dt><dd>−{money(d.rate/120)}</dd></dl>
   {c?.index===choice?<p>{c.served} days served. Ends on {dateLabel(c.until)}.</p>:<>{why&&<p>{why}</p>}
   <button className="co-primary" disabled={!!why} onClick={()=>{if(!preview)return confirm(true);update(x=>sign(x,choice));confirm(false)}}>{preview?'Confirm · '+money(d.fee):'Review agreement'}</button>
   {preview&&<p>Cash after setup {money(s.cash-d.fee)}. You cannot cancel early.</p>}</>}
   </article>
  </>:<>
   <article data-nav-scroll><small>COMPETITION WATCH</small><h2>{marketShare(s).toFixed(1)}% of modeled users</h2>
   <p>After 180 days in the league, a company with at least 100 million users and 65% share for 90 consecutive days faces a review.</p>
   <progress max={90} value={v.streak}/><p>{v.streak}/90 days at the threshold</p>
   <button onClick={()=>go('race','pressure')}>Review competition</button></article>
   <article data-nav-scroll><small>YOUR RESPONSE</small><h2>{v.review?'Respond by '+dateLabel(v.review):'No outstanding review'}</h2>
   {(v.openUntil??0)>s.day&&<p>Acquisitions reopen on {dateLabel(v.openUntil!)}.</p>}
   {v.remedy>s.day&&<p>Monitoring resumes on {dateLabel(v.remedy)}.</p>}
   <p>Pause acquisitions for 180 days and earn three reputation points, or pay 0.2% of cash, capped at $3 billion. Waiting 30 days costs eight reputation points. All outcomes give 360 days before monitoring resumes.</p>
   <button className="co-row" disabled={!v.review} onClick={()=>update(x=>answerReview(x,true,0))}>Pledge open access</button>
   <button className="co-row" disabled={!v.review} onClick={()=>update(x=>answerReview(x,false,fine(s)))}>Pay settlement · {money(fine(s))}</button></article>
  </>}
  </div>
 </section>
}
