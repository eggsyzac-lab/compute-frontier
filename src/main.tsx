import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useState } from 'react'
import { Welcome } from './ui/Welcome'
import { saveGame, type Slot, type Save } from './saves'
import './styles.css'

const Game = lazy(()=>import('./Game'))
function preferences(){
  try {return localStorage.getItem('cf.sound')==='true'} catch {return false}
}
function App() {
  const [active,activate]=useState<{slot:Slot;initial:Save}|null>(null)
  const [page,setPage]=useState<'home'|'profile'|'load'>('home')
  const [audio,setAudio]=useState(preferences)
  return active?<Suspense fallback={<div className="loading"><img src="./mark.svg" width="52" alt=""/>OPENING LAB</div>}>
    <Game slot={active.slot} initial={active.initial} exit={(target,audio)=>{
      setPage(target);setAudio(audio);activate(null)
    }}/>
  </Suspense>:<Welcome initial={page} initialAudio={audio} start={(slot,initial)=>{
    void saveGame(initial,slot)
    activate({slot,initial})
  }}/>
}
createRoot(document.getElementById('root')!).render(<App/>)
