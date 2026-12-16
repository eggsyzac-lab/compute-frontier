import { drawLogo } from '../logo'
import type { Founder } from '../expansion'
import { iso, tools, type Point } from './site'
import type { Barrier, Plan, Prop } from './plans'

// Each role has its own second stop, keeping the aisles clear during breaks.
export const marketingBreaks:Point[] = [
  [1.4,5.6],[3.2,3.4],[2.4,6.8],[5,6.8],[7.2,3.2],[9,3.4],
]

// Dedicated creative floor. Its footprint and props stay fixed as the company
// grows so a new hire only adds a walking sprite, never a new room texture.
export function marketingPlan(level:number): Plan {
  const props: Prop[] = [], barriers: Barrier[] = []
  function place(kind:Prop['kind'], x:number, y:number, w:number, h:number, flip=false) {
    props.push({kind, x, y, w, h, flip, raised:0})
    barriers.push([x - w/2, y - h/2, x + w/2, y + h/2])
  }

  // Live studio. A presenter can walk behind the desk from either end.
  place('palm',.5,.5,.45,.45)
  place('broadcast',1.76,2.54,.77,2.56,true)
  place('camera',3.39,2.81,.52,.52)
  place('ring',2.96,1.17,.55,.55)
  place('ring',2.74,4.09,.55,.55)
  place('palm',.55,4.45,.45,.45)
  // Editing stations under the city windows.
  for(const x of [4.5,6.36,8.22]){
    place(x===6.36?'desk':'editor',x,.92,1.74,.88)
    place('seat',x,1.8,.48,.48)
  }
  place('palm',9.36,.6,.45,.45)
  // The rear path connects the strategy table to the editor aisle.
  place('stats',5.98,4.58,2.41,.45)
  place('lounge',8.42,4.97,2.28,.9)
  place('table',7.65,6.34,1.65,.96)
  place('palm',9.32,6.29,.45,.45)
  place('seat',6.34,6.36,.48,.48)
  place('seat',7.58,7.3,.48,.48)
  place('coffee',.54,5.79,.84,1.75,true)
  place('lounge',3.23,7.73,2.28,.9)
  place('lamp',1.74,7.83,.29,.29)
  place('palm',4.84,7.89,.45,.45)
  place('palm',9.41,7.72,.45,.45)

  return {
    level, marketing:true, hq:true, industrial:false, w:9.84, h:8.46,
    props, barriers, slots:[], start:[4.3,4.82], meeting:[[6,5.5],[8.54,7.34]],
    // One place per role, in social, creator, community, growth, PR and CMO order.
    stations:[[4.04,1.86],[.9,2.66],[5.86,1.86],[7.7,1.86],[5.84,5.48],[8.4,7.35]],
  }
}

type Pen = CanvasRenderingContext2D
const navy=['#496787','#243353','#17233e'] as const
const steel=['#b8dced','#65829d','#354d6f'] as const
const maple=['#f9d6a6','#c68365','#80525d'] as const

/** Acoustic treatment, company logo and sound bars behind the presenter. */
export function drawStudioWall(c:Pen, length:number, founder:Founder) {
  const {grad,rect,light,line,halo}=tools(c)
  const {color,logo,name}=founder
  const x=length-278
  rect(x,-128,278,128,grad(x,0,length,0,'#391f56','#172546','#20214f','#433465'))
  // Felt panels with narrow, angled seams.
  for(let i=0;i<22;i++){
    const u=x+8+i*12
    line('#e6a8ff26',1.4,[u,-125],[u,-16])
    line('#0d132c',1,[u+2,-125],[u+2,-16])
  }
  for(const u of [x+6,length-11]){
    rect(u-4,-126,11,118,'#141932')
    light(u,-125,3,113,'#f68ff9')
    rect(u,-125,1.1,112,'white')
  }
  const mid=x+139
  halo(mid,-72,94,'#ad60ff60')
  for(const side of [-1,1]) for(let i=0;i<10;i++){
    const amp=5+Math.abs(Math.sin(i*.89+.28*side))*Math.sin(i*.29)*16
    const u=mid+side*(37+i*8)
    line(i%4===0?'#fb8cd2':color,3.6,[u,-83-amp],[u,-83+amp])
  }
  c.save()
  c.translate(mid,-83)
  c.shadowColor=color
  c.shadowBlur=14
  drawLogo(c,logo,color)
  c.restore()
  c.save()
  c.font='800 21px sans-serif'
  c.textAlign='center'
  c.fillStyle='#fff8f4'
  c.fillText(name,mid,-33,207)
  c.restore()
  light(x+18,-16,242,1.8,color)
}

/** The light pools and colored inlays are part of the static floor bake. */
export function drawStudioFloor(c:Pen,founder:Founder) {
  const {grad,oval,line,area,halo}=tools(c)
  function mat(x:number,y:number,w:number,h:number,color:string) {
    const corners=[iso(x,y),iso(x+w,y),iso(x+w,y+h),iso(x,y+h)]
    area(color,...corners)
    line('#bacafe84',2,...corners,corners[0])
    for(let i=.2;i<w-.05;i+=.37) line('#e7e5ff0e',2,iso(x+i,y),iso(x+i,y+h))
  }
  mat(.15,.21,3.34,4.46,'#272347')
  mat(3.55,.21,5.9,2.53,'#293a54')
  mat(4.93,4.18,4.58,3.91,'#2e3652')
  // Low illuminated oval soundstage, a matching pair of metal rims.
  const [x,y]=iso(1.87,2.57)
  oval(x,y+6,158,79,'#131f39')
  oval(x,y+4,158,79,'#ef84d5')
  oval(x,y+2,158,79,'#202346')
  oval(x,y,158,79,grad(x-158,y-79,x+158,y+79,'#262747','#654079','#363e70'))
  oval(x,y,149,74,'#a57ec0')
  oval(x,y,147.2,73,'#353255')
  halo(x-64,y-15,110,'#a055e14f')
  halo(x+83,y-38,98,founder.color+'26')
  for(const u of [4.5,6.36,8.22])halo(...iso(u,1.11,5),93,'#4bb9fb66')
  halo(...iso(6,4.62,12),112,'#a0a3ff61')
  // Signal marks along the team entrance.
  for(let i=0;i<3;i++){
    const x=1.36+i*.27
    line('#f2dccaa8',3,iso(x,7.14),iso(x+.12,6.93),iso(x,6.72))
  }
}

type StudioProp = 'broadcast'|'ring'|'camera'|'editor'|'stats'
export function drawStudioProp(c:Pen,kind:StudioProp,founder:Founder){
  const {box,line,area,oval,grad,rect,light,halo}=tools(c)
  const color=founder.color
  if(kind==='broadcast'){
    // Facing the camera, with two boom mics and a backlit on-air sign.
    box(-1.16,-.31,0,2.32,.62,4,...navy)
    box(-1.08,-.29,4,2.16,.58,24,'#9f6279','#773d5d','#492f52')
    for(let i=0;i<20;i++)line('#f3a66f66',2.8,iso(-1.02+i*.107,.3,5),iso(-1.02+i*.107,.3,26))
    box(-1.21,-.33,25,2.42,.69,4,...navy)
    box(-1.28,-.39,29,2.56,.78,3,...maple)
    line('#ffd39e',1.3,iso(-1.25,.4,31),iso(1.25,.4,31))
    line(color,1.6,iso(-1.17,.37,25.5),iso(1.17,.37,25.5))
    c.save()
    c.transform(-1,-.5,0,1,...iso(.55,.39,23))
    rect(-2,-1,65,19,'#170f27')
    light(0,1,61,15,'#f33163')
    c.font='900 12px sans-serif'
    c.fillStyle='#fff5f8'
    c.fillText('ON AIR',8,13,48)
    c.restore()
    for(const side of [-1,1]){
      const u=side*1.08
      oval(...iso(u,.06,32),5,2.6,'#283657')
      for(const [col,width] of [['#12162e',3.5],['#b5bcd1',.9]] as const){
        line(col,width,iso(u,.06,33),iso(u,.05,42),iso(u*.81,.08,51),iso(u*.6,-.09,51))
      }
      line('#111d35',6,iso(u*.62,-.07,52),iso(u*.53,-.13,47))
      line('#718bab',1.5,iso(u*.59,-.06,51),iso(u*.56,-.08,49))
      oval(...iso(u*.52,-.13,47),2.5,2.5,'#344867')
    }
    box(-.28,-.11,32,.56,.35,1,...navy)
    box(-.25,-.12,33,.5,.03,15,...steel)
    c.save()
    c.translate(...iso(0,-.08,41))
    c.scale(-.24,.24)
    drawLogo(c,founder.logo,'#173c5d')
    c.restore()
    return
  }
  if(kind==='camera'||kind==='ring'){
    const ring=kind==='ring'
    const height=ring?52:38
    for(const [x,y] of [[-11,6],[0,-6],[13,4]]){
      line('#152638',3.6,[x,y],[0,-height*.6])
      line('#819ac1',1.1,[x+.7,y],[.7,-height*.6])
      oval(x,y,2.8,1.6,'#02091b')
    }
    line('#192c4b',4,[0,-height*.55],[0,-height])
    line('#9db6d1',1.4,[.9,-height*.55],[.9,-height])
    if(ring){
      halo(0,-65,55,'#fcb4ea6b')
      c.save()
      c.transform(.8,-.46,0,1,0,-68)
      for(const [width,col] of [[9,'#13172e'],[6,'#ffbad5'],[3.8,'#fff7ed']] as const){
        c.lineWidth=width
        c.strokeStyle=col
        c.beginPath();c.arc(0,0,17,0,Math.PI*2);c.stroke()
      }
      rect(-2,8,4,10,'#142648')
      rect(-5,-2,10,13,'#19243f')
      rect(-4,-1,8,11,'#8ac6e8')
      c.restore()
    } else {
      box(-.19,-.13,34,.4,.26,17,...navy)
      box(-.08,-.04,50,.2,.08,5,...steel)
      box(-.13,-.07,53,.3,.14,4,...navy)
      line('#132039',13,iso(-.2,0,43),iso(-.45,0,43))
      line('#536382',14,iso(-.41,0,43),iso(-.47,0,43))
      oval(...iso(-.47,0,43),4.6,7,'#10233a',.3)
      c.save()
      c.transform(.9,-.5,0,1,...iso(.21,.11,49))
      rect(1,1,10,10,'#5669b4')
      rect(2,6,8,4,'#cfa8e4')
      rect(2,2,3,2,'#ff4d64')
      c.restore()
      light(-3,-55,4,2,'#ff3955')
    }
    return
  }
  if(kind==='editor'){
    for(const u of [-.77,.66]) box(u,-.31,0,.1,.62,26,...steel)
    box(-.81,-.29,12,1.57,.05,15,...navy)
    box(-.87,-.44,24,1.74,.88,5,...navy)
    box(-.87,-.44,29,1.74,.88,2,...maple)
    line('#fdcb99',1.3,iso(-.87,.44,31),iso(.87,.44,31))
    box(-.15,-.33,31,.3,.23,2,...navy)
    box(-.06,-.25,32,.12,.08,14,...steel)
    box(-.65,-.32,36,1.3,.065,35,...navy)
    // Cut preview, effects rack, waveforms and a multi-track timeline.
    c.save()
    c.transform(1,.5,0,1,...iso(-.65,-.25,71))
    rect(2,2,69,31,'#162041')
    rect(3,3,41,18,grad(0,3,0,20,'#5059cc','#fa96b1','#ffd565'))
    oval(30,11,5,5,'#ffe8ad')
    area('#4b337b',[3,17],[14,10],[25,17],[32,14],[44,20],[3,21])
    area('#152c60',[3,19],[12,15],[26,19],[34,16],[44,20],[44,21],[3,21])
    rect(46,3,23,18,'#253961')
    for(let j=0;j<4;j++)rect(47,5+4*j,8+(9*j)%14,1.7,j%2?color:'#81b7ec')
    for(let j=0;j<3;j++){
      rect(3,23+3*j,62,1.8,'#425486')
      rect(4+6*j,23+3*j,12+j*5,1.8,j===0?'#f08ec6':color)
      rect(38+3*j,23+3*j,14,1.8,'#9a9afb')
    }
    rect(19,22,1,10,'#fff')
    c.restore()
    box(-.36,.04,31,.59,.22,1.4,...navy)
    for(let j=0;j<3;j++)line('#80a1d4',1.4,iso(-.34,.08+j*.066,33),iso(.19,.08+j*.066,33))
    oval(...iso(.43,.17,32),5,3,'#15254f')
    oval(...iso(.43,.17,33),4,2.6,'#c2e5fe')
    box(-.74,.12,31,.17,.14,9,...steel)
    box(-.74,.12,40,.17,.14,2,...navy)
    return
  }
  if(kind==='stats'){
    for(const x of [-.9,.9]){
      box(x-.04,-.2,1,.12,.4,3,...navy)
      line('#1b2f51',5,iso(x,0,2),iso(x,0,44))
      line('#9fb3ce',1.5,iso(x+.02,0,2),iso(x+.02,0,17))
    }
    box(-1.2,-.09,17,2.4,.18,77,...navy)
    c.save()
    c.transform(1,.5,0,1,...iso(-1.2,.1,94))
    rect(2,2,130,72,grad(0,0,127,74,'#14274c','#261d47'))
    c.font='bold 11px sans-serif'
    c.fillStyle='#e7fbff'
    c.fillText('MARKETING',10,16)
    for(let i=0;i<3;i++)oval(113+6*i,12,1.7,1.7,i?color:'#ec90c2')
    for(let j=0;j<4;j++)line('#adc5ff33',1,[9,27+j*11],[78,27+j*11])
    const graph:Point[]=[[10,55],[23,45],[32,47],[41,39],[53,42],[65,31],[77,27]]
    area(grad(0,31,0,62,color+'76',color+'00'),...graph,[77,62],[10,62])
    line(color,2.7,...graph)
    line('#ff99b8',1.6,[10,58],[19,54],[30,57],[43,52],[52,48],[66,50],[77,44])
    for(const [start,end,tint] of [[0,2.78,color],[2.92,4.21,'#f585b4'],[4.35,6.13,'#8276fd']] as const){
      c.lineCap='butt'
      c.strokeStyle=tint
      c.lineWidth=7
      c.beginPath();c.arc(104,43,15,start,end);c.stroke()
    }
    area('#ff92b4',[104,49],[97,42],[99,38],[104,40],[109,38],[111,42])
    c.restore()
  }
}
