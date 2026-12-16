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
    ['marketing',Megaphone,'Marketing',drafts?drafts+' drafts awaiting review':team?team+' staff · Social & campaigns':'Hire your social media team','#ffad72'],
    ['operations',Network,'Departments','Managers, promotions & CEO reports','#81c4ff'],
    ['ceo',BriefcaseBusiness,'Founder life','Salary, property & cars','#ffbc72'],
    ['meetings',Presentation,'Meetings','Team, board & invitations','#9ceffc'],
    ['world',Globe2,'World map','Offices & data centers','#64e8ac'],
    ['investors',Landmark,'Investors','Funding, IPO & acquisitions','#bfabff'],
    ['social',MessagesSquare,'Social',totalFollowers(s.social).toLocaleString()+' followers','#f8a7c7'],
    ['playground',FlaskConical,'Playground','Chat & create media','#64dcff'],
  ] as const
  return <div className="company-pages">
    <div className="company-profile">
      <Avatar avatar={f.avatar} color={f.color} size={65}/>
      <div><strong>{f.name}</strong><span>{f.ceo} · {s.business.removed?'Founder':'CEO'}</span>
        <span>{countryById(f.country).city} · {difficulties[f.difficulty].label}</span></div>
    </div>
    <p>{f.mission}</p>
    <div className="company-value"><span>Valuation <b>{money(valuation(s))}</b></span><span>Equity <b>{s.business.equity.toFixed(1)}%</b></span></div>
    {pages.map(([name,Icon,title,details,color])=>
      <button key={name} onClick={()=>visit(name)}>
        <Icon color={color}/><span>{title}<small>{details}</small></span><ChevronRight/>
      </button>
    )}
    <button onClick={office}><Building2 color="#ffbf82"/>Visit marketing office<ChevronRight/></button>
    <OfficeDesign founder={s.founder} apply={design}/>
    <button onClick={settings}><Settings2/>Settings & backups<ChevronRight/></button>
    <button onClick={menu}><Save/>Save & return to menu<ChevronRight/></button>
  </div>
}
