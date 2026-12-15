type Point = {x:number,y:number}
export interface ViewInput {
  move(x:number,y:number):void
  zoomBy(ratio:number,x?:number,y?:number):void
  tap(x:number,y:number):void
}

// Handle coalesced Pointer Events in CSS pixels, independent of the WebGL backing
// resolution. Pointer capture prevents a pan ending on the HUD becoming a tap.
export function bindControls(el:HTMLElement, view:ViewInput) {
  const pointers = new Map<number,Point>()
  const abort = new AbortController()
  const options = {signal:abort.signal}
  let start:Point | null=null
  const local=(e:MouseEvent)=>{
    const rect=el.getBoundingClientRect()
    return {x:e.clientX-rect.left,y:e.clientY-rect.top}
  }
  const span=()=>{
    const [a,b]=pointers.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0 || pointers.size===2)return
    el.setPointerCapture(e.pointerId)
    const p=local(e)
    start=pointers.size?null:p
    pointers.set(e.pointerId,p)
  },options)
  el.addEventListener('pointermove',e=>{
    const prev=pointers.get(e.pointerId)
    if(!prev)return
    const p=local(e)
    if(pointers.size===2){
      const a=span()
      pointers.set(e.pointerId,p)
      const b=span()
      view.move(b.x-a.x,b.y-a.y)
      if(a.d>5&&b.d>5)view.zoomBy(b.d/a.d,b.x,b.y)
    }else{
      if(start&&Math.hypot(p.x-start.x,p.y-start.y)<6)return
      start=null; pointers.set(e.pointerId,p)
      view.move(p.x-prev.x,p.y-prev.y)
    }
  },options)
  el.addEventListener('pointerup',e=>{
    if(!pointers.delete(e.pointerId))return
    const p=local(e)
    if(start&&Math.hypot(p.x-start.x,p.y-start.y)<8)view.tap(p.x,p.y)
    start=null
  },options)
  for(const name of ['pointercancel','lostpointercapture'] as const)
    el.addEventListener(name,e=>{if(pointers.delete(e.pointerId)) start=null},options)
  el.addEventListener('wheel',e=>{
    e.preventDefault()
    const p=local(e)
    view.zoomBy(Math.exp(-Math.sign(e.deltaY)*.12),p.x,p.y)
  },{...options,passive:false})
  return ()=>abort.abort()
}
