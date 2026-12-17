import {modes as guidance, type Guidance} from '../progression'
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

// A compact side elevation of the first hardware growing into a campus.
// Paths and individual vents share a single viewBox across screen sizes.
function Elevation({endless}:{endless:boolean}){
  const heights = endless ? [34,62,86,62,86,62,34] : [20,20,34,48,62,76,90]
  return <svg className="cf-elevation" viewBox="0 0 370 112" fill="none" aria-hidden="true">
    <path d="M0 102H370M0 82H370M0 62H370M0 42H370M0 22H370" stroke="#476069" strokeOpacity=".5" strokeDasharray="2 4"/>
    <path d="M0 104h370" stroke="#708286"/>
    {heights.map((height,i)=><g key={i} transform={'translate('+(8+i*51)+' '+(101-height)+')'}>
      <path d={`M0 0l10-6h36L36 0Z`} fill="#617680" stroke="#a1b7bc"/>
      <path d={`M36 0l10-6v${height}l-10 6Z`} fill="#142127" stroke="#6b8087"/>
      <rect width="36" height={height} fill="#22323b" stroke="#a1b7bc"/>
      {Array.from({length:Math.floor((height-5)/7)},(_,n)=>
        <g key={n} transform={'translate(4 '+(5+7*n)+')'}>
          <rect width="28" height="5" fill="#0e171c"/>
          <path stroke="#41515b" strokeWidth="2" d="M2 2.5h17"/>
          <path stroke={i===6||endless?'#ff8b48':'#71e6c1'} strokeWidth="2.5" d="M23 2.5h3"/>
        </g>)}
    </g>)}
  </svg>
}
export function Modes({o,change}:{o:Options;change:(v:Options)=>void}){
 const q=scenarios[o.scenario]
 return <div className="setup-grid ad-setup">
   <div className="difficulty">{modes.map((mode,i)=>{
     const [Icon,label,desc]=choices[i]
     return <button key={mode} aria-pressed={o.mode===mode} onClick={()=>change({...o,mode})}>
       <Icon size={20}/><span><span>{label}</span><small>{desc}</small></span>
       {o.mode===mode&&<Check size={17}/>}
     </button>
   })}</div>
   {o.mode==='challenge'?<div>
     <label>Scenario<select value={o.scenario} onChange={e=>change({...o,scenario:+e.target.value})}>
       {scenarios.map((item,i)=><option key={item.name} value={i}>{item.name}</option>)}
     </select></label>
     <div className="headquarters"><div>{q.days} days</div><p>{q.brief}</p></div>
     <p>Emergency grants are unavailable. You can keep playing in Endless after the challenge.</p>
   </div>:o.mode==='sandbox'?<div className="ad-sandbox">
    <label>Capital<select value={o.funds} onChange={e=>change({...o,funds:+e.target.value})}>
     {[0,5e4,1e6,1e8,1e10,1e12].map(n=><option key={n} value={n}>{n?money(n):'Unlimited'}</option>)}</select></label>
    <label>Market<select value={o.cycle} onChange={e=>change({...o,cycle:+e.target.value})}>
     {['Recovery','Expansion','Inflation','Recession'].map((t,i)=><option key={i} value={i}>{t}</option>)}</select></label>
    <label>Rivals<select value={o.competition} onChange={e=>change({...o,competition:+e.target.value})}>
     {['Relaxed','Standard','Aggressive'].map((t,i)=><option key={i} value={i}>{t}</option>)}</select></label>
    <label>Technology<select value={Number(o.unlock)} onChange={e=>change({...o,unlock:e.target.value==='1'})}>
      <option value="0">Standard</option><option value="1">Advanced start</option></select></label>
    <p>Advanced start unlocks inference optimizations and the AGI program from day one.</p>
   </div>:<div className="cf-mode-intro">
     <label className="start-guidance">Coaching<select value={o.guidance??(o.mode==='career'?'Guided':'Experienced')} onChange={e=>change({...o,guidance:e.target.value as Guidance})}>{guidance.map(t=><option key={t} value={t}>{t}</option>)}</select></label>
     <p>{{Guided:'Follow highlighted controls to a paying client and your first launch.',Experienced:'Show occasional goals without highlighting the controls.',Expert:'Keep guidance hidden until you ask for it.'}[o.guidance??(o.mode==='career'?'Guided':'Experienced')]}</p>
     <h3>{o.mode==='career'?'Build your first data center':'Grow at your own pace'}</h3>
     <p>{o.mode==='career'?'Start with a client or build a model. New divisions open as your audience grows. You can change coaching in Menu.':'Experiment with power, staffing and research. Keep expanding across borders for as long as you like.'}</p>
     <p>Managers may spend up to 8% each month, with 40% in reserve. Only you can buy land, open campuses or borrow.</p>
   </div>}
 </div>
}
