export const symbols = ['Stack','Orbit','Bolt','Spark','Flame','Summit'] as const
export function drawLogo(c:CanvasRenderingContext2D,logo:number,color:string) {
  c.save()
  c.fillStyle=color
  c.strokeStyle=color
  c.lineCap='round'
  c.lineJoin='round'
  const path=(d:string)=>c.fill(new Path2D(d))
  switch(logo){
    case 1:
      c.beginPath();c.arc(0,0,15,0,Math.PI*2);c.fill()
      c.lineWidth=3;c.beginPath();c.ellipse(0,0,24,6,-.58,0,Math.PI*2);c.stroke()
      c.fillStyle='#081128';path('M-16 8 Q-9 14 16 -8 Q-9 18 -16 12Z')
      break
    case 2:path('M2 -21 H16 L4 -4 H17 L-10 23 L-4 5 H-18 Z');break
    case 3:path('M-3 -22 Q0 -1 19 3 Q0 5 -3 23 Q-6 5 -23 3 Q-6 0 -3 -22 Z M15 -23 Q15 -16 23 -14 Q16 -13 15 -5 Q13 -13 6 -14 Q14 -15 15 -23Z');break
    case 4:path('M-12 17 C-24 3 -2 -5 -5 -23 Q7 -17 7 -2 Q12 -5 12 -12 C22 -2 20 14 5 20 Q11 11 2 4 Q1 12 -5 15 Q-7 17 -4 21 Z');break
    case 5:path('M-23 16 L-6 -17 L1 -4 L8 -14 L24 16 H12 L8 6 L2 16 H-7 L-2 6 L-6 0 L-13 16 Z');break
    default:
      path('M0 -22 L21 -11 L0 0 L-21 -11Z M-21 -6 L-2 4 V12 L-21 1 Z M-21 5 L-2 16 V23 L-21 12 Z')
      c.globalAlpha=.8
      path('M21 -6 L2 4 V12 L21 1 Z M21 5 L2 16 V23 L21 12 Z')
  }
  c.restore()
}
