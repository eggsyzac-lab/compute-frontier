import { diagnostics, labPlate, testBays, ventPanel } from './testBay'
import { drawLogo } from '../logo'
import type { Founder } from '../expansion'
import { iso, tools, drawSite, foundationShadow, wallShade } from './site'
import type { Plan, Prop } from './plans'
import { drawDesk } from './people'
import { drawEquipment } from './equipment'
import { drawStudioFloor, drawStudioWall, drawStudioProp } from './marketingRoom'

type Pen = CanvasRenderingContext2D

function sign(c:Pen,founder:Founder,w:number,h:number) {
  const {rect,grad,light}=tools(c)
  const {color,name,logo}=founder
  rect(2,4,w,h,'#050d1f8c')
  rect(0,0,w,h,'#0c1b36')
  rect(1,1,w-2,h-2,grad(0,0,w,h,'#243f5a','#152840','#0d1c34'))
  rect(0,0,w,1.5,'#bddcee91')
  light(4,h-4,w-8,2,color)
  c.save()
  const icon=Math.min(h*.64,w*.225)
  c.translate(8+icon/2,h*.46);c.scale(icon/48,icon/48)
  c.shadowColor=color;c.shadowBlur=11
  drawLogo(c,logo,color)
  c.restore()
  c.save()
  c.fillStyle='#edfbff';c.font='800 '+Math.min(23,h*.4)+'px sans-serif'
  c.textBaseline='middle';c.shadowColor=color;c.shadowBlur=8
  c.fillText(name,icon+17,h*.47,w-icon-26)
  c.restore()
}

/** A hand-built skyline in the local coordinates of a tilted wall. */
function skyline(c:Pen,w:number,h:number,seed:number) {
  const {rect,grad,line,oval,halo,area,light}=tools(c)
  c.save()
  c.beginPath();c.rect(0,0,w,h);c.clip()
  rect(0,0,w,h,grad(0,0,0,h,'#143187','#6053bb','#fc879b','#ffcb89','#acd6ed'))
  let s=seed
  const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
  const sun=w*.71
  halo(sun,h*.44,h*.8,'#ff8b8dc0')
  oval(sun,h*.44,h*.15,h*.15,'#ffe7a7')
  for(let i=0;i<24;i++)rect(rand()*w,rand()*h*.45,rand()*17+3,1,'#f5a4c25c')
  // Draw the city without a skewed clip mask on every tiny window.
  c.restore()
  for(let row=0;row<3;row++) {
    let x=-5
    while(x<w){
      const wd=7+rand()*(8+row*6)
      const y=h*(.18+row*.19+rand()*.48)
      const col=['#725795','#373c7c','#172959'][row]
      const left=Math.max(0,x), right=Math.min(w,x+wd)
      if(y<h){
        rect(left,y,right-left,h-y,col)
        rect(Math.max(left,right-4),y,Math.min(4,right-left),h-y,'#161e5070')
      }
      if(rand()<.45) {
        const mast=x+wd*.4
        if(mast>2&&mast<w-2&&y<h-1) {
          rect(left+3,y-3,Math.max(0,right-left-6),4,col)
          const top=Math.max(1,y-11)
          line(col,1,[mast,y-3],[mast,top])
          oval(mast,top,1,1,'#ff7f8e')
        }
      }
      if(row>0) {
        for(let j=y+3;j<h;j+=4)for(let i=x+2;i<x+wd-2;i+=4){
          const r=rand()
          if(r<.61&&i>0&&i<w-2&&j<h-2) rect(i,j,2,1.8,r<.25?'#ffd192db':'#9beaff9c')
        }
        if(rand()<.16&&x>11&&x<w-13&&y<h-4)light(x+1,y+2,1,Math.min(h*.28,h-y-2),'#71edff')
      }
      x+=wd+.25
    }
  }
  const sections=Math.max(2,Math.round(w/58))
  for(let i=0;i<sections;i++){
    const x=w*i/sections
    area('#ffffff13',[x,0],[x+26,0],[x,h*.59])
    line('#effaff34',1.2,[x+34,0],[x,h*.73])
    rect(x,0,4,h,'#182941');rect(x+4,0,1,h,'#9dd5ef')
    if(seed<50)rect(x+5,4,w/sections-5,3,'#86acc6')
  }
  for(const y of [1,h*.78,h-4]) {
    rect(0,y,w,4,'#26395a')
    rect(0,y,w,.8,'#c4cce7')
  }
  rect(w-5,0,5,h,'#162a47')
}

export function windowSpan(p:Plan) {
  const len=p.w*56
  if(p.marketing)return {x:18,y:-119,w:len-36,h:83}
  const x=p.level===0?16:p.level===1?len*.52:18
  return {x,y:-119,w:(p.level===1?len*.43:len-36),h:p.level===1?36:83}
}

function walls(c:Pen,p:Plan,founder:Founder) {
  const {rect,light,line,grad,box,area,oval,pipe}=tools(c)
  const garage=!p.marketing&&p.level===1, bedroom=!p.marketing&&p.level===0
  const wood=bedroom||p.level===2||p.hq
  for(const left of [false,true]){
    const length=(left?p.h:p.w)*56
    c.save()
    c.transform(1,left?-.5:.5,0,1,left?-length:0,left?length*.5:0)
    rect(0,-134,length,134,grad(0,-132,0,0,left?'#507092':'#3b5681','#30496e','#203351'))
    if(garage){
      for(let j=0;j<13;j++)for(let x=j%2?-11:0;x<length;x+=22){
        const start=Math.max(x,0)
        rect(start,-130+j*10,Math.min(length-start,21+x-start),9,(j%3===1)?'#49617a':'#51687e')
      }
      rect(0,-37,length,37,'#283b51');rect(0,-40,length,4,'#ffae3d')
    }else{
      for(let x=0;x<length-10;x+=56){
        rect(x,-126,2,122,'#1328406b');rect(x+2,-126,1,122,'#7bb1d636')
      }
      if(p.marketing&&left){
        drawStudioWall(c,length,founder)
      }else if(left&&wood){
        rect(length*.4,-132,length*.6,131,'#49304a')
        for(let i=length*.4;i<length-6;i+=7){
          rect(i,-132,5.7,132,grad(0,-125,0,0,'#704658','#9b5e4e','#562f36'))
          rect(i,-128,1,124,'#e9a77755')
        }
      }
    }
    rect(0,-9,length,9,'#132b48')
    rect(0,-10,length,1.5,'#90aec6')
    if(left) {
      if(garage){
        // Workshop door and striped safety rails.
        rect(12,-112,144,112,'#192943')
        for(let j=0;j<12;j++){
          rect(21,-104+j*8.5,126,7.4,'#62758e')
          rect(21,-104+j*8.5,126,1.8,'#8fa4b8')
        }
        for(const x of [14,148])for(let j=0;j<8;j++)rect(x,-99+12*j,5,6,'#ffb740')
        for(let j=0;j<3;j++)rect(28+j*40,-83,32,12,'#203249')
        light(20,-122,128,4,'#bceaff')
      } else {
        // Recessed timber door with upper glazing and handle.
        rect(18,-109,72,109,'#0d1e37');rect(22,-106,64,106,'#35516e')
        rect(25,-104,60,100,wood?'#674953':'#355e77')
        rect(29,-98,52,47,'#152a43')
        rect(32,-95,46,41,grad(32,-95,78,-54,'#98e2ec','#638ba2','#365370'))
        area('#d5fbff57',[44,-95],[53,-95],[38,-54],[32,-54],[32,-59])
        rect(25,-8,60,8,'#142a45')
        rect(69,-46,8,19,'#1b2c41');rect(60,-39,16,3,'#c7dbe5')
        light(41,-114,26,3,'#63ffc1')
        if(!p.hq&&!p.marketing&&length>310) {
          ventPanel(c)
        } else if(length>310) {
          const x=101
          rect(x,-107,54,77,'#1f2a46')
          rect(x+2,-106,51,73,'#e8d6be')
          rect(x+6,-102,43,65,grad(0,-102,0,-38,'#122362','#614ec7','#F8888d'))
          oval(x+32,-78,13,13,'#ffdb9b')
          area('#673499',[x+6,-66],[x+20,-78],[x+49,-60],[x+49,-37],[x+6,-37])
          area('#172a61',[x+6,-50],[x+37,-70],[x+49,-64],[x+49,-37],[x+6,-37])
          line('#3ee6f6',1.3,[x+6,-53],[x+37,-73],[x+49,-67])
        }
      }
      if(!p.marketing){
        const sw=Math.min(234,length-(garage?181:length>310?181:114))
        c.save();c.translate(length-sw-12,-105)
        sign(c,founder,sw,48)
        c.restore()
      }
      if(!p.marketing&&length>400){
        const x=162
        for(let j=0;j<3;j++){
          const height=-63+j*15
          rect(x,height,32,2.5,'#8fc9e2')
          for(let k=0;k<4;k++)rect(x+2+k*6.5,height-7-(k%4),4.5,7+k%4,['#ed8858','#f9d5a4','#4ddac3','#b092ff'][k%4])
        }
      }
    } else {
      if(garage){
        for(let i=0;i<3;i++) pipe([[0,-114+i*9],[128,-114+i*9],[146,-94+i*9],[146,-36]],6,i===0?['#041937','#b85d23','#ffb82b']:['#132f42','#52748c','#99c3d8'])
        rect(55,-85,112,50,'#202f42')
        for(let i=0;i<8;i++)for(let j=0;j<4;j++)oval(62+i*13,-77+j*10,1,1,'#5c7794')
        for(let i=0;i<7;i++){
          const x=64+i*15, y=-67+i%3*4
          line('#bdd6e0',2.3,[x,y-11],[x,y+10])
          line(i%2?'#ffaa2e':'#ed6949',5,[x,y-2],[x,y+10])
          if(i%2===0)line('#bbdaed',3,[x-5,y-10],[x+5,y-10])
        }
      }
      const {x,y,w,h}=windowSpan(p)
      rect(x-4,y-3,w+8,h+7,'#112142')
      c.save();c.translate(x,y)
      skyline(c,w,h,p.marketing?217:p.level*34+5)
      c.restore()
      rect(x-5,y+h+2,w+10,4,'#748ca7')
      rect(x-5,y+h+2,w+10,1,'#e5f6fd')
      if(bedroom){
        for(const i of [x-4,x+w-29]){
          for(let j=0;j<6;j++)rect(i+5*j,y-4,6,h+22,grad(0,y,0,y+120,j%2?'#512a59':'#805076',j%2?'#815188':'#a67995','#462349'))
        }
      }
    }
    if(p.hq&&!p.marketing) {
      if(left) {
        for(const x of [164,246,497]){
          rect(x-4,-123,8,115,grad(x-4,0,x+4,0,'#633833','#ad7757','#40202b'))
          light(x-1,-119,2,103,'#ffe3a6')
        }
        for(const x of [301,397,469]){
          rect(x-8,-124,16,6,'#4b3542')
          light(x-6,-119,12,2,'#ffcf87')
          area(grad(x,-118,x,-44,'#ffcf8766','#ffe4a000'),[x-6,-117],[x+6,-117],[x+38,-44],[x-38,-44])
        }
      }else{
        rect(17,-29,length-34,16,'#1c2d44')
        for(let x=23;x<length-35;x+=6)rect(x,-27,2,11,'#4d6887')
        light(18,-33,length-36,1,'#ffc784')
      }
    }
    rect(0,-134,length,8,'#192940')
    light(7,-127,length-14,1.7,left&&wood?'#ffcb85':'#8ce9ff')
    c.restore()
  }
  for(const [x,y] of [[-.2,-.2],[-.2,p.h-.1],[p.w-.12,-.2]]){
    box(x,y,0,.31,.31,135,'#92b3d2','#2f4164','#1b2745')
    line('#7ba7cc',2,iso(x+.31,y+.31),iso(x+.31,y+.31,135))
  }
  box(0,-.2,131,p.w,.28,5,'#829cb8','#4f718a','#2b475f')
  box(-.2,0,131,.28,p.h,5,'#91b4d0','#4f718a','#2b475f')
}

export function drawInterior(c:Pen,p:Plan,founder:Founder) {
  const {w,h}=p
  const {box,area,line,halo,grad,rect,oval}=tools(c)
  c.lineJoin='round'; c.lineCap='round'
  if(p.industrial) {
    drawSite(c,()=>testBays(c,p))
    labPlate(c,p)
    c.save()
    c.transform(1,-.5,0,1,-283,141.5)
    c.translate(0,-101)
    sign(c,founder,124,52)
    c.restore()
    if(p.level>=5){
      // Pale logo inlaid into the glass lab floor.
      c.save()
      c.translate(...iso(9.46,3.18,5));c.transform(.9,.45,-.9,.45,0,0)
      c.globalAlpha=.46;drawLogo(c,founder.logo,'#edfaff')
      c.restore()
      line(founder.color,2,iso(0,h+.18,-12),iso(w+.18,h+.18,-12),iso(w+.18,0,-12))
      for(let i=0;i<2;i++) {
        c.save();c.transform(1,.5,0,1,13+i*102,6.5+i*51)
        rect(0,-100,88,59,'#07172a');rect(2,-98,84,53,grad(4,-97,71,-53,'#245779','#0e1b32','#081929'))
        for(let n=0;n<4;n++)rect(5,-89+n*10,78,1,'#65a1cd48')
        for(let x=0;x<18;x++){
          const size=10+10*Math.sin(x*1.4+i)+x
          rect(8+x*4,-49-size,2.5,size,x%3?founder.color:'#49c7fd')
          rect(8+x*4,-49-size,2.5,1.5,'#deffff')
        }
        c.fillStyle='#c6fbff';c.font='bold 8px sans-serif';c.fillText(i?'FABRIC':'CLUSTER',8,-87)
        for(let n=0;n<3;n++)oval(68+n*5,-90,1.4,1.4,n?'#1bddbf':founder.color)
        c.restore()
      }
    }
    return
  }
  const style=founder.interior??'original'
  const garage=p.level===1, timber=style==='birch'||(style==='original'&&(p.level===0||p.level===2||p.hq))
  const base=style==='birch'?[198,162,119]:style==='graphite'?[51,63,85]:style==='lagoon'?[51,112,118]:
    timber?[155,111,89]:garage?[102,115,128]:[115,139,167]
  foundationShadow(c,w,h)
  box(-.15,-.15,-35,w+.3,h+.3,23,'#33445e','#1b2f4e','#122139')
  box(-.17,-.17,-15,w+.34,h+.34,4,'#425977','#365076','#2b4364')
  box(-.16,-.16,-11,w+.32,h+.32,11,'#b3c5d6','#496688','#334a6b')
  line(founder.color,2.4,iso(.03,h+.16,-14),iso(w+.16,h+.16,-14),iso(w+.16,.03,-14))
  for(let i=.21;i<w-.3;i+=1.45){
    line('#09182e',7,iso(i,h+.16,-24),iso(i+.4,h+.16,-24))
    line('#839bb8',1.4,iso(i,h+.16,-26),iso(i+.4,h+.16,-26))
  }
  for(let i=.1;i<h-.25;i+=1.45) {
    for(let j=0;j<7;j++)line('#09172b',2.2,iso(w+.16,i+.057*j,-19),iso(w+.16,i+.057*j,-30))
  }
  area('#27374c',iso(0,0),iso(w,0),iso(w,h),iso(0,h))
  const plank=timber?.35:1
  for(let j=0;j<h/plank;j++) {
    const v=Math.min(h,(j+1)*plank)-.007
    for(let i=timber?-(j%3)*.72:0;i<w;i+=timber?2.36:1){
      const a=Math.max(0,i)+.006,b=j*plank+.007,u=Math.min(w,i+(timber?2.36:1))-.006
      if(u<=a)continue
      const tone=((j*5+Math.floor((i+1)*3))%7)*2
      const col=(n:number)=>'rgb('+base.map(x=>Math.max(0,x+tone+n)).join(',')+')'
      area(grad(0,(a+b)*28,0,(u+v)*28,col(7),col(-7)),iso(a,b),iso(u,b),iso(u,v),iso(a,v))
      line('#ffe4be55',.9,iso(a,v),iso(a,b),iso(u,b))
      if(timber)for(let k=0;k<4;k++){
        const t=(k+1)/5
        line(k%2?'#44222228':'#ffcb9c2b',.65,iso(a,b+t*(v-b)),iso(u,b+t*(v-b)+.01))
      }
    }
  }
  if(p.hq&&!p.marketing){
    // Grazing sunset through the panoramic window. Each mullion leaves a
    // streak of light on the polished floor. Clip to the trapezoid itself.
    for(let u=.48;u<w-1.1;u+=1.02){
      const v=Math.min(u,4.8)
      area(grad(...iso(u,.06),...iso(u-v,v),'#c3aeff3c','#ffb58745','#ffb98d00'),
        iso(u,.06),iso(u+.96,.06),iso(u+.96-v,v),iso(u-v,v))
    }
    for(const i of [0,1]){
      const pt=(a:number,z:number)=>i?iso(w+.16,a,z):iso(a,h+.16,z)
      for(let n=.35;n<(i?h:w)-.91;n+=1.45){
        line('#06172e',6,pt(n,-24),pt(n+.74,-24))
        line(founder.color,2.5,pt(n+.04,-24),pt(n+.7,-24))
        halo(...pt(n+.35,-24),23,founder.color+'54')
      }
    }
    // Brass floor inlay clear of the walking paths and conference furniture.
    const center=iso(5.14,7.55,1)
    oval(...center,69,34,'#242a43')
    for(const r of [59,66]){
      c.beginPath();c.ellipse(...center,r,r*.5,0,0,Math.PI*2)
      c.strokeStyle='#f4c98b';c.lineWidth=r===66?2:1;c.stroke()
    }
    c.save()
    c.translate(...center);c.transform(1.32,.66,-1.32,.66,0,0)
    drawLogo(c,founder.logo,founder.color)
    c.restore()
  }
  function rug(x:number,y:number,dx:number,dy:number,hue:string){
    const pt=(u:number,v:number)=>iso(x+u,y+v,1)
    area('#1016306b',pt(-.04,-.02),pt(dx+.04,-.02),pt(dx+.04,dy+.06),pt(-.04,dy+.06))
    area(grad(...pt(0,0),...pt(dx,dy),hue,'#162441',hue),pt(0,0),pt(dx,0),pt(dx,dy),pt(0,dy))
    for(const n of [.06,.12]){
      line('#f3e0ca77',n===.06?1.2:2,pt(n,n),pt(dx-n,n),pt(dx-n,dy-n),pt(n,dy-n),pt(n,n))
    }
    if(p.hq){
      for(const a of [.26,dx-.26])for(const b of [.26,dy-.26]){
        line('#f3ce94',1.4,pt(a-.12,b),pt(a,b-.12),pt(a+.12,b),pt(a,b+.12),pt(a-.12,b))
        oval(...pt(a,b),2.7,1.5,'#ffcd7c')
      }
    }
    for(let a=.27;a<dx-.2;a+=.31)for(let b=.23;b<dy-.2;b+=.31) {
      line('#b4b7fe44',1,pt(a-.06,b-.06),pt(a+.06,b+.06))
      line('#b4b7fe44',1,pt(a+.06,b-.06),pt(a-.06,b+.06))
    }
  }
  if(p.marketing){
    drawStudioFloor(c,founder)
  } else if(p.hq) {
    rug(.53,.44,4.43,3.58,'#263c5e'); rug(6.36,4.35,4.25,3.63,'#334768')
    rug(7.89,.25,3.28,3.19,'#3c5572')
  } else if(p.level===0) rug(.9,1.95,3.8,2.73,'#3c4773')
  else if(p.level===2) rug(5.12,2.8,2.7,3.12,'#334d70')
  else if(p.level===3)rug(6.43,3.08,3.93,3.41,'#293c66')
  wallShade(c,w,h,.87)
  if(p.slots.length) {
    testBays(c,p)
    labPlate(c,p)
  }
  walls(c,p,founder)
  for(const prop of p.props){
    const [x,y]=iso(prop.x,prop.y)
    if(prop.kind==='lamp')halo(x,y-28,142,'#ffb4578d')
    if(['executive','desk'].includes(prop.kind))halo(x,y-22,122,'#45aafd52')
  }
}

/** A projected network map for the large headquarters conference table. */
function globe(c:Pen,brand:string){
  const {oval,line,area,halo,grad}=tools(c)
  c.save()
  oval(0,-30,26,11,'#091627')
  oval(0,-32,25,10,'#7ca4bc')
  oval(0,-33,22,9,'#0c233e')
  oval(0,-34,15,6,'#5af6ff')
  area(grad(0,-34,0,-81,'#7bf6ff9e','#26e8ff28'),[-15,-34],[-30,-79],[30,-79],[15,-34])
  halo(0,-78,68,'#21d5ff91')
  c.translate(0,-80)
  oval(0,0,32,32,'#8effff')
  oval(0,0,30.8,30.8,grad(-20,-22,17,31,'#2384c4','#164789','#122450'))
  for(const r of [10,21,28]){
    c.beginPath();c.ellipse(0,0,r,31,0,0,Math.PI*2)
    c.strokeStyle='#97f9ff85';c.lineWidth=.8;c.stroke()
  }
  for(let j=-2;j<=2;j++){
    c.beginPath();c.ellipse(0,j*11,Math.sqrt(31**2-(j*11)**2),5,0,0,Math.PI*2)
    c.strokeStyle='#97f9ff8c';c.stroke()
  }
  area('#52ecd8',[-9,-19],[-2,-25],[11,-25],[21,-19],[25,-12],[22,-7],[13,-6],[10,1],[4,-7],[-3,-8],[-5,-14])
  area('#72f0c7',[-12,-9],[-2,-10],[7,1],[1,15],[-6,20],[-7,6],[-16,2])
  area('#68e7cf',[-29,-3],[-26,-15],[-21,-20],[-17,-15],[-20,-6],[-26,-4],[-25,9])
  area('#65e8c9',[13,13],[22,11],[23,17],[15,22],[10,19])
  for(const [x,y] of [[-23,-13],[-7,2],[18,-13],[16,17]]){
    c.beginPath();c.moveTo(-5,-14);c.quadraticCurveTo(x,-34,x,y)
    c.strokeStyle='#b2faff';c.lineWidth=1.2;c.stroke()
    oval(x,y,3,3,brand);oval(x,y,1.6,1.6,'#fff')
    halo(x,y,9,brand+'bb')
  }
  line('#edffff',2,[-7,-14],[-3,-14])
  c.restore()
}

/** Small pieces are separate cached textures, sorted against people by floor position. */
export function drawProp(c:Pen,prop:Prop,founder:Founder,hq=false){
  const {box,line,area,oval,grad,rect,light,halo}=tools(c)
  const {kind,flip}=prop, w=flip?prop.h:prop.w, h=flip?prop.w:prop.h
  c.save()
  c.lineJoin='round'; c.lineCap='round'
  if(flip)c.scale(-1,1)
  const x=-w/2,y=-h/2
  const brand=founder.color
  const timber=['#e4ab7b','#ae704b','#714232'] as const
  const wood=['#9b5b46','#754139','#543240'] as const
  const steel=['#a5c8d9','#546e85','#31465d'] as const
  const frame=['#426381','#263956','#17283f'] as const
  const white=['#e8f0ed','#abc6d2','#6e8ca7'] as const
  function coffee(u:number,v:number,z:number){
    const [a,b]=iso(u,v,z)
    oval(a,b,5,2,'#11243688')
    rect(a-4,b-8,8,8,'#f0e5df')
    oval(a,b-7,4.5,2.5,'#fff5de')
    oval(a,b-7,3.5,1.8,'#694232')
    line('#fff1ce',1.5,[a+4,b-6],[a+6,b-5],[a+4,b-2])
  }
  // Ground contact shadow
  c.save()
  c.shadowColor='#0520379e';c.shadowBlur=10
  area('#0914264d',iso(x,y),iso(-x+.06,y),iso(-x+.06,-y+.08),iso(x,-y+.08))
  c.restore()

  if(kind==='broadcast'||kind==='editor'||kind==='camera'||kind==='ring'||kind==='stats'){
    drawStudioProp(c,kind,founder)
  } else if(kind==='plant'||kind==='palm'){
    const large=kind==='palm'
    if(large)c.scale(1.42,1.42)
    const pot=grad(-13,0,13,0,'#77859a','#eff1e2','#adb4bf','#445169')
    oval(0,0,13,6,'#07132780')
    area(pot,[-13,-19],[13,-19],[9,-2],[6,1],[-3,2],[-9,-1])
    oval(0,-19,13,6.5,'#f6f0cf');oval(0,-19,11,4.6,'#533c3a')
    for(let i=0;i<18;i++){
      const a=i*2.39,u=Math.sin(a)*(.8+(i%4)*.065),v=Math.cos(a)
      const dy=i<8?27+i*1.9:i<14?18:9
      const endX=u*(i<8?17:24),endY=-19-dy+v*7
      const strokeX=endX*.27,strokeY=endY+dy*.34-4
      line('#256b5a',1.6,[0,-19],[strokeX,strokeY])
      c.fillStyle=grad(0,-19,endX,endY,'#0d544a',i%3===0?'#3aaf82':'#2c8773',i%3===2?'#6ce2a2':'#9ace68')
      c.beginPath();c.moveTo(strokeX,strokeY)
      c.quadraticCurveTo(strokeX+endX*.64-12,endY-10,endX,endY)
      c.quadraticCurveTo(strokeX+endX*.32+7,strokeY+4,strokeX,strokeY)
      c.fill()
      line('#b7f2ab6b',.6,[strokeX,strokeY],[endX,endY])
    }
  } else if(kind==='desk'||kind==='executive'){
    drawDesk(c,kind==='desk'?1:0)
    if(kind==='executive'){
      line(brand,2,iso(-.8,.39,28),iso(.8,.39,28))
      box(-.65,.33,30,.45,.05,7,...frame)
      line('#ecd6aa',1.2,iso(-.59,.39,34),iso(-.24,.39,34))
    }
  } else if(kind==='lamp'){
    oval(0,0,12,6,'#20334e')
    oval(0,-2,12,6,'#e8af69')
    line('#654237',3,[0,-3],[0,-55]);line('#efac68',1,[-.8,-3],[-.8,-55])
    oval(0,-52,17,8,'#ffe193')
    area(grad(-16,-50,15,-61,'#fbad45','#fff4a0','#e68c37'),[-17,-53],[-11,-72],[11,-72],[17,-53])
    oval(0,-72,11,5,'#fff7c2');oval(0,-71,9,3.8,'#e77229')
    halo(0,-52,55,'#ffd05282')
  } else if(kind==='bed'){
    box(x,y,1,w,h,10,...wood)
    box(x,y,9,w,h,10,...white)
    box(x-.02,y,0,w+.04,.13,43,...timber)
    box(x+.1,y+.16,19,.62,.49,6,...white)
    box(x+.78,y+.16,19,.62,.49,6,...white)
    box(x-.02,y+.8,12,w+.04,h-.79,12,'#768ad2','#4b5992','#303f79')
    for(let k=0;k<6;k++)line('#b5ccf3',1.1,iso(x+.02,y+.96+.2*k,24.4),iso(-x,y+.96+.2*k,24.4),iso(-x,y+.96+.2*k,15))
    box(x-.04,y+.68,17,w+.08,.29,10,'#b3c6f4','#8c9ace','#5267ae')
    box(x-.05,-y-.23,12,w+.1,.24,12,'#e4ab74','#c08256','#945743')
  } else if(kind==='seat') {
    oval(0,0,12,6,'#15263d')
    line('#7c94a9',4,[0,-2],[0,-17])
    box(x,y,15,w,h,5,...frame)
    box(x,-y-.1,17,w,.12,19,'#7286a1','#384b66','#1c2f4b')
    line('#95b4c6',1.2,iso(x,-y+.02,30),iso(-x,-y+.02,30))
    for(const u of [x,-x])line('#213752',2.8,iso(u,y,25),iso(u,-y,25))
  } else if(kind==='bench'){
    diagnostics(c)
  } else if(kind==='lounge'){
    const sofa=['#40969d','#1e6377','#144061'] as const
    box(x,y,3,w,h,11,...frame)
    box(x,y,9,w,.16,28,...sofa)
    for(let i=0;i<3;i++){
      const a=x+.15+i*(w-.27)/3,dx=(w-.28)/3-.018
      box(a,y+.12,12,dx,h-.1,6,'#64bfc0','#29889d','#19516a')
      box(a,y+.1,18,dx,.17,16,'#76c9c0','#379398','#246681')
      line('#a8fff194',1.2,iso(a+.03,-y-.02,18),iso(a+dx-.03,-y-.02,18))
      for(const b of [.15,.39]){
        oval(...iso(a+b,y+.278,26),2,2,'#2b707a')
        oval(...iso(a+b,y+.278,25),1,1,'#84e2cb')
      }
    }
    for(const a of [x,-x-.15])box(a,y,8,.16,h+.02,17,...sofa)
    box(x+.2,y+.27,18,.34,.15,13,'#ffd485','#f2a74e','#cf7644')
    box(-x-.53,y+.27,18,.34,.15,13,'#fdedcc','#f7d9a3','#bba483')
  } else if(kind==='table'){
    const low=w<2
    const z=low?24:28
    for(const a of [x+.12,-x-.25])for(const b of [y+.1,-y-.23])box(a,b,0,.08,.08,z,...frame)
    box(x,y,z-4,w,h,4,...timber)
    line('#f3cca7',1,iso(x+.05,y+.1,z+.3),iso(-x-.05,y+.1,z+.3))
    if(hq&&!low) {
      box(x+.02,y+.02,z,w-.04,h-.04,2,'#243851','#49637d','#1a2847')
      area(grad(...iso(x,y,z),...iso(-x,-y,z),'#76bef450','#d7f6ff24','#16314c69'),
        iso(x+.02,y+.02,z+2),iso(-x-.02,y+.02,z+2),iso(-x-.02,-y-.02,z+2),iso(x+.02,-y-.02,z+2))
      line(brand,1.6,iso(x,-y,z-1),iso(-x,-y,z-1),iso(-x,y,z-1))
      globe(c,brand)
    }else{
      box(-.26,-.18,z,.52,.34,1,...steel)
      box(-.26,-.21,z,.52,.04,18,...frame)
      area('#0c254a',iso(-.22,-.16,z+2),iso(.22,-.16,z+2),iso(.22,-.16,z+16),iso(-.22,-.16,z+16))
      line(brand,1.5,iso(-.19,-.154,z+5),iso(-.06,-.154,z+11),iso(0,-.154,z+8),iso(.17,-.154,z+13))
    }
    for(const a of [x+.18,-x-.46]){
      box(a,.08,z,.26,.33,1,...white)
      for(let i=0;i<3;i++)line('#546d9d',.8,iso(a+.03,.14+i*.06,z+1.3),iso(a+.19,.14+i*.06,z+1.3))
    }
    coffee(x+.25,-.25,z)
    coffee(-x-.22,-.18,z)
  } else if(kind==='books'){
    box(x,y,0,w,h,64,...wood)
    const colors=['#ed7758','#257694','#f7b870','#79afae','#f3eacb','#454c85']
    for(let j=0;j<3;j++){
      const z=j*20+3
      box(x+.05,-y-.06,z,w-.1,.08,18,'#301929','#392133','#53303a')
      for(let k=0;k<10;k++){
        const a=x+.08+.1*k
        const t=8+(j*37+k*5)%10
        const col=colors[(j*13+k*29)%colors.length]
        box(a,-y-.05,z,.087,.14,t,col,col,'#282849')
        line('#f7ecce99',1,iso(a,-y+.1,z+4),iso(a+.087,-y+.1,z+4))
      }
      box(x,y,z+18,w,h+.12,2,...timber)
    }
  } else if(kind==='server'){
    c.scale(.85,.85)
    drawEquipment(c,'b200','serve')
  } else if(kind==='locker'){
    box(x,y,0,w,h,76,...steel)
    for(let i=0;i<2;i++){
      const u=x+.04+i*w*.5
      box(u,-y,3,w/2-.06,.025,70,...frame)
      for(let k=0;k<4;k++){
        line('#182a44',1.7,iso(u+.07,-y+.03,65-4*k),iso(u+w*.5-.11,-y+.03,65-4*k))
      }
      line('#f5b24d',2.3,iso(u+.08,-y+.03,35),iso(u+.08,-y+.03,45))
    }
  } else if(kind==='tools'||kind==='coffee'){
    box(x,y,0,w,h,28,...wood)
    const n=kind==='tools'?4:3
    for(let k=0;k<n;k++){
      const a=x+k*w/n+.02
      const finish = kind==="tools"?frame:steel;box(a,-y,1,w/n-.04,.035,26,finish[0],finish[1],finish[2])
      for(let i=0;i<3;i++)line('#efc396',1.6,iso(a+.11,-y+.05,23-i*8),iso(a+.28,-y+.05,23-i*8))
    }
    box(x-.03,y,28,w+.06,h+.06,4,...timber)
    if(kind==='tools'){
      box(-.7,-.34,32,.7,.5,13,'#fc7550','#b53e31','#7e2730')
      box(-.7,-.34,45,.7,.5,3,...frame)
      line('#24324b',2,iso(-.45,-.13,48),iso(-.45,-.13,54),iso(-.2,-.13,54),iso(-.2,-.13,48))
      for(let i=0;i<3;i++)box(.2+i*.16,-.12,32,.14,.18,13+i*3,...steel)
    }else{
      box(-.52,-.32,32,.56,.48,31,...frame)
      box(-.51,.16,44,.54,.12,17,...steel)
      box(-.51,.16,32,.54,.19,2,...steel)
      line('#49ffd5',2.4,iso(-.46,.29,56),iso(-.21,.29,56))
      coffee(-.24,.29,34);coffee(.21,.04,32)
      box(.41,-.21,32,.24,.25,20,...white)
      box(.41,-.21,51,.24,.25,4,...steel)
    }
  } else if(kind==='boxes'){
    for(let i=0;i<2;i++){
      const u=x+i*.08,v=y+i*.08,w0=w-i*.16,h0=h-i*.14
      box(u,v,i*23,w0,h0,22,...timber)
      line('#f6d594',5,iso(u+w0/2,v,22+i*23),iso(u+w0/2,v+h0,22+i*23),iso(u+w0/2,v+h0,11+i*23))
      line('#fffbef',3,iso(u+.05,v+h0,7+i*23),iso(u+.23,v+h0,7+i*23))
    }
  } else if(kind==='fan'){
    box(-.28,-.2,0,.56,.43,3,...frame)
    line('#203654',5,[0,-3],[0,-43])
    c.save();c.translate(0,-50);c.transform(1,.5,0,1,0,0)
    oval(0,0,22,22,'#112631')
    for(let i=0;i<12;i++){
      c.rotate(Math.PI/6);oval(4,10,3.8,9,'#506c89')
      line('#98b2c511',1,[0,0],[0,21])
    }
    oval(0,0,6,6,'#d8e2e2');c.restore()
  } else if(kind==='board'){
    for(const a of [-.65,.65]){
      box(a-.03,-.21,1,.08,.39,3,...steel)
      line('#394460',4,iso(a,0,2),iso(a,0,52))
    }
    box(x,-.05,28,w,.1,56,...steel)
    c.save();c.transform(1,.5,0,1,...iso(x,.06,84))
    if(hq&&!flip){
      rect(1,1,w*56-3,53,grad(0,0,81,53,'#10364c','#0e2134','#08172a'))
      rect(2,2,w*56-5,1.7,brand)
      c.font='700 8px sans-serif'
      for (const [i,label] of ['POWER','HEAT','TRAIN'].entries()){
        c.fillStyle='#e1f5ff'
        c.fillText(label,7,15+i*14)
        rect(6,20+i*14,w*56-13,1,'#9cf1ff22')
      }
      area('#adfafa13',[1,2],[62,2],[29,54],[1,54])
    }else{
      rect(2,2,w*56-5,51,'#d7e2e8')
      for(let i=0;i<4;i++){
        rect(7,7+i*10,17+i%2*6,3,'#7088a7')
        rect(36,7+i*10,7,7,['#ffc565','#91bbb4','#ffaa71','#808ed3'][i])
        rect(48,7+i*10,7,7,['#89baae','#f0bc68','#6284ad','#91b899'][i])
      }
      line('#187a6b',2.2,[62,42],[70,27],[74,35],[92,11])
      line('#3758a1',2,[62,37],[68,36],[85,20],[91,23])
    }
    c.restore()
  } else if(kind==='security'){
    c.save();c.scale(Math.min(w/1.6,1),Math.min(w/1.6,1))
    box(-.82,-.37,0,1.64,.74,35,...frame)
    box(-.85,-.4,34,1.7,.8,4,...white)
    if(hq){
      for(let i=0;i<18;i++){
        const u=-.79+i*.09
        line(i%2?'#6b4b4d':'#926054',4,iso(u,.38,4),iso(u,.38,26))
      }
      box(-.3,.37,4,.6,.04,22,...frame)
      c.save();c.translate(...iso(0,.42,15));c.transform(.39,.195,0,.39,0,0)
      drawLogo(c,founder.logo,brand);c.restore()
      box(.3,.06,38,.23,.18,2,...steel)
      oval(...iso(.41,.15,42),6,4,'#fece63')
      oval(...iso(.41,.15,46),1.5,1,'#ffefcb')
    }
    line(brand,2,iso(-.76,.38,29),iso(.76,.38,29))
    box(-.44,-.1,38,.57,.12,22,...steel)
    c.transform(1,.5,0,1,...iso(-.44,.02,60))
    rect(1,1,30,20,'#10233b');light(4,5,21,2,brand)
    for(let i=0;i<3;i++)rect(4,10+3*i,18-i*4,1.4,'#7ab4d4')
    c.restore()
  }
  c.restore()
}

export function drawTruck(c:Pen,founder:Founder) {
  const {box,line,oval,light,rect,area,grad}=tools(c)
  const white=['#e9f5fb','#aac2d5','#547187'] as const
  const steel=['#475d74','#233855','#14263f'] as const
  oval(0,1,73,24,'#030917a8',.38)
  for(const y of [-.34,.34])for(const x of [-.7,.78]){
    const [u,v]=iso(x,y,10)
    oval(u,v,10,13,'#081222',.39);oval(u,v,6,8,'#658099',.4);oval(u,v,4,5,'#1b324c',.4)
  }
  box(-1.16,-.45,15,2.34,.9,8,...steel)
  box(-1.16,-.46,23,1.47,.92,58,...white)
  box(.34,-.42,23,.86,.84,24,...white)
  box(.36,-.42,43,.64,.84,18,...steel)
  box(.33,-.44,61,.72,.88,4,...white)
  // Delivery cab with windscreen glare, bumper and a split grille.
  c.save()
  c.transform(1,-.5,0,1,...iso(1.001,.42,60))
  rect(2,1,43,15,grad(0,0,48,15,'#134156','#6cadbf','#233947'))
  area('#c7e8f363',[12,1],[19,1],[10,16],[3,16])
  area('#e4faff63',[23,1],[26,1],[18,16],[15,16])
  rect(2,15,43,1.5,'#b8e4e4')
  c.restore()
  c.save()
  c.transform(1,-.5,0,1,...iso(1.21,.42,43))
  rect(0,0,47,23,'#668299')
  rect(8,3,31,13,'#182837')
  for(let i=0;i<3;i++)rect(9,4+i*4,29,1,'#96b6cb')
  rect(0,17,47,5,'#344961')
  rect(17,18,13,4,'#ffe596')
  for(const offset of [1,40]){
    light(offset,5,6,5,'#fff4c1')
    rect(offset,11,6,2,'#ff7f3e')
  }
  c.restore()
  box(.6,-.22,65,.16,.44,2,...steel)
  for(const y of [-.2,.05])box(.62,y,67,.12,.14,4,'#ffd970','#ff9d3b','#cd6238')
  c.save()
  c.transform(1,.5,0,1,...iso(-1.16,.47,81))
  for(let x=5;x<80;x+=6)rect(x,1,1,47,'#53668366')
  rect(0,1,82,3,'#5e7590')
  for(let x=6;x<80;x+=13)rect(x,55,8,3,'#d65534')
  c.restore()
  line(founder.color,5,iso(-1.16,.47,30),iso(.29,.47,30))
  c.save();c.transform(1,.5,0,1,...iso(-.43,.47,54));c.scale(.676,.676)
  c.fillStyle='#1b3550';c.fillRect(-23,-25,46,50);drawLogo(c,founder.logo,founder.color);c.restore()
  for(const x of [-.72,.82]){
    c.save()
    c.transform(1,.5,0,1,...iso(x,.46,11))
    oval(0,0,11,11,'#101e2c')
    oval(0,0,6.4,6.4,'#93adbd')
    oval(0,0,4.7,4.7,'#33465b')
    oval(0,0,2.5,2.5,'#9bbdcc')
    c.restore()
  }
}
