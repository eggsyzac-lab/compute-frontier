import {noticeLink} from './lead/links'
import { applyAction } from './sim/commands'
import { fileReport } from './commissions'
import { routes, visitLesson, type Route45 } from './guided/year'
import Brief from './guided/Brief'
import {chronicle} from "./council"
import {Trail,Previous,useTrail} from './lead/Trail'
import { Menu, Gate } from './lead/Menu'
import { nextStep } from './lead/Coach'
import { locked, peak, rememberPeak } from './progression'
import { BookOpen } from 'lucide-react'
import { Campus, Dock, Instruments, Shift, type Navigate } from './campus/Desk'
import { yard } from './campus/route'
import { siteExists, starterAt } from './works/site'
import { upgradeSave } from './campaign'
import SoundControls from './sound/SoundControls'
import type { Destination, GlobalPage } from './ui/Global'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import {
  Box,
  CircleHelp,
  Crosshair,
  Fan,
  Layers3,
  Minus,
  Plus,
  Save as SaveIcon,
  Layers,
  Thermometer,
  Trophy,
  Warehouse,
  X,
  Zap,
} from 'lucide-react'
import { bayLimit, act, reason, stats, catalog, type GameState, type Action, type HardwareKind } from './sim'
import type { mountFacility, Overlay, Pick } from './game/Facility'
import { beforeDemolition, saveGame, checkpoint, weeklyBackup, type Save, type Slot } from './saves'
import { sound } from './audio'
import { Drawers, type Panel } from './ui/Drawers'
import { SaveTransfer } from './ui/SaveTransfer'
import { siteLevel, siteNames } from './expansion'
import { Company, type AppName } from './ui/Company'
import { forkSimulation, protectSandbox, upgradeSite, news } from './sim/world'
import { Phone } from './social/Phone'
import { Office } from './business/Office'
import { Playground } from './playground/Playground'
import { LaunchShow } from './playground/LaunchShow'
import { Performance } from './ui/Performance'
import { readGraphics } from './graphics'
import { useClock } from './sim/clock'
import { running } from './recovery'
import './ui/game.css'
import './lead/lead.css'

const Guide45=lazy(()=>import('./guided/Guide'))
const ARIA=lazy(()=>import('./aria/ARIA'))
const Academy=lazy(()=>import('./academy/Academy'))
const Devices=lazy(()=>import('./devices/Devices'))
const Tour=lazy(()=>import('./tour/Tour'))
const extensions={
  race:lazy(()=>import('./race/Race')),
  awards:lazy(()=>import('./council/Accolades')),
  brand:lazy(()=>import('./brand/Studio')),
  institute:lazy(()=>import('./research/Institute')),
  tower:lazy(()=>import('./tower/Tower')),
  network:lazy(()=>import('./network/Network')),
  personal:lazy(()=>import('./network/Network')),
  conference:lazy(()=>import('./network/Network')),
  factory:lazy(()=>import('./venture/Factory')),
  council:lazy(()=>import('./council/Council')),
  history:lazy(()=>import('./council/Council')),
  projects:lazy(()=>import('./council/Council')),
}
type OverlayPage=Route45|keyof typeof extensions|'tour'|'aria'|'menu'|'milestones'|'devices'|'rank'
const Commissions = lazy(() => import('./commissions/Commissions'))
const Global = lazy(() => import('./ui/Global'))
const Marketing = lazy(() => import('./marketing/Marketing').then((m) => ({ default: m.Marketing })))
const Operations = lazy(() => import('./operations/Operations').then((m) => ({ default: m.Operations })))

function FrameRate({ read }: { read: () => number }) {
  const [rate, setRate] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setRate(Math.round(read())), 1000)
    return () => clearInterval(timer)
  }, [read])
  return <output className="cf-fps">{rate} FPS</output>
}

const layers = [
  ['normal', 'Facility', Layers3],
  ['thermal', 'Thermal', Thermometer],
  ['power', 'Power', Zap],
] as const
const titles = {
  build: 'Build',
  models: 'Models & benchmarks',
  team: 'Specialists',
  finance: 'Subscriptions & finance',
  news: 'Industry news',
  asset: 'Equipment',
  staff: 'Staff profile',
  settings: 'Settings',
  site: 'Facility',
  company: 'Company',
}
type View = keyof typeof titles
export default function Game({
  initial,
  practice, switchCopy,
  slot,
  exit,
}: {
  initial: Save
  practice:boolean
  switchCopy:(snapshot:Save)=>void
  slot: Slot
  exit: (page: 'home' | 'profile' | 'load', audio: boolean) => void
}) {
  const [save, setSave] = useState(initial)
  const { state, speed, audio } = save
  const [view, setView] = useState<View | null>(null)
  const [selected, setSelected] = useState(0)
  const [placing, setPlacing] = useState<HardwareKind | null>(null)
  const [layer, setLayer] = useState<Overlay>('normal')
  const [message, setMessage] = useState('')
  const [detail44, setDetail44] = useState<string>()
  const [extra, overlay]=useState<OverlayPage|null>(null)
  const [gate, showGate]=useState('')
  const [lesson, guide]=useState('')
  const [screen, setScreen] = useState<AppName | 'commissions' | null>(null)
  const [portal, setPortal] = useState<Destination | null>(null)
  const cameras = useRef(new Map<number, { current?: import('./district/types').CameraMemory }>())
  const [lab, showLab] = useState(false)
  const [collapsed, collapse] = useState(false)
  const [location, choose] = useState(0)
  const site = siteExists(state, location) ? location : 0
  useEffect(() => {
    for (const id of cameras.current.keys()) if (!siteExists(state, id)) cameras.current.delete(id)
    if (!siteExists(state, location)) choose(0)
  }, [state.fleet, location])
  const [floor, setFloor] = useState<'facility' | 'hq' | 'marketing'>('facility')
  const [graphics, updateGraphics] = useState(readGraphics)
  const level = siteLevel(state)
  const founder = state.founder
  const livePanel = portal && ['works', 'discovery', 'infra', 'campaign', 'economy'].includes(portal.page)
  const frozen = !!(lesson||extra||gate) || view === 'settings' || !!screen || !!(portal && !livePanel)
  const [leaving, setLeaving] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const timer = useRef<number>(0)
  const el = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const game = useRef<ReturnType<typeof mountFacility> | null>(null)
  const metrics = useMemo(() => stats(state), [state])
  const snapshot = useRef(initial)
  snapshot.current = save
  const frame = {
    state,
    metrics,
    layer,
    speed: frozen ? 0 : speed,
    placing,
    floor,
    ...graphics,
    covered: !!screen || !!portal || !!extra || !!lesson || !!gate,
  }
  const readFPS = useMemo(() => () => game.current?.scene.getFPS() ?? 0, [])
  const lastWeek = useRef(Math.floor((initial.state.day - 1) / 7))
  function visit(target:typeof screen){
    if(target && locked(state,target)){showGate(target);return}
    setScreen(target)
  }
  const extraAction=useRef<(key:string,detail?:string)=>void>(()=>{})
  extraAction.current=launchPage
  useEffect(()=>{
    const smart=(e:Event)=>extraAction.current('engineer',String((e as CustomEvent).detail??0))
    const quick=()=>extraAction.current('quick')
    window.addEventListener('cf:engineer',smart)
    window.addEventListener('cf:quick',quick)
    return ()=>{window.removeEventListener('cf:engineer',smart);window.removeEventListener('cf:quick',quick)}
  },[])
  function launchPage(key:string,detail?:string){
    if(key==='clock'||key==='pause'){overlay(null);open(null);run(key==='clock'?1:0);return}
    if(key==='debut'){launchPage('coach');return}
    if(key==='file'){
      updateGlobal(d=>fileReport(d));overlay(null);return
    }
    if(state.guidance?.tutorial && ['finance','team','social','health','executives','discovery','fleet','inbox'].includes(key)){
      const next={...state,guidance:{...state.guidance}}
      visitLesson(next,key)
      if(next.guidance.lessons!==state.guidance.lessons)change(d=>visitLesson(d,key))
    }
    if(['academy','calculator','courses','wiki'].includes(key)){
      guide(detail??(key==='academy'?'guide':key))
      return
    }
    if(locked(state,key)){if(extra==='aria')overlay(null);showGate(key);return}
    showGate('')
    setDetail44(detail)
    overlay(null)
    setPortal(null)
    setScreen(null)
    open(null)
    if(Object.hasOwn(routes,key)||Object.hasOwn(extensions,key)||['menu','aria','milestones','devices','rank','tour'].includes(key)){
      overlay(key as OverlayPage); return
    }
    if(['marketing','ceo','investors','meetings','world','operations','social','playground','commissions'].includes(key)){
      visit(key as AppName|'commissions');return
    }
    if(['silicon','empire','products','enterprise','frontier','economy'].includes(key)){
      go(key as GlobalPage,detail);return
    }
    if(['finance','company','settings','news','build','team','models','site'].includes(key)){
      if(key==='build'){showLab(true);setFloor('facility')}
      open(key as View);return
    }
    if(key==='works')return go('works',detail??yard(site,starterAt))
    if(key==='lab'||key==='campus'||key==='global'||key==='manager'||key==='fleet'||key==='infra'||key==='discovery'||key==='campaign'||key==='events')
      navigate(key,detail)
  }
  function showMarketingOffice() {
    showLab(true)
    open(null)
    setLayer('normal')
    setFloor('marketing')
    visit(null)
  }
  function change(edit: (s: GameState) => void) {
    setSave((previous) => {
      const next = forkSimulation(previous.state)
      edit(next)
      rememberPeak(next,news)
      chronicle(next)
      protectSandbox(next)
      upgradeSite(next)
      return { ...previous, state: next }
    })
  }
  function go(page: GlobalPage, initial?: string) {
    open(null)
    setMessage('')
    setPortal({ page, initial })
  }
  function updateGlobal(fn: (draft: GameState) => string | void) {
    const current = snapshot.current
    const draft = forkSimulation(current.state)
    const error = fn(draft)
    if (error) {
      notice(error)
      return
    }
    rememberPeak(draft,news)
    chronicle(draft)
    protectSandbox(draft)
    upgradeSite(draft)
    snapshot.current = { ...current, state: draft }
    setSave(snapshot.current)
    setMessage('')
  }
  function closeScreen() {
    visit(null)
  }
  async function togglePractice(){
    if(leaving)return
    if(practice){switchCopy(snapshot.current);return}
    setLeaving(true)
    const real={...snapshot.current,speed:0 as const}
    const ok=await saveGame(real,slot)
    if(!ok||snapshot.current.state!==real.state){
      setLeaving(false)
      notice('Practice could not start. Check storage and try again.')
      return
    }
    switchCopy(real)
  }
  function apply(actions:Action[]){
    if(!actions.length||snapshot.current.state!==state)return
    const current=snapshot.current
    const draft=forkSimulation(state)
    for(const action of actions){
      const problem=applyAction(draft,action)
      if(problem){notice(problem);return}
    }
    rememberPeak(draft,news)
    chronicle(draft)
    protectSandbox(draft)
    upgradeSite(draft)
    snapshot.current={...current,state:draft,speed:0}
    setSave(snapshot.current)
    overlay(null)
    if(actions.some(a=>a.type==='train')) notice('Training queued · Start the clock')
    else if(actions.some(a=>a.type==='engineering'))notice('Work complete · Review your next step')
  }
  async function leave(page: 'home' | 'profile' | 'load') {
    if (leaving) return
    if(practice){switchCopy(snapshot.current);return}
    setLeaving(true)
    if (!(await saveGame(snapshot.current, slot))) {
      setSaveError(true)
      setLeaving(false)
      return
    }
    exit(page, audio)
  }

  function notice(value: string) {
    setMessage(value)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 3250)
  }
  function open(to: View | null, id = 0) {
    setPlacing(null)
    setView(to)
    setSelected(id)
    if (to === 'build') setFloor('facility')
  }
  function toggle(to: View) {
    open(view === to ? null : to)
  }
  function dispatch(action: Action) {
    const error = reason(state, action)
    if (error) {
      notice(error)
      return
    }
    setSave((prev) => {
      const state=act(prev.state,action)
      chronicle(state)
      return {...prev,state}
    })
    if (
      action.type === 'launch' &&
      action.plan.access === 'private' &&
      action.plan.day === state.day &&
      state.lastLaunch?.access === 'private' &&
      state.lastLaunch.day === state.day &&
      state.lastLaunch.id === action.plan.id
    ) {
      visit('launch')
      sound.milestone()
    }
    if (action.type === 'build') notice(catalog[action.kind].name + ' installed')
    if (action.type === 'train' && !speed) notice('Training queued · Choose a speed to start the clock')
    if (action.type === 'sell' || action.type === 'fire') open(action.type === 'sell' ? 'build' : 'team')
  }
  async function restore(next: Save) {
    if(practice)return
    const before = snapshot.current
    if (!(await checkpoint(before, slot, 'replaced'))) {
      notice('Storage full. Your current game has been kept.')
      return
    }
    if (before !== snapshot.current) return
    next = { ...next, state: upgradeSave(next.state), speed: 0 }
    if (!(await saveGame(next, slot))) {
      notice('Import failed. Check free storage.')
      return
    }
    void checkpoint(next, slot, 'start')
    lastWeek.current = Math.floor((next.state.day - 1) / 7)
    old.current = next.state
    cameras.current.clear()
    showLab(false)
    choose(0)
    collapse(false)
    setFloor('facility')
    setSave(next)
    open(null)
    game.current?.scene.resetView()
    setLayer('normal')
    notice('Game loaded')
  }
  const selectRef = useRef((_: Pick, _id: number) => {})
  selectRef.current = (kind, id) => {
    sound.click()
    if (kind === 'ceo' || kind === 'meetings' || kind === 'marketing') {
      visit(kind)
      return
    }
    if (kind === 'slot' && placing) {
      dispatch({ type: 'build', kind: placing, slot: id })
      setPlacing(null)
    } else if (kind !== 'slot') open(kind, id)
  }
  const run = (speed: Save['speed']) => setSave((p) => ({ ...p, speed }))
  const navigate: Navigate = (key, detail) => {
    if(Object.hasOwn(routes,key))return launchPage(key,detail)
    switch (key) {
      case 'race': case 'awards': case 'council': case 'brand': case 'tower': case 'menu': case 'aria': case 'academy': case 'tour': case 'milestones': case 'devices': case 'rank':
        return launchPage(key,detail)
      case 'campus':
      case 'lab':
        showLab(key === 'lab')
        open(null)
        setLayer('normal')
        setFloor('facility')
        return
      case 'global':
        return go('overview')
      case 'manager':
        return go('works', 'manager')
      case 'events':
        return go('discovery', 'events')
      case 'works':
      case 'infra':
      case 'campaign':
      case 'discovery':
      case 'fleet':
        return go(key, detail)
      case 'social': return launchPage('social',detail)
      case 'playground':
      case 'commissions':
        visit(key)
        return
      case 'install':
        dispatch({ type: 'build', kind: 'rig' })
        return
      default:
        toggle(key as View)
    }
  }
  const destination=extra?'page:'+extra:screen?'app:'+screen:portal?'global:'+portal.page+(portal.page==='overview'?'':':'+(portal.initial??'')):view?'drawer:'+view:lab?'lab':''
  const trail=useTrail(destination,{extra,detail:detail44,portal,view,selected,screen,lab,floor},prev=>{
    setMessage('')
    setDetail44(prev.detail)
    overlay(prev.extra)
    setScreen(prev.screen)
    setPortal(prev.portal?.page==='overview'&&prev.detail?.startsWith('region:')?{page:'overview',initial:prev.detail}:prev.portal)
    showLab(prev.lab)
    open(prev.view,prev.selected)
    setFloor(prev.floor)
  })
  const menuMemory=useRef({group:0,query:''})
  const back = useRef(() => {})
  back.current = () => {
    const dialogCancel=document.querySelector<HTMLButtonElement>('.nw-dialog [aria-label="Dismiss"],dialog.race-prompt[open] button:first-of-type')
    const phoneBack=screen==='social'&&!extra&&document.querySelector<HTMLButtonElement>('[data-phone-back]')
    if(lesson) guide('')
    else if(gate)showGate('')
    else if(extra==='brand'){
      // Native Back and Escape must use the same unsaved-design prompt as X.
      const button=document.querySelector<HTMLButtonElement>('[data-brand-edit]')??document.querySelector<HTMLButtonElement>('[data-brand-exit]')
      if(button)button.click()
      else overlay(null)
    }
    else if(dialogCancel)dialogCancel.click()
    else if(phoneBack)phoneBack.click()
    else if(trail.back())return
    else if(extra)overlay(null)
    else if (screen) closeScreen()
    else if (portal) setPortal(null)
    else if (view || placing) open(null)
    else if (lab) navigate('campus')
    else if (speed) run(0)
    else if (Capacitor.isNativePlatform()) void NativeApp.minimizeApp()
  }
  const shortcuts = useRef((_e: KeyboardEvent) => {})
  shortcuts.current = (e) => {
    if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.key === 'Escape') {
      back.current()
      return
    }
    if (
      lesson || extra || gate || screen ||
      portal ||
      view ||
      placing ||
      (e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]')
    )
      return
    if (e.code === 'Space') {
      if ((e.target as HTMLElement)?.closest('button:focus-visible')) return
      e.preventDefault()
      run(speed ? 0 : 1)
    } else if (['1', '2', '5'].includes(e.key)) run(+e.key as 1 | 2 | 5)
    else {
      const dest = (
        { l: lab ? 'campus' : 'lab', b: 'works', c: 'commissions', g: 'global', m: 'models' } as const
      )[e.key as 'l' | 'b' | 'c' | 'g' | 'm']
      if (dest) navigate(dest, dest === 'works' ? yard(site, starterAt) : undefined)
    }
  }
  // The district and the interior each own their own renderer. Load Phaser
  // only on the first trip inside and release it when leaving the building.
  const currentFrame = useRef(frame)
  currentFrame.current = frame
  useEffect(() => {
    if (!lab) return
    let cancelled = false
    void import('./game/Facility')
      .then(({ mountFacility }) => {
        if (cancelled || !el.current || !area.current) return
        game.current = mountFacility(el.current, area.current, currentFrame.current, (type, id) =>
          selectRef.current(type, id),
        )
      })
      .catch(() => {
        if (cancelled) return
        showLab(false)
        open(null)
        notice('Lab renderer unavailable. Try compatibility mode in Settings.')
      })
    return () => {
      cancelled = true
      const old = game.current
      game.current = null
      old?.destroy()
    }
  }, [
    lab,
    graphics.quality,
    graphics.fps,
    graphics.battery,
    graphics.forceCanvas,
    graphics.scale,
    graphics.noShadows,
    graphics.noParticles,
  ])
  useEffect(() => {
    const key = (e: KeyboardEvent) => shortcuts.current(e)
    const persist = () => {
      running(null)
      if(!practice)void saveGame(snapshot.current, slot)
    }
    const visibility = () => {
      sound.setHidden(document.hidden)
      if (document.hidden) persist()
      else running(slot)
    }
    const handle = Capacitor.isNativePlatform() ? NativeApp.addListener('backButton', () => back.current()) : null
    window.addEventListener('keydown', key)
    window.addEventListener('pagehide', persist)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.clearTimeout(timer.current)
      void handle?.then((h) => h.remove())
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('keydown', key)
      window.removeEventListener('pagehide', persist)
    }
  }, [])
  useEffect(() => {
    game.current?.scene.sync(frame)
  })
  useEffect(() => {
    sound.enable(audio)
    try {
      localStorage.setItem('cf.advanced.sound', String(audio))
    } catch {}
  }, [audio])
  useEffect(() => {
    if(practice)return
    const id = window.setTimeout(() => {
      void saveGame(save, slot).then((ok) => {
        if (snapshot.current === save) {
          setSaveError(!ok)
          if (!ok && save.speed) setSave((p) => ({ ...p, speed: 0 }))
        }
      })
      const week = Math.floor((save.state.day - 1) / 7)
      if (week !== lastWeek.current) {
        lastWeek.current = week
        void weeklyBackup(save, slot).then((ok) => {
          if (!ok) notice('Weekly backup unavailable. Check free storage.')
        })
      }
    }, 100)
    return () => window.clearTimeout(id)
  }, [save])
  useClock(snapshot, setSave, frozen || leaving ? 0 : speed)
  useEffect(
    () => sound.observe(state, metrics, portal?.page ?? screen ?? view ?? (lab ? floor : 'works')),
    [state, metrics, portal?.page, screen, view, floor, lab],
  )
  const old = useRef(state)
  useEffect(() => {
    const last = old.current
    if (!last.discovery?.crisis && state.discovery?.crisis) {
      sound.alert()
      go('discovery', 'events')
    } else if (!last.works?.crisis && state.works?.crisis) {
      sound.alert()
      go('works', 'manager')
    } else if (last.campaign?.result === 'active' && state.campaign?.result !== 'active') {
      sound.milestone()
      go('campaign')
    } else if (
      state.lastLaunch &&
      (last.lastLaunch?.day !== state.lastLaunch.day ||
        last.lastLaunch.id !== state.lastLaunch.id ||
        last.lastLaunch.access !== state.lastLaunch.access)
    ) {
      visit('launch')
      sound.milestone()
    } else if (
      last.commissions?.order?.status === 'live' &&
      state.commissions?.order &&
      state.commissions.order.status !== 'live'
    ) {
      if (state.commissions.order.status === 'paid') sound.milestone()
      notice('Client reply received · Open Commissions')
    } else if (!last.won && state.won) {
      notice('Arena champion! New subscribers are joining.')
      sound.milestone()
    } else if (state.models.length > last.models.length) {
      notice(state.models[state.models.length - 1].name + ' complete · Review in Models')
      sound.milestone()
    } else if (state.guidance?.reports.length&&state.guidance.reports[0].day!==last.guidance?.reports[0]?.day) {
      notice('Monthly CEO report ready · Inbox')
    } else if(state.news[0]?.id!==last.news[0]?.id && /^Fair competition review|^Launch watch|^Industry awards/.test(state.news[0]?.title??'')){
      if(!view&&!modal&&!hidden)notice(state.news[0].title)
    } else if (!state.guidance?.compact && state.news[0]?.id !== last.news[0]?.id && state.news[0]?.kind === 'bad') {
      sound.alert()
      if (!view) notice(state.news[0].title)
    }
    old.current = state
  }, [state])
  const session = { s: state, m: metrics, nav: navigate, lab, site }
  const hidden = !!(portal || screen || extra==='tour')
  const modal=!!(extra||lesson||gate)
  const tip=state.journey?.mode==='Guided'?nextStep(state,metrics)?.id:undefined
  const Extension=extra&&Object.hasOwn(extensions,extra)?extensions[extra as keyof typeof extensions]:null
  const extraProps={s:state,m:metrics,close:()=>{if(extra&&['brand','council','projects','history','race','awards'].includes(extra)&&trail.back())return; overlay(null)},go:launchPage,guide}
  const alertTarget=noticeLink(message)
  const jump=saveError?'settings':message.includes('Commissions')?'commissions':message.includes('Review in Models')?'models':message.includes('Inbox')?'inbox':message.includes('Arena champion')?'race':message.includes('Review your next step')?'coach':alertTarget?.[1]
  if (!cameras.current.has(site)) cameras.current.set(site, {})
  return (
    <Trail.Provider value={trail.canBack?()=>back.current():null}>
    <main onScrollCapture={trail.remember}
      className={'app plant' + (view ? ' in-panel' : '') + (placing ? ' placing' : '')}
      data-step={tip}
      data-wide={collapsed || !!placing}
      onClickCapture={(e) => {
        if ((e.target as Element).closest('button')) sound.click()
      }}
    >

      {lab && <div className="world" ref={el} />}
      <div className="interface" inert={hidden||modal}>
        <Instruments
          {...session}
          endPractice={practice?()=>void togglePractice():undefined}
          run={run}
          speed={speed}
          audio={audio}
          mute={() => setSave((p) => ({ ...p, audio: !p.audio }))}
        />
        {lab ? (
          <div className="lab-window">
            <div className="frame" ref={area} aria-hidden="true" />
            <div className="lab-ops">
              <button onClick={() => (floor === 'marketing' ? visit('marketing') : toggle('site'))}>
                <Warehouse />
                {floor === 'marketing' ? 'Marketing' : floor === 'hq' ? 'Headquarters' : 'GPU lab'}
              </button>
              {(level >= 4 || floor === 'marketing') && !placing && (
                <button
                  onClick={() => {
                    setLayer('normal')
                    setFloor((v) => (v !== 'facility' ? 'facility' : 'hq'))
                  }}
                >
                  <Layers />
                  {floor !== 'facility' ? 'Lab' : 'HQ'}
                </button>
              )}
              <button className="lab-shop" onClick={() => toggle('build')}>
                <Plus />
                Build
              </button>
            </div>
            <div className="lab-layers">
              {layers.map(([type, label, Icon]) => (
                <button
                  key={type}
                  aria-pressed={layer === type}
                  aria-label={label + ' overlay'}
                  title={label}
                  onClick={() => {
                    if (type !== 'normal') setFloor('facility')
                    setLayer(layer === type ? 'normal' : type)
                  }}
                >
                  <Icon />
                </button>
              ))}
            </div>
            <div className="lab-zoom">
              <button aria-label="Zoom in" onClick={() => game.current?.scene.zoomBy(1.22)}>
                <Plus />
              </button>
              <button aria-label="Zoom out" onClick={() => game.current?.scene.zoomBy(1 / 1.22)}>
                <Minus />
              </button>
              <button aria-label="Center view" onClick={() => game.current?.scene.resetView()}>
                <Crosshair />
              </button>
            </div>
            {graphics.monitor && <FrameRate read={readFPS} />}
            {layer !== 'normal' && (
              <span className="lab-key">
                {layer === 'thermal'
                  ? 'Blue intake · Red exhaust · ' + metrics.temp + '°C'
                  : 'Supply used · ' + Math.round((100 * metrics.power) / metrics.powerCap) + '%'}
              </span>
            )}
            {placing && (
              <button className="lab-placing" onClick={() => open('build')}>
                <Box />
                Choose a bay for {catalog[placing].name}
                <X />
              </button>
            )}
          </div>
        ) : (
          !hidden && (
            <Campus
              {...session}
              camera={cameras.current.get(site)!}
              choose={choose}
              stamp={JSON.stringify(graphics)}
            />
          )
        )}
        {!view && !placing && !collapsed && (
          state.guidance?.compact?<Brief s={state} m={metrics} speed={speed} go={launchPage} hide={()=>collapse(true)}/>:
          <Shift
            {...session}
            allocate={(value) => dispatch({ type: 'allocate', value })}
            hide={() => collapse(true)}
          />
        )}
        {(message || saveError) && (
          <div className="notice" role="status">
            {jump?<button className="notice-jump" onClick={()=>{setMessage('');launchPage(jump,saveError?undefined:alertTarget?.[2])}}>{saveError?'Storage unavailable · Export a backup file in Settings':message} <b>Open</b></button>:message}
          </div>
        )}
        <Dock
          {...session}
          speed={speed}
          run={run}
          view={view}
          collapsed={collapsed}
          toggle={() => {
            if (view || placing) {
              open(null)
              collapse(false)
            } else collapse(!collapsed)
          }}
        />
        {view && (
          <section className="panel surface" key={view + selected} aria-label={titles[view]}>
            <div className="panel-title flex items-center justify-between"><Previous/>
              <button className="lead-help" aria-label="Explain this screen" onClick={()=>guide(({models:'7',build:'6',asset:'17',company:'1',finance:'9',team:'18',staff:'18',site:'17',settings:'35',news:'31'})[view])}><BookOpen size={18}/></button>
              <h2>{view === 'site' ? 'Lab · ' + siteNames[level] : titles[view]}</h2>
              <button className="square" aria-label="Close drawer" onClick={() => open(null)}>
                <X />
              </button>
            </div>
            <div className="panel-scroll">
              {view === 'company' ? (
                <Company
                  state={state}
                  visit={visit}
                  office={showMarketingOffice}
                  design={(style) => {
                    change((s) => Object.assign(s.founder, style))
                    open(null)
                    if (floor === 'facility' && level >= 4) {
                      showLab(true)
                      setFloor('hq')
                    }
                  }}
                  settings={() => open('settings')}
                  menu={() => leave('home')}
                />
              ) : view === 'settings' ? (
                <div className="settings-content">
                  <button
                    className="setting-button mint flex items-center justify-between"
                    onClick={() => leave('home')}
                    disabled={leaving}
                  >
                    {practice?'Return to company':'Save & return to menu'} <SaveIcon size={18} />
                  </button>
                  <button className="setting-button" onClick={()=>launchPage('assistance')}>Play style</button>
                  <button className="setting-button" onClick={()=>guide('81')}>Frontier Academy · Full guide</button>
                  <button
                    className="setting-button flex items-center justify-between"
                    onClick={() => setSave((p) => ({ ...p, audio: !p.audio }))}
                  >
                    Sound & music <b className="mint">{audio ? 'On' : 'Off'}</b>
                  </button>
                  <SoundControls />
                  <Performance value={graphics} onChange={updateGraphics} />
                  <article>
                    <h3>
                      <CircleHelp />
                      Playing Compute Frontier
                    </h3>
                    <p>
                      Tap Menu → First year to see your next action. In Compact campus, choose AI models → Quick create for a recommended budget or Models for the full editor. Smart build checks for disconnected cables before you spend anything.
                    </p>
                    <p>
                      Open Data center and choose Preview rack to see a wired bay. Confirm the price to install it.
                      Your Office handles company decisions. The Lab has its own GPU rigs. Name your model in Models, train it, test it in the Playground, then plan
                      a launch. Hire scientists and expand GPU capacity to train larger models. Reach #1 in Arena
                      Elo to win a subscriber surge.
                    </p>
                    <p>
                      Drag to pan, pinch to zoom and tap equipment or a person to inspect. Amber racks train
                      models, cyan serves users, green means idle and flashing red signals trouble.
                    </p>
                    <p>
                      Balance the compute slider to keep inference ahead of demand. Check your facility status
                      before upgrading. Overheated GPUs may fail permanently.
                    </p>
                  </article>
                  <article>
                    <h3>Campus controls</h3>
                    <p>
                      Tap the orange Data center sign to enter. Use Build for equipment and View campus for land. Construction
                      managers work within your budget and reserve. Only you can buy land, open campuses or
                      borrow.
                    </p>
                    <p>
                      On a keyboard, press L for Lab or Campus, C for Commissions, B for Data center, M for
                      Models and G for Global. Use Space to toggle time, 1, 2 or 5 for speed and Esc to go back.
                    </p>
                  </article>
                  {!practice&&<><article>
                    <h3>Saved on this device · Slot {slot + 1}</h3>
                    <p>
                      Autosaves after each action and game day. Find weekly backups under Load game on the title
                      screen. To delete a slot and its backups, return to the title screen and choose Load game.
                    </p>
                    <SaveTransfer save={save} restore={restore} />
                  </article>
                  <button className="setting-button" onClick={() => leave('profile')}>
                    New game in another slot
                  </button>
                  <button className="setting-button" onClick={() => leave('load')}>
                    Load game
                  </button></>}
                </div>
              ) : view === 'site' ? (
                <div className="settings-content">
                  <article>
                    <h3>
                      <Fan />
                      Facility status
                    </h3>
                    {[
                      [
                        'Outside the lab',
                        Number((metrics.fleetPower * 1000).toFixed(2)).toLocaleString() + ' kW',
                      ],
                      ['Bays occupied', state.hardware.length + ' / ' + bayLimit(state)],
                      ['Power demand', metrics.power + ' / ' + metrics.powerCap + ' MW'],
                      ['Cooling demand', metrics.heat + ' / ' + metrics.cooling + ' MW'],
                      ['Temperature', metrics.temp + '°C'],
                      ['Power usage effectiveness', metrics.pue],
                      ['Compute throttled', metrics.throttle + '%'],
                      ['Faults', state.hardware.filter((h) => h.fault).length],
                      ['Inference uptime', metrics.uptime.toFixed(1) + '%'],
                    ].map(([key, value]) => (
                      <div key={key} className="flex justify-between">
                        {key}
                        <b>{value}</b>
                      </div>
                    ))}
                    <button className="setting-button mint" onClick={() => open('build')}>
                      Manage infrastructure
                    </button>
                  </article>
                  <article>
                    <h3>
                      <Trophy />
                      {metrics.rank ? 'Arena rank #' + metrics.rank : 'Arena debut'}
                    </h3>
                    <p>
                      {state.liveId
                        ? metrics.live.name + ' serves ' + metrics.users.toLocaleString('en-US') + ' users. '
                        : 'Launch a public model to compete. '}
                      {state.won
                        ? 'Your lab has reached the top spot. Keep defending your lead.'
                        : 'Take first place to earn a wave of new users.'}
                    </p>
                    <button className="setting-button mint" onClick={() => open('models')}>
                      View models
                    </button>
                  </article>
                </div>
              ) : (
                <Drawers jump={launchPage}
                  institute={detail=>launchPage('institute',detail)}
                  global={go}
                  marketing={() => launchPage('marketing')}
                  operations={() => visit('operations')}
                  metrics={metrics}
                  playground={() => visit('playground')}
                  panel={view as Panel}
                  state={state}
                  dispatch={dispatch}
                  selectedId={selected}
                  open={open}
                  place={(kind) => {
                    showLab(true)
                    setFloor('facility')
                    open(null)
                    setPlacing(kind)
                    setLayer('normal')
                  }}
                />
              )}
            </div>
          </section>
        )}
      </div>
      {modal&&<div className="lead-root"><Suspense fallback={<div className="loading">OPENING</div>}>
         {extra&&<div inert={!!(lesson||gate)} className="lead-frame">
          {Extension?<Extension {...extraProps} key={extra+String(detail44)} update={updateGlobal} initial={detail44??(['history','projects','personal','conference'].includes(extra)?extra:undefined)}/>:extra==='menu'||extra==='milestones'?<Menu memory={menuMemory.current} {...extraProps} focus={extra} mode={mode=>change(d=>{
              if(d.journey)d.journey.mode=mode
              else d.journey={mode,peak:peak(d),career:false}
            })}/>:extra==='aria'||extra==='health'?<ARIA {...extraProps} initialHealth={extra==='health'}/>:Object.hasOwn(routes,extra)?
            <Guide45 key={extra} {...extraProps} page={extra as Route45} update={updateGlobal} apply={apply} practice={practice} togglePractice={togglePractice} site={detail44===undefined?undefined:Number(detail44)}/>:extra==='tour'?<Tour {...extraProps} site={site}/>:<Devices {...extraProps} initial={extra==='rank'?'rank':detail44} update={updateGlobal}/>}
         </div>}
         {gate&&<Gate {...extraProps} id={gate} close={()=>showGate('')}/>}
         {lesson&&<Academy topic={lesson} close={()=>guide('')}/>}
         {message&&!lesson&&!gate&&<div className="notice" role="status">{message}</div>}
       </Suspense></div>}
      {portal && (
        <div className="full-app" inert={modal}>
          <Suspense fallback={<div className="loading">OPENING GLOBAL OPERATIONS</div>}>
            <Global previous={trail.canBack?()=>back.current():undefined}
              beforeDemolish={async()=>{
                if(practice)return true
                const ok=await beforeDemolition(snapshot.current,slot)
                if(!ok)notice('Could not protect this layout. Free storage and try again.')
                return ok
              }}
              guide={guide}
              launchPage={launchPage}
              key={portal.page + '-' + (portal.initial ?? '')}
              speed={speed}
              setSpeed={(v) => setSave((p) => ({ ...p, speed: v }))}
              dest={portal}
              go={go}
              s={state}
              m={metrics}
              update={updateGlobal}
              close={() => setPortal(null)}
              train={() => {
                setPortal(null)
                open('models')
              }}
            />
          </Suspense>
          {(message || saveError) && (
            <div role="status" className="notice gx-notice">
              {saveError ? 'Storage unavailable · Export a backup in Settings' : message}
            </div>
          )}
        </div>
      )}
      {screen && (
        <div className="full-app" inert={modal} key={screen}>
          <Suspense fallback={<div className="loading">OPENING DEPARTMENT</div>}>
            {screen === 'commissions' ? (
              <Commissions
                s={state}
                update={updateGlobal}
                close={closeScreen}
                visit={(key) => {
                  closeScreen()
                  if (key === 'engineer'||key==='quick') launchPage(key)
                  else if (key === 'works') go('works', 'rack')
                  else if (key === 'build' || key === 'models') open(key)
                  else navigate(key)
                }}
              />
            ) : screen === 'marketing' ? (
              <Marketing
                state={state}
                change={change}
                close={closeScreen}
                office={showMarketingOffice}
                social={() => launchPage('social')}
              />
            ) : screen === 'operations' ? (
              <Operations
                state={state}
                change={change}
                close={closeScreen}
                marketing={() => launchPage('marketing')}
              />
            ) : screen === 'social' ? (
              <Phone go={launchPage} detail={detail44} desk={()=>launchPage('network')} marketing={() => launchPage('marketing')} state={state} change={change} close={closeScreen} />
            ) : screen === 'playground' ? (
              <Playground state={state} change={change} close={closeScreen} />
            ) : screen === 'launch' ? (
              <LaunchShow state={state} close={closeScreen} />
            ) : (
              <Office state={state} change={change} page={screen} close={closeScreen} />
            )}
          </Suspense>
          {(message || saveError) && (
            <div role="status" className="notice gx-notice">
              {saveError ? 'Storage unavailable · Export a backup in Settings' : message}
            </div>
          )}
        </div>
      )}
    </main></Trail.Provider>
  )
}
