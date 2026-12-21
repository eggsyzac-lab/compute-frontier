import {copy} from "./sim/world"
import { createRoot } from 'react-dom/client'
import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { Welcome } from './ui/Welcome'
import type { Slot, Save } from './saves'
import { running, interruptedSlot } from './recovery'
import { safeGraphics, setGraphics } from './graphics'
import './styles.css'

const Academy=lazy(()=>import('./academy/Academy'))
const Game = lazy(()=>import('./Game'))
function preferences(){
  try {return localStorage.getItem('cf.advanced.sound')==='true'} catch {return false}
}
class RecoveryBoundary extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <section className="loading">
      <strong>The game stopped unexpectedly.</strong>
      <span>Reopen your last autosave paused or choose a backup.</span>
      <button className="setting-button" onClick={()=>{setGraphics(safeGraphics);location.reload()}}>Restart with safe graphics</button>
    </section>
  }
}
function App() {
  const [guide,showGuide]=useState(false)
  const [active,activate]=useState<{slot:Slot;initial:Save;real?:Save}|null>(null)
  const [page,setPage]=useState<'home'|'profile'|'load'>('home')
  const [audio,setAudio]=useState(preferences)
  const [recovery,setRecovery]=useState(interruptedSlot)
  return active?<RecoveryBoundary><Suspense fallback={<div className="loading"><img src="./mark.svg" width="52" alt=""/>OPENING CAMPUS</div>}>
    <Game key={active.real?'practice':'company'} practice={!!active.real} switchCopy={snapshot=>{
      if(active.real)activate({slot:active.slot,initial:active.real})
      else activate({slot:active.slot,initial:copy(snapshot),real:snapshot})
    }} slot={active.slot} initial={active.initial} exit={(target,audio)=>{
      running(null);setRecovery(null);setPage(target);setAudio(audio);activate(null)
    }}/>
  </Suspense></RecoveryBoundary>:<>
    {guide&&<Suspense fallback={<div className="loading">OPENING ACADEMY</div>}><Academy close={()=>showGuide(false)}/></Suspense>}
    <div style={{display:'contents'}} inert={guide}><Welcome onAcademy={()=>showGuide(true)} initial={page} initialAudio={audio} recovery={recovery} start={(slot,initial)=>{
    running(slot)
    activate({slot,initial})
  }}/></div></>
}
createRoot(document.getElementById('root')!).render(<App/>)
