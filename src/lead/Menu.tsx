import {Search,Star,Clock3} from 'lucide-react'
import {desks} from '../brand'
import {Previous} from './Trail'
import Mark from '../brand/Mark'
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
  ['assistance','Play style','Choose help, Relaxed or a temporary practice copy.','83'],
  ['coach','First year','See your next action and the twelve check-ins.','82'],
  ['health','Health','See what needs your attention.','86'],
  ['executives','Executives','Appoint leaders and manage autopilot.','90'],
  ['inbox','Inbox','Read your monthly report and priority alerts.','93'],
  ['brand', 'Brand studio', 'Design a logo, chatbot, public site and team identities.', 'brand44'],
  ['tower', 'Executive tower', 'Explore headquarters and visit your teams.', 'tower44'],
  ['council', 'Executive council', 'Protect the grid and delegate emergency decisions.', 'council44'],
  ['history', 'Company history', 'Revisit major decisions, records and results.', 'history44'],
  ['tower:life', 'Personal life', 'Spend your own salary and manage your assets.', '65'],
  ['tour','CEO walk','Walk the campus and inspect a working server.','1'],
  ['company','Company','Office design, identity and company settings','1'],
  ['ceo','Founder life','Salary, homes and personal wealth','29'],
  ['team','Staff','Recruit, retain and develop specialists','18'],
  ['operations','Departments','Appoint managers and read CEO reports','19'],
  ['meetings','Meetings','Staff, board reviews and invitations','30']]],
 ['Infrastructure',Server,[
  ['engineer','Smart build','Find a fault or add a connected rack.','88'],
  ['projects', 'Frontier projects', 'Finance major energy, orbital and compute facilities.', 'projects44'],
  ['works','Data center','Build racks, power, cooling and network lines.','15'],
  ['lab','GPU Lab','Install a discounted rig for training.','6'],
  ['manager','Construction manager','Spending limits, approvals and maintenance','16'],
  ['fleet','Regional sites','Open campuses and order equipment in bulk.','25'],
  ['infra','Dispatch','Separate equipment for outside computing jobs','23']]],
 ['AI laboratory',Microscope,[
  ['quick','Quick create','Choose a budget and train a model.','89'],
  ['institute', 'University', 'Recruit faculty and pursue models up to 1Q.', 'science44'],
  ['models','Models','Train, launch and compare AI models.','7'],
  ['playground','Playground','Test your models and rate their output.','21'],
]],
 ['Business',BriefcaseBusiness,[
  ['factory', 'Manufacturing', 'Manage assembly, design GPUs and launch software.', 'factory44'],
  ['commissions','Commissions','Get paid for a new rack, training or uptime.','3'],
  ['enterprise','Enterprise','Bid for phone makers and other major clients.','24'],
  ['products','Products','Build apps, route traffic and sell robots.','27'],
  ['devices','Devices','Manufacture phones, laptops and electronics.','56']]],
 ['Marketing',Megaphone,[
  ['social','Smartphone','Open social apps, messages and alerts.','101'],
  ['social:rivals','Launch radar','Read competitors’ posts and compare their models.','102'],
  ['network', 'Social desk', 'Follow seven platforms, reply to creators and track reach.', 'social44'],
  ['personal', 'CEO profile', 'Speak directly to followers.', 'personal44'],
  ['conference', 'Developer conference', 'Host a live event for your community.', 'conference44'],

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
  ['race','AI rivals','Launch calendar, market share, pricing, acquisitions and difficulty.','99'],
  ['awards:deals','Exclusive partnerships','Sign a one-year technology deal.','105'],['awards','Industry awards','Yearly prizes, antitrust reviews and public commitments.','105'],
  ['global','Global operations','Map, energy, compute allocation and site management','11'],
  ['world','World map','Open regional offices and data centers.','26'],
  ['rank','Valuation ranking','Compare companies and pursue $100 trillion.','79'],
  ['news','Industry news','Review company activity and market events.','31']]],
 ['Academy',GraduationCap,[
  ['academy:97','What’s new in 4.6','See the new directory and AI race.','97'],
  ['academy:81', 'What’s new in 4.5', 'Meet ARIA and try the beginner path.', '81'],
  ['academy:36', 'What’s new in 4.4', 'Find the new tools and protect your company.', '36'],
  ['courses','Courses','Practice skills and earn course badges.','courses'],
  ['academy','Full illustrated guide','106 topics from your first rack to 1Q','guide'],
  ['calculator','Calculator','Check uptime, daily income and salary limits.','calculator'],
  ['wiki','Game wiki','Look up terms, equipment and discoveries.','wiki'],
  ['campaign','Career','Your next objective, statements and awards','33'],
  ['settings','Settings and backups','Export your company or adjust performance.','80']]]
]
const sections:[string,typeof Landmark,number[]][]=[
 ['Headquarters',Building2,[0]],['Infrastructure',Server,[1]],['AI lab',Microscope,[2,6]],['Business',BriefcaseBusiness,[3,5]],['Social',Megaphone,[4]],['World',Globe2,[7]],['Academy',GraduationCap,[8]]
]
const entries=groups.flatMap(g=>g[2])
const storeKey='cf.nav.46.'
function load(k:string):string[]{
 try{const data=JSON.parse(localStorage.getItem(storeKey+k)??'[]');return Array.isArray(data)?data.filter(key=>entries.some(e=>e[0]===key)).slice(0,8):[]}catch{return []}
}
function save(k:string,list:string[]){
 try{localStorage.setItem(storeKey+k,JSON.stringify(list))}catch{/* Navigation still works without storage. */}
}
const tags:Record<string,string>={works:'cooling heat electricity rack power grid cable servers',race:'competition competitors enemy strength takeover acquisitions settings',awards:'monopoly regulation',social:'phone apps posts notifications messages media',finance:'subscriptions salary cash prices',projects:'megaprojects nuclear satellite semiconductor fab research',settings:'save load backup restore performance graphics audio',global:'capacity training allocation map',institute:'trillion parameters research points',marketing:'social marketer ads'}
type Props={memory:{group:number;query:string};s:GameState;m:Stats;close:()=>void;go:(key:string,detail?:string)=>void;guide:(topic:string)=>void;mode:(v:Guidance)=>void;focus?:string}
export function Menu({s,m,go,guide,close,mode,focus,memory}:Props){
 const [group,setGroup]=useState(focus==='milestones'?-1:memory.group)
 const [query,type]=useState(focus==='milestones'?'':memory.query)
 const [pins,setPins]=useState(()=>load('pins'))
 const [recent,setRecent]=useState(()=>load('recent'))
 function select(i:number){memory.group=i;memory.query='';type('');setGroup(i)}
 function jump(k:string){
   const list=[k,...recent.filter(x=>x!==k)].slice(0,8)
   save('recent',list);setRecent(list)
   const [key,d]=k.split(':')
   go(key,d)
 }
 function pin(k:string){
   const list=pins.includes(k)?pins.filter(x=>x!==k):[k,...pins].slice(0,8)
   save('pins',list);setPins(list)
 }
 const term=query.trim().toLowerCase()
 const rename=(index:number)=>s.brand?.departments[index]!==desks[index]?s.brand?.departments[index]:undefined
 const label=(i:number)=>rename(sections[i][2][0])||sections[i][0]
 const [title,Icon]=term?['Search results',Search] as const:sections[group]??(group===-2?['Favorites',Star] as const:group===-3?['Recently opened',Clock3] as const:['Milestones',Compass] as const)
 const rows:Row[]=term?entries.filter(([k,n,h])=>{
   const g=groups.findIndex(x=>x[2].some(r=>r[0]===k))
   const text=[n,h,k,tags[k],groups[g][0],rename(g)].join(' ').toLowerCase()
   return term.split(/\s+/).every(word=>text.includes(word))
 }):group<0?(group===-2?pins:recent).flatMap(k=>entries.filter(x=>x[0]===k)):sections[group][2].flatMap(i=>groups[i][2])
 const step=nextStep(s,m), users=peak(s)
 const current=s.journey?.mode??'Expert'
 const display=(n:number)=>n.toLocaleString('en-US',{notation:'compact'})
 return <section className="lead-menu" role="dialog" aria-label="Company directory" aria-modal="true">
 <header><Previous/><button aria-label="Close menu" onClick={close}><X/></button>{s.brand&&<Mark s={s} size={32}/>}<div><small>CEO OFFICE</small><b>{s.founder.name}</b></div>
 <label className="cf-find"><Search/><input type="search" aria-label="Find a feature" value={query} placeholder="Find a feature" onChange={e=>{memory.query=e.target.value;type(e.target.value)}}/>{query&&<button aria-label="Clear search" onClick={()=>{type('');memory.query=''}}><X/></button>}</label>
 <button className="lead-goal"  onClick={()=>select(-1)}><Compass/>Milestones</button>
 <button onClick={()=>go('aria')} className="lead-aria"><AriaFace/> Ask ARIA</button></header>
 <div className="lead-layout">
  <nav aria-label="Management groups">
  {sections.map(([,Symbol],i)=><button key={i} aria-pressed={!term&&group===i} onClick={()=>select(i)}><Symbol/>{label(i)}</button>)}
  <button aria-pressed={!term&&group===-2} onClick={()=>select(-2)}><Star/>Favorites</button>
  <button aria-pressed={!term&&group===-3} onClick={()=>select(-3)}><Clock3/>Recent</button>
  </nav>
  <div className="lead-detail" key={group+query}>
  <h2><Icon/>{!term&&group>=0&&label(group)!==title?label(group)+' · '+title:title}</h2>
  {!rows.length&&(term||group!==-1)&&<p>{term?'No matching screen. Try “rack”, “social” or “price”.':group===-2?'Tap the star beside a feature to keep it here. You can pin eight.':'Open a feature from the directory to see it here.'}</p>}
  {!term&&group===-1?<><p>{s.journey?.career?'Keep each unlock once earned, even when users leave. App customers and followers count separately.':'Existing companies and non-Career games keep access without new audience requirements. Original requirements still apply.'}</p>
   <button className="lead-btn" onClick={()=>go('campaign')}>View Career goals <ChevronRight/></button>
   <h3>{users.toLocaleString('en-US')} core users · best recorded</h3>
   {milestones.map(([k,goal,name,desc])=><div className="lead-track" key={k} data-open={unlocked(s,k)}>
   {unlocked(s,k)?<CheckCircle2/>:<LockKeyhole/>}
   <div><b>{name}</b><p>{desc}</p>{!unlocked(s,k)&&<progress value={users} max={goal}/>}</div><strong>{display(goal)}</strong>
   </div>)}</>:
  rows.map(([k,name,hint,topic])=><div key={k}>
   {!term&&group>=0&&sections[group][2].map(id=>groups[id][2][0]?.[0]===k&&(sections[group][2].length>1||rename(id))?<small className="cf-sub" key={id}>{rename(id)||groups[id][0]}</small>:null)}
   <div className="lead-entry">
   <button onClick={()=>jump(k)}><span><b>{name}</b><p>{locked(s,k)??hint}</p></span>{locked(s,k)?<LockKeyhole/>:<ChevronRight/>}</button>
   <button className="cf-star" aria-pressed={pins.includes(k)} aria-label={(pins.includes(k)?'Unpin ':'Pin ')+name} onClick={()=>pin(k)}><Star fill={pins.includes(k)?'currentColor':'none'}/></button>
   <button aria-label={'Guide to '+name} onClick={()=>guide(topic)}><BookOpen/></button>
   </div></div>)}
  </div>
  <aside>
   <div className="cf-favs"><small>FAVORITES</small>
   {pins.length?pins.map(k=><button key={k} onClick={()=>jump(k)}><Star/>{entries.find(e=>e[0]===k)?.[1]}</button>):<p>Tap a star to pin a shortcut here.</p>}</div>
   <small>HINTS</small>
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
