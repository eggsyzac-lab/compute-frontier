// Coordinates on the raised floor. Painter's order follows projected foot height.
export type Point = [number,number]
type Pen = CanvasRenderingContext2D
export const iso = (x:number,y:number,z=0):Point => [(x-y)*56,(x+y)*28-z]
export const W=11.5, H=9
export const slots:Point[] = [
  [2,3.36],[3,3.36],[4,3.36],[5,3.36],
  [2,5.95],[3,5.95],[4,5.95],[5,5.95],
  [1.6,1.02],[2.72,1.02],[5.91,1.02],[4.65,1.02],
  [6,3.36],[6,5.95],[8.12,5.95],[9.12,5.95],[10.12,5.95],
  [2,8],[3,8],[4,8],[5,8],[8.12,8],[9.12,8],[10.12,8],
]

export function pen(c:Pen) {
  function path(points:Point[], close=false) {
    c.beginPath()
    points.forEach(([u,v],i)=> i ? c.lineTo(u,v):c.moveTo(u,v))
    if(close) c.closePath()
  }
  function area(fill:string|CanvasGradient,...pts:Point[]) {
    path(pts,true); c.fillStyle=fill; c.fill()
  }
  function line(color:string,w:number,...pts:Point[]) {
    path(pts);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function box(x:number,y:number,z:number,w:number,d:number,h:number,a:string,b:string,f:string) {
    const X=x+w,Y=y+d,Z=z+h
    area(b,iso(x,Y,Z),iso(X,Y,Z),iso(X,Y,z),iso(x,Y,z))
    area(f,iso(X,y,Z),iso(X,Y,Z),iso(X,Y,z),iso(X,y,z))
    area(a,iso(x,y,Z),iso(X,y,Z),iso(X,Y,Z),iso(x,Y,Z))
    line('#c2ebff45',.9,iso(x,Y,Z),iso(X,Y,Z),iso(X,y,Z))
  }
  function halo(x:number,y:number,r:number,hex:string) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function pipe(points:Point[],width:number,colors:string[]) {
    c.save();c.lineJoin='round';c.lineCap='round'
    for(let i=0;i<colors.length;i++)
      line(colors[i],width*(1-i/colors.length),...points.map(([x,y]):Point=>[x,y-i*width*.085]))
    c.restore()
  }
  return {line,area,halo,box,pipe}
}

type Paint = string | CanvasGradient

export function tools(c:Pen) {
  function rect(x:number,y:number,w:number,h:number,color:Paint) {
    c.fillStyle=color; c.fillRect(x,y,w,h)
  }
  function oval(x:number,y:number,w:number,h:number,color:Paint,angle=0){
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,angle,0,Math.PI*2);c.fill()
  }
  function grad(x:number,y:number,x2:number,y2:number,...colors:string[]){
    const g=c.createLinearGradient(x,y,x2,y2)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function light(x:number,y:number,w:number,h:number,color:string){
    // A gradient against the wall avoids a temporary blur mask per strip.
    const vert=h>w
    const dx=vert?11:0, dy=vert?0:11
    const glow=grad(x-dx,y-dy,x+(vert?w:0)+dx,y+(vert?0:h)+dy,
      color+'00',color+'54',color+'00')
    rect(x-dx,y-dy,w+dx*2,h+dy*2,glow)
    rect(x,y,w,h,color)
  }
  return {rect,oval,grad,light,...pen(c)}
}

// Project a thin contact shadow along the two visible floor edges. Blurring
// several room-sized masks uses large temporary surfaces on Android WebView.
export function foundationShadow(c:Pen,w:number,h:number) {
  const {area,halo}=pen(c)
  const [x,y]=iso(w,h,-35)
  for(const sign of [-1,1]) {
    const width=sign*(sign<0?w:h)*56, endY=y-Math.abs(width)/2
    const g=c.createLinearGradient(x,y,x+sign*24,y+48)
    g.addColorStop(0,'#020414ec')
    g.addColorStop(.34,'#0204159c')
    g.addColorStop(1,'#02051700')
    area(g,[x,y-15],[x+width,endY-15],[x+width,endY+62],[x,y+62])
    halo(x+width,endY+7,48,'#0304129d')
  }
}

// Contact shade falls off at a fixed perpendicular distance from either wall.
// Split at the diagonal to avoid darkening the back corner twice.
export function wallShade(c:Pen,w:number,h:number,reach:number) {
  const {area}=pen(c)
  for(const side of [-1,1]) {
    const u=112*reach/5
    const g=c.createLinearGradient(0,0,side*u,2*u)
    g.addColorStop(0,'#050e209e')
    g.addColorStop(1,'#050e2000')
    const p=(a:number,b:number)=>side>0?iso(b,a):iso(a,b)
    const length=side>0?h:w
    area(g,p(0,0),p(length,0),p(length,reach),p(reach,reach))
  }
}

// Bake static geometry at high resolution once. The room can be panned and zoomed
// without redrawing the thousands of wall, tile and cable details every frame.
export function drawSite(c:Pen) {
  const {area,line,box,halo,pipe,rect,light,grad,oval}=tools(c)
  const silver=['#101f35','#334c65','#7797ad','#a9c7d6']
  const blue=['#0a2547','#12569a','#2785cb','#64cdff']
  const copper=['#341a13','#a4401c','#ed8029','#ffbf54']
  c.lineJoin='round'
  // Layered plinth with a dark foundation, recessed seams and periodic service lights.
  foundationShadow(c,W,H)
  box(-.16,-.16,-43,W+.31,H+.31,34,'#364565','#17263c','#111b2c')
  box(-.18,-.18,-17,W+.36,H+.36,6,'#63839b','#3b4f64','#2f425a')
  box(-.15,-.15,-10,W+.3,H+.3,9,'#b6d1d8','#546b82','#40556b')
  for(let side=0;side<2;side++){
    const length=side?H:W
    const pt=(u:number,z:number)=>side ? iso(W+.16,u,z) : iso(u,H+.16,z)
    for(let i=0;i<length;i++) {
      const u=Math.min(i+.94,length)
      line('#0a1728',2,pt(i,-4),pt(i,-42))
      line('#5f86a0',1,pt(i+.04,-18),pt(i+.04,-41))
      line('#2c4c6d',1.3,pt(i+.13,-39),pt(u-.04,-39))
      for (const k of [i+.1,u-.05]) oval(...pt(k,-21),1.4,1.6,'#87a3b5')
      if(i%3===1){
        for(let k=0;k<8;k++)line('#080e1b',3,pt(i+.17+k*.084,-23),pt(i+.17+k*.084,-36))
      } else {
        line('#080f1d',6,pt(i+.12,-29),pt(u-.07,-29))
        line('#17d8fd',2.6,pt(i+.24,-28.5),pt(u-.15,-28.5))
        halo(...pt(i+.47,-28.5),36,'#00baff4a')
      }
    }
  }
  area('#20384c',iso(0,0),iso(W,0),iso(W,H),iso(0,H))
  for(let i=0;i<W;i++) for(let j=0;j<H;j++) {
    const a=i+.012,b=j+.012,u=Math.min(W,i+1)-.012,v=j+.988
    const base=((i*47+j*13)%7)
    const g=c.createLinearGradient(0,(i+j)*28,0,(i+j)*28+60)
    const lab=i>=7&&j<4
    g.addColorStop(0,lab?'#aac4da':`rgb(${94+base},${116+base},${140+base})`)
    g.addColorStop(1,lab?'#7495b6':`rgb(${74+base},${97+base},${122+base})`)
    area(g,iso(a,b),iso(u,b),iso(u,v),iso(a,v))
    line('#c6edff55',1,iso(a,v),iso(a,b),iso(u,b))
    for(const p of [iso(a+.05,b+.05),iso(u-.05,v-.05)]) {
      c.fillStyle='#344a5c';c.fillRect(p[0]-1,p[1]-.65,2,1.3)
    }
  }
  // Polished anti-static flooring. Broad overhead reflections and recessed
  // light strips preserve the sight lines down the maintenance aisle.
  area(grad(...iso(3,2),...iso(10,7),'#79bcff0a','#afeaff24','#a6eaff00','#cfedff1c'),
    iso(0,0),iso(W,0),iso(W,H),iso(0,H))
  for(const i of [6.82,7.5,11.27]){
    const start=i>7?4.36:1.35
    for(let j=start;j<8.62;j+=1.6){
      const k=Math.min(8.74,j+1.28)
      line('#18344f',5,iso(i,j),iso(i,k))
      line('#61ddff',2.6,iso(i,j+.03),iso(i,k-.03))
      line('#e3ffff',1,iso(i,j+.07),iso(i,k-.07))
      halo(...iso(i,(j+k)/2),50,'#5ad7ff46')
    }
  }
  for(let j=1.8;j<8.4;j+=1.17){
    for(const k of [0,.15]){
      line('#cce5f792',2,iso(7.04,j+k),iso(7.17,j+k-.12),iso(7.3,j+k))
    }
  }
  for(const i of [1.6,7.71]){
    const end=i===1.6?6.43:10.58
    for(let a=i;a<end;a+=.38)line('#f8be67',2,iso(a,8.75),iso(a+.2,8.75))
  }
  // Perforated cold aisles and amber boundary markings.
  for(const j of [2.48,4.25,6.8]) {
    for(let i=1.55;i<6.2;i+=1) {
      area('#334859',iso(i,j),iso(i+.91,j),iso(i+.91,j+.33),iso(i,j+.33))
      for(let k=0;k<12;k++) line('#162736',2.1,iso(i+.065+k*.071,j+.046),iso(i+.065+k*.071,j+.28))
      line('#b1d5e4a1',1.5,iso(i,j+.33),iso(i+.91,j+.33))
    }
  }
  for(const j of [3.36,5.95]) {
    for(const i of [1.39,6.6]){
      line('#eeb046',3,iso(i,j-.58),iso(i,j+.58))
      for(let n=0;n<8;n++)line('#ffce64',2,iso(i-.08,j-.44+n*.13),iso(i+.08,j-.55+n*.13))
    }
    for(const k of [-.6,.6])line('#c7d6d870',1.6,iso(1.39,j+k),iso(6.6,j+k))
    for(const offset of [-.45,-.33]){
      pipe([iso(.43,j+offset,3),iso(5.8,j+offset,3)],5,offset<-.4?blue:copper)
    }
  }
  for(const t of [0,1]) {
    const x=7+t*.34
    c.setLineDash([13,7])
    line('#e8f6f8a3',1.8,iso(x,1.3),iso(x,8.65))
    c.setLineDash([])
  }
  for(const [x,y] of slots.slice(12)){
    for(let k=0;k<4;k++){
      const a=k%2?1:-1,b=k<2?1:-1
      line('#b3c8d690',1.6,iso(x+.27*a,y+.43*b),iso(x+.43*a,y+.43*b),iso(x+.43*a,y+.27*b))
    }
  }
  wallShade(c,W,H,1.08)
  // Both back walls use their own skewed, orthogonal drawing space.
  for(const left of [true,false]) {
    const len=(left?H:W)*56
    c.save(); c.transform(1,left?-.5:.5,0,1,left?-len:0,left?len/2:0)
    rect(0,-131,len,131,'#182b40')
    for(let i=0;i<len;i+=56){
      const g=c.createLinearGradient(0,-130,0,0)
      g.addColorStop(0,'#21334f');g.addColorStop(.32,left?'#4b6683':'#435c79');g.addColorStop(1,'#263e56')
      rect(i+1,-126,Math.min(54,len-i-1),117,g)
      rect(i+2,-125,1,110,'#aaccec42')
      rect(i+4,-103,3,3,'#203246')
      if((!left&&i>364)||(left&&i>345)){
        rect(i+4,-94,Math.min(48,len-i-4),68,'#172a41')
        for(let j=0;j<11;j++){
          rect(i+7,-91+j*6,Math.min(42,len-i-7),3,'#3b5773')
          rect(i+7,-91+j*6,Math.min(42,len-i-7),1,'#6d92aa')
        }
      }
    }
    rect(0,-12,len,9,'#183045');rect(0,-10,len,3,'#7ca4ba')
    for(let x=0;x<len-8;x+=112){
      rect(x,-128,10,127,'#172c47');rect(x,-126,6,122,'#66829c');rect(x,-126,2,124,'#a2bdcb')
      rect(x,-95,9,7,'#213c56');rect(x,-43,9,5,'#213c56')
      if(x+99<len){
        rect(x+15,-118,86,12,'#14273e')
        light(x+19,-116,78,5,'#74e6ff'); rect(x+20,-116,76,3,'#eeffff')
        const cone=c.createLinearGradient(0,-112,0,-42)
        cone.addColorStop(0,'#67ccff64');cone.addColorStop(1,'#66d6ff00')
        area(cone,[x+19,-110],[x+97,-110],[x+110,-42],[x+6,-42])
      }
    }
    if(left){
      // Numbered industrial rolling door with caution-striped frame and key pad.
      rect(17,-98,89,97,'#102036')
      for(let i=0;i<13;i++){
        rect(24,-89+i*6.55,75,5.7,'#40566c')
        rect(24,-89+i*6.55,75,1.3,'#6c869b')
      }
      for(let i=0;i<7;i++){
        rect(19,-76+i*11,4,6,'#ffbc56');rect(100,-76+i*11,4,6,'#ffbc56')
      }
      rect(49,-99,24,6,'#0b1b2d');light(52,-98,18,3,'#30ffd8')
      rect(40,-72,42,34,'#2a4056')
      c.font='900 26px sans-serif';c.fillStyle='#cedfeb';c.fillText('01',46,-46)
      for(let i=0;i<3;i++){
        const y=-85+i*12
        pipe([[127,y],[171,y],[191,y+19],[217,y+19],[217,-8]],7,i===1?copper:silver)
      }
      rect(134,-57,32,50,'#152944');rect(135,-56,28,45,'#6a88a5')
      rect(139,-50,20,13,'#1b3041');light(142,-47,14,2,'#4fffd4')
      rect(235,-93,90,74,'#142b44');rect(239,-90,82,66,'#334e66')
      for(let x=245;x<318;x+=25){
        rect(x,-84,20,46,'#0c2035')
        for(let k=0;k<6;k++)rect(x+2,-80+k*7,15,3,'#5f819e')
        light(x+3,-33,9,3,'#3af5d0')
      }
    } else {
      for(let i=0;i<4;i++)pipe([[3,-90+i*10],[186,-90+i*10],[215,-62+i*10],[216,-6]],6,i===0?blue:silver)
      rect(234,-95,86,55,'#102138');rect(237,-92,80,49,'#7396af')
      rect(239,-90,76,45,grad(240,-90,287,-45,'#142841','#07192d','#193f5d'))
      area('#ffbe4b',[252,-86],[244,-74],[249,-74],[246,-67],[258,-79],[252,-79])
      c.fillStyle='#dcf6ff';c.font='bold 12px sans-serif';c.fillText('POWER',262,-72)
      // A live power gauge is drawn over these unlit cells by Facility.
      for(let k=0;k<11;k++)rect(245+k*6,-63,4,11,'#304761')
      rect(245,-50,64,.8,'#779eb9')
      light(241,-90,71,1,'#8decff')
      rect(409,-103,196,78,'#11243e')
      rect(412,-100,190,72,grad(411,-66,602,-66,'#15405d','#102642','#0a1834','#155269'))
      for(let j=0;j<3;j++)for(let k=0;k<7;k++){
        const a=425+k*25,b=-40+j*4
        line('#3695bd74',1,[a,b],[a+10,b],[a+15,b-5],[a+23,b-5])
        oval(a+21,b-5,1.45,1.45,k%3===0?'#6bffff':'#198ba1')
      }
      light(415,-98,184,2,'#3de8ff')
      c.shadowBlur=15;c.shadowColor='#29deff';c.fillStyle='#d4ffff'
      c.font='bold 25px sans-serif';c.fillText('R&D LAB',461,-53)
      c.shadowBlur=0
      for(let i=0;i<3;i++){
        const x=425+i*8
        line('#63efdf',4,[x,-58],[x+8,-74])
      }
    }
    rect(0,-133,len,9,'#14283c');rect(0,-132,len,3,'#7a99b7')
    c.restore()
  }
  // Wall caps and vertical end pieces.
  for(const [x,y] of [[-.2,-.2],[-.2,H-.1],[W-.12,-.2]]){
    box(x,y,0,.31,.31,135,'#84a9c7','#2c415a','#203149')
    line('#6d95b4',2,iso(x+.31,y+.31),iso(x+.31,y+.31,135))
    for(const z of [12,77]){
      const pt=(t:number)=>iso(x+.31,y+.31,t)
      line('#132234',9,pt(z-2),pt(z+48))
      line('#53ceff',4,pt(z),pt(z+45))
      line('#e1ffff',1.4,pt(z+3),pt(z+42))
      halo(...pt(z+22),33,'#36c5ff4d')
    }
  }
  for(let t=0;t<2;t++){
    const len=t?W:H
    for(let p=0;p<len;p+=1.5){
      const d=Math.min(1.48,len-p)
      box(t?p:-.25,t?-.25:p,130,t?d:.25,t?.25:d,7,'#7593ad','#45637b','#385671')
      const at=(u:number)=>t?iso(u,-.13,137):iso(-.13,u,137)
      line('#354863',4,at(p+.1),at(p+d-.1))
      line('#96e6fb',1.5,at(p+.18),at(p+d-.18))
    }
  }
  // Liquid return headers, supply line, connectors, pressure vessels and service stations.
  for(let i=0;i<3;i++){
    const z=32+i*14
    pipe([iso(.23,.08,z),iso(.23,6.7,z),iso(.23,6.99,z-12),iso(.23,6.99,6)],12,[blue,silver,copper][i])
    for(let j=1.1;j<6.7;j+=1.4)line('#192c40',4,iso(.23,j,z-6),iso(.23,j,z+9))
  }
  for(const j of [2.8,5.42]){
    pipe([iso(.23,j,57),iso(.62,j,57),iso(.77,j,44),iso(.77,j,12),iso(.92,j,4),iso(1.5,j,4)],8,blue)
  }
  for(const x of [.58,1.14]){
    const [u,v]=iso(x,7.63)
    const g=c.createLinearGradient(u-20,0,u+20,0)
    for(const [k,col] of ['#172c45','#5d7c98','#c0dce6','#6484a1','#2d4361'].entries())g.addColorStop(k/4,col)
    c.fillStyle=g;c.fillRect(u-19,v-58,38,59)
    for(const i of [0,8,43,59]){
      c.beginPath();c.ellipse(u,v-i,19,9,0,0,Math.PI*2)
      if(i===59||i===0){c.fillStyle=i?'#9fbacd':g;c.fill()}
      c.strokeStyle=i===43?'#40e0ff':'#39536c';c.lineWidth=4;c.stroke()
    }
    pipe([[u,v-59],[u,v-71],[u-10,v-76]],8,silver)
  }
  for(const x of [1.44,6.68,7.68,10.8]){
    const y=8.73
    box(x,y,0,.12,.12,26,'#ffcd68','#eda334','#b76521')
    box(x,y,11,.12,.12,6,'#292a28','#292a28','#1d2026')
  }
  // Glass room floor and luminous perimeter.
  box(7.42,.1,0,4.04,4.12,4,'#8ca5bd','#354f65','#334966')
  for(let x=7.42;x<11.4;x++)for(let y=.1;y<4.09;y++)
    area('#a8becf',iso(x+.02,y+.02,4),iso(x+.98,y+.02,4),iso(x+.98,y+.98,4),iso(x+.02,y+.98,4))
  line('#7de9ff',3,iso(7.42,.1,5),iso(7.42,4.22,5),iso(11.46,4.22,5),iso(11.46,.1,5))
  for(const x of [7.63,11.22])line('#d9ecf8',1.5,iso(x,.29,5),iso(x,3.98,5))
  area(grad(...iso(9.45,.18),...iso(9.45,4.17),'#7ccbf732','#e6fbff58','#a6c7e039'),
    iso(7.43,.12,5),iso(11.4,.12,5),iso(11.4,4.16,5),iso(7.43,4.16,5))
  for(const offset of [7.67,10.41]){
    for(let i=0;i<5;i++){
      const a=offset+i*.14
      line('#4273948f',2.8,iso(a,3.93,5),iso(a+.18,3.75,5))
    }
  }
  for(const t of [8.45,10.35])halo(...iso(t,1.1,22),138,'#75bfff7a')
}

export function drawGlass(c:Pen,side:'right'|'front'|'left') {
  const {area,line}=pen(c)
  const p=(u:number,z:number)=>side==='front'?iso(7.42+u,4.22,z):iso(side==='left'?7.42:11.46,.12+u,z)
  const height=side==='left'?85:70
  for(let i=0;i<4;i++){
    const a=i*1.01,b=a+1.01
    if(side==='front'&&i===1)continue
    area('#49b6de23',p(a,6),p(b,6),p(b,height),p(a,height))
    if(i%2===0){
      area('#c8f9ff22',p(a+.05,8),p(a+.31,8),p(a+.87,height-1),p(a+.61,height-1))
      line('#beedff4d',2,p(a+.39,8),p(a+.96,height-2))
    }
    line('#6bb8d4',2,p(a,13),p(b,13))
    line('#b9efff',1.3,p(a,16),p(b,16))
    line('#326481',6,p(a,6),p(b,6))
    line('#193857',4,p(a,height),p(b,height))
    line('#98e8ff',2,p(a,height+2),p(b,height+2))
    for(const j of [a,b]){
      line('#305873',3.2,p(j,5),p(j,height))
      line('#a0d8eb',1.3,p(j,6),p(j,height))
    }
  }
}
