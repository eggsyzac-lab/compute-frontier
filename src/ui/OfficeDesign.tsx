import {useState} from 'react'
import { Check, Paintbrush, X } from 'lucide-react'
import type { Founder } from '../expansion'
import { symbols } from '../logo'
import { Logo } from './Identity'

export type Decoration = Pick<Founder,'color'|'logo'|'interior'>
const designs=[
  ['original','Original','#a47760'],
  ['graphite','Graphite','#384660'],
  ['birch','Birch','#e6c291'],
  ['lagoon','Lagoon','#38888a'],
] as const

export function OfficeDesign({founder,apply}:{founder:Founder;apply:(v:Decoration)=>void}){
  const [visible,show]=useState(false)
  const [preview,update]=useState<Decoration>(founder)
  function toggle(){update(founder);show(!visible)}
  return <>
    <button onClick={toggle} aria-expanded={visible}><Paintbrush color="#ebacff"/>Office design{visible?<X/>:<Logo size={22} logo={founder.logo} color={founder.color}/>}</button>
    {visible&&<section className="office-design">
      <strong><Logo size={33} logo={preview.logo} color={preview.color}/>{founder.name}</strong>
      <h3>Wall logo</h3>
      <div>{symbols.map((title,i)=><button key={i} aria-label={title+' logo'} aria-pressed={preview.logo===i} onClick={()=>update({...preview,logo:i})}><Logo size={23} logo={i} color={preview.color}/></button>)}</div>
      <h3>Brand color</h3>
      <div>{['#49edc2','#5ddaff','#8f99ff','#c393ff','#ff80a7','#ffad62','#fff180','#bcf36c'].map((color,i)=>
        <button key={color} aria-label={['Mint','Sky','Blue','Violet','Rose','Amber','Lemon','Lime'][i]} aria-pressed={color===preview.color} onClick={()=>update({...preview,color})}><i style={{background:color}}/></button>)}</div>
      <h3>Office floors</h3>
      <div>{designs.map(([id,label,tint])=>
        <button key={id} className="choose-floor" aria-pressed={id===(preview.interior??'original')} onClick={()=>update({...preview,interior:id})}><i style={{background:tint}}/>{label}</button>)}</div>
      <p>Update your company sign, offices and marketing studio. Industrial server floors keep their raised tiles.</p>
      <button className="design-apply" onClick={()=>{
        apply({color:preview.color,logo:preview.logo,interior:preview.interior})
        show(false)
      }}><Check size={18}/>Apply design</button>
    </section>}
  </>
}
