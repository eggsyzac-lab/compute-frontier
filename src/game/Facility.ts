import { instrument, updateReadouts, type Readout } from './telemetry'
import { drawRotors, rotorFrames, rotorSize, rotors, type Face } from './testBay'
import Phaser from 'phaser'
import { catalog } from '../sim/data'
import type { GameState, Stats, Staff, HardwareKind } from '../sim/types'
import { drawGlass, iso, type Point } from './site'
import { siteLevel } from '../expansion'
import { planFor, type Plan } from './plans'
import { drawInterior, drawProp, drawTruck, windowSpan } from './interiors'
import { marketingBreaks } from './marketingRoom'
import { WalkGrid } from './pathing'
import { drawEquipment } from './equipment'
import { drawPerson } from './people'
import { bindControls } from './controls'
import { renderBudget, pixelRatio, type RenderSettings } from './renderBudget'

export type Overlay = 'normal'|'thermal'|'power'
export type Pick = 'asset'|'staff'|'slot'|'build'|'ceo'|'meetings'|'marketing'
export type SceneData = RenderSettings & {
  covered?:boolean; state:GameState; metrics:Stats; layer:Overlay; speed:number; placing:HardwareKind|null; floor?:'hq'|'facility'|'marketing'
}
export type Screen = {left:number;top:number;width:number;height:number}
type Sprite = Phaser.GameObjects.Image
type Person = {
  sprite:Sprite; id:number; role:Staff['role']|'ceo'|'marketing'; point:Point; path:Point[]; next:number
  frame:number; skin:string
  wait:number; phase:number; repairing:number; variant:number; meetingPace:number
}
type Light = {image:Sprite; scale:number; rate:number; phase:number; power:number}
type Target = {x:number;y:number;id:number;type:Pick;h:number}
type Rotor = {image:Sprite, parent?:Sprite, dy:number, phase:number, rate:number}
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
  active=false
  onPreRender(){ if(this.active)this.set1f('uTime',this.game.loop.time*.001) }
}
const glowColors={train:0xff7315, serve:0x03dcff,idle:0x25ffa2,fault:0xff1736}
const marketingRoles=['social','creator','community','growth','pr','cmo']
const clamp=Phaser.Math.Clamp
export class Facility extends Phaser.Scene {
  private dataView:SceneData
  private readonly budget:ReturnType<typeof renderBudget>
  private dirty=true
  private sampleTime=0
  private frames=0
  private measuredFPS=0
  private nextWeather=0
  private airflow?:Airflow
  private skins=new Map<string,Set<string>>()
  private damaged:GameState['hardware']=[]
  private flash?:Phaser.Time.TimerEvent
  private delivery?:Phaser.Tweens.Tween
  private inspect:(kind:Pick,id:number)=>void
  private screen:Screen={left:0,top:0,width:0,height:0}
  private scaleRatio=1
  private home={x:70,y:237}
  private focus={...this.home}
  private plan!:Plan
  private grid!:WalkGrid
  private floorKey=''
  private occupiedKey=''
  private meetingId=0
  private material:Sprite[]=[]
  private sceneKeys:string[]=[]
  private permanentTargets:Target[]=[]
  private readouts:Readout[]=[]
  private climate!:Phaser.GameObjects.Graphics
  private cursor!:Phaser.GameObjects.Graphics
  private arrow!:Sprite
  private selection!:Sprite
  private speech!:Sprite
  private arrival?:{sprite:Sprite,elapsed:number}
  private knownDevices:Set<number>
  private zoomLevel=1
  private fit=1
  private ready=false
  private rendered=''
  private people:Person[]=[]
  private tools:Phaser.GameObjects.GameObject[]=[]
  private emitters:Light[]=[]
  private rotors:Rotor[]=[]
  private nextRotor=0
  private targets:Target[]=[]
  private clockMs=0
  private ventilation:Phaser.GameObjects.Particles.ParticleEmitter[]=[]
  constructor(data:SceneData,inspect:(kind:Pick,id:number)=>void) {
    super('facility');this.dataView=data;this.inspect=inspect
    this.knownDevices=new Set(data.state.hardware.map(h=>h.id))
    this.budget=renderBudget(data)
  }
  getSnapshot(){ return this.dataView }
  getFPS(){ return this.game?.isPaused?0:this.measuredFPS }
  sync(value:SceneData){
    const prev=this.dataView
    this.dataView=value
    if(value.state!==prev.state||value.metrics!==prev.metrics||value.floor!==prev.floor||
       value.layer!==prev.layer||value.placing!==prev.placing||value.speed!==prev.speed)this.dirty=true
    if(this.dirty||value.covered!==prev.covered)this.invalidate()
  }
  // Pointer input and React both work outside Phaser's frame loop. Draw a fresh
  // frame for those changes, but keep a paused game or covered lab off the GPU.
  invalidate(){
    if(!this.ready)return
    if(this.dataView.covered||document.hidden){
      this.game.pause()
      return
    }
    if(this.game.isPaused){
      this.sampleTime=0
      this.game.resume()
    }
  }
  layout(screen:Screen,pixelRatio:number){
    this.screen=screen;this.scaleRatio=pixelRatio
    const {w,h}=this.plan??{w:11.5,h:9}
    this.fit=Math.max(.01,Math.min(screen.width/(56*(w+h)+62),screen.height/(28*(w+h)+201)))
    this.applyCamera()
  }
  resetView(){ this.zoomLevel=1;this.focus={...this.home};this.applyCamera() }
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
    if(!this.ready||!this.plan)return
    this.invalidate()
    const s=this.screen,z=this.fit*this.zoomLevel
    this.focus.x=clamp(this.focus.x,-this.plan.h*56+48,this.plan.w*56-48)
    this.focus.y=clamp(this.focus.y,-60,(this.plan.h+this.plan.w)*28)
    this.cameras.main.setOrigin(0,0).setZoom(z*this.scaleRatio)
      .setScroll(this.focus.x-(s.left+s.width/2)/z,this.focus.y-(s.top+s.height/2)/z)
  }
  tap(x:number,y:number){
    if(!this.ready||!this.plan)return
    const cam=this.cameras.main
    const ax=x*this.scaleRatio/cam.zoom+cam.scrollX
    const ay=y*this.scaleRatio/cam.zoom+cam.scrollY
    const placing=!!this.dataView.placing
    const targets:Target[]=placing?[]:this.people.map(p=>({
      x:p.sprite.x,y:p.sprite.y,id:p.id,type:p.role==='ceo'?'ceo':p.role==='marketing'?'marketing':'staff',h:60
    }))
    if(!placing)targets.push(...this.permanentTargets)
    targets.push(...this.targets)
    let best:Target|undefined
    let score=Infinity
    for(const t of targets){
      if((t.type==='slot')!==placing)continue
      const character=t.type==='staff'||t.type==='ceo'||(t.type==='marketing'&&t.h===60)
      const r=character?Math.max(23,10*this.scaleRatio/cam.zoom):53
      const dx=(ax-t.x)/r,dy=(ay-t.y+t.h*.4)/(t.h*.55+(character?8:25))
      const distance=dx*dx+dy*dy
      const d=character?distance*.79:distance
      if(distance<1.15&&d<score){best=t;score=d}
    }
    if(best){ this.inspect(best.type,best.type==='marketing'?0:best.id);return }
    if(placing)return
    // Invert the isometric projection before routing around occupied floor cells.
    const [u,v]=[(ax+ay*2)/112,(ay*2-ax)/112]
    const founder=this.people.find(p=>p.id===0)
    if(founder&&u>=0&&v>=0&&u<this.plan.w&&v<this.plan.h){
      founder.path=this.grid.route(founder.point,[u,v])
      founder.wait=0
      this.showPath(founder)
    }
  }
  private showPath(actor:Person){
    this.invalidate()
    this.cursor.clear()
    if(!actor.path.length)return
    const path=[actor.point,...actor.path].map(([u,v])=>{
      const [x,y]=iso(u,v)
      return {x,y}
    })
    const {x,y}=path[path.length-1]
    const color=Phaser.Display.Color.HexStringToColor(this.dataView.state.founder.color).color
    this.cursor.lineStyle(1.8,color,.9).strokePoints(path)
    this.cursor.lineStyle(2.5,color).strokeEllipse(x,y,47,23).fillStyle(color,.4).fillEllipse(x,y,41,20)
  }
  private bake(key:string,w:number,h:number,x:number,y:number,draw:(c:Pen)=>void,scale=2){
    if(this.textures.exists(key))return
    // Immutable drawings don't need CanvasTexture's second full-size ImageData
    // copy or its upload of the blank canvas. Draw once and upload just the result.
    const pool=Phaser.Display.Canvas.CanvasPool
    const canvas=pool.create2D(this,Math.ceil(w*scale),Math.ceil(h*scale))
    try{
      const c=canvas.getContext('2d')
      if(!c)throw new Error('Cannot allocate room artwork')
      c.scale(scale,scale);c.translate(x,y)
      draw(c)
      this.textures.create(key,canvas)!.add('__BASE',0,0,0,canvas.width,canvas.height)
    }catch(error){
      pool.remove(canvas)
      throw error
    }
  }
  create(){
    const remove=bindControls(this.game.canvas,this)
    const cleanup=()=>{this.ready=false;remove()}
    this.events.once('shutdown',cleanup)
    this.events.once('destroy',cleanup)
    if(this.renderer.type===Phaser.WEBGL&&this.budget.quality!=='low'){
      this.airflow=new Airflow(this.game)
      const renderer=this.renderer as Phaser.Renderer.WebGL.WebGLRenderer
      renderer.pipelines.add('Airflow',this.airflow)
    }
    this.bake('spark',12,12,6,6,c=>{
      c.fillStyle='#ffffff';c.beginPath();c.arc(0,0,3.5,0,Math.PI*2);c.fill()
    },1)
    this.climate=this.add.graphics().setDepth(-850)
    this.cursor=this.add.graphics().setDepth(-1)
    this.bake('arrow',48,40,24,20,c=>{
      c.fillStyle='#071629';c.strokeStyle='#041025';c.lineWidth=6;c.lineJoin='round'
      c.beginPath();c.moveTo(-10,-6);c.lineTo(10,-6);c.lineTo(0,6);c.closePath()
      c.stroke();c.fillStyle='#fff';c.fill()
    })
    this.arrow=this.add.image(0,0,'arrow').setScale(.5).setDepth(710)
    this.bake('selection',84,44,42,22,c=>{
      c.strokeStyle='#091529';c.lineWidth=7;c.beginPath();c.ellipse(0,0,33,15,0,0,2*Math.PI);c.stroke()
      c.strokeStyle='#fff';c.lineWidth=4;c.stroke();c.fillStyle='#ffffff40';c.fill()
    })
    this.selection=this.add.image(0,0,'selection').setScale(.5)
    this.bake('speech',48,40,24,20,c=>{
      c.beginPath();c.lineWidth=3;c.lineJoin='round'
      c.moveTo(-14,7);c.lineTo(-9,7);c.lineTo(-11,15);c.lineTo(0,7);c.lineTo(14,7)
      c.quadraticCurveTo(20,7,20,1);c.lineTo(20,-10);c.quadraticCurveTo(20,-16,14,-16)
      c.lineTo(-14,-16);c.quadraticCurveTo(-20,-16,-20,-10);c.lineTo(-20,1);c.quadraticCurveTo(-20,7,-14,7)
      c.closePath();c.strokeStyle='#041025';c.stroke();c.fillStyle='#f5fcff';c.fill()
      c.fillStyle='#102039'
      for(let i=-1;i<=1;i++){c.beginPath();c.arc(i*9,-4.5,2.8,0,2*Math.PI);c.fill()}
    })
    this.speech=this.add.image(0,0,'speech').setScale(.5).setDepth(710).setVisible(false)
    this.ready=true
    this.invalidate()
  }
  private refreshSite(){
    const {state,floor,placing}=this.dataView
    const {founder}=state
    const level=siteLevel(state)
    const hq=floor==='hq'&&level>=4&&!placing
    const marketing=floor==='marketing'&&!placing
    const signature=JSON.stringify([marketing?0:level,hq,marketing,founder.logo,founder.name,founder.avatar,founder.color,founder.interior])
    const moved=signature!==this.floorKey
    if(moved){
      for(const {ink} of this.readouts)ink.destroy()
      this.readouts=[]
      for(const sprite of this.material)sprite.destroy()
      for(const worker of this.people)worker.sprite.destroy()
      this.arrival?.sprite.destroy()
      for(const key of this.sceneKeys)this.textures.remove(key)
      this.arrival=undefined
      this.material=[];this.people=[];this.permanentTargets=[];this.sceneKeys=[]
      this.cursor.clear()
      this.floorKey=signature
      this.nextWeather=0
      this.plan=planFor(level,hq,marketing)
      this.occupiedKey='';this.rendered='';this.meetingId=0
      const {w,h,props}=this.plan
      this.home={x:(w-h)*28,y:(w+h)*14-50}
      const limit=this.renderer.type===Phaser.WEBGL
        ? (this.renderer as Phaser.Renderer.WebGL.WebGLRenderer).getMaxTextureSize() : 4096
      const width=Math.ceil((w+h)*56)+130, height=Math.ceil((w+h)*28)+290
      const art=this.budget.art
      const res=Math.min(art,limit/Math.max(width,height))
      const ox=h*56+65
      this.bake('room',width,height,ox,180,c=>drawInterior(c,this.plan,founder),res)
      this.sceneKeys.push('room')
      this.material.push(this.add.image(-ox,-180,'room').setOrigin(0).setScale(1/res).setDepth(-1000))
      if(this.plan.industrial)for(const side of ['left','front','right'] as const){
        this.bake(side,530,410,-155,-90,c=>drawGlass(c,side),art)
        this.material.push(this.add.image(155,90,side).setOrigin(0).setScale(1/art).setDepth(side==='left'?194:430))
      }
      for(const prop of props){
        const key=[prop.kind,prop.w,prop.h,prop.flip].join(':')
        if(!this.textures.exists(key)){
          this.bake(key,266,214,133,144,c=>drawProp(c,prop,founder,hq),art)
          this.sceneKeys.push(key)
        }
        const [x,y]=iso(prop.x,prop.y,prop.raised)
        this.material.push(this.add.image(x,y,key).setOrigin(.5,144/214).setScale(1/art).setDepth(y))
        const mode=instrument(prop,hq)
        if(mode&&(mode==='load'||this.budget.quality!=='low')){
          const ink=this.add.graphics().setPosition(x,y).setDepth(y+.01)
          this.readouts.push({ink,mode})
        }
        if(marketing&&['table','broadcast','stats','editor','desk','camera','ring'].includes(prop.kind))
          this.permanentTargets.push({x,y,type:'marketing',id:0,h:prop.kind==='table'?44:88})
        else if(prop.kind==='table'||prop.kind==='board')
          this.permanentTargets.push({x,y,type:'meetings',id:0,h:prop.kind==='table'?44:95})
        if(prop.kind==='executive')this.permanentTargets.push({x,y,type:'ceo',id:0,h:65})
      }
      const tint=Phaser.Display.Color.HexStringToColor(founder.color).color
      this.arrow.setTint(tint);this.selection.setTint(tint)
      this.resetView();this.layout(this.screen,this.scaleRatio)
    }
    const occupied=this.plan.hq?[]:state.hardware.map(item=>item.slot)
    const mask=occupied.join(',')
    if(moved||mask!==this.occupiedKey){
      this.grid=new WalkGrid(this.plan,occupied)
      this.occupiedKey=mask
      for(const p of this.people){
        const dest=p.path[p.path.length-1]
        p.point=this.grid.walkable(p.point)
        p.path=dest?this.grid.route(p.point,dest):[]
        if(!p.id)this.showPath(p)
      }
    }

  }
  private lamp(x:number,y:number,w:number,h:number,tint:number,alpha:number,depth:number,rate=0,flow=false) {
    // Phaser Canvas lacks sprite tinting. Bake the lamp color on fallback devices.
    const color=this.renderer.type===Phaser.WEBGL?'#ffffff':'#'+tint.toString(16).padStart(6,'0')
    const key='mist'+color
    this.bake(key,128,128,64,64,c=>{
      const g=c.createRadialGradient(0,0,0,0,0,64)
      g.addColorStop(0,color);g.addColorStop(.45,color+'82');g.addColorStop(1,color+'00')
      c.fillStyle=g;c.fillRect(-64,-64,128,128)
    },1)
    const image=this.add.image(x,y,key).setDisplaySize(w,h).setTint(tint)
      .setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha)
    if(flow&&this.airflow)image.setPipeline('Airflow')
    this.tools.push(image)
    if(rate)this.emitters.push({image,scale:alpha,rate,phase:x*.13,power:tint===glowColors.fault?.85:.32})
    return image
  }
  // Share rotor frames across every cabinet. The low profile uses the fixed
  // blades baked into the base texture and allocates no animation resources.
  private addRotor(face:Face,x:number,y:number,r:number,depth:number,rate:number,parent?:Sprite) {
    const key='extract-'+face
    if(!this.textures.exists(key)){
      this.bake(key,rotorSize*rotorFrames,rotorSize,0,0,c=>drawRotors(c,face),this.budget.art)
      const size=rotorSize*this.budget.art
      const strip=this.textures.get(key)
      for(let frame=0;frame<rotorFrames;frame++)
        strip.add(String(frame),0,frame*size,0,size,size)
    }
    const image=this.add.image(x,y,key,'0').setDepth(depth)
    const scale=r/(20*this.budget.art)
    if(face==='roof')image.setScale(Math.SQRT2*scale,Math.SQRT1_2*scale)
    else image.setScale(scale)
    this.tools.push(image)
    this.rotors.push({image,parent,dy:y-(parent?.y??0),rate,phase:Math.abs(Math.round(x+y))})
  }
  private spin() {
    const t=this.clockMs
    const advance=t>=this.nextRotor
    // Deliveries finish on wall time even when the simulation is paused.
    if(!advance&&!this.arrival)return
    if(advance)this.nextRotor=t+1/Math.min(30,this.budget.weather*2)
    for(const r of this.rotors) {
      if(r.parent){
        r.image.y=r.parent.y+r.dy
        r.image.alpha=r.parent.alpha
      }
      if(!advance)continue
      const frame=Math.floor(t*r.rate+r.phase)%rotorFrames
      if(r.image.frame.name!==String(frame))r.image.setFrame(String(frame))
    }
  }
  private rebuild(){
    this.flash?.remove(false);this.flash=undefined
    this.delivery?.stop();this.delivery=undefined
    for(const obj of this.tools)obj.destroy()
    this.tools=[];this.targets=[];this.emitters=[];this.ventilation=[]
    this.rotors=[];this.nextRotor=0
    const {state,metrics,layer,placing}=this.dataView
    const {slots,hq}=this.plan
    if(this.airflow)this.airflow.active=!hq&&layer==='thermal'
    if(hq)return
    const {art,particles,quality}=this.budget
    if(quality!=='low'){
      if(this.plan.level===2||this.plan.level===3){
        const x=128-this.plan.h*56
        this.addRotor('wall',x,-x*.5-82,20,-900,14)
      }
      for(const p of this.plan.props)if(p.kind==='fan'){
        const [x,y]=iso(p.x,p.y)
        this.addRotor('pedestal',x,y-50,20,y+.02,16)
      }
    }
    if(!placing&&!state.hardware.length){
      const [x,y]=iso(...slots[0])
      const hint=this.add.graphics().setDepth(-3)
      hint.fillStyle(0x12374b,.92).fillEllipse(x,y,73,41)
      hint.lineStyle(2,0x53f1c2,1).strokeEllipse(x,y,73,41)
      hint.lineStyle(4,0xbdffdf).lineBetween(x-11,y,x+11,y).lineBetween(x,y-10,x,y+10)
      this.tools.push(hint)
      this.targets.push({type:'build',id:0,x,y,h:0})
    }
    const racks=state.hardware.filter(h=>catalog[h.kind].compute)
    const reserved=Math.round(racks.length*state.allocation/100)
    const hardware=this.add.graphics().setDepth(-2)
    const arrived=state.hardware.find(item=>!this.knownDevices.has(item.id))
    this.knownDevices=new Set(state.hardware.map(item=>item.id))
    this.tools.push(hardware)
    for(const item of state.hardware){
      const {kind,fault}=item
      const [x,y]=iso(...slots[item.slot])
      const j=racks.indexOf(item)
      const mode=fault||metrics.throttle>0&&j>=0?'fault':
        j<0?'idle':j<reserved?(state.training?'train':'idle'):metrics.tokens>0?'serve':'idle'
      const key=kind+mode
      this.bake(key,156,184,78,136,c=>drawEquipment(c,kind,mode),art)
      const cabinet=this.add.image(x,y,key).setOrigin(.5,136/184).setScale((item.starter?.78:1)/art).setDepth(y)
      this.tools.push(cabinet)
      if(quality!=='low'&&!fault&&kind in rotors){
        const size=item.starter?.78:1
        for(const [u,v,r] of rotors[kind as keyof typeof rotors]){
          this.addRotor('roof',x+u*size,y+v*size,r*size,y+.025,mode==='idle'?11:18,cabinet)
        }
      }
      if(arrived===item){
        this.arrival?.sprite.destroy()
        if(!this.textures.exists('truck')){
          this.bake('truck',260,192,130,125,c=>drawTruck(c,state.founder),art)
          this.sceneKeys.push('truck')
        }
        this.arrival={sprite:this.add.image(0,0,'truck').setOrigin(.5,125/192).setScale(.94/art).setDepth(580),elapsed:0}
        this.delivery=this.tweens.add({targets:cabinet,alpha:{from:.2,to:1},y:{from:y-72,to:y},duration:740,ease:'Bounce.Out'})
        if(particles){
          const blink=this.add.particles(x,y,'spark',{
            speed:{min:30,max:105},angle:{min:185,max:355},scale:{start:.6,end:.07},
            lifespan:690,gravityY:120,alpha:{start:1,end:0},tint:0xffbc64,emitting:false
          }).setDepth(y+2)
          this.flash=this.time.delayedCall(320,()=>{if(blink.active)blink.explode(particles*2)})
          this.tools.push(blink)
        }
      }
      this.targets.push({x,y,type:'asset',id:item.id,h:j<0?66:96})
      const color=glowColors[mode],rate=mode==='fault'?10:mode==='train'?3.8:2.7
      this.lamp(x-31,y+15,175,88,color,j<0?.18:.52,-1,rate)
      const lamps:Partial<Record<HardwareKind,[number,number]>>={
        crac:[38,48],chiller:[38,57],switch:[14,25],transformer:[14,27],backup:[14,17]
      }
      const [dx,dy]=lamps[kind]??[30,73]
      const k=item.starter?.78:1
      if(kind!=='solar')this.lamp(x-dx*k,y-dy*k,64,36,color,.34,y+.05,rate)
      if(j>=0&&quality!=='low'){
        this.lamp(x-49*k,y-46*k,16,94*k,color,.45,y+.06,rate)
        this.lamp(x-11*k,y-25*k,14,88*k,color,.38,y+.06,rate)
      }
      const product=catalog[kind]
      if(product.cooling&&!fault&&particles){
        const exhaust=this.add.particles(x,y-65,'spark',{
          speedX:{min:-18,max:6},speedY:{min:-34,max:-12},lifespan:1350,frequency:Math.ceil(1350/particles),maxParticles:particles,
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
          const [a,b]=iso(...(src?slots[src.slot]:[this.plan.w-.4,1] as [number,number]))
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
  private actor(id:number,role:Person['role'],variant:number) {
    const {start,hq,stations,w,h,industrial}=this.plan
    const count=this.people.filter(p=>p.role===role).length
    let world:Point=start
    if(role!=='ceo') {
      if(role==='marketing')world=stations[variant]??start
      else if(role==='tech'&&industrial)world=count%2?[6.84,4.68]:[4.5,7.26]
      else if(role==='sales'||hq)world=[1.52+(count%3)*2, h*.73-1]
      else if(stations.length) world=stations[count%stations.length]
      else world=[w*.32,h*.61]
      // Stagger hires sharing one station until they depart for their own tasks.
      if(role!=='marketing'&&count>=2)world=[world[0]+(count%3-1)*.83,world[1]+.54*Math.floor(count/2)]
    }
    const sprite=this.add.image(0,0,'spark').setOrigin(22/74,64/92).setScale((role==='ceo'?1.28:1)/this.budget.art)
    const person:Person={sprite,id,role,variant,frame:-1,skin:'',point:this.grid.walkable(world,this.people.map(p=>p.point)),path:[],next:role==='marketing'?1:id%4,
      wait:role==='ceo'?0:1.2+(id%5)*.67,phase:0,repairing:0,meetingPace:2.35}
    this.people.push(person)
    return person
  }

  private syncCrew() {
    const {state}=this.dataView
    const {hq,marketing,meeting}=this.plan
    const crew=marketing?(state.marketing?.staff??[]):state.staff
    this.people=this.people.filter(p=>{
      if(!p.id||crew.some(a=>a.id===p.id))return true
      p.sprite.destroy();return false
    })
    if(!this.people.some(p=>p.id===0))this.actor(0,'ceo',state.founder.avatar)
    for(const member of crew){
      if(this.people.some(p=>p.id===member.id))continue
      if(marketing)this.actor(member.id,'marketing',Math.max(0,marketingRoles.indexOf(member.role)))
      else this.actor(member.id,member.role as Staff['role'],member.id%6)
    }
    this.damaged=hq?[]:state.hardware.filter(a=>a.fault==='leak'||a.fault==='offline'||(!a.fault&&a.health<89))
    const meetingId=marketing?0:state.business.meeting?.id??0
    if(meetingId!==this.meetingId) {
      this.meetingId=meetingId
      if(meetingId)for(const p of this.people){
        if(p.id!==meetingId&&p.id!==0) continue
        p.path=this.grid.route(p.point,meeting[p.id===0?0:1]);p.wait=0
        // Long walks must still finish within the two-day meeting at 5×.
        let distance=0, last=p.point
        for(const dest of p.path){
          distance+=Math.hypot(dest[0]-last[0],dest[1]-last[1])
          last=dest
        }
        p.meetingPace=Math.max(2.05,distance/2.55)
        if(!p.id)this.showPath(p)
      }
    }
    // A previous hire, role or meeting outfit should not retain animation
    // textures for the lifetime of a company. A skin is shared by all its users.
    const active=new Set<string>()
    for(const p of this.people){
      const service=p.role==='tech'&&!hq&&p.id!==meetingId
      const skin=[p.role,p.variant,service,p.id===0?state.founder.color:''].join('-')
      active.add(skin)
      if(p.skin!==skin){p.skin=skin;p.frame=-1}
    }
    for(const [skin,keys] of this.skins)if(!active.has(skin)){
      for(const key of keys)this.textures.remove(key)
      this.skins.delete(skin)
    }
  }

  private animateStaff(dt:number) {
    const {state,placing}=this.dataView
    const {w,h,industrial,hq,stations,marketing}=this.plan
    const {meetingId,damaged}=this
    this.speech.setVisible(false)
    let tech=0
    for(const p of this.people){
      const boss=p.role==='ceo'
      const inMeeting=meetingId!==0&&(boss||meetingId===p.id)
      const service=p.role==='tech'&&!hq&&!inMeeting
      const repair=service?damaged[tech++]:undefined
      if(repair&&p.repairing!==repair.id){
        const [x,y]=this.plan.slots[repair.slot]
        p.path=this.grid.route(p.point,[x,y+(y>h-1.4?-.91:.91)])
        p.wait=0
      }
      p.repairing=repair?.id??0
      if(!boss&&!p.path.length&&!repair&&!inMeeting&&p.wait<=0) {
        const stops:Point[]=service&&industrial?
          [[1.15,4.68],[6.99,4.68],[6.99,7.25],[1.15,7.25]]:
          marketing?[stations[p.variant]??this.plan.start,marketingBreaks[p.variant]]:
          hq?[[2.18,4.02],[5.36,1.87],[8.6,3.53],[5.2,7.05]]:
          industrial&&p.role!=='sales'?[[8.31,2.02],[8.57,3.15],[10.39,3.16],[10.91,2.07]]:
            [stations[p.id%stations.length]||[w*.45,2.1],[w-.94,h-.78],[w*.37,h*.63],[1.15,h-.83]]
        const next=stops[p.next++%stops.length]
        p.path=this.grid.route(p.point,marketing?next:[next[0]+.14*(p.id%4),next[1]+.11*(p.id%3)])
        p.wait=service?.55:1.4+p.id%3
      }
      const walking=p.path.length>0&&p.wait<=0&&dt>0
      let rear=false
      if(walking) {
        const [tx,ty]=p.path[0]
        const dx=tx-p.point[0],dy=ty-p.point[1],distance=Math.hypot(dx,dy)
        const step=Math.min(dt*(inMeeting?p.meetingPace:boss?2.35:service?1.08:.74),distance)
        if(distance>0){
          p.sprite.setFlipX(dx<dy)
          rear=dx+dy<-.001&&this.budget.quality!=='low'
          p.point[0]+=step*dx/distance;p.point[1]+=step*dy/distance;p.phase=(p.phase+step*1.18)%1
        }
        if(distance<=step+.001){
          p.path.shift()
          if(!p.path.length){
            if(boss)this.cursor.clear()
            else p.wait=service?.58:marketing&&p.next%2===1?7.5:2.75
          }
        }
      } else if(p.wait>0)p.wait-=dt
      const [a,b]=p.point
      const [x,y]=iso(a,b,industrial&&a>7.42&&b<4.24?4:0)
      // The same two task poses are reused for all visits to an aisle.
      const onTask=!walking&&!p.path.length&&!inMeeting&&!marketing&&!boss&&this.budget.quality!=='low'
      const work=onTask&&repair?'repair':onTask&&!service&&p.wait>0?'survey':'walk'
      const tick=work==='walk'?0:Math.floor(this.clockMs*(work==='repair'?4:1.7)+p.id)%2
      // Four rear-facing frames per shared outfit. Low mode only allocates
      // the original front strip. Do not duplicate idle or work poses.
      const frame=rear?this.budget.frames+2+Math.floor(p.phase*4):
        walking?Math.floor(p.phase*this.budget.frames):work!=='walk'?this.budget.frames+tick:0
      if(p.frame!==frame){
        const key=p.skin+'-'+frame
        if(!this.textures.exists(key)){
          const phase=rear?Math.floor(p.phase*4)/4:work==='walk'?frame/this.budget.frames:.25+tick*.5
          this.bake(key,74,92,22,64,c=>drawPerson(c,p.role==='ceo'?'sales':p.role,
            p.variant,phase,service,boss?state.founder.color:undefined,work,rear),this.budget.art)
          if(!this.skins.has(p.skin))this.skins.set(p.skin,new Set())
          this.skins.get(p.skin)!.add(key)
        }
        p.sprite.setTexture(key).setOrigin(22/74,64/92)
        p.frame=frame
      }
      if(x!==p.sprite.x||y!==p.sprite.y)p.sprite.setPosition(x,y).setDepth(y+1)
      if(inMeeting&&!p.path.length){
        p.sprite.setFlipX(!boss)
        if(!boss&&!placing)this.speech.setVisible(true).setPosition(x,y-71+3*Math.sin(this.clockMs*3))
      }
      if(boss){
        if(y!==this.selection.y)this.selection.setDepth(y-.3)
        this.selection.setPosition(x,y).setVisible(!placing)
        this.arrow.setPosition(x,y-85+3*Math.sin(this.clockMs*3)).setVisible(!placing)
      }
    }
  }

  private atmosphere(){
    const t=this.clockMs, {state}=this.dataView
    if(t<this.nextWeather)return
    this.nextWeather=t+1/this.budget.weather
    const drops=this.budget.quality==='low'?16:this.budget.quality==='medium'?30:54
    // One long lighting cycle across several fast simulation days.
    const night=.5-.5*Math.cos(t*.246)
    const storm=!!state.effects.heatwave?false:state.day%13>=10
    const r=255-Math.round(74*night+Number(storm)*9)
    const g=255-Math.round(52*night+Number(storm)*6)
    const b=state.effects.heatwave?223:255
    const tint=(r<<16)+(g<<8)+b
    for(const sprite of this.material)sprite.setTint(tint)
    const climate=this.climate.clear()
    updateReadouts(this.readouts,t,this.dataView.metrics,state.training?.progress??0)
    const {industrial,h,w}=this.plan
    if(!industrial){
      const window=windowSpan(this.plan)
      const {x,y,w:width,h:height}=window
      const pane=(u:number,v:number)=>({x:x+u,y:y+v+(x+u)/2})
      climate.fillStyle(0x06133f,night*.61).fillPoints([pane(0,0),pane(width,0),pane(width,height),pane(0,height)],true)
      if(storm) {
        climate.lineStyle(1.1,0xb2defa,.57)
        for(let i=0;i<drops;i++) {
          const u=(i*85+(t*37))%(width-12)+5,v=((i*31+t*105)%(height-11))+2
          const a=pane(u,v),end=pane(u+3,v+7)
          climate.lineBetween(a.x,a.y,end.x,end.y)
        }
      } else {
        // Aircraft moving behind the window panes as the day passes.
        const u=(t*17)%(width-10)+4
        const a=pane(u,12),end=pane(u+4,12)
        climate.lineStyle(1.7,0xffeffe,.86).lineBetween(a.x,a.y,end.x,end.y)
      }
    } else {
      // Reuse the room's throttled weather pass for the instrument lights.
      const {power,powerCap}=this.dataView.metrics
      const load=power/Math.max(.001,powerCap)
      const bars=Math.min(11,Math.ceil(load*11))
      for(let i=0;i<bars;i++) {
        const x=247+i*6
        climate.lineStyle(3.4,i<8?0x59fff1:i<10?0xffbc57:0xff385c,load>1?.68+.32*Math.cos(7*t):.97)
          .lineBetween(x,x*.5-62,x,x*.5-51)
      }
      if(this.budget.quality!=='low'){
        // Coolant pulses follow the blue feed down the west wall.
        climate.lineStyle(2.5,0xc3faff,.9)
        for(let i=0;i<4;i++) {
          const y=.22+(i*1.53+t*.87)%6.12
          const a=iso(.23,y,34),b=iso(.23,y+.23,34)
          climate.lineBetween(a[0],a[1],b[0],b[1])
        }
      }
      if(!storm)return
      climate.lineStyle(1.5,0x8acafa,.34)
      for(let i=0;i<drops;i++) {
        const x=i%2?-(h*56+18+i*4):w*56+18+i*4
        const y=((i*47+t*162)%373)-33
        climate.lineBetween(x,y,x+4,y+11)
      }
    }
  }
  private advanceTruck(delta:number){
    if(!this.arrival)return
    const {w,h}=this.plan
    this.arrival.elapsed+=delta/1000
    const {sprite,elapsed}=this.arrival
    const f=Math.min(1,elapsed/4)
    const u=f<.36?-.6+3.06*(1-(1-f/.36)**2):f<.6?2.46:2.46+Math.pow((f-.6)/.4,2)*Math.min(6,w)
    const [x,y]=iso(u,h+1.15,-2)
    sprite.setPosition(x,y).setAlpha(Math.min(1,f*12,(1-f)*6))
    if(f>=1){sprite.destroy();this.arrival=undefined}
  }
  private syncRoom(){
    this.refreshSite()
    const {state,layer,placing,metrics,speed}=this.dataView
    // Derive a visual signature only when the simulation / controls change.
    // Normal play has no dependency on the exact power and temperature readings.
    const thermal=layer==='thermal'?[Math.round(metrics.temp/4),metrics.temp>45]:null
    const power=layer==='power'&&metrics.power>metrics.powerCap*.89
    const racks=state.hardware.reduce((n,item)=>n+Number(!!catalog[item.kind].compute),0)
    const signature=[layer,!!placing,Math.round(racks*state.allocation/100),!!state.training,
      metrics.throttle>0,metrics.tokens>0,thermal,power,
      ...state.hardware.map(h=>[h.id,h.kind,h.fault,h.slot,h.starter])].join('|')
    if(signature!==this.rendered){ this.rebuild();this.rendered=signature }
    for(const a of this.ventilation)a.timeScale=Math.sqrt(speed)
    this.syncCrew()
    this.dirty=false
  }
  update(time:number,delta:number){
    if(this.dataView.covered||document.hidden){this.game.pause();return}
    if(!this.sampleTime){this.sampleTime=time;this.frames=0}
    else if(time-this.sampleTime>=1000){
      this.measuredFPS=Math.round(++this.frames*1000/(time-this.sampleTime))
      this.sampleTime=time;this.frames=0
    }else this.frames++
    if(this.dirty)this.syncRoom()
    const {speed}=this.dataView
    const dt=Math.min(80,delta)*Math.sqrt(speed)/1000
    this.clockMs+=dt
    for(const l of this.emitters)l.image.alpha=l.scale*(1-l.power*.5+l.power*.5*Math.sin(this.clockMs*l.rate+l.phase))
    this.advanceTruck(Math.min(delta,80))
    if(this.rotors.length)this.spin()
    this.atmosphere()
    this.animateStaff(dt)
    if(!speed&&!this.arrival)this.game.pause()
  }
}

export function mountFacility(el:HTMLElement,area:HTMLElement,data:SceneData,pick:(kind:Pick,id:number)=>void) {
  let game:Phaser.Game
  let scene:Facility
  let budget=renderBudget(data)
  let disposed=false
  const resize=()=>{
    // ResizeObserver can fire before Phaser has attached the canvas.
    if(disposed||!game?.scale?.canvas)return
    const bounds=el.getBoundingClientRect(), rect=area.getBoundingClientRect()
    if(!bounds.width||!bounds.height)return
    const px=pixelRatio(budget,bounds.width,bounds.height,devicePixelRatio)
    const w=Math.max(1,Math.floor(bounds.width*px)),h=Math.max(1,Math.floor(bounds.height*px))
    if(game.scale.width!==w||game.scale.height!==h)game.scale.resize(w,h)
    scene.layout({left:rect.left-bounds.left,top:rect.top-bounds.top,width:rect.width,height:rect.height},px)
  }
  const observer=new ResizeObserver(resize)
  const release=()=>{
    const old=game
    old.events.off('ready',resize)
    old.canvas?.removeEventListener('webglcontextlost',fallback)
    old.canvas?.remove()
    if(old.renderer?.type===Phaser.WEBGL){
      const gl=(old.renderer as Phaser.Renderer.WebGL.WebGLRenderer).gl
      // Release the actual context after Phaser has freed its objects, instead
      // of waiting for a WebView GC cycle after each slot or settings switch.
      old.events.once('destroy',()=>queueMicrotask(()=>{
        if(gl&&!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()
      }))
    }
    old.destroy(true)
  }
  const fallback=()=>{
    if(disposed||game.renderer?.type!==Phaser.WEBGL)return
    const snapshot=scene.getSnapshot()
    release()
    boot({...snapshot,forceCanvas:true})
  }
  function boot(config:SceneData){
    scene=new Facility(config,pick)
    budget=renderBudget(config)
    const {fps}=budget
    try{
      game=new Phaser.Game({
        type:config.forceCanvas?Phaser.CANVAS:Phaser.AUTO,parent:el,transparent:true,banner:false,audio:{noAudio:true},scene,
        width:el.clientWidth,height:el.clientHeight,scale:{mode:Phaser.Scale.NONE},
        render:{antialias:true,roundPixels:false,powerPreference:budget.quality==='low'?'low-power':'default'},
        input:{keyboard:false,mouse:false,touch:false},
        // RAF timestamps round down to 16.6 or 33.3ms. A 0.2ms tolerance
        // prevents Phaser from dropping a whole refresh on this rounding alone.
        fps:{target:fps,limit:1000/(1000/fps-.2),smoothStep:false}
      })
    }catch(error){
      if(config.forceCanvas)throw error
      boot({...config,forceCanvas:true})
      return
    }
    game.events.once('ready',resize)
    game.canvas?.addEventListener('webglcontextlost',fallback)
    resize()
  }
  boot(data)
  const visibility=()=>scene.invalidate()
  document.addEventListener('visibilitychange',visibility)
  observer.observe(el);observer.observe(area)
  return {get scene(){return scene},destroy:()=>{
    if(disposed)return
    disposed=true
    observer.disconnect()
    document.removeEventListener('visibilitychange',visibility)
    release()
  }}
}
