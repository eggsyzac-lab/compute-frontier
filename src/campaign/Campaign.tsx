import { Award, BookOpen, ChartSpline, ChevronRight, Flag, Landmark, Medal } from 'lucide-react'
import {useMemo,useState} from 'react'
import type {GameState} from '../sim/types'
import {stats} from '../sim/metrics'
import {valuation} from '../business'
import {scenarios,stages,regions} from '.'
import {money} from '../ui/shared'
import type {GlobalPage} from '../ui/Global'
import './career.css'

const sections=[['career','Career',Flag],['finance','Statements',Landmark],['awards','Awards',Medal],['help','Field guide',BookOpen]] as const
const guides:[string,string,GlobalPage,string?][]=[
 ['Open your first lab','Choose Build on the main floor and place a consumer rig. In Models, set a name, choose 7B, start training and play at 1×. When the run finishes, schedule a commercial launch to start subscriptions.','frontier'],
 ['Lay out a room','Open Data center and choose Preview rack. Add racks near cooling. Power, network and liquid circuits must reach the right endpoints. Use heatmaps to find missing coverage. Leave paths for maintenance. Save a pattern before expanding.','works','hall'],
 ['Hand off the routine','Managers can add equipment on existing sites. Review mode asks first. Monthly limits bound purchases, the cash reserve applies at the time of spending. Monthly operating losses can still push cash below the reserve. Land, loans and new campuses require your decision.','works','manager'],
 ['Fill the order book','Dispatch runs batch workloads and continuous services. Compare deadlines with your memory, network and storage. Reserve only spare compute. Watch uptime after a large bid.','infra','market'],
 ['Buy cheaper electricity','Dispatch meters measure 24 hours per day. Shift batch jobs off peak. Charge storage, add cooling capacity and use a renewable power purchase agreement to reduce carbon emissions.','infra','power'],
 ['Scale to millions','Buy campuses for bulk orders. Shared routes follow the split, dedicated routes protect an important service. If demand is spiking, rent a limited burst of inference capacity in Cloud.','fleet'],
 ['Commercialize research','Place a research lab, fund a project and recruit specialists. Choose whether to license successful patents. Some discoveries are experimental. Research and payroll compete for the same cash.','discovery','research'],
 ['Win a phone integration','Set a competitive price, promise a service level you can maintain and keep headroom for growth. Review renewal terms. Repeated outages can move accounts to a competitor.','enterprise'],
 ['Move abroad','Compare land, energy and tax conditions. Connect regional operations through subsidiaries. Rival prices move with supply and demand. All regional numbers are simulated.','economy','world'],
 ['Protect your company','Pause the clock and export a file from Settings. Keep it outside the app before uninstalling. Load game includes weekly backups. Android and browser saves stay on their own devices.','campaign','career'],
]
type Props={s:GameState;update:(fn:(draft:GameState)=>void|string)=>void;initial?:string;go:(page:GlobalPage,initial?:string)=>void}
export default function Campaign({s,update,initial,go}:Props){
 const [page,select]=useState(initial??'career')
 const c=s.campaign!,m=useMemo(()=>stats(s),[s])
 const q=scenarios[c.scenario],stage=stages[c.stage]
 const figures:[string,number][]=[
  ['Subscriptions and ads',m.revenue.pro+m.revenue.free+m.revenue.ultra],['Enterprise',m.enterprise],
  ['Other recurring revenue',m.otherRevenue],['Recurring revenue',m.mrr],['Lab salaries',-m.payroll],
  ['Lab utilities',-m.utility],['Lab & branch upkeep',-m.upkeep],['SLA penalties',-m.penalties],
  ['Expansion and departments',-m.expansionExpenses],['Distribution and service',-m.distribution],['Tax',-m.tax],['Monthly operating result',m.net],
 ]
 const awards=[
  ['First light','Launch a public model',s.liveId>0],['Pipeline','Train 10 models',s.models.length>=10],
  ['Arena champion','Reach first place',s.won],['Global reach','Operate in 3 countries',regions(s)>=3],
  ['Foundry','Produce proprietary chips',s.silicon?.designs.some(d=>d.made>0)],
  ['On time','Deliver 5 dispatch contracts',(s.infra?.wins??0)>=5],['Breakthrough','File a patent',!!s.discovery?.patents.length],
  ['Opening bell','List on the exchange',!!s.business.listingDay],['Mass adoption','Reach 20M users',m.users>=20000000],
  ['Full circle','Complete all career milestones',c.stage===8],['Against the clock','Win a timed scenario',c.result==='won']
 ] as const
 const history=c.history.slice(-52)
 const cash=history.map(r=>r.cash)
 const high=Math.max(...cash,1),low=Math.min(...cash,0)
 return <section className="career4">
 <nav>{sections.map(([id,label,Icon])=><button key={id} aria-pressed={page===id} onClick={()=>select(id)}><Icon size={17}/>{label}</button>)}</nav>
 <div className="c4-scroll" key={page}>
 {page==='career'&&<>
  <div>
  {c.importedUntil>s.day&&<article className="c4-focus"><b>Classic transfer · {c.importedUntil-s.day} days left</b><p>No subscriber loss or SLA penalties. Review your capacity and approve construction limits before your protection ends.</p>{m.uptime<99.99&&<><p className="loss">Capacity shortfall · {(m.demand-m.tokens).toLocaleString()} tokens/s. Customers may leave after protection expires.</p><button onClick={()=>go('fleet','cloud')}>Compare inference rentals <ChevronRight/></button></>}<button onClick={()=>go('works','manager')}>Review policy <ChevronRight/></button></article>}
  {(c.mode==='challenge'||c.result!=='active')&&<article className="c4-focus">
  <small>{c.result==='active'?q.days-s.day+c.start+' days remaining':c.result==='won'?'Challenge won':'Time expired'}</small>
  <h2>{q.name}</h2><p>{q.brief}</p><progress value={c.streak} max={q.goal}/><b>{c.streak} / {q.goal} consecutive days</b>
  {c.result!=='active'&&c.mode==='challenge'&&<button onClick={()=>update(d=>{d.campaign!.mode='endless'})}>Continue in Endless <ChevronRight/></button>}
  </article>}
  <article><small>{c.mode} · Stage {c.stage+1} of 9</small><h2>{stage[0]}</h2>
  <p>{stage[1]}</p><button onClick={()=>select('help')}>Open field guide <ChevronRight/></button></article>
  <article><small>Current operations</small><h2>{regions(s)} countries · {m.fleetSites} campuses</h2><p>{m.users.toLocaleString()} users · {m.tokens.toLocaleString()} tokens/s · {m.uptime.toFixed(2)}% uptime</p>
  <p>{s.discovery?.completed.length} projects · {s.discovery?.patents.length} patents · {s.infra?.wins??0} jobs delivered</p></article>
  </div><article><small>Corporate milestones</small>{stages.map(([title,next,benefit],i)=>
    <details key={title} open={i===c.stage}><summary className={i<=c.stage?'reached':''}>{String(i+1).padStart(2,'0')}　{title}</summary><p>{benefit}. {i>=c.stage&&next}</p></details>)}</article>
 </>}
 {page==='finance'&&<>
  <article><small>Monthly operating statement</small>{figures.map(([t,n])=><div className="c4-line" key={t}><span>{t}</span><b className={n<0?'loss':'reached'}>{money(n)}</b></div>)}</article>
  <div><article><small>Company valuation</small><h2>{money(valuation(s))}</h2>
    <div className="c4-line"><span>Cash</span><b>{money(s.cash)}</b></div>
    <div className="c4-line"><span>Outstanding principal</span><b>{money(s.economy?.loan?.principal??0)}</b></div>
    <button onClick={()=>go('economy','treasury')}>Treasury <ChevronRight/></button></article>
    <article><small><ChartSpline size={15}/> Cash · weekly closes</small>
    {history.length>1?<><svg viewBox="0 0 300 83" aria-label="Weekly cash history"><path stroke="#51697a" d={'M0 '+(5+70*high/(high-low))+'h300'}/><polyline stroke="#51e8bc" fill="none" strokeWidth="2" points={cash.map((v,i)=>i*300/(cash.length-1)+','+(5+70*(high-v)/(high-low))).join(' ')}/></svg>
    <div className="c4-line"><span>Day {history[0].day} · {money(cash[0])}</span><span>Day {history.at(-1)!.day} · {money(cash.at(-1)!)}</span></div>
    </>:<p>Weekly trend available after two closes.</p>}
    <p>Operating income settles daily. Cash also reflects purchases, dispatch settlements, loan principal and one-time events.</p></article></div>
 </>}
 {page==='awards'&&awards.map(([title,goal,earned])=><article key={title}><h3 className={earned?'reached':''}><Award size={20}/>{title}</h3><p>{goal} · {earned?'Achieved':'In progress'}</p></article>)}
 {page==='help'&&guides.map(([title,text,dest,tab])=><article key={title}><h3>{title}</h3><p>{text}</p>
 {dest!=='campaign'&&dest!=='frontier'&&<button onClick={()=>go(dest,tab)}>Open <ChevronRight/></button>}</article>)}
 </div></section>
}
