export const qualities = ['low','medium','high','ultra'] as const
export type Quality = typeof qualities[number]
export type Graphics = {quality:Quality;fps:30|60;battery:boolean;monitor:boolean;forceCanvas:boolean;scale?:.65|.8|1;noParticles?:boolean;noShadows?:boolean}
export const safeGraphics:Graphics = {quality:'low',fps:30,battery:true,monitor:false,forceCanvas:true}
export function recommendedGraphics():Graphics {
  const nav = typeof navigator==='undefined'?undefined:navigator as Navigator & {deviceMemory?:number}
  const cores=nav?.hardwareConcurrency||4, memory=nav?.deviceMemory||4
  const low=cores<=4||memory<=3
  const high=cores>=8&&memory>=8
  return {quality:low?'low':high?'high':'medium', fps:high?60:30, battery:false,monitor:false,forceCanvas:false}
}
export function readGraphics():Graphics {
  try {
    const g = JSON.parse(localStorage.getItem('cf.advanced.graphics')||'null')
    if (g&&qualities.includes(g.quality)&&(g.fps===30||g.fps===60))
      return {...([.65,.8,1].includes(g.scale)?{scale:g.scale}:{}),...(g.noParticles?{noParticles:true}:{}),...(g.noShadows?{noShadows:true}:{}),quality:g.quality,fps:g.fps,battery:!!g.battery,monitor:!!g.monitor,forceCanvas:!!g.forceCanvas}
  }catch{}
  return recommendedGraphics()
}
export function setGraphics(g:Graphics) {
  try { localStorage.setItem('cf.advanced.graphics',JSON.stringify(g)) }catch{}
}
