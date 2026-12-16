import { Trophy, Infinity as Loop, SlidersHorizontal, Flag } from 'lucide-react'
import { scenarios, type Options } from '.'
import { modes } from './types'
import {money} from '../ui/shared'

const choices=[
 [Flag,'Career','Start with an empty room. Grow through nine corporate milestones.'],
 [SlidersHorizontal,'Sandbox','Set the budget, research, economy and rivals.'],
 [Trophy,'Challenge','Take on a time-limited contract or rescue a troubled lab.'],
 [Loop,'Endless','Build a company at your own pace. No deadline or finish line.'],
] as const
export function Modes({o,change}:{o:Options;change:(v:Options)=>void}){
 const q=scenarios[o.scenario]
 return <div className="setup-grid ad-setup">
   <div className="difficulty">{modes.map((mode,i)=>{
     const [Icon,label,desc]=choices[i]
     return <button key={mode} aria-pressed={o.mode===mode} onClick={()=>change({...o,mode})}><Icon size={19}/><span>{label}</span><small>{desc}</small></button>
   })}</div>
   {o.mode==='challenge'?<div>
     <label>Scenario<select value={o.scenario} onChange={e=>change({...o,scenario:+e.target.value})}>
       {scenarios.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}
     </select></label>
     <div className="headquarters"><div>{q.days} days</div><p>{q.brief}</p></div>
     <small>Emergency grants are unavailable. Keep playing in Endless after the challenge.</small>
   </div>:o.mode==='sandbox'?<div className="ad-sandbox">
    <label>Capital<select value={o.funds} onChange={e=>change({...o,funds:+e.target.value})}>
     {[0,5e4,1e6,1e8,1e10,1e12].map(n=><option key={n} value={n}>{n?money(n):'Unlimited'}</option>)}</select></label>
    <label>Market<select value={o.cycle} onChange={e=>change({...o,cycle:+e.target.value})}>
     {['Recovery','Expansion','Inflation','Recession'].map((t,i)=><option key={i} value={i}>{t}</option>)}</select></label>
    <label>Rivals<select value={o.competition} onChange={e=>change({...o,competition:+e.target.value})}>
     {['Relaxed','Standard','Aggressive'].map((t,i)=><option key={i} value={i}>{t}</option>)}</select></label>
    <label>Technology<select value={Number(o.unlock)} onChange={e=>change({...o,unlock:e.target.value==='1'})}>
      <option value="0">Standard</option><option value="1">Advanced start</option></select></label>
   </div>:<div>
     <h3>{o.mode==='career'?'From garage to conglomerate':'An open future'}</h3>
     <div className="headquarters"><div>Construction managers</div><p>Your team may improve existing sites with up to 8% of cash per month, keeping 40% in reserve. Set your own limits in Construction.</p></div>
     <p>Only you can buy land, open campuses or borrow money. Major incidents pause the clock.</p>
   </div>}
 </div>
}
