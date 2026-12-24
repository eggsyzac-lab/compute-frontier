import {useEffect,useMemo,useState} from 'react'
import {ArrowLeft,BookOpen,Check,ShieldCheck,Clock4,RadioTower,History,ClipboardCheck,ChevronRight} from 'lucide-react'
import type {GameState,Stats} from '../sim/types'
import {analyze} from '../works/grid'
import {estateOf,siteName} from '../works/site'
import {dateLabel,money} from '../ui/shared'
import {board,generator,addBackup,delegate,used,commission,prerequisite,partner,lease} from '.'
import {schemes,running,utilization,councilEffects} from './effects'
import './council.css'

type Props={s:GameState;m:Stats;update:(fn:(draft:GameState)=>string|void)=>void;guide:(topic:string)=>void;go:(key:string,detail?:string)=>void;close:()=>void;initial?:string}
const pages=[['response','Response',ShieldCheck],['mandate','Mandate',ClipboardCheck],['projects','Projects',RadioTower],['history','History',History]] as const
const number=(n:number)=>n.toLocaleString('en-US')
function Diagram({id}:{id:number}){
 const accent=['#7cdaff','#ffbc63','#92f4d3','#adb8ff','#ff946b','#9bdaff','#7dffda','#ffcf84','#94e3ff','#fda080','#9bf2ce'][id]
 const orbit=id===2||id===3||id===8
 return <svg className="co-ill" viewBox="0 0 360 150" aria-hidden>
 <defs><pattern id="co-grid" width="36" height="18" patternUnits="userSpaceOnUse"><path d="M0 9L18 0 36 9 18 18Z" stroke="#73c5df26" strokeWidth=".7" fill="none"/></pattern>
 <linearGradient id="co-sky" x2="0" y2="1"><stop stopColor="#07131e"/><stop offset="1" stopColor="#214b62"/></linearGradient></defs>
 <rect width="360" height="150" fill="url(#co-sky)"/>
 {orbit?<><circle cx="145" cy="353" r="245" stroke={accent} fill="#246089"/><path d="M-25 175 Q130 37 400 120" fill="none" stroke={accent} strokeDasharray="4 4"/>{Array.from({length:55},(_,j)=><circle key={j} cx={j*137%357} cy={j*j*11%134} r={j%6?.6:1.3} fill="#c4eaff"/>)}</>:<rect width="360" height="150" fill="url(#co-grid)"/>}
 {orbit?<g transform="translate(180 68) rotate(-16)">
 {id===3&&[1,2,3].map(i=><ellipse key={i} rx="72" ry="40" fill="none" stroke={i===2?accent:'#50748e'} strokeWidth={i===2?3:8} cy={i*3}/>)}
 {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}><path d="M0 0H145" stroke="#a8cce0" strokeWidth="4"/>
 {Array.from({length:id===2?8:5},(_,j)=><path key={j} d={`M${145-j*14} -18h-12v36h12z`} fill="#265d95" stroke={accent}/>)}</g>)}
 <rect x="-18" y="-30" rx="5" width="36" height="60" fill="#c4d3d8"/><rect x="-13" y="-26" width="26" height="43" fill="#233f59"/>
 {Array.from({length:7},(_,j)=><path key={j} d={`M-9 ${j*5-20}h18`} stroke={accent}/>)}</g>:
 <g>{id===0&&Array.from({length:6},(_,j)=><path key={j} d={`M0 ${j*9} q60 -14 120 0 t120 0 t120 0`} stroke={accent} fill="none" opacity=".26"/>)}
 {Array.from({length:id===6?11:7},(_,j)=>{
 const x=180+(j%3-Math.floor(j/3))*43,y=73+(j%3+Math.floor(j/3))*11,h=14+(id===0?4:Math.abs(Math.sin(3.7*j+id))*45)
 return <g transform={`translate(${x} ${y})`} key={j}>
 <path d={`M-33 0l33 16 33 -16v-${h}h-66Z`} fill="#395366" stroke="#7692aa"/>
 <path d={`M0 16l33 -16v-${h}l-33 16Z`} fill="#172b3a"/>
 <path d={`M-33 -${h}l33 -16 33 16 -33 16Z`} fill="#9eb5c2" stroke="#def1f6"/>
 {Array.from({length:Math.floor(h/6)},(_,k)=><path key={k} d={`M-29 ${k*6-h+7}l26 13m6 0l26 -13`} fill="none" stroke={k%3?'#112938':accent} strokeWidth="2" strokeDasharray={id===6?'2 2':''}/>)}
 {id===4||id===1||id===9?<ellipse cy={-h} rx="18" ry="9" fill="#0e2531" stroke={accent} strokeWidth="4"/>:<path d={`M-15 -${h}l15 -7 15 7 -15 7Z`} fill="#28485b"/>}</g>
 })}</g>}
 <path d="M14 26V14H26M334 14H346V26M14 124V136H26M334 136H346V124" stroke={accent} fill="none"/>
 <text x="24" y="31" fill={accent} fontSize="10" fontFamily="monospace">CF / 0{id+1}</text></svg>
}
export default function Council({s,m,update,guide,go,close,initial}:Props){
 const [start,lot,project]=(initial??'response').split('|')
 const [tab,set]=useState(start),[site,select]=useState(Number(lot)||0),[id,view]=useState(Number(project)||0)
 useEffect(()=>{window.dispatchEvent(new CustomEvent('cf:detail',{detail:[tab,site,id].join('|')}))},[tab,site,id])
 const c=board(s),[plan,edit]=useState({limit:c.limit,reserve:c.reserve,power:c.power,tech:c.tech})
 const [saved,confirm]=useState(false)
 const [confirmId,review]=useState(-1)
 const a=useMemo(()=>analyze(s,estateOf(s,site),false),[s,site])
 const offer=useMemo(()=>tab==='response'?generator(s,site):undefined,[s,site,tab])
 const d=schemes[id],p=c.builds.find(b=>b.id===id),why=prerequisite(s,id),monthly=councilEffects(s)
 const partnership=c.partners.find(k=>k.id===id&&k.until>s.day)
 const needs=Math.max(0,Math.ceil((a.load-a.cap)/2))
 const outage=s.effects.outage
 return <section className="co-panel" aria-label="Executive council" role="dialog">
 <header><button onClick={close} aria-label="Close council"><ArrowLeft/></button><strong>Executive council</strong><span>{dateLabel(s.day)}</span><b>{money(s.cash)}</b><button aria-label="Council guide" onClick={()=>guide(({response:'73',mandate:'74',projects:id>=7?'104':'75',history:'78'} as Record<string,string>)[tab])}><BookOpen/></button></header>
 <nav>{pages.map(([page,name,Icon])=><button key={page} aria-pressed={tab===page} onClick={()=>set(page)}><Icon/>{name}</button>)}</nav>
 <div className="co-scroll" key={tab}>
 {tab==='response'?<>
 <article><small>OPERATIONS / {outage?'GRID INTERRUPTION':'POWER WATCH'}</small>
 <h2>{outage?'Grid returns in '+Math.max(1,outage-s.day)+' day(s)':'Backup readiness'}</h2>
 <p>{outage?'Keep your racks in place. Resume the clock to wait out the outage or install a generator on an empty roadside lot.':'Grid supply is normal. Generators start during outages. If one rack is still dark, trace its cable to a live power panel and check the panel load.'}</p>
 <select aria-label="Campus for backup power" value={site} onChange={e=>select(+e.target.value)}>{[0,...(s.fleet?.sites??[]).map(v=>v.id)].map(i=><option key={i} value={i}>{siteName(s,i)}</option>)}</select>
 <dl><dt>Hall load</dt><dd>{a.load.toFixed(3)} MW</dd><dt>Available now</dt><dd>{a.cap.toFixed(2)} MW</dd><dt>Generators needed {outage?'now':'for a grid loss'}</dt><dd>{outage?needs:Math.max(0,Math.ceil((a.load-analyze({...s,effects:{...s.effects,outage:s.day+1}},estateOf(s,site),false).cap)/2))}</dd></dl>
 {offer?<button className="co-primary" disabled={offer.cost>s.cash} onClick={()=>update(x=>addBackup(x,site))}>Install 2 MW · {money(offer.cost)}</button>:<p>Resolve pending orders or free an owned plot next to a connected road.</p>}
 </article><article><small>COMPANY CHECK</small><h2>{m.uptime.toFixed(1)}% uptime</h2>
 <p>{m.demand>m.tokens?'Live demand exceeds capacity. Reduce training before spending on new hardware.':'Review your next investment with ARIA. The GPU Lab uses its own power and backup units.'}</p>
 {([['aria','Ask ARIA'],['works','Inspect data center'],['manager','Construction manager'],['operations','Departments'],['empire','Boardroom']] as const).map(([key,name])=><button className="co-row" key={key} onClick={()=>go(key)}>{name}<ChevronRight/></button>)}</article>
 </>:tab==='mandate'?<>
 <article><small>AUTHORITY / 30 DAYS</small><h2>Emergency spending</h2>
 {(['power','tech'] as const).map(k=><button className="co-row" key={k} aria-pressed={plan[k]} onClick={()=>{edit({...plan,[k]:!plan[k]});confirm(false)}}>{k==='power'?'Generators during outages':'Hire first technician'}{plan[k]?<Check/>:'Off'}</button>)}
 {(['limit','reserve'] as const).map(k=><label key={k}>{k==='limit'?'Shared monthly limit ($)':'Cash reserve ($)'}<input type="number" min="0" max="100000000000000" value={plan[k]} onChange={e=>{edit({...plan,[k]:+e.target.value});confirm(false)}}/></label>)}
 <button className="co-primary" disabled={![plan.limit,plan.reserve].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1e14)} onClick={()=>{update(x=>delegate(x,plan));confirm(true)}}>{saved?'Mandate saved':'Apply mandate'}</button></article>
 <article><small>AUDIT</small><h2>{money(used(s))} of {money(c.limit)}</h2><p>At most one generator per day on existing land when grid loss leaves a shortfall. Headquarters gets priority. No land purchases, new sites or loans.</p>
 <p>A technician joins only if monthly profit covers their salary. The first payment counts against the limit. Ongoing payroll is separate.</p><p>The higher of your two cash reserves applies to these decisions. Construction has its own budget.</p><button onClick={()=>go('manager')}>Construction policy</button></article>
 </>:tab==='projects'?<>
 <article><small>PORTFOLIO / {c.builds.length} OF {schemes.length}</small><h2>{money(monthly.income-monthly.expenses)} / mo</h2>
 {schemes.map((scheme,i)=>{const b=c.builds.find(x=>x.id===i);return <button className="co-row" aria-pressed={i===id} key={i} onClick={()=>{review(-1);view(i)}}><div>{scheme.name}<small>{scheme.feature}</small></div>{b?running(s,b)?'Live':Math.max(b.open,b.down)-s.day+'d':money(scheme.cost)}</button>})}
 </article><article key={id}><Diagram id={id}/><h2>{d.name}</h2><p>{d.feature} · {d.days} days to build</p>
  {id>=7&&<><p>{['Double owned fab throughput','Expand consumer reach by 15%','Supply up to 750 MW of HQ backup','Increase university skill by 25%'][id-7]} at full retention. Leasing capacity reduces this bonus.</p><button onClick={()=>go('awards','deals')}>Exclusive partnerships</button></>}
 <dl><dt>Retained capacity</dt><dd>{id===1?(12*(1-(p?.lease??0)/100))+' MW HQ backup':number(d.cu*(1-(p?.lease??0)/100))+' CU'}</dd>
 <dt>Monthly cost once open</dt><dd>{money(d.run)}</dd><dt>Full rent at 100% demand</dt><dd>{money(d.rent)}</dd></dl>
 {!p?<>{why&&<p>{why}</p>}<button disabled={!!why} className="co-primary" onClick={()=>{if(id>=7&&confirmId!==id){review(id);return}review(-1);update(x=>commission(x,id))}}>{id<7?'Commission':confirmId===id?'Confirm project':'Review project'} · {money(d.cost)}</button>{confirmId===id&&<p>Cash after purchase {money(s.cash-d.cost)}. Projects cannot be reversed.</p>}</>:<>
 <p>{running(s,p)?'Online':p.open>s.day?'Opening '+dateLabel(p.open):'Maintenance until '+dateLabel(p.down)} · {Math.round(utilization(s,id)*100)}% demand</p>
 <label>Lease {p.lease}% · {money(running(s,p)?d.rent*utilization(s,id)*p.lease/100:0)} / mo<input type="range" value={p.lease} step="25" min="0" max="100" onChange={e=>update(x=>lease(x,id,+e.target.value))}/></label>
 <p>{d.market} partnership · add up to 17 points of demand for 90 days. Pay once.</p>
 <button disabled={!!partnership||!running(s,p)||!p.lease||s.cash<d.rent*.15} onClick={()=>update(x=>partner(x,id))}>{partnership?'Partner for '+(partnership.until-s.day)+'d':'Sign · '+money(d.rent*.15)}</button></>}</article>
 </>:<>
 <article><small>COMPANY ARCHIVE</small><h2>{s.founder.name}</h2>
 {c.ledger.length?c.ledger.map(([day,t],i)=><div className="co-entry" key={i}><small>{dateLabel(day)}</small>{t}</div>):<p>Advance one day to index recent news and begin recording milestones.</p>}</article>
 <article><small>RECORDS SINCE 4.4</small><h2>{number(c.peak)} users</h2><p>Peak cash {money(c.record)} · quarterly history</p>
 {c.quarters.map(([day,cash,net,n])=><div className="co-entry" key={day}><small>{dateLabel(day)} · {number(n)} users</small>{money(cash)} cash · {money(net)} / mo</div>)}</article>
 </>}
 </div></section>
}
