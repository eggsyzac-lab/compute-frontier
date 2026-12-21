import { useEffect } from 'react'
import type { MutableRefObject, Dispatch, SetStateAction } from 'react'
import type { Save } from '../saves'
import type { GameState } from './types'
import { tick } from './index'

export function interrupt(a:GameState,b:GameState){
  // Pause only opted-in lessons at decisions the player can make now.
  const g=b.guidance
  if(g?.tutorial && b.day-g.start<=365 && (
    (!!a.training&&!b.training&&!b.liveId) ||
    (a.commissions?.order?.status==='live' && b.commissions?.order?.status!=='live') ||
    b.day-g.start===365
  ))return true
  return !!((!a.works?.crisis && b.works?.crisis) ||
    (!a.discovery?.crisis && b.discovery?.crisis) ||
    (a.campaign?.result==='active' && b.campaign?.result!=='active'))
}
// Keep a single day in flight. An edit, menu, backgrounding or restore
// invalidates the computation so a late worker can never roll back a purchase.
export function useClock(snapshot:MutableRefObject<Save>,set:Dispatch<SetStateAction<Save>>,speed:Save['speed']){
  useEffect(()=>{
    if(!speed)return
    let worker:Worker|undefined
    let pending:Save|undefined
    let closed=false
    function accept(state:GameState){
      const prev=pending
      pending=undefined
      if(!prev||document.hidden||closed)return
      set(current=>current===prev?{...prev,state,speed:interrupt(prev.state,state)?0:prev.speed}:current)
    }
    function fallback(){
      worker?.terminate()
      worker=undefined
      if(pending && !closed)accept(tick(pending.state))
    }
    const invalidate=()=>{
      if(pending){worker?.terminate();worker=undefined;pending=undefined}
    }
    let attempted=false
    const timer=window.setInterval(()=>{
      if(document.hidden||pending)return
      pending=snapshot.current
      try{
        if(!attempted){
          attempted=true
          worker=new Worker(new URL('./day.worker.ts',import.meta.url),{type:'module'})
          worker.onmessage=event=>accept(event.data)
          worker.onmessageerror=worker.onerror=fallback
        }
        if(worker)worker.postMessage(pending.state)
        else fallback()
      }catch{fallback()}
    },4000/speed)
    function visibility(){
      if(document.hidden&&pending){invalidate();attempted=false}
    }
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      closed=true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',visibility)
      worker?.terminate()
    }
  },[speed])
}
