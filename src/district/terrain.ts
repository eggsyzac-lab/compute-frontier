import { colors,localTree,region } from './regions'
import { bar,buffer,diamond,glow,hash,linear,oval,polygon,random,segment,type Ctx } from './brush'
import { U,V,project,openKinds,type Plot } from './plan'
import { backWall,island,pine,undercroft } from './scenery'
import type { Cell,DistrictProps } from './types'

const offerings:Record<string,{color:string;deck:string;light:string;shade:string}>={
  original:{color:'#36c1d3',deck:'#678398',light:'#9daeb8',shade:'#395061'},
  birch:{color:'#ec9650',deck:'#938c83',light:'#cecab7',shade:'#544e4a'},
  graphite:{color:'#70afd5',deck:'#4b596b',light:'#718491',shade:'#2e3c48'},
  lagoon:{color:'#3bddc4',deck:'#477779',light:'#88adb0',shade:'#274952'},
}
const services=['cable','fiber','pipe'] as const
const serviceInk=['#eba042','#55b1fb','#39c9bc']
const dirs=[[0,-1],[1,0],[0,1],[-1,0]]
function neighbor(p:DistrictProps,id:number,dir:number):Cell|undefined {
  const [dx,dy]=dirs[dir]
  const x=id%p.width+dx
  if(x<0||x>=p.width)return
  return p.cells[id+dx+dy*p.width]
}

function pavement(c:Ctx,p:DistrictProps,id:number,turn:number) {
  c.save()
  c.transform(U,V,-U,V,0,0)
  c.rotate(turn*Math.PI/2)
  bar(c,'#adb5ae',-.5,-.5,1,1)
  const edges=dirs.map((_,i)=>neighbor(p,id,i)?.kind==='road')
  const through=(edges[0]&&edges[2])||(edges[1]&&edges[3])
  bar(c,'#3a4652',-.38,-.38,.76,.76)
  for(let i=0;i<4;i++){
    if(edges[i]) {
      bar(c,'#3a4652',-.38,-.514,.76,.25)
      for(const n of [-1,1])bar(c,'#babebe',.326*n,-.5,.015,edges[(i+4+n)%4]?.16:.5)
      bar(c,'#ebc572',-.01,-.474,.02,.187)
      if(through)bar(c,'#ebc572',-.01,-.188,.02,.132)
    } else {
      bar(c,'#e7e6c9',-.358,-.36,.716,.018)
      if(neighbor(p,id,i)?.kind==='office') {
        for(let j=0;j<6;j++)bar(c,'#d1d8d7',-.189+j*.07,-.397,.036,.178)
      }
      for(let j=0;j<3;j++)bar(c,'#435564',.197+j*.026,-.466,.014,.067)
    }
    c.rotate(Math.PI/2)
  }
  c.restore()
}

function soil(c:Ctx,kind:string,id:number,p:DistrictProps,turn:number,seed:number) {
  const rnd=random(seed+id*2953)
  const locked=kind==='locked'
  const biome=region(p)
  const palette=p.style==='birch'&&biome==='coast'?['#869956','#9aaa6f','#859b62']:colors(biome).land
  const color=palette[Math.floor(rnd()*3)]
  diamond(c,locked?colors(biome).shade:color,0,0,1.003,locked?'#173c3859':'#e7edc78a',1.8)
  c.save()
  c.transform(U,V,-U,V,0,0)
  for(let j=0;j<64;j++){
    const x=rnd()*.9-.45,y=rnd()*.9-.45
    bar(c,rnd()<.5?'#223c3825':'#ecfdd32e',x,y,.023+rnd()*.04,.015+rnd()*.019)
  }
  if(!locked){
    for(let i=0;i<4;i++) {
      segment(c,'#d8ede9c2',.021,-.41,-.32,-.41,-.41,-.32,-.41)
      c.rotate(Math.PI/2)
    }
    if(!openKinds.has(kind)){
      bar(c,'#82988a',-.453,-.453,.906,.906)
    }
  }
  c.restore()
  if(kind==='road')pavement(c,p,id,turn)
  if(locked) {
    for(let i=0;i<6;i++) {
      const x=(rnd()-.5)*104,y=(rnd()-.5)*(52-Math.abs(x)*.75)
      const scale=.35+rnd()*.53,variant=p.style==='birch'&&rnd()>.5?2:Math.floor(rnd()*2)
      if(!localTree(c,biome,x,y,scale,variant))pine(c,x,y,scale,variant)
    }
    // Survey marker. Uses a path instead of an emoji so WebView fonts never
    // substitute a platform symbol.
    oval(c,'#172f37cb',0,-3,13,13)
    c.beginPath(); c.arc(0,-6,4,Math.PI,2*Math.PI)
    c.strokeStyle='#cbd6ca'; c.lineWidth=2.4;c.stroke()
    bar(c,'#ccd6c9',-6,-6,12,9)
    bar(c,'#436266',-1,-3,2,4)
  }
}

function floor(c:Ctx,cell:Cell,id:number,p:DistrictProps,turn:number,seed:number){
  const theme=offerings[p.style||'']||offerings.original
  const rnd=random(seed+id*1297)
  const aisle=cell.kind==='corridor'
  diamond(c,theme.shade,0,0,1.015,theme.shade,1)
  const g=linear(c,0,-39,0,73,theme.light,theme.deck)
  diamond(c,aisle?'#485e6b':g,0,0,.979)
  segment(c,'#f8faff61',1.25,-77,0,0,-38.5,77,0)
  c.save()
  c.transform(U,V,-U,V,0,0)
  c.rotate(turn*Math.PI/2)
  for(let i=0;i<4;i++){
    bar(c,'#34445399',-.435,-.435,.026,.026)
    bar(c,'#e7f7ff55',-.435,-.404,.033,.009)
    c.rotate(Math.PI/2)
  }
  if(aisle) {
    for(let i=0;i<4;i++){
      if(neighbor(p,id,i)?.kind!=='corridor'){
        bar(c,'#dcb05e',-.5,-.46,1,.044)
        for(let j=0;j<8;j++)bar(c,'#294157',-.49+j*.124,-.46,.05,.044)
      }
      c.rotate(Math.PI/2)
    }
    for(let j=0;j<11;j++)bar(c,'#253746',-.31,-.32+j*.061,.62,.024)
  } else if(rnd()<.126){
    for(let j=0;j<7;j++)bar(c,'#21374980',-.29,-.311+j*.037,.173,.019)
    bar(c,'#e7f7ff51',-.29,-.049,.173,.018)
  }
  if(services.some(s=>cell[s])){
    const joins=dirs.map((_,i)=>neighbor(p,id,i))
    bar(c,'#243649',-.179,-.179,.358,.358)
    for(let i=0;i<4;i++){
      const adjacent=joins[i]
      if(adjacent&&services.some(s=>cell[s]&&adjacent[s])) {
        bar(c,'#21364b',-.179,-.516,.358,.383)
        for(let j=0;j<2;j++){
          bar(c,j?'#192c3c':'#d8e6f9a1',j?.148:-.172,-.51,.024,.344)
        }
      }
      c.rotate(Math.PI/2)
    }
    services.forEach((key,k)=>{
      if(!cell[key])return
      const hi=serviceInk[k],spread=(k-1)*.093
      for(let i=0;i<4;i++){
        if(joins[i]?.[key]){
          // Opposite edges use opposite offsets in local coordinates.
          const dx=i>=2?-spread:spread
          const end=(i===0||i===3)?spread:-spread
          bar(c,hi,dx-.033,-.514,.066,.55+end)
          bar(c,'#f8fcf879',dx-.027,-.51,.015,.505+end)
          bar(c,'#131f30',dx-.047,-.445,.094,.035)
          bar(c,'#91abb4',dx-.04,-.443,.08,.019)
        }
        c.rotate(Math.PI/2)
      }
      bar(c,hi,spread-.037,spread-.037,.074,.074)
    })
    if(joins.filter(n=>n&&services.some(s=>cell[s]&&n[s])).length!==2){
      bar(c,'#a7b7be',-.179,-.179,.358,.358)
      bar(c,'#314153',-.156,-.156,.312,.312)
      services.forEach((s,i)=>{if(cell[s])bar(c,serviceInk[i],-.116,-.112+i*.08,.231,.044)})
    }
  }
  c.restore()
}

// Cached at world scale rather than screen scale. Camera motion never forces
// the 120 independent floor materials and underground paths to be regenerated.
export function terrain(p:DistrictProps,turn:number,plots:Plot[],ratio:number,shadows:boolean){
  const w=turn&1?p.height:p.width,h=turn&1?p.width:p.height
  const W=(w+h)*U+(p.campus?1460:380),H=(w+h)*V+(p.campus?680:436)
  const canvas=buffer(W*ratio,H*ratio)
  const c=canvas.getContext('2d')!
  c.scale(ratio,ratio)
  c.translate(W/2,H/2)
  const seed=hash(p.city||'HQ')
  const accent=(offerings[p.style||'']||offerings.original).color
  if(p.campus)island(c,w,h,seed)
  else undercroft(c,w,h,accent)
  for(const item of plots){
    c.save();c.translate(item.x,item.y)
    if(p.campus)soil(c,item.cell.kind,item.id,p,turn,seed)
    else floor(c,item.cell,item.id,p,turn,seed)
    c.restore()
  }
  if(!p.campus){
    if(shadows){
      const pt=project(-w/2,-h/2)
      for(const sign of [-1,1]){
        c.save();c.translate(pt.x,pt.y);c.scale(sign,1);c.transform(1,.5,0,1,0,0)
        bar(c,linear(c,0,0,0,80,'#0e253987','#18384b00'),0,0,(sign===1?w:h)*U,80)
        c.restore()
      }
    }
    backWall(c,w,h,accent,p)
  }
  if(shadows)for(const item of plots){
    if(openKinds.has(item.cell.kind))continue
    c.save();c.translate(item.x,item.y)
    const k=p.campus?.94:.71
    polygon(c,'#1623323d',-U*k,0,0,-V*k,46,-V*k-7,U*k+48,-5,45,V*k-6,0,V*k)
    glow(c,'#06111ee6',3,3,89*k,.59)
    diamond(c,'#0616264e',0,2,k)
    c.restore()
  }
  return {canvas,W,H}
}
