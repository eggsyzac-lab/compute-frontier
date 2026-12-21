import {levels, levelName, explanation, type Level} from '../guided/state'
import { Trophy, Infinity as Loop, SlidersHorizontal, Flag, Check } from 'lucide-react'
import { scenarios, type Options } from '.'
import { modes } from './types'
import {money} from '../ui/shared'

const choices=[
 [Flag,'Career','Nine stages'],
 [SlidersHorizontal,'Sandbox','Custom rules'],
 [Trophy,'Challenge','Six scenarios'],
 [Loop,'Endless','No deadline'],
] as const

export function Modes({o,change}:{o:Options;change:(v:Options)=>void}){
 const q=scenarios[o.scenario]
 const level=o.assistance??'beginner'
 const control=<label className="start-guidance">Assistance<select value={level} onChange={e=>change({...o,assistance:e.target.value as Level})}>{levels.map(t=><option key={t} value={t}>{levelName[t]}</option>)}</select></label>
 return <div className="setup-grid ad-setup">
   <div className="difficulty">{modes.map((mode,i)=>{
     const [Icon,label,desc]=choices[i]
     return <button key={mode} aria-pressed={o.mode===mode} onClick={()=>change({...o,mode})}>
       <Icon size={20}/><span><span>{label}</span><small>{desc}</small></span>
       {o.mode===mode&&<Check size={17}/>}
     </button>
   })}</div>
   {o.mode==='challenge'?<div>
     {control}<label>Scenario<select value={o.scenario} onChange={e=>change({...o,scenario:+e.target.value})}>
       {scenarios.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}
     </select></label>
     <div className="headquarters"><div>{q.days} days</div><p>{q.brief}</p></div>
     <p>Emergency grants are unavailable. You can keep playing in Endless after the challenge.</p>
   </div>:o.mode==='sandbox'?<div className="ad-sandbox">
    {control}<label>Capital<select value={o.funds} onChange={e=>change({...o,funds:+e.target.value})}>
     {[0,5e4,1e6,1e8,1e10,1e12].map(n=><option key={n} value={n}>{n?money(n):'Unlimited'}</option>)}</select></label>
    <label>Market<select value={o.cycle} onChange={e=>change({...o,cycle:+e.target.value})}>
     {['Recovery','Expansion','Inflation','Recession'].map((t,i)=><option key={i} value={i}>{t}</option>)}</select></label>
    <label>Rivals<select value={o.competition} onChange={e=>change({...o,competition:+e.target.value})}>
     {['Relaxed','Standard','Aggressive'].map((t,i)=><option key={i} value={i}>{t}</option>)}</select></label>
    <label>Technology<select value={Number(o.unlock)} onChange={e=>change({...o,unlock:e.target.value==='1'})}>
      <option value="0">Standard</option><option value="1">Advanced start</option></select></label>
    <p>Advanced start unlocks inference optimizations and the AGI program from day one.</p>
   </div>:<div className="cf-mode-intro">
     <h3>{o.mode==='career'?'Build your first data center':'Grow at your own pace'}</h3>
     {control}
     <p>{explanation[level]}</p>
     <button className="relax-toggle" aria-pressed={!!o.relaxed} onClick={()=>change({...o,relaxed:!o.relaxed})}>
      <b>Relaxed</b><span>{o.relaxed?'On':'Off'}</span>
     </button>
     <p>{o.relaxed?'If a day ends in debt, a grant covers the gap and leaves $2,500.':'Turn on Relaxed to cover losses when cash runs out.'}</p>
     {level==='beginner'&&<p>Construction gets 8% per month and keeps 40% in reserve. Land, new campuses and loans need your approval.</p>}
   </div>}
 </div>
}
