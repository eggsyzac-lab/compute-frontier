import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import {
  Activity, Box, BrainCircuit, CalendarDays, ChartNoAxesCombined, ChevronRight,
  CircleHelp, Cpu, Crosshair, Fan, HardHat, Layers3, Minus, Newspaper, Pause, Plus, Radio,
  RotateCcw, Settings, Snowflake, Thermometer, TrendingUp, Trophy, UsersRound,
  Volume2, VolumeX, Wallet, Warehouse, X, Zap, type LucideIcon
} from 'lucide-react'
import { createGame, tick, act, reason, stats, catalog, type GameState, type Action, type HardwareKind } from './sim'
import { mountFacility, type Overlay, type Pick } from './game/Facility'
import { loadSave, saveGame, type Save } from './saves'
import { sound } from './audio'
import { Drawers, type Panel } from './ui/Drawers'
import { SaveTransfer } from './ui/SaveTransfer'
import { money, dateLabel, LossChart } from './ui/shared'
import './styles.css'

const speeds = [0,1,2,5] as const
const nav = [
  ['build','Build',HardHat,'#50edbe'],['models','Models',BrainCircuit,'#b396ff'],
  ['team','Staff',UsersRound,'#6fbaff'],['finance','Finance',ChartNoAxesCombined,'#ffc462'],
  ['news','News',Newspaper,'#fb91b3']
] as const
const layers=[['normal','Facility',Layers3],['thermal','Thermal',Thermometer],['power','Power',Zap]] as const
const titles = {
  build:'Build',models:'Models & benchmarks',team:'Specialists',finance:'Subscriptions & finance',
  news:'Industry news',asset:'Equipment',staff:'Staff profile',settings:'Settings',site:'Warehouse 01'
}
type View = keyof typeof titles
function Metric({icon:Icon,label,value,color,action}:{icon:LucideIcon;label:string;value:string;color:string;action:()=>void}){
  return <button className="metric flex items-center" onClick={action} style={{'--tone':color} as CSSProperties}>
    <span className="metric-icon"><Icon strokeWidth={2.1}/></span>
    <span className="text-left"><small>{label}</small><b>{value}</b></span>
  </button>
}
function Training({state,days,show,allocate}:{state:GameState;days:number;show:()=>void;allocate:(n:number)=>void}) {
  const t=state.training
  const progress=Math.floor(t?.progress??0)
  const latest=state.models[state.models.length-1]
  return <aside className="dashboard">
    <button className="training surface text-left" onClick={show} aria-label="Open model training">
      <span className="block-title"><Activity className="mint"/>Model training<ChevronRight className="ml-auto dim"/></span>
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
        <strong>{latest.id!==state.liveId?latest.name+' is ready':'No active run'}</strong>
        <span>{latest.id!==state.liveId?'Review benchmarks & deploy':'Configure your next model'} ›</span>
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
function Game({initial}:{initial:Save}) {
  const [save,setSave]=useState(initial)
  const {state,speed,audio}=save
  const [view,setView]=useState<View|null>(null)
  const [selected,setSelected]=useState(0)
  const [placing,setPlacing]=useState<HardwareKind|null>(null)
  const [layer,setLayer]=useState<Overlay>('normal')
  const [message,setMessage]=useState('')
  const [confirming,confirm]=useState(false)
  const [saveError,setSaveError]=useState(false)
  const timer=useRef<number>(0)
  const el=useRef<HTMLDivElement>(null)
  const area=useRef<HTMLDivElement>(null)
  const game=useRef<ReturnType<typeof mountFacility>|null>(null)
  const metrics=useMemo(()=>stats(state),[state])
  const snapshot=useRef(initial)
  snapshot.current=save
  const frame={state,metrics,layer,speed:view==='settings'?0:speed,placing}

  function notice(value:string) {
    setMessage(value)
    window.clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>setMessage(''),3250)
  }
  function open(to:View|null,id=0) {
    setPlacing(null);setView(to);setSelected(id);confirm(false)
  }
  function toggle(to:View) { open(view===to?null:to) }
  function dispatch(action:Action) {
    const error=reason(state,action)
    if(error){notice(error);return}
    setSave(prev=>({...prev,state:act(prev.state,action)}))
    if(action.type==='build')notice(catalog[action.kind].name+' installed')
    if(action.type==='sell'||action.type==='fire')open(action.type==='sell'?'build':'team')
  }
  function restore(next:Save) {
    setSave(next);open(null);game.current?.scene.resetView();setLayer('normal');notice('Game loaded')
  }
  const selectRef=useRef((_:Pick,_id:number)=>{})
  selectRef.current=(kind,id)=>{
    sound.click()
    if(kind==='slot'&&placing){
      dispatch({type:'build',kind:placing,slot:id})
      setPlacing(null)
    }else if(kind!=='slot')open(kind,id)
  }
  const back=useRef(()=>{})
  back.current=()=>{
    if(view||placing)open(null)
    else if(speed)setSave(p=>({...p,speed:0}))
    else if(Capacitor.isNativePlatform())void NativeApp.minimizeApp()
  }
  useEffect(()=>{
    const mounted=mountFacility(el.current!,area.current!,frame,(type,id)=>selectRef.current(type,id))
    game.current=mounted
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape')back.current()}
    const persist=()=>{ void saveGame(snapshot.current) }
    const visibility=()=>{
      sound.setHidden(document.hidden)
      if(document.hidden)persist()
    }
    const handle=Capacitor.isNativePlatform()?NativeApp.addListener('backButton',()=>back.current()):null
    window.addEventListener('keydown',key)
    window.addEventListener('pagehide',persist)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      mounted.destroy()
      void handle?.then(h=>h.remove())
      document.removeEventListener('visibilitychange',visibility)
      window.removeEventListener('keydown',key)
      window.removeEventListener('pagehide',persist)
    }
  },[])
  useEffect(()=>{game.current?.scene.sync(frame)})
  useEffect(()=>{sound.enable(audio)},[audio])
  useEffect(()=>{
    const id=window.setTimeout(()=>{void saveGame(save).then(ok=>setSaveError(!ok))},100)
    return ()=>window.clearTimeout(id)
  },[save])
  useEffect(()=>{
    if(!speed||view==='settings')return
    const t=window.setInterval(()=>{
      if(!document.hidden)setSave(prev=>({...prev,state:tick(prev.state)}))
    },4000/speed)
    return ()=>window.clearInterval(t)
  },[speed,view==='settings'])
  const old=useRef(state)
  useEffect(()=>{
    const last=old.current
    if(!last.won&&state.won){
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
    <div className="frame" ref={area} aria-hidden="true"/>
    <header className="hud flex items-center">
      <div className="brand flex items-center">
        <img src="./mark.svg" alt=""/>
        <div><h1>Compute Frontier</h1><small>AI Lab Tycoon</small></div>
      </div>
      <div className="status flex grow items-center">
        <Metric icon={Wallet} label="Cash" value={money(state.cash)} color={state.cash<0?'#ff7783':'#4fefb5'} action={()=>toggle('finance')}/>
        <Metric icon={TrendingUp} label="MRR" value={money(metrics.mrr)} color="#b193ff" action={()=>toggle('finance')}/>
        <Metric icon={Zap} label="Power" value={metrics.power.toFixed(2)+' MW'} color={metrics.power>metrics.powerCap?'#ff7783':'#ffbe50'} action={()=>toggle('site')}/>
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
      <button className="site-name surface flex items-center" onClick={()=>toggle('site')}>
        <Warehouse/>Warehouse 01<i className={risk?'warn':''}/>
      </button>
      <div className="layers surface flex items-center">
        {layers.map(([type,label,Icon])=><button key={type} aria-pressed={layer===type}
          aria-label={label+' overlay'} onClick={()=>setLayer(layer===type?'normal':type)}><Icon/><span>{label}</span></button>)}
      </div>
    </div>
    <div className="utilities flex">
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
    {layer!=='normal'&&!isPanel&&!placing&&<div className={'legend surface '+layer}>
      {layer==='thermal'?<><i/>Cold aisle<i/>Exhaust <b>{metrics.temp}°C</b></>:<><i/>Supply<i/>Load <b>{Math.round(100*metrics.power/metrics.powerCap)}%</b></>}
    </div>}
    {!isPanel&&!placing&&<Training state={state} days={metrics.daysLeft} show={()=>open('models')}
      allocate={value=>dispatch({type:'allocate',value})}/>}
    {placing&&<button className="placement surface" onClick={()=>open('build')}>
      <Box/>Choose a bay for {catalog[placing].name}<X/>
    </button>}
    {(message||saveError)&&<div className="notice" role="status">{saveError?'Storage unavailable · Copy your save in Settings':message}</div>}
    {speed===0&&!view&&!placing&&<button className="paused surface" onClick={()=>setSave(p=>({...p,speed:1}))}><Pause/> Paused</button>}
    {state.poach&&!view&&!placing&&<button className="offer surface" onClick={()=>open('team')}>
      Rival offer · {state.poach.deadline-state.day}d left <ChevronRight/>
    </button>}
    <nav className="dock surface flex items-center" aria-label="Management">
      {nav.map(([key,title,Icon,color])=><button key={key} aria-pressed={view===key} style={{'--tone':color} as CSSProperties} onClick={()=>toggle(key)}>
        <Icon/>{title}
        {(key==='team'&&state.poach||key==='news'&&state.news[0]?.kind==='bad'||key==='models'&&!state.training&&state.models.at(-1)?.id!==state.liveId)&&<i/>}
      </button>)}
    </nav>
    <Ticker state={state} show={()=>open('news')}/>
    {view&&<section className="panel surface" key={view+selected} aria-label={titles[view]}>
      <div className="panel-title flex items-center justify-between">
        <h2>{titles[view]}</h2>
        <button className="square" aria-label="Close drawer" onClick={()=>open(null)}><X/></button>
      </div>
      <div className="panel-scroll">
        {view==='settings'?<div className="settings-content">
          <button className="setting-button flex items-center justify-between" onClick={()=>setSave(p=>({...p,audio:!p.audio}))}>
            Room audio & effects <b className="mint">{audio?'On':'Off'}</b>
          </button>
          <article>
            <h3><CircleHelp/>Playing Compute Frontier</h3>
            <p>Finish Nova-1 and deploy it in Models. Hire scientists and expand GPU capacity to train larger models. Reach #1 in Arena Elo to win a subscriber surge.</p>
            <p>Drag to pan, pinch to zoom and tap equipment or a person to inspect. Amber racks train models, cyan serves users, green means idle and flashing red signals trouble.</p>
            <p>Balance the compute slider to keep inference ahead of demand. Check Warehouse 01 before upgrading. Overheated GPUs may fail permanently.</p>
          </article>
          <article>
            <h3>Saved on this device</h3>
            <p>Autosaves after each action and game day. Time stops while Settings is open or the app is in the background.</p>
            <SaveTransfer save={save} restore={restore}/>
          </article>
          {confirming?<article>
            <h3>Replace this save with a new game?</h3>
            <div className="flex gap-2">
              <button className="setting-button grow" onClick={()=>confirm(false)}>Cancel</button>
              <button className="setting-button warning grow" onClick={()=>restore({...save,state:createGame(),speed:1})}>Replace save</button>
            </div>
          </article>:<button className="setting-button flex items-center justify-between" onClick={()=>confirm(true)}>New game <RotateCcw size={17}/></button>}
        </div>:view==='site'?<div className="settings-content">
          <article>
            <h3><Fan/>Facility status</h3>
            {[
              ['Bays occupied',state.hardware.length+' / 24'],['Power demand',metrics.power+' / '+metrics.powerCap+' MW'],
              ['Cooling demand',metrics.heat+' / '+metrics.cooling+' MW'],['Temperature',metrics.temp+'°C'],
              ['Power usage effectiveness',metrics.pue],['Compute throttled',metrics.throttle+'%'],
              ['Faults',state.hardware.filter(h=>h.fault).length],['Inference uptime',metrics.uptime.toFixed(1)+'%'],
            ].map(([key,value])=><div key={key} className="flex justify-between">{key}<b>{value}</b></div>)}
            <button className="setting-button mint" onClick={()=>open('build')}>Manage infrastructure</button>
          </article>
          <article>
            <h3><Trophy/>Arena rank #{metrics.rank}</h3>
            <p>{metrics.live.name} serves {metrics.users.toLocaleString('en-US')} users. {state.won?'Your lab has reached the top spot. Keep defending your lead.':'Take first place to earn a wave of new users.'}</p>
            <button className="setting-button mint" onClick={()=>open('models')}>View models</button>
          </article>
        </div>:<Drawers panel={view as Panel} state={state} dispatch={dispatch} selectedId={selected} open={open}
          place={kind=>{open(null);setPlacing(kind);setLayer('normal')}}/>}
      </div>
    </section>}
  </main>
}

void loadSave().then(s=>{
  createRoot(document.getElementById('root')!).render(<Game initial={s??{state:createGame(),speed:1,audio:false}}/>)
})
