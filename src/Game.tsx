import {upgradeSave} from './campaign'
import SoundControls from './sound/SoundControls'
import type { Destination,GlobalPage } from './ui/Global'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import {
  Activity, Globe2, Box, BrainCircuit, CalendarDays, ChartNoAxesCombined, ChevronRight,
  CircleHelp, Cpu, Crosshair, Fan, HardHat, Layers3, Minus, Newspaper, Pause, Play, Plus, Radio,
  BriefcaseBusiness, MessagesSquare, MonitorPlay, Save as SaveIcon, Layers, Settings, Snowflake, Thermometer, TrendingUp, Trophy, UsersRound,
  Volume2, VolumeX, Wallet, Warehouse, X, Zap, type LucideIcon
} from 'lucide-react'
import { bayLimit, buildCost, act, reason, stats, catalog, type GameState, type Action, type HardwareKind } from './sim'
import { mountFacility, type Overlay, type Pick } from './game/Facility'
import { saveGame, checkpoint, weeklyBackup, type Save, type Slot } from './saves'
import { sound } from './audio'
import { Drawers, type Panel } from './ui/Drawers'
import { SaveTransfer } from './ui/SaveTransfer'
import { money, dateLabel, LossChart } from './ui/shared'
import { Logo } from './ui/Identity'
import { siteLevel, siteNames } from './expansion'
import { Company, type AppName } from './ui/Company'
import { forkSimulation, protectSandbox, upgradeSite } from './sim/world'
import { unreadCount } from './social'
import { Phone } from './social/Phone'
import { Office } from './business/Office'
import { Playground } from './playground/Playground'
import { LaunchShow } from './playground/LaunchShow'
import { Performance } from './ui/Performance'
import { readGraphics } from './graphics'
import { useClock } from './sim/clock'
import { running } from './recovery'
import './ui/game.css'

const Global = lazy(()=>import('./ui/Global'))
const Marketing = lazy(()=>import('./marketing/Marketing').then(m=>({default:m.Marketing})))
const Operations = lazy(()=>import('./operations/Operations').then(m=>({default:m.Operations})))

function FrameRate({read}:{read:()=>number}){
  const [rate,setRate]=useState(0)
  useEffect(()=>{
    const timer=setInterval(()=>setRate(Math.round(read())),1000)
    return ()=>clearInterval(timer)
  },[read])
  return <output className="cf-fps">{rate} FPS</output>
}


const speeds = [0,1,2,5] as const
const nav = [
  ['build','Build',HardHat,'#50edbe'],['models','Models',BrainCircuit,'#b396ff'],
  ['team','Staff',UsersRound,'#6fbaff'],['finance','Finance',ChartNoAxesCombined,'#ffc462'],
  ['social','Social',MessagesSquare,'#fb91b3'],['company','Company',BriefcaseBusiness,'#50dfdd'],
  ['global','Global',Globe2,'#63eabe'],['news','News',Newspaper,'#b4c5e4']
] as const
const layers=[['normal','Facility',Layers3],['thermal','Thermal',Thermometer],['power','Power',Zap]] as const
const titles = {
  build:'Build',models:'Models & benchmarks',team:'Specialists',finance:'Subscriptions & finance',
  news:'Industry news',asset:'Equipment',staff:'Staff profile',settings:'Settings',site:'Facility',company:'Company'
}
type View = keyof typeof titles
function Metric({icon:Icon,label,value,color,action}:{icon:LucideIcon;label:string;value:string;color:string;action:()=>void}){
  return <button className="metric flex items-center" onClick={action} style={{'--tone':color} as CSSProperties}>
    <span className="metric-icon"><Icon strokeWidth={2.1}/></span>
    <span className="text-left"><small>{label}</small><b>{value}</b></span>
  </button>
}
function Training({state,days,show,allocate,build}:{state:GameState;days:number;show:()=>void;allocate:(n:number)=>void;build:()=>void}) {
  const t=state.training
  const progress=Math.floor(t?.progress??0)
  const latest=state.models[state.models.length-1]
  if(!latest&&!t){
    const first=!state.hardware.some(h=>catalog[h.kind].compute)
    return <aside className="dashboard">
      <button className="training surface text-left first-goal" onClick={first?build:show}>
        <span className="block-title"><Activity className="mint"/>First launch<span className="ml-auto dim">{first?'1':'2'} / 3</span></span>
        <strong>{first?'Install your first GPU':'Name your first model'}</strong>
        <p>{first?'Start with a consumer rig. Your first purchase costs '+money(buildCost(state,'rig'))+'.':'Pick a specialty, choose a dataset and train your first 7B model.'}</p>
        <span className="first-go">{first?'Build a rig':'Create model'}<ChevronRight size={15}/></span>
      </button>
    </aside>
  }
  return <aside className="dashboard">
    <button className="training surface text-left" onClick={show} aria-label="Open model training">
      <span className="block-title"><Activity className="mint"/>{!state.liveId&&!t?'First launch':'Model training'}{!state.liveId&&!t?<span className="ml-auto dim">3 / 3</span>:<ChevronRight className="ml-auto dim"/>}</span>
      {t?<div className="train-body">
        <div className="model-line flex items-center">
          <strong className="truncate">{t.name}</strong><span className="model-size">{t.size}</span>
          <strong className="mint ml-auto">{progress}%</strong>
        </div>
        <div className="progress-line"><span style={{width:progress+'%'}}/></div>
        <div className="loss-line flex justify-between"><span>Training loss</span><b>{t.loss[t.loss.length-1]?.toFixed(3)}</b></div>
        <LossChart data={t.loss}/>
        <div className="eta flex justify-between"><span>{days===Infinity?'Needs compute':t.rlhf?'Pre-training + RLHF':'Pre-training'}</span><b>{days===Infinity?'Stalled':'~'+days+'d left'}</b></div>
      </div>:<div className="idle-training">
        <BrainCircuit className="mint"/>
        <strong>{state.launch?'Launch in '+(state.launch.day-state.day)+'d':latest.id!==state.liveId?latest.name+' is ready':'No active run'}</strong>
        <span>{state.launch?'View launch plan':latest.id!==state.liveId?'Test or launch model':'Configure your next model'} ›</span>
      </div>}
    </button>
    <div className="allocation surface">
      <div className="block-title"><Cpu className="lilac"/>Compute allocation</div>
      <div className="allocation-key flex justify-between">
        <span>Training <b className="lilac">{state.allocation}%</b></span>
        <span>Inference <b className="cyan">{100-state.allocation}%</b></span>
      </div>
      <input type="range" min="0" max="100" step="1" value={state.allocation} aria-label="Training allocation"
        style={{'--alloc':state.allocation+'%'} as CSSProperties} onChange={ev=>allocate(ev.currentTarget.valueAsNumber)}/>
    </div>
  </aside>
}
function Ticker({state,show}:{state:GameState;show:()=>void}){
  const [offset,setOffset]=useState(0)
  const latest=state.news[0]?.id
  useEffect(()=>{
    setOffset(0)
    const timer=window.setInterval(()=>setOffset(i=>(i+1)%Math.min(state.news.length,6)),8500)
    return ()=>window.clearInterval(timer)
  },[latest,state.news.length])
  const line=state.news[offset]||state.news[0]
  return <button className="ticker flex items-center" onClick={show}>
    <span className="live flex items-center"><Radio/> LIVE</span>
    <div className="ticker-body flex items-center" key={line?.id}>
      {state.news.slice(0,5).map((_,i)=>{
        const item=state.news[(offset+i)%state.news.length]
        return <span key={item.id} className={item.kind==='bad'?'warning':''}>{item.title}</span>
      })}
    </div>
    <ChevronRight className="ticker-arrow"/>
  </button>
}
export default function Game({initial,slot,exit}:{initial:Save;slot:Slot;exit:(page:'home'|'profile'|'load',audio:boolean)=>void}) {
  const [save,setSave]=useState(initial)
  const {state,speed,audio}=save
  const [view,setView]=useState<View|null>(null)
  const [selected,setSelected]=useState(0)
  const [placing,setPlacing]=useState<HardwareKind|null>(null)
  const [layer,setLayer]=useState<Overlay>('normal')
  const [message,setMessage]=useState('')
  const [screen,visit]=useState<AppName|null>(null)
  const [portal,setPortal]=useState<Destination|null>(null)
  const [floor,setFloor]=useState<'facility'|'hq'|'marketing'>('facility')
  const [graphics,updateGraphics]=useState(readGraphics)
  const level=siteLevel(state)
  const founder=state.founder
  const livePanel=portal&&['works','discovery','infra','campaign','economy'].includes(portal.page)
  const frozen=view==='settings'||!!screen||!!(portal&&!livePanel)
  const [leaving,setLeaving]=useState(false)
  const [saveError,setSaveError]=useState(false)
  const timer=useRef<number>(0)
  const el=useRef<HTMLDivElement>(null)
  const area=useRef<HTMLDivElement>(null)
  const game=useRef<ReturnType<typeof mountFacility>|null>(null)
  const metrics=useMemo(()=>stats(state),[state])
  const snapshot=useRef(initial)
  snapshot.current=save
  const frame={state,metrics,layer,speed:frozen?0:speed,placing,floor,...graphics,covered:!!screen||!!portal}
  const readFPS=useMemo(()=>()=>game.current?.scene.getFPS()??0,[])
  const lastWeek=useRef(Math.floor((initial.state.day-1)/7))
  function showMarketingOffice(){
    open(null);setLayer('normal');setFloor('marketing');visit(null)
  }
  function change(edit:(s:GameState)=>void){
    setSave(previous=>{
      const next=forkSimulation(previous.state)
      edit(next)
      protectSandbox(next)
      upgradeSite(next)
      return {...previous,state:next}
    })
  }
  function go(page:GlobalPage,initial?:string){
    open(null)
    setMessage('')
    setPortal({page,initial})
  }
  function updateGlobal(fn:(draft:GameState)=>string|void) {
    const current=snapshot.current
    const draft=forkSimulation(current.state)
    const error=fn(draft)
    if(error){notice(error);return}
    protectSandbox(draft)
    upgradeSite(draft)
    snapshot.current={...current,state:draft}
    setSave(snapshot.current)
    setMessage('')
  }
  function closeScreen(){visit(null)}
  async function leave(page:'home'|'profile'|'load'){
    if(leaving)return
    setLeaving(true)
    if(!await saveGame(snapshot.current,slot)){
      setSaveError(true);setLeaving(false);return
    }
    exit(page,audio)
  }

  function notice(value:string) {
    setMessage(value)
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>setMessage(''),3250)
  }
  function open(to:View|null,id=0) {
    setPlacing(null);setView(to);setSelected(id);if(to==='build')setFloor('facility')
  }
  function toggle(to:View) { open(view===to?null:to) }
  function dispatch(action:Action) {
    const error=reason(state,action)
    if(error){notice(error);return}
    setSave(prev=>({...prev,state:act(prev.state,action)}))
    if(action.type==='launch'&&action.plan.access==='private'&&action.plan.day===state.day&&
       state.lastLaunch?.access==='private'&&state.lastLaunch.day===state.day&&state.lastLaunch.id===action.plan.id){
      visit('launch');sound.milestone()
    }
    if(action.type==='build')notice(catalog[action.kind].name+' installed')
    if(action.type==='train'&&!speed)notice('Training queued · Choose a speed to start the clock')
    if(action.type==='sell'||action.type==='fire')open(action.type==='sell'?'build':'team')
  }
  async function restore(next:Save) {
    const before=snapshot.current
    if(!await checkpoint(before,slot,'replaced')){
      notice('Storage full. Your current game has been kept.');return
    }
    if(before!==snapshot.current)return
    next={...next,state:upgradeSave(next.state),speed:0}
    if(!await saveGame(next,slot)){notice('Import failed. Check free storage.');return}
    void checkpoint(next,slot,'start')
    lastWeek.current=Math.floor((next.state.day-1)/7)
    old.current=next.state;setFloor('facility');setSave(next);open(null);game.current?.scene.resetView();setLayer('normal');notice('Game loaded')
  }
  const selectRef=useRef((_:Pick,_id:number)=>{})
  selectRef.current=(kind,id)=>{
    sound.click()
    if(kind==='ceo'||kind==='meetings'||kind==='marketing'){visit(kind);return}
    if(kind==='slot'&&placing){
      dispatch({type:'build',kind:placing,slot:id})
      setPlacing(null)
    }else if(kind!=='slot')open(kind,id)
  }
  const back=useRef(()=>{})
  back.current=()=>{
    if(portal)portal.page==='overview'?setPortal(null):go('overview')
    else if(screen)closeScreen()
    else if(view||placing)open(null)
    else if(speed)setSave(p=>({...p,speed:0}))
    else if(Capacitor.isNativePlatform())void NativeApp.minimizeApp()
  }
  useEffect(()=>{
    const mounted=mountFacility(el.current!,area.current!,frame,(type,id)=>selectRef.current(type,id))
    game.current=mounted
    return ()=>{game.current=null;mounted.destroy()}
  },[graphics.quality,graphics.fps,graphics.battery,graphics.forceCanvas,graphics.scale,graphics.noShadows,graphics.noParticles])
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')back.current()}
    const persist=()=>{
      running(null)
      void saveGame(snapshot.current,slot)
    }
    const visibility=()=>{
      sound.setHidden(document.hidden)
      if(document.hidden)persist()
      else running(slot)
    }
    const handle=Capacitor.isNativePlatform()?NativeApp.addListener('backButton',()=>back.current()):null
    window.addEventListener('keydown',key)
    window.addEventListener('pagehide',persist)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      window.clearTimeout(timer.current)
      void handle?.then(h=>h.remove())
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('keydown',key)
      window.removeEventListener('pagehide',persist)
    }
  },[])
  useEffect(()=>{game.current?.scene.sync(frame)})
  useEffect(()=>{
    sound.enable(audio)
    try{localStorage.setItem('cf.advanced.sound',String(audio))}catch{}
  },[audio])
  useEffect(()=>{
    const id=window.setTimeout(()=>{
      void saveGame(save,slot).then(ok=>{
        if(snapshot.current===save){
          setSaveError(!ok)
          if(!ok&&save.speed)setSave(p=>({...p,speed:0}))
        }
      })
      const week=Math.floor((save.state.day-1)/7)
      if(week!==lastWeek.current){
        lastWeek.current=week
        void weeklyBackup(save,slot).then(ok=>{if(!ok)notice('Weekly backup unavailable. Check free storage.')})
      }
    },100)
    return ()=>window.clearTimeout(id)
  },[save])
  useClock(snapshot,setSave,frozen||leaving?0:speed)
  useEffect(()=>sound.observe(state,metrics,portal?.page??screen??view??floor),[state,metrics,portal?.page,screen,view,floor])
  const old=useRef(state)
  useEffect(()=>{
    const last=old.current
    if(!last.discovery?.crisis&&state.discovery?.crisis){
      sound.alert();go('discovery','events')
    }else if(!last.works?.crisis&&state.works?.crisis){
      sound.alert();go('works','manager')
    }else if(last.campaign?.result==='active'&&state.campaign?.result!=='active'){
      sound.milestone();go('campaign')
    }else if(state.lastLaunch&&(last.lastLaunch?.day!==state.lastLaunch.day||last.lastLaunch.id!==state.lastLaunch.id||last.lastLaunch.access!==state.lastLaunch.access)){
      visit('launch');sound.milestone()
    }else if(!last.won&&state.won){
      notice('Arena champion! New subscribers are joining.');sound.milestone()
    }else if(state.models.length>last.models.length){
      notice(state.models[state.models.length-1].name+' complete · Review in Models');sound.milestone()
    }else if(state.news[0]?.id!==last.news[0]?.id&&state.news[0]?.kind==='bad'){
      sound.alert()
      if(!view)notice(state.news[0].title)
    }
    old.current=state
  },[state])
  const risk=metrics.throttle>0||metrics.temp>44
  const isPanel=view!==null
  return <main className={'app'+(isPanel?' in-panel':'')+(placing?' placing':'')} onClickCapture={e=>{
    if((e.target as Element).closest('button'))sound.click()
  }}>
    <div className="world" ref={el}/>
    <div className="interface" inert={!!screen||!!portal}>
    <div className="frame" ref={area} aria-hidden="true"/>
    <header className="hud flex items-center">
      <button className="brand flex items-center" onClick={()=>toggle('company')} aria-label="Company menu">
        <Logo logo={founder.logo} color={founder.color} size={38}/>
        <div><h1>{founder.name}</h1><small style={{color:founder.color}}>{state.business.removed?'Founder':'CEO'} · {founder.ceo}</small></div>
      </button>
      <div className="status flex grow items-center">
        <Metric icon={Wallet} label="Cash" value={state.campaign?.unlimited?'Unlimited':money(state.cash)} color={state.cash<0?'#ff7783':'#4fefb5'} action={()=>toggle('finance')}/>
        <Metric icon={TrendingUp} label="MRR" value={money(metrics.mrr)} color="#b193ff" action={()=>toggle('finance')}/>
        <Metric icon={Zap} label="Power" value={metrics.power.toFixed(metrics.power<0.01&&metrics.power>0?3:2)+' MW'} color={metrics.power>metrics.powerCap?'#ff7783':'#ffbe50'} action={()=>toggle('site')}/>
        <Metric icon={Snowflake} label="Cooling" value={metrics.temp.toFixed(1)+'°C'} color={risk?'#ff7783':'#61d8ff'} action={()=>toggle('site')}/>
      </div>
      <div className="timebox flex items-center">
        <div className="calendar flex items-center"><CalendarDays/>{dateLabel(state.day)}</div>
        <div className="times flex">
          {speeds.map(n=><button key={n} aria-label={n?n+'x speed':'Pause'} aria-pressed={speed===n}
            onClick={()=>setSave(p=>({...p,speed:n===0&&p.speed===0?1:n}))}>
            {n?n+'×':<Pause fill="currentColor" strokeWidth={1.5}/>}
          </button>)}
        </div>
      </div>
    </header>
    <div className="tools flex items-center">
      <button className="site-name surface flex items-center" onClick={()=>floor==='marketing'?visit('marketing'):toggle('site')}>
        <Warehouse/>{floor==='marketing'?'Marketing':floor==='hq'?'Headquarters':siteNames[level]}<i className={risk?'warn':''}/>
      </button>
      {(level>=4||floor==='marketing')&&!placing&&<button className="switch-floor surface" onClick={()=>{setLayer('normal');setFloor(v=>v!=='facility'?'facility':'hq')}}><Layers/>{floor!=='facility'?'Lab':'HQ'}</button>}
      {!placing&&<button aria-label="Construction" className={'switch-floor surface ad-works'+(state.works?.proposal||state.works?.crisis?' review':'')} onClick={()=>go('works',state.works?.proposal||state.works?.crisis?'manager':'hall')}><HardHat/><span>{state.works?.crisis?'Alert':state.works?.proposal?'Review':'Construction'}</span></button>}
      <div className="layers surface flex items-center">
        {layers.map(([type,label,Icon])=><button key={type} aria-pressed={layer===type}
          aria-label={label+' overlay'} onClick={()=>{if(type!=='normal')setFloor('facility');setLayer(layer===type?'normal':type)}}><Icon/><span>{label}</span></button>)}
      </div>
    </div>
    <div className="utilities flex">
      <button className="square surface" title="AI playground" onClick={()=>visit('playground')}><MonitorPlay/></button>
      <button className="square surface" title={audio?'Mute audio':'Enable audio'} aria-pressed={audio}
        onClick={()=>setSave(p=>({...p,audio:!p.audio}))}>{audio?<Volume2/>:<VolumeX/>}</button>
      <button className="square surface" title="Settings" onClick={()=>toggle('settings')}><Settings/></button>
    </div>
    <div className="zoom-controls">
      <div className="surface">
        <button className="square" aria-label="Zoom in" onClick={()=>game.current?.scene.zoomBy(1.22)}><Plus/></button>
        <button className="square" aria-label="Zoom out" onClick={()=>game.current?.scene.zoomBy(1/1.22)}><Minus/></button>
      </div>
      <button className="square surface" aria-label="Center view" onClick={()=>game.current?.scene.resetView()}><Crosshair/></button>
    </div>
    {graphics.monitor&&!isPanel&&!placing&&layer==='normal'&&<FrameRate read={readFPS}/>}
    {layer!=='normal'&&!isPanel&&!placing&&<div className={'legend surface '+layer}>
      {layer==='thermal'?<><i/>Cold aisle<i/>Exhaust <b>{metrics.temp}°C</b></>:<><i/>Supply<i/>Load <b>{Math.round(100*metrics.power/metrics.powerCap)}%</b></>}
    </div>}
    {!isPanel&&!placing&&<Training state={state} days={metrics.daysLeft} build={()=>open('build')} show={()=>open('models')}
      allocate={value=>dispatch({type:'allocate',value})}/>}
    {placing&&<button className="placement surface" onClick={()=>open('build')}>
      <Box/>Choose a bay for {catalog[placing].name}<X/>
    </button>}
    {(message||saveError)&&<div className="notice" role="status">{saveError?'Storage unavailable · Copy your save in Settings':message}</div>}
    {!view&&!placing&&layer==='normal'&&state.campaign&&state.campaign.importedUntil>state.day&&
     <button className="ad-alert surface" onClick={()=>go('campaign')}>{state.campaign.importedUntil-state.day}d protected · {metrics.uptime<99?'Capacity warning':'Transfer report'} ›</button>}
    {state.discovery?.crisis&&!view&&!placing?<button className="ad-alert surface" onClick={()=>go('discovery','events')}>Review incident</button>:
      state.campaign?.mode==='challenge'&&!view&&!placing&&layer==='normal'&&<button className="ad-alert surface" onClick={()=>go('campaign')}>Challenge · {state.campaign.streak}d</button>}
    {speed===0&&!view&&!placing&&<button className="paused surface" onClick={()=>setSave(p=>({...p,speed:1}))}>{state.day===1?<><Play/> Start clock · 1×</>:<><Pause/> Paused</>}</button>}
    {state.poach&&!view&&!placing&&<button className="offer surface" onClick={()=>open('team')}>
      Rival offer · {state.poach.deadline-state.day}d left <ChevronRight/>
    </button>}
    <nav className="dock surface flex items-center" aria-label="Management">
      {nav.map(([key,title,Icon,color])=><button key={key} aria-pressed={key==='social'?screen==='social':view===key} style={{'--tone':color} as CSSProperties} onClick={()=>key==='social'?visit('social'):key==='global'?go('overview'):toggle(key)}>
        <Icon/>{title}
        {(key==='social'&&unreadCount(state.social)>0||key==='company'&&!!state.marketing?.drafts.length||key==='team'&&state.poach||key==='news'&&state.news[0]?.kind==='bad'||key==='models'&&!state.training&&state.models.length>0&&state.models[state.models.length-1]?.id!==state.liveId)&&<i/>}
      </button>)}
    </nav>
    <Ticker state={state} show={()=>open('news')}/>
    {view&&<section className="panel surface" key={view+selected} aria-label={titles[view]}>
      <div className="panel-title flex items-center justify-between">
        <h2>{view==='site'?siteNames[level]:titles[view]}</h2>
        <button className="square" aria-label="Close drawer" onClick={()=>open(null)}><X/></button>
      </div>
      <div className="panel-scroll">
        {view==='company'?<Company state={state} visit={visit} office={showMarketingOffice} design={style=>{change(s=>Object.assign(s.founder,style));open(null);if(floor==='facility'&&level>=4)setFloor('hq')}} settings={()=>open('settings')} menu={()=>leave('home')}/>:view==='settings'?<div className="settings-content">
          <button className="setting-button mint flex items-center justify-between" onClick={()=>leave('home')} disabled={leaving}>Save & return to menu <SaveIcon size={18}/></button>
          <button className="setting-button flex items-center justify-between" onClick={()=>setSave(p=>({...p,audio:!p.audio}))}>
            Sound & music <b className="mint">{audio?'On':'Off'}</b>
          </button>
          <SoundControls/><Performance value={graphics} onChange={updateGraphics}/>
          <article>
            <h3><CircleHelp/>Playing Compute Frontier</h3>
            <p>Buy a rig in Build. Name your model in Models, train it, test it in the Playground, then plan a launch. Hire scientists and expand GPU capacity to train larger models. Reach #1 in Arena Elo to win a subscriber surge.</p>
            <p>Drag to pan, pinch to zoom and tap equipment or a person to inspect. Amber racks train models, cyan serves users, green means idle and flashing red signals trouble.</p>
            <p>Balance the compute slider to keep inference ahead of demand. Check your facility status before upgrading. Overheated GPUs may fail permanently.</p>
          </article>
          <article>
            <h3>Saved on this device · Slot {slot+1}</h3>
            <p>Autosaves after each action and game day. Find weekly backups under Load game on the title screen. Time stops in Settings, in full-screen apps and in the background.</p>
            <SaveTransfer save={save} restore={restore}/>
          </article>
          <button className="setting-button" onClick={()=>leave('profile')}>New game in another slot</button>
          <button className="setting-button" onClick={()=>leave('load')}>Load game</button>
        </div>:view==='site'?<div className="settings-content">
          <article>
            <h3><Fan/>Facility status</h3>
            {[
              ['Bays occupied',state.hardware.length+' / '+bayLimit(state)],['Power demand',metrics.power+' / '+metrics.powerCap+' MW'],
              ['Cooling demand',metrics.heat+' / '+metrics.cooling+' MW'],['Temperature',metrics.temp+'°C'],
              ['Power usage effectiveness',metrics.pue],['Compute throttled',metrics.throttle+'%'],
              ['Faults',state.hardware.filter(h=>h.fault).length],['Inference uptime',metrics.uptime.toFixed(1)+'%'],
            ].map(([key,value])=><div key={key} className="flex justify-between">{key}<b>{value}</b></div>)}
            <button className="setting-button mint" onClick={()=>open('build')}>Manage infrastructure</button>
          </article>
          <article>
            <h3><Trophy/>{metrics.rank?'Arena rank #'+metrics.rank:'Arena debut'}</h3>
            <p>{state.liveId?metrics.live.name+' serves '+metrics.users.toLocaleString('en-US')+' users. ':'Launch a public model to compete. '}{state.won?'Your lab has reached the top spot. Keep defending your lead.':'Take first place to earn a wave of new users.'}</p>
            <button className="setting-button mint" onClick={()=>open('models')}>View models</button>
          </article>
        </div>:<Drawers global={go} marketing={()=>visit('marketing')} operations={()=>visit('operations')} metrics={metrics} playground={()=>visit('playground')} panel={view as Panel} state={state} dispatch={dispatch} selectedId={selected} open={open}
          place={kind=>{open(null);setPlacing(kind);setLayer('normal')}}/>}
      </div>
    </section>}
    </div>
    {portal&&<div className="full-app">
      <Suspense fallback={<div className="loading">OPENING GLOBAL OPERATIONS</div>}>
        <Global key={portal.page+'-'+(portal.initial??'')} speed={speed} setSpeed={v=>setSave(p=>({...p,speed:v}))} dest={portal} go={go} s={state} m={metrics} update={updateGlobal}
          close={()=>setPortal(null)} train={()=>{setPortal(null);open('models')}}/>
      </Suspense>
      {(message||saveError)&&<div role="status" className="notice gx-notice">{saveError?'Storage unavailable · Export a backup in Settings':message}</div>}
    </div>}
    {screen&&<div className="full-app" key={screen}>
      <Suspense fallback={<div className="loading">OPENING DEPARTMENT</div>}>
      {screen==='marketing'?<Marketing state={state} change={change} close={closeScreen} office={showMarketingOffice} social={()=>visit('social')}/>:
       screen==='operations'?<Operations state={state} change={change} close={closeScreen} marketing={()=>visit('marketing')}/>:
       screen==='social'?<Phone marketing={()=>visit('marketing')} state={state} change={change} close={closeScreen}/>:
       screen==='playground'?<Playground state={state} change={change} close={closeScreen}/>:
       screen==='launch'?<LaunchShow state={state} close={closeScreen}/>:
       <Office state={state} change={change} page={screen} close={closeScreen}/>}
      </Suspense>
    </div>}
  </main>
}
