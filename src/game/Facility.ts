import Phaser from 'phaser'
import { catalog } from '../sim/data'
import type { GameState, Stats, Staff, HardwareKind } from '../sim/types'
import { drawSite, drawGlass, slots, iso } from './site'
import { drawEquipment } from './equipment'
import { drawPerson, drawDesk } from './people'
import { bindControls } from './controls'

export type Overlay = 'normal'|'thermal'|'power'
export type Pick = 'asset'|'staff'|'slot'
export type SceneData = {
  state:GameState; metrics:Stats; layer:Overlay; speed:number; placing:HardwareKind|null
}
export type Screen = {left:number;top:number;width:number;height:number}
type Sprite = Phaser.GameObjects.Image
type Person = {sprite:Sprite; member:Staff; index:number; x:number;y:number;next:number;wait:number;phase:number;cart:boolean}
type Light = {image:Sprite; scale:number; rate:number; phase:number; power:number}
type Target = {x:number;y:number;id:number;type:Pick;h:number}
type Pen = CanvasRenderingContext2D

// Additive, animated bands of coolant or exhaust crossing a radial falloff.
class Airflow extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
  constructor(game:Phaser.Game) {
    super({game,fragShader:`
    precision mediump float;
    uniform sampler2D uMainSampler;
    uniform float uTime;
    varying vec2 outTexCoord;
    varying vec4 outTint;
    void main(){
      vec2 st = outTexCoord - 0.5;
      float flow = (st.x * 0.5 - st.y) * 40.0 + 1.6 * sin(st.x * 17.0 + uTime);
      float alpha = 0.85 + 0.15 * cos(flow - uTime*2.4);
      gl_FragColor = texture2D(uMainSampler,outTexCoord) * vec4(outTint.bgr,1.0) * outTint.a * alpha;
    }`})
  }
  onPreRender(){ this.set1f('uTime',this.game.loop.time*.001) }
}
const glowColors={train:0xff7315, serve:0x03dcff,idle:0x25ffa2,fault:0xff1736}
const clamp=Phaser.Math.Clamp
const home={x:70,y:237}
const walkRoutes = [
  [[1.15,4.68],[6.99,4.68],[6.99,7.25],[1.15,7.25]],
  [[8.46,2.03],[8.55,3.2],[9.68,3.2],[9.2,2.03]],
  [[10.57,2],[10.44,3.3],[9.8,3.3],[10.03,2.03]],
  [[1.12,2.2],[6.98,2.2],[6.98,4.68],[1.12,4.68]],
  [[8.1,5],[10.95,5],[10.95,7.17],[7.08,7.17],[7.08,5]],
]

export class Facility extends Phaser.Scene {
  private dataView:SceneData
  private inspect:(kind:Pick,id:number)=>void
  private screen:Screen={left:0,top:0,width:0,height:0}
  private scaleRatio=1
  private focus={...home}
  private zoomLevel=1
  private fit=1
  private ready=false
  private rendered=''
  private people:Person[]=[]
  private tools:Phaser.GameObjects.GameObject[]=[]
  private emitters:Light[]=[]
  private targets:Target[]=[]
  private clockMs=0
  private ventilation:Phaser.GameObjects.Particles.ParticleEmitter[]=[]
  constructor(data:SceneData,inspect:(kind:Pick,id:number)=>void) {
    super('facility');this.dataView=data;this.inspect=inspect
  }
  sync(value:SceneData){ this.dataView=value }
  layout(screen:Screen,pixelRatio:number){
    this.screen=screen;this.scaleRatio=pixelRatio
    this.fit=Math.min(screen.width/1210,screen.height/770)
    this.applyCamera()
  }
  resetView(){ this.zoomLevel=1;this.focus={...home};this.applyCamera() }
  move(x:number,y:number){
    this.focus.x-=x/(this.fit*this.zoomLevel)
    this.focus.y-=y/(this.fit*this.zoomLevel)
    this.applyCamera()
  }
  zoomBy(ratio:number,x?:number,y?:number){
    const s=this.screen
    const prev=this.zoomLevel
    this.zoomLevel=clamp(prev*ratio,.72,3.8)
    const offset=(1/prev-1/this.zoomLevel)/this.fit
    if(x!==undefined&&y!==undefined){
      this.focus.x+=(x-s.left-s.width/2)*offset
      this.focus.y+=(y-s.top-s.height/2)*offset
    }
    this.applyCamera()
  }
  private applyCamera(){
    if(!this.ready)return
    const s=this.screen,z=this.fit*this.zoomLevel
    this.focus.x=clamp(this.focus.x,-470,610)
    this.focus.y=clamp(this.focus.y,-60,570)
    this.cameras.main.setOrigin(0,0).setZoom(z*this.scaleRatio)
      .setScroll(this.focus.x-(s.left+s.width/2)/z,this.focus.y-(s.top+s.height/2)/z)
  }
  tap(x:number,y:number){
    const cam=this.cameras.main
    const ax=x*this.scaleRatio/cam.zoom+cam.scrollX
    const ay=y*this.scaleRatio/cam.zoom+cam.scrollY
    const placing=!!this.dataView.placing
    const targets:Target[]=placing?[]:this.people.map(p=>({x:p.sprite.x,y:p.sprite.y,id:p.member.id,type:'staff',h:58}))
    targets.push(...this.targets)
    let best:Target|undefined
    let score=Infinity
    for(const t of targets){
      if((t.type==='slot')!==placing)continue
      const r=t.type==='staff'?22:53
      const dx=(ax-t.x)/r,dy=(ay-t.y+t.h*.4)/(t.h*.55+(t.type==='staff'?6:25))
      const d=dx*dx+dy*dy
      if(d<1.17&&d<score){best=t;score=d}
    }
    if(best)this.inspect(best.type,best.id)
  }
  private bake(key:string,w:number,h:number,x:number,y:number,draw:(c:Pen)=>void,scale=2){
    if(this.textures.exists(key))return
    const tex=this.textures.createCanvas(key,w*scale,h*scale)!
    const c=tex.getContext()
    c.scale(scale,scale);c.translate(x,y)
    draw(c);tex.refresh()
  }
  create(){
    const remove=bindControls(this.game.canvas,this)
    this.events.once('shutdown',remove)
    if(this.renderer.type===Phaser.WEBGL)
      (this.renderer as Phaser.Renderer.WebGL.WebGLRenderer).pipelines.add('Airflow',new Airflow(this.game))
    const detail=this.renderer.type===Phaser.WEBGL && (this.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl.getParameter(3379)<2700?1.5:2
    this.bake('room',1340,900,600,180,drawSite,detail)
    this.add.image(-600,-180,'room').setOrigin(0).setScale(1/detail).setDepth(-1000)
    for(const side of ['left','front','right'] as const) {
      this.bake(side,530,410,-155,-90,c=>drawGlass(c,side))
      this.add.image(155,90,side).setOrigin(0).setScale(.5).setDepth(side==='left'?194:430)
    }
    for(let i=0;i<2;i++){
      this.bake('desk'+i,172,152,86,102,c=>drawDesk(c,i))
      const [x,y]=iso(8.47+1.93*i,1.13,4)
      this.add.image(x,y,'desk'+i).setScale(.5).setOrigin(.5,102/152).setDepth(y)
    }
    this.bake('mist',128,128,64,64,c=>{
      const g=c.createRadialGradient(0,0,0,0,0,64)
      g.addColorStop(0,'#fff');g.addColorStop(.45,'#ffffff82');g.addColorStop(1,'#ffffff00')
      c.fillStyle=g;c.fillRect(-64,-64,128,128)
    },1)
    this.bake('spark',12,12,6,6,c=>{
      c.fillStyle='#ffffff';c.beginPath();c.arc(0,0,3.5,0,Math.PI*2);c.fill()
    },1)
    this.ready=true
    this.applyCamera()
  }
  private lamp(x:number,y:number,w:number,h:number,tint:number,alpha:number,depth:number,rate=0,flow=false) {
    const image=this.add.image(x,y,'mist').setDisplaySize(w,h).setTint(tint)
      .setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha)
    if(flow&&this.renderer.type===Phaser.WEBGL)image.setPipeline('Airflow')
    this.tools.push(image)
    if(rate)this.emitters.push({image,scale:alpha,rate,phase:x*.13,power:tint===glowColors.fault?.85:.32})
    return image
  }
  private rebuild(){
    for(const obj of this.tools)obj.destroy()
    this.tools=[];this.targets=[];this.emitters=[];this.ventilation=[]
    const {state,metrics,layer,placing}=this.dataView
    const racks=state.hardware.filter(h=>catalog[h.kind].compute)
    const reserved=Math.round(racks.length*state.allocation/100)
    const hardware=this.add.graphics().setDepth(-2)
    this.tools.push(hardware)
    for(const item of state.hardware){
      const {kind,fault}=item
      const [x,y]=iso(...slots[item.slot])
      const j=racks.indexOf(item)
      const mode=fault||metrics.throttle>0&&j>=0?'fault':
        j<0?'idle':j<reserved?(state.training?'train':'idle'):metrics.tokens>0?'serve':'idle'
      const key=kind+mode
      this.bake(key,156,184,78,136,c=>drawEquipment(c,kind,mode))
      this.tools.push(this.add.image(x,y,key).setOrigin(.5,136/184).setScale(.5).setDepth(y))
      this.targets.push({x,y,type:'asset',id:item.id,h:j<0?66:96})
      const color=glowColors[mode],rate=mode==='fault'?10:mode==='train'?3.8:2.7
      this.lamp(x-31,y+15,175,88,color,j<0?.18:.52,-1,rate)
      const lamps:Partial<Record<HardwareKind,[number,number]>>={
        crac:[38,48],chiller:[38,57],switch:[14,25],transformer:[14,27],backup:[14,17]
      }
      const [dx,dy]=lamps[kind]??[30,73]
      if(kind!=='solar')this.lamp(x-dx,y-dy,64,36,color,.34,y+.05,rate)
      if(j>=0){
        this.lamp(x-49,y-46,16,94,color,.45,y+.06,rate)
        this.lamp(x-11,y-25,14,88,color,.38,y+.06,rate)
      }
      const product=catalog[kind]
      if(product.cooling&&!fault){
        const exhaust=this.add.particles(x,y-65,'spark',{
          speedX:{min:-18,max:6},speedY:{min:-34,max:-12},lifespan:1350,frequency:160,
          alpha:{start:.64,end:0},scale:{start:.41,end:.09},tint:0x99f6ff,blendMode:'ADD',
          x:{min:-20,max:20}
        }).setDepth(y+.1)
        this.ventilation.push(exhaust);this.tools.push(exhaust)
      }
      if(layer!=='normal'){
        const hot=layer==='thermal'
        const load=metrics.power/metrics.powerCap
        const tint=fault?0xff103b:hot?product.cooling?0x009fff:metrics.temp>45?0xff2010:0xff670b:
          product.capacity?0x34edb9:load>.89?0xff3c0a:0xffba03
        const u=hot?product.cooling?1.1:clamp(metrics.temp/50,.42,1):clamp(product.power*4+.47,.35,1)
        this.lamp(x,y-35,188,150,tint,u,610,1.4,hot)
        if(hot){
          this.lamp(x+(product.cooling?-48:43),y-10,265,136,tint,u*.61,608,2.2,true)
          if(j>=0)this.lamp(x-60,y+30,127,55,0x007dff,.52,608,2.2,true)
        } else {
          const src=state.hardware.find(a=>catalog[a.kind].capacity&&!a.fault)
          const [a,b]=iso(...(src?slots[src.slot]:[5.9,1] as [number,number]))
          hardware.lineStyle(4,tint,.87).lineBetween(a,b,x,y)
        }
      }
    }
    if(placing){
      const marks=this.add.graphics().setDepth(800)
      this.tools.push(marks)
      for(const [slot,point] of slots.entries()) {
        if(state.hardware.some(h=>h.slot===slot))continue
        const [x,y]=iso(...point)
        const points=[{x:x-48,y},{x,y:y-24},{x:x+48,y},{x,y:y+24}]
        marks.lineStyle(2.7,0x54ffdd,1).fillStyle(0x00705a,.9).fillPoints(points,true).strokePoints(points,true)
        marks.lineStyle(4,0xfaffff,1).lineBetween(x-10,y,x+10,y).lineBetween(x,y-10,x,y+10)
        this.targets.push({x,y,id:slot,type:'slot',h:0})
      }
    }
  }
  private animateStaff(dt:number) {
    const crew=this.dataView.state.staff
    this.people=this.people.filter(p=>{
      if(crew.some(a=>a.id===p.member.id))return true
      p.sprite.destroy();return false
    })
    let tech=0,dev=0,other=0
    for(const member of crew){
      const index=member.role==='tech'?(tech++%2===0?0:3):['cuda','research','safety'].includes(member.role)?1+dev++%2:4
      let p=this.people.find(a=>a.member.id===member.id)
      if(!p){
        const count=this.people.filter(a=>a.index===index).length
        const start= count ? (count%3)+1 :index===0?2:index===3?2:0
        const [x,y]=walkRoutes[index][start]
        const sprite=this.add.image(0,0,'spark').setOrigin(22/74,64/92).setScale(.5)
        p={member,index,sprite,x:index===0&&!count?4.5:x,y,next:(start+1)%walkRoutes[index].length,wait:index===1||index===2?3:0,phase:0,cart:index===0||index===3}
        this.people.push(p)
      }
      const route=walkRoutes[p.index]
      const worn=this.dataView.state.hardware.find(h=>h.fault==='leak'||h.fault==='offline'||h.health<89&&!h.fault)
      const dest=p.cart&&worn?slots[worn.slot]:null
      // Approach the affected bay via the nearest cross-aisle.
      const lane=dest?dest[1]<2?2.2:dest[1]<5?4.68:7.22:0
      const [tx,ty]=dest?(Math.abs(p.y-lane)>.06?Math.abs(p.x-7)>.05?[7,p.y]:[7,lane]:[dest[0],lane]):route[p.next]
      const dist=Math.hypot(tx-p.x,ty-p.y)
      const moving=dist>.03&&p.wait<=0
      if(moving){
        const step=Math.min(dt*.57,dist)
        p.sprite.setFlipX(tx-p.x<ty-p.y)
        p.x+=step*(tx-p.x)/dist;p.y+=step*(ty-p.y)/dist
        p.phase=(p.phase+step*1.3)%1
      } else if(p.wait>0) p.wait-=dt
      else if(!dest){
        p.next=(p.next+1)%route.length
        p.wait=p.cart?.45:2.3+member.id%3
      }
      const [x,y]=iso(p.x,p.y,p.index===1||p.index===2?4:0)
      const frame=moving?Math.floor(p.phase*8):0
      const key=member.role+'-'+member.id%6+'-'+frame
      this.bake(key,74,92,22,64,c=>drawPerson(c,member.role,member.id%6,frame/8,p!.cart))
      p.sprite.setTexture(key).setOrigin(22/74,64/92).setPosition(x,y).setDepth(y+1)
    }
  }
  update(_time:number,delta:number){
    const {state,layer,placing,metrics,speed}=this.dataView
    const signature=[layer,placing,state.allocation,!!state.training,metrics.throttle>0,metrics.tokens>0,
      layer==='normal'?'':Math.round(metrics.temp)+'/'+metrics.power,
      ...state.hardware.map(h=>[h.id,h.fault,h.slot])].join('|')
    if(signature!==this.rendered){ this.rebuild();this.rendered=signature }
    const dt=Math.min(80,delta)*Math.sqrt(speed)/1000
    this.clockMs+=dt
    for(const l of this.emitters)l.image.alpha=l.scale*(1-l.power*.5+l.power*.5*Math.sin(this.clockMs*l.rate+l.phase))
    for(const a of this.ventilation)a.timeScale=Math.sqrt(speed)
    this.animateStaff(dt)
  }
}

export function mountFacility(el:HTMLElement,area:HTMLElement,data:SceneData,pick:(kind:Pick,id:number)=>void) {
  const scene=new Facility(data,pick)
  const game=new Phaser.Game({
    type:Phaser.AUTO,parent:el,transparent:true,banner:false,audio:{noAudio:true},scene,
    width:el.clientWidth,height:el.clientHeight,scale:{mode:Phaser.Scale.NONE},
    render:{antialias:true,roundPixels:false,powerPreference:'high-performance'},
    input:{keyboard:false,mouse:false,touch:false},fps:{target:60,smoothStep:true}
  })
  const resize=()=>{
    const px=Math.min(2,devicePixelRatio||1)
    const bounds=el.getBoundingClientRect(), rect=area.getBoundingClientRect()
    if(!bounds.width||!bounds.height)return
    const w=Math.round(bounds.width*px),h=Math.round(bounds.height*px)
    if(game.scale.width!==w||game.scale.height!==h)game.scale.resize(w,h)
    scene.layout({left:rect.left-bounds.left,top:rect.top-bounds.top,width:rect.width,height:rect.height},px)
  }
  const observer=new ResizeObserver(resize)
  observer.observe(el);observer.observe(area)
  game.events.on('ready',resize)
  return {scene,destroy:()=>{observer.disconnect();game.destroy(true)}}
}
