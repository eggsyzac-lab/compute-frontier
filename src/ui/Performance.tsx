import {useState} from 'react'
import {Activity, BatteryMedium, Gauge, ShieldCheck} from 'lucide-react'
import {qualities, recommendedGraphics, setGraphics, type Graphics} from '../graphics'
import './performance.css'

export function Performance({value,onChange}:{value:Graphics;onChange:(v:Graphics)=>void}){
  const [draft,edit]=useState(value)
  function choose(change:Partial<Graphics>){edit(d=>({...d,...change}))}
  const toggles=[
    ['battery',BatteryMedium,'Battery saver','Cap at 30 FPS and reduce effects.'],
    ['forceCanvas',ShieldCheck,'Compatibility mode','Use Canvas if the 3D view freezes.'],
    ['noParticles',Activity,'Reduce particles','Disable rack exhaust and district particles.'],
    ['noShadows',ShieldCheck,'Disable district shadows','Simplify the construction view.'],
    ['monitor',Activity,'Performance monitor','Show FPS on the facility floor.'],
  ] as const
  return <article className="cf-performance">
    <h3><Gauge size={18}/>Performance</h3>
    <fieldset><legend>Graphics quality</legend>
      {qualities.map(q=><button key={q} aria-pressed={draft.quality===q} onClick={()=>choose({quality:q})}>{q}</button>)}
    </fieldset>
    <fieldset><legend>Frame limit</legend>
      {([30,60] as const).map(fps=><button key={fps} aria-pressed={draft.fps===fps} onClick={()=>choose({fps})}>{fps} FPS</button>)}
    </fieldset>
    <fieldset><legend>Render resolution</legend>
      {([.65,.8,1] as const).map(scale=><button key={scale} aria-pressed={(draft.scale??1)===scale} onClick={()=>choose({scale})}>{Math.round(scale*100)}%</button>)}
    </fieldset>
    {toggles.map(([k,Icon,title,hint])=>
      <button key={k} className="gp-toggle" onClick={()=>choose({[k]:!draft[k]})} role="switch" aria-checked={!!draft[k]} aria-label={title}>
        <Icon size={17}/><span>{title}<small>{hint}</small></span><i/>
      </button>)}
    <div>
      <button onClick={()=>edit(recommendedGraphics())}>Recommended</button>
      <button className="gp-apply" disabled={JSON.stringify(value)===JSON.stringify(draft)} onClick={()=>{setGraphics(draft);onChange(draft)}}>Apply settings</button>
    </div>
  </article>
}
