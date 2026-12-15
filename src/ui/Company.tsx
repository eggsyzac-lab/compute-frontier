import { BriefcaseBusiness, FlaskConical, Globe2, Landmark, MessagesSquare, Presentation, ChevronRight, Save, Settings2 } from 'lucide-react'
import { Avatar } from './Identity'
import type { GameState } from '../sim/types'
import { countryById, valuation } from '../business'
import { money } from './shared'
import { difficulties } from '../expansion'
import { totalFollowers } from '../social'

export type AppName = 'ceo'|'investors'|'meetings'|'world'|'social'|'playground'|'launch'

export function Company({state:s,visit,settings,menu}:{
  state:GameState;visit:(v:AppName)=>void;settings:()=>void;menu:()=>void
}){
  const f=s.founder
  const pages=[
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
    <button onClick={settings}><Settings2/>Settings & backups<ChevronRight/></button>
    <button onClick={menu}><Save/>Save & return to menu<ChevronRight/></button>
  </div>
}
