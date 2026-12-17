import {OfficeDesign,type Decoration} from './OfficeDesign'
import { Megaphone, Network, Building2, BriefcaseBusiness, FlaskConical, Globe2, Landmark, MessagesSquare, Presentation, ChevronRight, Save, Settings2 } from 'lucide-react'
import { Avatar } from './Identity'
import type { GameState } from '../sim/types'
import { countryById, valuation } from '../business'
import { money } from './shared'
import { difficulties } from '../expansion'
import { totalFollowers } from '../social'

export type AppName = 'ceo'|'investors'|'meetings'|'world'|'social'|'playground'|'launch'|'marketing'|'operations'

export function Company({state:s,visit,settings,menu,office,design}:{
  state:GameState;visit:(v:AppName)=>void;settings:()=>void;menu:()=>void;office:()=>void;design:(v:Decoration)=>void
}){
  const f=s.founder
  const team=s.marketing?.staff.length??0
  const drafts=s.marketing?.drafts.length??0
  const pages=[
    ['marketing',Megaphone,'Marketing',drafts?drafts+' drafts awaiting review':team?team+' staff · Social & campaigns':'Hire your social media team'],
    ['operations',Network,'Departments','Managers, promotions & CEO reports'],
    ['ceo',BriefcaseBusiness,'Founder life','Salary, property & cars'],
    ['meetings',Presentation,'Meetings','Team, board & invitations'],
    ['world',Globe2,'World map','Offices & data centers'],
    ['investors',Landmark,'Investors','Funding, IPO & acquisitions'],
    ['social',MessagesSquare,'Social',totalFollowers(s.social).toLocaleString()+' followers'],
    ['playground',FlaskConical,'Playground','Chat & create media'],
  ] as const
  return <div className="company-pages">
    <section className="company-pass">
      <div className="company-profile">
        <Avatar avatar={f.avatar} color={f.color} size={65}/>
        <div><strong>{f.name}</strong><span>{f.ceo} · {s.business.removed?'Founder':'CEO'}</span>
          <span>{countryById(f.country).city} · {difficulties[f.difficulty].label}</span></div>
      </div>
      <p>{f.mission}</p>
      <div className="company-value"><span>Valuation <b>{money(valuation(s))}</b></span><span>Equity <b>{s.business.equity.toFixed(1)}%</b></span></div>
    </section>
    <h3>Departments &amp; offices</h3>
    <nav aria-label="Company directory">
      {pages.map(([name,Icon,title,details])=>
        <button key={name} onClick={()=>visit(name)}>
          <Icon/><span>{title}<small>{details}</small></span><ChevronRight/>
        </button>
      )}
    </nav>
    <h3>Company settings</h3>
    <button onClick={office}><Building2/>Visit marketing office<ChevronRight/></button>
    <OfficeDesign founder={s.founder} apply={design}/>
    <button onClick={settings}><Settings2/>Settings & backups<ChevronRight/></button>
    <button onClick={menu}><Save/>Save & return to menu<ChevronRight/></button>
  </div>
}
