import {createContext,useContext,useLayoutEffect,useRef,useState,type UIEvent} from 'react'
import {ChevronLeft} from 'lucide-react'

export const Trail=createContext<null|(()=>void)>(null)
export function Previous(){
 const back=useContext(Trail)
 return back?<button className="cf-previous" aria-label="Back to previous screen" title="Back to previous screen" onClick={back}><ChevronLeft size={20}/></button>:null
}

// Routes hold only UI state. Never rewind the company, clock or permissions.
// Keep at most one entry per destination to avoid loops between linked screens.
interface Frame<T> {key:string;view:T;offsets:Record<string,[number,number]>}
const scrollAreas='.panel-scroll,.lead-layout>*,.guide45-scroll,.guide45-body nav,.gx-content,.gx-grid,.gx-brief,.gx-body,.co-scroll article,[data-nav-scroll]'
export function useTrail<T extends {detail?:string}>(key:string,view:T,restore:(v:T)=>void){
 const previous=useRef<Frame<T>[]>([])
 const active=useRef<Frame<T>>({key,view,offsets:{}})
 const restoring=useRef<Frame<T>|null>(null)
 const [canBack,enable]=useState(false)
 useLayoutEffect(()=>{
   const detail=(e:Event)=>{
    const d=(e as CustomEvent).detail
    if(typeof d==='string')active.current.view={...active.current.view,detail:d}
   }
   window.addEventListener('cf:detail',detail)
   return ()=>window.removeEventListener('cf:detail',detail)
 },[])
 useLayoutEffect(()=>{
   if(active.current.key===key)return
   const stack=previous.current
   const old=active.current
   const frame=restoring.current
   restoring.current=null
   if(!key)stack.length=0
   else if(!frame&&old.key){
    const found=stack.findIndex(x=>x.key===key)
    if(found>=0) stack.splice(found,1)
    stack.push(old)
    if(stack.length>16)stack.shift()
   }
   enable(stack.length>0)
   active.current={key,view,offsets:frame?.offsets??{}}
   if(!frame||!Object.keys(frame.offsets).length)return
   // Lazy departments may mount a frame later. Stop as soon as scrolling is restored.
   let animation=0,attempt=0
   function apply(){
     const areas=document.querySelectorAll<HTMLElement>(scrollAreas)
     let ready=true
     for(const [id,[left,top]] of Object.entries(frame!.offsets)){
       const area=areas[+id]
       if(!area){ready=false;continue}
       area.scrollLeft=left
       area.scrollTop=top
       if(Math.abs(area.scrollTop-top)>1)ready=false
     }
     if(!ready&&++attempt<12)animation=requestAnimationFrame(apply)
   }
   apply()
   return ()=>cancelAnimationFrame(animation)
 },[key])
 function remember(e:UIEvent){
  const el=e.target as HTMLElement
  if(!el.matches?.(scrollAreas))return
  const id=Array.from(document.querySelectorAll(scrollAreas)).indexOf(el)
  if(id>=0)active.current.offsets[id]=[el.scrollLeft,el.scrollTop]
 }
 function back(){
  if(restoring.current)return true
  const frame=previous.current.pop()
  if(!frame)return false
  restoring.current=frame
  restore(frame.view)
  return true
 }
 return {back,remember,canBack}
}
