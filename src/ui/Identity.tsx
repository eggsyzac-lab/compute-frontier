import { useLayoutEffect, useRef } from 'react'
import { drawPortrait } from '../game/people'
import { drawLogo } from '../logo'

interface Badge { size:number; color:string }
export function Logo({logo,color,size}: Badge & {logo:number}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const c=canvas.current!.getContext('2d')!
    c.setTransform(3,0,0,3,72,72)
    c.clearRect(-24,-24,48,48)
    drawLogo(c,logo,color)
  },[logo,color])
  return <canvas aria-hidden="true" ref={canvas} width={144} height={144} style={{width:size,height:size,flexShrink:0}}/>
}
export function Avatar({avatar,color,size}: Badge & {avatar:number}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const c=canvas.current!.getContext('2d')!
    c.setTransform(2,0,0,2,0,0)
    c.clearRect(0,0,96,96)
    drawPortrait(c,avatar,color)
  },[avatar,color])
  return <canvas aria-hidden="true" ref={canvas} width={192} height={192} style={{width:size,height:size,flexShrink:0}}/>
}
