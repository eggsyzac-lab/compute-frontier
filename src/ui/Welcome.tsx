import { readBackup } from '../backup'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Building2, Check, ChevronRight, CircleHelp, FileInput, FolderOpen, History, ShieldCheck, Play, Plus, Settings2, Volume2, VolumeX } from 'lucide-react'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { difficulties, type Difficulty, type Founder } from '../expansion'
import { countries, countryById } from '../business'
import { defaultMode,startCompany,upgradeSave } from '../campaign'
import { Modes } from '../campaign/Setup'
import SoundControls from '../sound/SoundControls'
import { symbols } from '../logo'
import { sound } from '../audio'
import { readClassicSlots,exportSave,parseSave, readBackups, saveGame, checkpoint, readSlots, slotIds, type Save, type Slot } from '../saves'
import { Avatar, Logo } from './Identity'
import { Performance } from './Performance'
import { readGraphics, safeGraphics, setGraphics } from '../graphics'
import { Title } from './Title'
import { money, dateLabel } from './shared'
import './welcome.css'

type Page = 'mode' | 'home' | 'profile' | 'start' | 'load' | 'settings' | 'import' | 'replace' | 'backups'
type Saves = Awaited<ReturnType<typeof readSlots>>
const colors=['#49edc2','#5ddaff','#8f99ff','#c393ff','#ff80a7','#ffad62','#fff180','#bcf36c']
const setup:Founder={avatar:0,name:'',ceo:'',logo:0,color:colors[0],country:'us',difficulty:'normal',mission:'Make AI accessible'}
const pages:Record<Page,string>={
  mode:'Choose a mode',backups:'Company backups',home:'',profile:'Create your company',start:'Choose your starting point',load:'Load game',
  settings:'Settings',import:'Import a save',replace:'Choose a slot to replace'
}
const previous:Record<Page,Page>={backups:'load',home:'home',profile:'mode',mode:'home',start:'profile',load:'home',settings:'home',import:'load',replace:'home'}
type Props={start:(slot:Slot,save:Save)=>void; initial:Page; initialAudio:boolean; recovery:Slot|null}
export function Welcome({start,initial,initialAudio,recovery}:Props) {
  const [games,setGames]=useState<Saves>([])
  const [page,setPage]=useState<Page>(initial==='profile'?'mode':initial)
  const [classic,setClassic]=useState<Awaited<ReturnType<typeof readClassicSlots>>>([])
  const [storage,setStorage]=useState('')
  const [mode,chooseMode]=useState(defaultMode)
  const [profile,setProfile]=useState(setup)
  const [audio,setAudio]=useState(initialAudio)
  const [pending,setPending]=useState<Save|null>(null)
  const [over,setOver]=useState<Slot|null>(null)
  const [code,setCode]=useState('')
  const [error,setError]=useState('')
  const [graphics,graphicsChanged]=useState(readGraphics)
  const [archives,archivesChanged]=useState<Awaited<ReturnType<typeof readBackups>>|null>(null)
  const [busy,setBusy]=useState(false)
  const target=useRef<Slot|null>(null)
  const returnTo=useRef<Page>('start')
  useEffect(()=>{
    if(page==='backups')void Promise.all(slotIds.map(readBackups)).then(results=>archivesChanged(results.flat().sort((a,b)=>b.data.savedAt-a.data.savedAt))).catch(()=>setError('Could not access device storage.'))
  },[page])
  useEffect(()=>{
    sound.home()
    void readSlots().then(setGames).catch(e=>setStorage(e.message))
  },[])
  useEffect(()=>{if(page==='import')void readClassicSlots().then(setClassic).catch(()=>setClassic([]))},[page])
  useEffect(()=>{sound.enable(audio)},[audio])
  function toggleSound(){
    setAudio(!audio)
    try {localStorage.setItem('cf.advanced.sound',String(!audio))}catch{}
  }
  function goto(next:Page){setPage(next);setError('');setOver(null)}
  function back(){
    if(busy)return
    if(page==='home'){
      if(Capacitor.isNativePlatform()) void NativeApp.minimizeApp()
    }else if(page==='replace')goto(returnTo.current)
    else goto(previous[page])
  }
  const onBack=useRef(back);onBack.current=back
  useEffect(()=>{
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')onBack.current()}
    const handler=Capacitor.isNativePlatform()?NativeApp.addListener('backButton',()=>onBack.current()):null
    const visibility=()=>sound.setHidden(document.hidden)
    window.addEventListener('keydown',esc);document.addEventListener('visibilitychange',visibility)
    return ()=>{window.removeEventListener('keydown',esc);document.removeEventListener('visibilitychange',visibility);void handler?.then(h=>h.remove())}
  },[])
  const crash=recovery!==null&&games[recovery]?recovery:null
  const current=crash??slotIds.filter(i=>games[i]).sort((a,b)=>games[b]!.savedAt-games[a]!.savedAt)[0]
  const update=(change:Partial<Founder>)=>setProfile(p=>({...p,...change}))
  const base=countryById(profile.country)
  const diff=difficulties[profile.difficulty]
  const canStart=profile.name.trim()&&profile.ceo.trim()&&profile.mission.trim()
  const enter=(slot:Slot)=>{
    const data=games[slot]
    if(!data||busy)return
    if(crash===slot){
      setGraphics(safeGraphics)
      start(slot,{state:data.state,speed:0,audio})
    }else start(slot,{state:data.state,speed:data.speed,audio})
  }
  async function install(slot:Slot,save:Save){
    if(busy)return
    setBusy(true)
    if(!save.state.campaign)save={...save,state:upgradeSave(save.state),speed:0}
    const old=games[slot]
    if(old&&!await checkpoint(old,slot,'replaced')){
      setError('Could not back up this slot. It has been left unchanged.');setBusy(false);return
    }
    if(!await saveGame(save,slot)){
      setError('Could not save this company. Check free storage and try again.');setBusy(false);return
    }
    await checkpoint(save,slot,'start')
    start(slot,save)
  }
  const begin=(save:Save,from:Page)=>{
    if(!games.length||busy)return
    const empty=from==='start'&&target.current!==null&&!games[target.current]?target.current:slotIds.find(id=>!games[id])
    if(empty!==undefined)void install(empty,save)
    else {returnTo.current=from;setPending(save);goto('replace')}
  }
  const ready=useMemo(()=>code?parseSave(code):null,[code])
  const load=()=>{
    const save=ready
    if(!save){setError('That save is incomplete. Select a complete backup file or paste the whole save code.');return}
    begin({...save,audio,speed:0},'import')
  }
  return <main className={'welcome '+(page==='home'?'':'welcome-inside')} style={{'--accent':profile.color} as CSSProperties}
    onClickCapture={e=>{if((e.target as Element).closest('button'))sound.click()}}>
    <div className="sunset" aria-hidden="true"/>
    {page==='home'?<>
      <div className="stars" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{
        left:(33+(i*13.9)%64)+'%',top:(12+(i*53)%83)+'%',animationDelay:-(i%9)+'s',animationDuration:(6+i%10)+'s'
      }}/>)}</div>
      <button className="menu-audio" aria-label={audio?'Mute':'Enable sound'} onClick={toggleSound}>{audio?<Volume2/>:<VolumeX/>}</button>
      {crash!==null?<aside className="cf-recover"><ShieldCheck size={20}/><div><b>Autosave available</b><span>Continue to open slot {crash+1} paused with safe graphics.</span></div></aside>:
        current===undefined&&games.length>0?<button className="cf-import21" onClick={()=>goto('import')}><FileInput size={17}/>Import company</button>:null}
      {storage&&<p role="alert" className="cf-recover">{storage}</p>}
      <div className="title-screen">
        <Title/>
        <nav aria-label="Main menu" className="title-actions">
          {current!==undefined&&<button onClick={()=>enter(current)} className="primary" aria-label="Continue">
            <Play fill="currentColor"/><span>Continue<small>{games[current]!.state.founder.name}</small></span><ChevronRight/></button>}
          <button className={current===undefined?'primary':''} onClick={()=>{target.current=null;goto('mode')}}><Plus/>New game<ChevronRight/></button>
          <button onClick={()=>goto('load')}><FolderOpen/>Load game<ChevronRight/></button>
          <button onClick={()=>goto('settings')}><Settings2/>Settings<ChevronRight/></button>
        </nav>
      </div>
      <span className="menu-build">v4.0.0 · DETECH × Codex GPT 6.3 Astra</span>
    </>:<section className="setup-window">
      <header>
        <button aria-label="Back" onClick={back}><ArrowLeft/></button>
        <h2>{pages[page]}</h2>
        {(page==='mode'||page==='profile'||page==='start')&&<span>{page==='mode'?'01':page==='profile'?'02':'03'} / 03</span>}
      </header>
      <div className="setup-scroll" inert={busy} key={page}>
        {page==='mode'&&<Modes o={mode} change={chooseMode}/>}
        {page==='profile'&&<form className="setup-grid" id="profile-form" onSubmit={e=>{e.preventDefault();if(canStart)goto('start')}}>
          <div>
            <label>Company name<input required maxLength={24} placeholder="Name your AI lab" autoComplete="off" value={profile.name} onChange={e=>update({name:e.target.value})}/></label>
            <label>Founder name<input required maxLength={24} placeholder="Your CEO name" autoComplete="off" value={profile.ceo} onChange={e=>update({ceo:e.target.value})}/></label>
            <label>Mission<input required maxLength={84} value={profile.mission} onChange={e=>update({mission:e.target.value})}/></label>
          </div>
          <div>
            <fieldset><legend>Founder portrait</legend>
              {symbols.map((_,avatar)=><button key={avatar} type="button" aria-label={'Portrait '+(avatar+1)} aria-pressed={profile.avatar===avatar} onClick={()=>update({avatar})}><Avatar avatar={avatar} color={profile.color} size={56}/></button>)}
            </fieldset>
            <fieldset><legend>Company logo</legend>
              {symbols.map((name,logo)=><button key={name} type="button" aria-label={name+' logo'} aria-pressed={profile.logo===logo} onClick={()=>update({logo})}><Logo logo={logo} color={profile.color} size={30}/></button>)}
            </fieldset>
            <fieldset className="setup-colors"><legend>Brand color</legend>
              {colors.map((color,i)=><button key={color} type="button" aria-pressed={profile.color===color} aria-label={['Mint','Sky','Blue','Violet','Rose','Amber','Lemon','Lime'][i]} onClick={()=>update({color})} style={{backgroundColor:color}}>{profile.color===color&&<Check/>}</button>)}
            </fieldset>
          </div>
        </form>}
        {page==='start'&&<div className="setup-grid">
          {mode.mode==='challenge'||mode.mode==='sandbox'?<div className="difficulty"><h3>{mode.mode==='challenge'?'Scenario start':'Sandbox start'}</h3><div className="headquarters"><div>{mode.mode==='challenge'?['Brownout','One last rig','Restructuring','Inference race','Clean current','The incumbent'][mode.scenario]:mode.funds?money(mode.funds):'Unlimited capital'}</div><p>Review your setup with Back or choose a headquarters to begin.</p></div></div>:<div className="difficulty">
            <h3>Difficulty</h3>
            {(Object.keys(difficulties) as Difficulty[]).filter(k=>k!=='sandbox').map(k=><button key={k} aria-pressed={k===profile.difficulty} onClick={()=>update({difficulty:k})}>
              <span>{difficulties[k].label}</span><b>{money(difficulties[k].cash)}</b>
            </button>)}
          </div>}
          <div>
            <label>Headquarters
              <select aria-label="Headquarters" value={profile.country} onChange={e=>update({country:e.target.value})}>
                {countries.map(c=><option key={c.id} value={c.id}>{c.city}, {c.name}</option>)}
              </select>
            </label>
            <div className="setup-facts">
              <div><b>{base.power}×</b>Power</div><div><b>{base.salary}×</b>Pay</div><div><b>{base.tax}%</b>Tax</div><div><b>{base.regulation}×</b>Rules</div>
            </div>
            <div className="headquarters">
              <div><Building2/>{mode.mode==='challenge'?'Scenario headquarters':mode.mode==='sandbox'?'Private campus':diff.room}</div>
              <p>{mode.mode==='challenge'?'Your goal and remaining days appear under Global → Career.':'Start on day one with no employees, equipment or customers.'} Choose a speed to start the clock.</p>
            </div>
          </div>
        </div>}
        {(page==='load'||page==='replace')&&<div className="company-list">
          {page==='replace'&&<p>All four slots are in use. Choose which company to replace. You can go back without losing progress.</p>}
          {slotIds.map(id=>{
            const data=games[id]
            if(!data)return <button key={id} className="slot empty" onClick={()=>{target.current=id;goto('mode')}}><Plus/>Empty slot {id+1}<span>New game</span></button>
            const {founder,day,cash}=data.state
            return <button className="slot" key={id} aria-pressed={over===id} onClick={()=>page==='replace'?setOver(id):enter(id)}>
              <Logo logo={founder.logo} color={founder.color} size={34}/>
              <div><strong>{founder.name}</strong><small>{'recovered' in data?'Recovered · ':''}{founder.ceo} · {data.state.campaign?.mode??difficulties[founder.difficulty].label}</small></div>
              <div><b>{data.state.campaign?.unlimited?'Unlimited':money(cash)}</b><small>{dateLabel(day)}</small></div>
              <ChevronRight/>
            </button>
          })}
        </div>}
        {page==='backups'&&<div className="company-list">
          <p>Open a paused copy in a free slot. Your active company stays where it is. If all four slots are full, you can cancel or choose one to replace.</p>
          {archives===null?<p>Loading backups…</p>:!archives.length?<p>Start or import a company to create your first backup.</p>:
            archives.map(({point,data,slot})=><button className="slot" key={slot+point} onClick={()=>begin({state:data.state,speed:0,audio},'backups')}>
              <History size={20}/><div><strong>{data.state.founder.name}</strong><small>Slot {slot+1} · {point==='start'?'Original':point==='replaced'?'Before replacement':'Weekly'}</small></div>
              <div><b>Day {data.state.day}</b><small>{money(data.state.cash)}</small></div><ChevronRight/>
            </button>)}
        </div>}
        {page==='import'&&<div className="from-v1">
          <p><b>Keep Classic installed.</b> Pause your old company and choose <b>Settings → Export backup file</b>. Save it to your phone, then choose it here. The company opens paused.</p>
          {classic.map((save,slot)=>save&&<button key={slot} className="cf-openfile" onClick={()=>{setCode(exportSave(save));setError('')}}>Copy from Classic · {save.state.founder.name} · Day {save.state.day}</button>)}
          <label className="cf-openfile">Choose backup file · JSON or GZ<input type="file" onChange={async e=>{
            const file=e.currentTarget.files?.[0]
            if(file){
              e.currentTarget.value=''
              setCode('')
              try {
                const data=await readBackup(file)
                if(!parseSave(data)){setError('Incomplete backup. Choose the original company file.');return}
                setCode(data);setError('')
              } catch(err) {setError(err instanceof Error && (err.message.startsWith('Backup exceeds')||err.message.startsWith('Update Android'))?err.message:'Could not read this backup file.')}
            }
          }}/></label>
          {!ready&&<textarea value={code} placeholder="Or paste a complete save code" aria-label="Save code" rows={2} spellCheck={false} onChange={e=>{setCode(e.target.value);setError('')}}/>}
          {ready&&<button onClick={()=>setCode('')}>Clear selection</button>}
          {ready&&<p>Ready to import <b>{ready.state.founder.name}</b> · Day {ready.state.day} · {ready.state.models.length} models · {money(ready.state.cash)}</p>}
        </div>}
        {page==='settings'&&<div className="home-settings">
          <button onClick={toggleSound}>{audio?<Volume2/>:<VolumeX/>}Sound & music <b>{audio?'On':'Off'}</b></button>
          <SoundControls/>
          <Performance value={graphics} onChange={graphicsChanged}/>
          <article><h3><CircleHelp/>How to play</h3><p>Found a company and use Build to install your first consumer rig. Name and train a model in Models, test it in the Playground, then announce your release on Social.</p><p>Tap a person or object to inspect it. Tap empty floor to walk, drag to pan and pinch to zoom. Open the company menu to manage your founder, visit the world map, meet employees and raise funding. Use Global to buy advanced racks, bid for phone integrations or launch products.</p></article>
          <article><h3>Offline by default</h3><p>Your four saves and social accounts live on this device. In-game AI is simulated. An optional service in the Playground only connects when you choose to send a prompt.</p></article>
        </div>}
      </div>
      <footer>
        {error&&<p role="alert">{error}</p>}
        {busy?<p>Securing your company…</p>:page==='mode'?<button className="setup-go" onClick={()=>goto('profile')}>Next <ArrowRight/></button>:page==='backups'?<button className="setup-go" onClick={()=>goto('load')}>Back to saves</button>:page==='profile'||page==='start'?<>
          <div className="setup-sign"><Logo logo={profile.logo} color={profile.color} size={26}/><span>{profile.name.trim()||'Your company'}</span></div>
          {page==='profile'?<button className="setup-go" type="submit" form="profile-form" disabled={!canStart}>Next <ArrowRight/></button>:
            <button className="setup-go" disabled={!games.length} onClick={()=>begin({state:startCompany(profile,mode),speed:0,audio},'start')}>Found company <ArrowRight/></button>}
        </>:page==='load'||page==='settings'?<><button className="setup-go cf-backups" onClick={()=>goto('backups')}><History/>Backups</button><button className="setup-go" onClick={()=>goto('import')}><FileInput/>Import save</button></>:
          page==='replace'?<button className="setup-go danger" disabled={over===null} onClick={()=>{if(over!==null&&pending)void install(over,pending)}}>Replace {over!==null?games[over]?.state.founder.name:'selected slot'}</button>:
          <button className="setup-go" onClick={load} disabled={!code.trim()||!games.length}>Import company <ArrowRight/></button>}
      </footer>
    </section>}
  </main>
}
