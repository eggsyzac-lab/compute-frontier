import {useState} from 'react'
import {Landmark,Building2,Microscope,Globe2,BriefcaseBusiness,GraduationCap,Server,Megaphone,LifeBuoy,X,Compass,ChevronRight,LockKeyhole,CheckCircle2,BookOpen,ShieldCheck,ArrowLeft} from 'lucide-react'
import type {GameState,Stats} from '../sim/types'
import {modes,milestones,peak,unlocked,locked,type Guidance} from '../progression'
import {money} from '../ui/shared'
import {nextStep} from './Coach'
import AriaFace from '../aria/AriaFace'

type Row=[string,string,string,string]
const groups:[string,typeof Landmark,Row[]][]=[
 ['Headquarters',Building2,[
  ['tour','CEO walk','Walk the campus and inspect a working server.','1'],
  ['company','Company','Office design, identity and company settings','1'],
  ['ceo','Founder life','Salary, homes and personal wealth','29'],
  ['team','Staff','Recruit, retain and develop specialists','18'],
  ['operations','Departments','Appoint managers and read CEO reports','19'],
  ['meetings','Meetings','Staff, board reviews and invitations','30']]],
 ['Infrastructure',Server,[
  ['works','Data center','Build racks, power, cooling and network lines.','15'],
  ['lab','GPU Lab','Install a discounted rig for training.','6'],
  ['manager','Construction manager','Spending limits, approvals and maintenance','16'],
  ['fleet','Regional sites','Open campuses and order equipment in bulk.','25'],
  ['infra','Dispatch','Separate equipment for outside computing jobs','23']]],
 ['AI laboratory',Microscope,[
  ['models','Models','Train, launch and compare AI models.','7'],
  ['playground','Playground','Test your models and rate their output.','21'],
  ['global','Compute allocation','Balance new training against your live service.','11']]],
 ['Business',BriefcaseBusiness,[
  ['commissions','Commissions','Get paid for a new rack, training or uptime.','3'],
  ['enterprise','Enterprise','Bid for phone makers and other major clients.','24'],
  ['products','Products','Build apps, route traffic and sell robots.','27'],
  ['devices','Devices','Manufacture phones, laptops and electronics.','updates']]],
 ['Marketing',Megaphone,[
  ['social','Social','Read mentions, create profiles and share work.','21'],
  ['marketing','Marketing team','Hire a marketer and approve campaigns.','22']]],
 ['Finance',Landmark,[
  ['finance','Finance','Profit, subscriptions and direct API deals','9'],
  ['investors','Investors','Funding rounds, equity, IPO and buyouts','30'],
  ['empire','Boardroom','Executives, acquisitions and corporate events','31'],
  ['economy','World markets','Treasury, loans, partnerships and trading','26']]],
 ['Research',LifeBuoy,[
  ['discovery','Discovery','Industrial research, patents, teams and crises','20'],
  ['silicon','Silicon','Design processors and run your own foundry.','28'],
  ['frontier','AGI research','Invest in long-term safety trials.','32']]],
 ['Global',Globe2,[
  ['global','Global operations','Map, energy, capacity and site management','11'],
  ['world','World map','Open regional offices and data centers.','26'],
  ['rank','Valuation ranking','Compare companies and pursue $10 trillion.','updates'],
  ['news','Industry news','Review company activity and market events.','31']]],
 ['Academy',GraduationCap,[
  ['courses','Courses','Practice skills and earn course badges.','courses'],
  ['academy','Full illustrated guide','35 topics from your first rack to AGI','guide'],
  ['calculator','Calculator','Check uptime, daily income and salary limits.','calculator'],
  ['wiki','Game wiki','Look up terms, equipment and discoveries.','wiki'],
  ['campaign','Career','Your next objective, statements and awards','33'],
  ['settings','Settings and backups','Export your company or adjust performance.','35']]]
]
type Props={s:GameState;m:Stats;close:()=>void;go:(key:string,detail?:string)=>void;guide:(topic:string)=>void;mode:(v:Guidance)=>void;focus?:string}
export function Menu({s,m,go,guide,close,mode,focus}:Props){
 const [group,select]=useState(focus==='milestones'?-1:0)
 const [title,Icon,rows]=groups[group]??['Milestones',Compass,[]]
 const step=nextStep(s,m), users=peak(s)
 const current=s.journey?.mode??'Expert'
 const display=(n:number)=>n.toLocaleString('en-US',{notation:'compact'})
 return <section className="lead-menu" role="dialog" aria-label="Company directory" aria-modal="true">
 <header><button aria-label="Close menu" onClick={close}><X/></button><div><small>CEO OFFICE</small><b>{s.founder.name}</b></div>
 <button className="lead-goal" onClick={()=>select(-1)}><Compass/>Milestones</button>
 <button onClick={()=>go('aria')} className="lead-aria"><AriaFace/> Ask ARIA</button></header>
 <div className="lead-layout">
  <nav aria-label="Management groups">{groups.map(([name,Symbol],i)=><button key={name} aria-pressed={group===i} onClick={()=>select(i)}><Symbol/>{name}</button>)}</nav>
  <div className="lead-detail" key={group}>
  <small>{group===-1?'PROGRESSION':'COMPANY DIRECTORY'}</small><h2><Icon/>{title}</h2>
  {group===-1?<><p>{s.journey?.career?'Keep each unlock once earned, even when users leave. App customers and followers count separately.':'Existing companies and non-Career games keep access without new audience requirements. Original requirements still apply.'}</p>
   <button className="lead-btn" onClick={()=>go('campaign')}>View Career goals <ChevronRight/></button>
   <h3>{users.toLocaleString('en-US')} core users · best recorded</h3>
   {milestones.map(([k,goal,name,desc])=><div className="lead-track" key={k} data-open={unlocked(s,k)}>
   {unlocked(s,k)?<CheckCircle2/>:<LockKeyhole/>}
   <div><b>{name}</b><p>{desc}</p>{!unlocked(s,k)&&<progress value={users} max={goal}/>}</div><strong>{display(goal)}</strong>
   </div>)}</>:
  rows.map(([k,name,hint,topic])=><div className="lead-entry" key={k}>
   <button onClick={()=>go(k)}><span><b>{name}</b><p>{locked(s,k)??hint}</p></span>{locked(s,k)?<LockKeyhole/>:<ChevronRight/>}</button>
   <button aria-label={'Guide to '+name} onClick={()=>guide(topic)}><BookOpen/></button>
   </div>)}
  </div>
  <aside>
   <small>COACHING</small>
   <select aria-label="Coaching" value={current} onChange={e=>mode(e.target.value as Guidance)}>{modes.map(t=><option key={t}>{t}</option>)}</select>
   <p>{current==='Guided'?'Follow highlighted controls as you play.':current==='Experienced'?'Only key events and risks show hints.':'Guidance stays here until you ask.'}</p>
   <div className="lead-tip"><small>NEXT STEP</small><h3>{step?.headline??'Review your career'}</h3><p>{step?.help??'Check your operating results and next milestone.'}</p>
   <button className="lead-btn" onClick={()=>guide(step?.topic??'33')}>Read lesson <BookOpen/></button></div>
   <small>MONTHLY NET</small><h3>{money(m.net)}</h3>
   <button className="lead-btn" onClick={()=>go('settings')}>Settings <ShieldCheck/></button>
  </aside>
 </div></section>
}
export function Gate({id,s,close,go,guide}:{id:string;s:GameState;close:()=>void;go:Props['go'];guide:Props['guide']}){
 const goal=milestones.find(([k])=>k===id)!
 return <div className="lead-gate" role="dialog" aria-label="Career milestone"><article>
   <button onClick={close} aria-label="Back to company"><ArrowLeft/></button>
   <small>CAREER MILESTONE</small><h2>{goal[2]}</h2><p>{goal[3]}</p>
   <progress value={peak(s)} max={goal[1]}/><h3>{peak(s).toLocaleString('en-US')} / {goal[1].toLocaleString('en-US')} core users</h3>
   <p>Grow your live service to unlock this division. Free, Pro and Ultra all count.</p>
   <div><button onClick={()=>guide('10')}>How subscriptions work</button><button className="lead-btn" onClick={()=>go(s.liveId?'finance':'models')}>{s.liveId?'Check plans':'Build a model'}</button></div>
 </article></div>
}
