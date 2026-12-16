export type RenderSettings = {
  quality?: 'low'|'medium'|'high'|'ultra'
  fps?: 30|60
  battery?: boolean
  forceCanvas?: boolean
  scale?:number
  noParticles?:boolean
}

// Cap the actual backing buffer, including on 3-4× density Android screens and tablets.
// A small screen doesn't necessarily mean inexpensive WebGL render targets.
const profiles = {
  low:    {ratio:1,   pixels:480000,   art:1,   weather:5,  particles:0, frames:4},
  medium: {ratio:1.4, pixels:850000,   art:1.5, weather:10, particles:5, frames:6},
  high:   {ratio:1.8, pixels:1500000,  art:2,   weather:16, particles:9, frames:8},
  ultra:  {ratio:2,   pixels:2500000,  art:2,   weather:24, particles:14,frames:8},
} as const

export function renderBudget(settings:RenderSettings){
  const quality=settings.battery||settings.forceCanvas?'low':settings.quality??'medium'
  const fps=settings.battery||settings.forceCanvas?30:settings.fps??60
  return {...profiles[quality],quality,fps,particles:settings.noParticles?0:profiles[quality].particles,scale:settings.scale??1}
}

export function pixelRatio(budget:ReturnType<typeof renderBudget>,w:number,h:number,density:number) {
  return budget.scale*Math.min(budget.ratio,density||1,Math.sqrt(budget.pixels/Math.max(w*h,1)),4096/Math.max(1,w,h))
}
