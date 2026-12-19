import { readBackup } from '../backup'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Building2, Check, ChevronLeft, ChevronRight, CircleHelp, FileInput, FolderOpen, GraduationCap, History, ShieldCheck, Play, Plus, Settings2, Trash2, Volume2, VolumeX } from 'lucide-react'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { difficulties, type Difficulty, type Founder } from '../expansion'
import { countries, countryById, type Country } from '../business'
import { land } from '../business/atlas'
import { defaultMode,scenarios,startCompany,upgradeSave } from '../campaign'
import { Modes } from '../campaign/Setup'
import SoundControls from '../sound/SoundControls'
import { symbols } from '../logo'
import { sound } from '../audio'
import { readClassicSlots,exportSave,parseSave, readBackups, saveGame, checkpoint, readSlots, slotIds, saveDirectory, secureSlot, deleteSlot, type Save, type Slot } from '../saves'
import { Avatar, Logo } from './Identity'
import { Performance } from './Performance'
import { readGraphics, safeGraphics, setGraphics } from '../graphics'
import { Title, Emblem } from './Title'
import { money, dateLabel } from './shared'
import './welcome.css'

type Page = 'mode' | 'home' | 'profile' | 'start' | 'load' | 'settings' | 'import' | 'replace' | 'backups' | 'delete'
type Saves = Awaited<ReturnType<typeof readSlots>>
const colors=['#49edc2','#5ddaff','#8f99ff','#c393ff','#ff80a7','#ffad62','#fff180','#bcf36c']
const setup:Founder={avatar:0,name:'',ceo:'',logo:0,color:colors[0],country:'us',difficulty:'normal',mission:'Make AI accessible'}
const pages:Record<Page,string>={
  mode:'Choose a mode',backups:'Company backups',home:'',profile:'Create your company',start:'Choose your starting point',load:'Load game',
  settings:'Settings',delete:'Delete save?',import:'Import a save',replace:'Choose a slot to replace'
}
const previous:Record<Page,Page>={delete:'load',backups:'load',home:'home',profile:'mode',mode:'home',start:'profile',load:'home',settings:'home',import:'load',replace:'home'}
function SiteMap({base,select}:{base:Country;select:(id:string)=>void}) {
  const x=360+base.lon*2, y=180-base.lat*2
  const move=(by:number)=>select(countries[(countries.indexOf(base)+by+countries.length)%countries.length].id)
  return <div className="cf-site-map">
    <button aria-label="Previous headquarters" onClick={()=>move(-1)}><ChevronLeft size={20}/></button>
    <svg viewBox="0 12 720 298" aria-hidden="true">
      <defs><pattern id="cf-map-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M0 0H24V24" fill="none" stroke="#708b94" strokeOpacity=".3"/>
      </pattern></defs>
      <rect width="720" height="314" fill="url(#cf-map-grid)"/>
      {Object.entries(land).map(([key,path])=><path key={key} d={path} fill={key===base.id?'#b76b3f':'#445c66'} stroke="#1e2c33"/>)}
      {countries.map(c=><circle key={c.id} cx={360+c.lon*2} cy={180-c.lat*2} r="4" fill="#9ab3bb"/>)}
      <path d={`M0 ${y}h720M${x} 0v310`} stroke="#ffae68" strokeWidth="1.5" opacity=".6" strokeDasharray="6 6"/>
      <circle cx={x} cy={y} r="20" stroke="#ff9049" strokeWidth="3" fill="#ff8b484d"/>
      <circle cx={x} cy={y} r="9" stroke="#211d16" strokeWidth="3" fill="#fff2c9"/>
    </svg>
    <button aria-label="Next headquarters" onClick={()=>move(1)}><ChevronRight size={20}/></button>
  </div>
}
type Props={start:(slot:Slot,save:Save)=>void; initial:Page; initialAudio:boolean; recovery:Slot|null; onAcademy?:()=>void}
export function Welcome({start,initial,initialAudio,recovery,onAcademy}:Props) {
  const [games,setGames]=useState<Saves>([])
  const [damaged,setDamaged]=useState<Slot[]>([])
  const [removing,setRemoving]=useState<Slot|null>(null)
  const [receipt,setReceipt]=useState('')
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
  const parent=useRef({...previous})
  useEffect(()=>{
    if(page!=='backups')return
    let open=true
    archivesChanged(null)
    void Promise.all(slotIds.map(readBackups)).then(results=>{
      if(open)archivesChanged(results.flat().sort((a,b)=>Number(b.point==='upgrade44')-Number(a.point==='upgrade44')||b.data.savedAt-a.data.savedAt))
    }).catch(()=>{if(open)setError('Could not access device storage.')})
    return ()=>{open=false}
  },[page])
  useEffect(()=>{
    sound.home()
    void refresh()
  },[])
  useEffect(()=>{if(page==='import')void readClassicSlots().then(setClassic).catch(()=>setClassic([]))},[page])
  useEffect(()=>{sound.enable(audio)},[audio])
  async function refresh(){
    try {
      const slots=await saveDirectory()
      setGames(slots.games);setDamaged(slots.damaged);setStorage('')
    } catch {
      // Never allow a stale menu to reopen a save after deletion.
      setGames([]);setStorage('Company storage is unavailable. Reopen the game to retry.')
    }
  }
  async function erase(slot:Slot){
    if(busy||page!=='delete'||slot!==removing)return
    setBusy(true)
    let failed=false
    try {
      await deleteSlot(slot,games[slot])
      if(target.current===slot)target.current=null
      archivesChanged(null);setPending(null);setCode('')
    } catch {failed=true}
    await refresh()
    setBusy(false);goto('load')
    if(failed)setError('Could not delete this save. Check the slot and try again.')
    else setReceipt('Slot '+(slot+1)+' deleted')
  }
  function toggleSound(){
    setAudio(!audio)
    try {localStorage.setItem('cf.advanced.sound',String(!audio))}catch{}
  }
  function goto(next:Page){
    if((next==='import'||next==='backups')&&page!=='replace')parent.current[next]=page
    if(next==='mode'&&(page==='home'||page==='load'))parent.current.mode=page
    if(next!=='delete')setRemoving(null)
    setPage(next);setError('');setOver(null);setReceipt('')
  }
  function back(){
    const handbook=document.querySelector<HTMLDialogElement>('dialog[aria-label="Frontier Academy"][open]')
    if(handbook){handbook.dispatchEvent(new Event("cancel",{cancelable:true}));return}
    if(busy)return
    if(page==='home'){
      if(Capacitor.isNativePlatform()) void NativeApp.minimizeApp()
    }else if(page==='replace')goto(returnTo.current)
    else goto(parent.current[page])
  }
  const onBack=useRef(back);onBack.current=back
  useEffect(()=>{
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))onBack.current()}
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
  const step=['mode','profile','start'].indexOf(page)
  const resume=current!==undefined?games[current]!.state:null
  const canStart=profile.name.trim()&&profile.ceo.trim()&&profile.mission.trim()
  async function prepare(slot:Slot) {
    if(busy)return false
    setBusy(true)
    try {
      await secureSlot(slot,games[slot])
      return true
    } catch(e) {
      await refresh()
      goto('load')
      setBusy(false)
      setError(e instanceof Error&&e.message==='Save changed'
        ? 'This slot changed. Review the refreshed list and try again.'
        : 'Could not verify the backup. Nothing was replaced. Check free space and retry.')
      return false
    }
  }
  const enter=async (slot:Slot)=>{
    const data=games[slot]
    if(!data||!await prepare(slot))return
    if(crash===slot){
      setGraphics(safeGraphics)
      start(slot,{state:data.state,speed:0,audio})
    }else start(slot,{state:data.state,speed:data.writer==='4.4.0'?data.speed:0,audio})
  }
  async function install(slot:Slot,save:Save){
    if(!await prepare(slot))return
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
    const free=(id:Slot)=>!games[id]&&!damaged.includes(id)
    const empty=from==='start'&&target.current!==null&&free(target.current)?target.current:slotIds.find(free)
    if(empty!==undefined)void install(empty,save)
    else if(!games.some(Boolean))setError('No usable slots. Open Load game to review unreadable saves.')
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
      {!graphics.battery&&graphics.quality!=='low'&&!graphics.noParticles&&
        <div className="cf-beacons" aria-hidden="true"><i/><i/><i/></div>}
      {onAcademy&&<button className="cf-academy-access" disabled={busy} onClick={onAcademy}>
        <GraduationCap size={19}/>Frontier Academy
      </button>}
      <button className="menu-audio" aria-label={audio?'Mute':'Enable sound'} onClick={toggleSound}>{audio?<Volume2/>:<VolumeX/>}</button>
      {busy?<aside role="status" className="cf-recover"><ShieldCheck size={20}/>Securing your company…</aside>:crash!==null?<aside className="cf-recover"><ShieldCheck size={20}/><div><b>Autosave available</b><span>Continue to open slot {crash+1} paused with safe graphics.</span></div></aside>:
        games.length>0?<button className="cf-import21" onClick={()=>goto('import')}><FileInput size={17}/>Import company</button>:null}
      {storage&&<p role="alert" className="cf-recover">{storage}</p>}
      <div className="title-screen" data-resume={!!resume}>
        <Title/>
        <nav inert={busy} aria-label="Main menu" className="title-actions" onKeyDown={e=>{
          const keys=['ArrowUp','ArrowDown','Home','End']
          if(!keys.includes(e.key))return
          const items=Array.from(e.currentTarget.querySelectorAll('button'))
          const i=items.indexOf(e.target as HTMLButtonElement)
          const to=e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length
          e.preventDefault()
          items[to]?.focus()
        }}>
          {current!==undefined&&resume&&<button onClick={()=>enter(current)} className="primary" aria-label="Continue">
            <Play fill="currentColor"/><span>Continue<small><span>{resume.founder.name}</span> · Day {resume.day}</small></span><ChevronRight/></button>}
          <button className={current===undefined?'primary':''} onClick={()=>{target.current=null;goto('mode')}}><Plus/>New game<ChevronRight/></button>
          <button onClick={()=>goto('load')}><FolderOpen/>Load game<ChevronRight/></button>
          <button onClick={()=>goto('settings')}><Settings2/>Settings<ChevronRight/></button>
        </nav>
      </div>
      <span className="menu-build"><b>4.4.0</b> DETECH × Codex GPT 6.3 Astra</span>
    </>:<section className="setup-window">
      <header>
        <button aria-label="Back" onClick={back}><ArrowLeft/></button>
        <h2>{pages[page]}</h2>
        {step>=0?<ol className="cf-steps" aria-label="New company">
          {['Mode','Identity','Location'].map((name,i)=><li key={name} aria-current={step===i?'step':undefined} data-done={step>i}>
            {step>i?<Check size={14}/>:'0'+(i+1)} <span>{name}</span>
          </li>)}
        </ol>:<Emblem size={30}/>}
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
        {page==='start'&&<div className="setup-grid cf-start-grid">
          {mode.mode==='challenge'||mode.mode==='sandbox'?<div className="difficulty">
            <h3>{mode.mode==='challenge'?'Scenario start':'Sandbox start'}</h3>
            <div className="headquarters">
              <div>{mode.mode==='challenge'?scenarios[mode.scenario].name:mode.funds?money(mode.funds):'Unlimited capital'}</div>
              <p>{mode.mode==='challenge'?scenarios[mode.scenario].brief:'Use the arrows to compare local rates before choosing a headquarters.'}</p>
            </div>
          </div>:<div className="difficulty">
            <h3>Difficulty</h3>
            {(Object.keys(difficulties) as Difficulty[]).filter(k=>k!=='sandbox').map(k=><button key={k} aria-pressed={k===profile.difficulty} onClick={()=>update({difficulty:k})}>
              <span>{difficulties[k].label}</span><small>{difficulties[k].room}</small><b>{money(difficulties[k].cash)}</b>
            </button>)}
          </div>}
          <div>
            <label>Headquarters
              <select aria-label="Headquarters" value={profile.country} onChange={e=>update({country:e.target.value})}>
                {countries.map(c=><option key={c.id} value={c.id}>{c.city}, {c.name}</option>)}
              </select>
            </label>
            <SiteMap base={base} select={country=>update({country})}/>
            <div className="setup-facts" aria-live="polite">
              <div><b>{base.power}×</b>Power</div><div><b>{base.salary}×</b>Payroll</div><div><b>{base.tax}%</b>Tax</div><div><b>{base.regulation}×</b>Rules</div>
            </div>

          </div>
        </div>}
        {page==='delete'&&removing!==null&&<section className="cf-erase">
          <div><Trash2 size={24}/><span>Slot {removing+1}{games[removing]&&' · Day '+games[removing]!.state.day}</span></div>
          <h3>{games[removing]?.state.founder.name??'Unreadable save'}</h3>
          <p>This permanently erases the save and <strong>all backups in slot {removing+1}</strong>, including the protected upgrade copy and saves from previous companies. You can’t undo this.</p>
          <p>Other slots, Classic saves and exported files stay intact.</p>
        </section>}
        {(page==='load'||page==='replace')&&<div className="company-list" data-replace={page==='replace'}>
          {page==='load'&&games.some(g=>g!=null&&g.writer!=='4.4.0')&&<p className="cf-upgrade-advice"><ShieldCheck size={20}/>Opening a company from an earlier version first creates a protected copy under Backups.</p>}
          {page==='replace'&&<p>All slots are full. Choose one to replace, or go back to keep every company.</p>}
          {!games.length&&<p>{storage||'Checking saves…'}</p>}
          {games.length>0&&slotIds.map(id=>{
            const data=games[id]
            if(!data&&!damaged.includes(id))return <button key={id} className="slot empty" onClick={()=>{target.current=id;goto('mode')}}><Plus/>Empty slot {id+1}<span>New game</span></button>
            const company=data?.state
            return <div className="cf-slot-row" key={id}>
              {data&&company?<button className="slot" aria-pressed={over===id} onClick={()=>page==='replace'?setOver(id):enter(id)}>
                <Logo logo={company.founder.logo} color={company.founder.color} size={34}/>
                <div><strong>{company.founder.name}</strong><small>{'recovered' in data?'Recovered · ':''}Slot {id+1} · {company.founder.ceo} · {company.campaign?.mode??difficulties[company.founder.difficulty].label}</small></div>
                <div><b>{company.campaign?.unlimited?'Unlimited':money(company.cash)}</b><small>{dateLabel(company.day)}</small></div>
                <ChevronRight/>
              </button>:<div className="slot cf-unreadable"><ShieldCheck/><div><strong>Slot {id+1} · Unreadable save</strong><small>Check Backups before deleting.</small></div></div>}
              {page==='load'&&<button className="cf-delete-slot" aria-label={'Delete slot '+(id+1)} onClick={()=>{setRemoving(id);goto('delete')}}>
                <Trash2 size={18}/><span>Delete</span>
              </button>}
            </div>
          })}
        </div>}
        {page==='backups'&&<div className="company-list">
          <p>Open a paused copy in a free slot. Your active company stays where it is. If all four slots are full, you can cancel or choose one to replace.</p>
          {archives===null?<p>Loading backups…</p>:!archives.length?<p>Start or import a company to create your first backup.</p>:
            archives.map(({point,data,slot})=><button className="slot" data-protected={point.startsWith('upgrade')} key={slot+point} onClick={()=>begin({state:data.state,speed:0,audio},'backups')}>
              {point.startsWith('upgrade')?<ShieldCheck size={20}/>:<History size={20}/>}<div><strong>{data.state.founder.name}</strong><small>Slot {slot+1} · {point==='upgrade44'?'Before 4.4 · Protected':point.startsWith('demolition')?'Before demolition':point==='upgrade43'?'Before 4.3 · Protected':point==='start'?'Original':point==='replaced'?'Before replacement':'Weekly'}</small></div>
              <div><b>Day {data.state.day}</b><small>{money(data.state.cash)}</small></div><ChevronRight/>
            </button>)}
        </div>}
        {page==='import'&&<div className="from-v1">
          <p><b>Keep your original game installed.</b> Pause the company and choose <b>Settings → Export backup file</b>. Choose that file here to open a paused copy.</p>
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
          <div className="cf-audio-settings">
          <button onClick={toggleSound}>{audio?<Volume2/>:<VolumeX/>}Sound & music <b>{audio?'On':'Off'}</b></button>
          <SoundControls/>
          <article><h3><CircleHelp/>How to play</h3><p>In a new Career, open <b>Commissions</b> and sign <b>Bluewake Ferries</b> before buying your first rack. Open <b>Data center → Preview rack</b>, check the placement and price, then tap <b>Confirm</b>. Keep the rack connected while the clock runs.</p><p>Use <b>Models</b> to train your first AI, the <b>Office</b> to hire staff and the <b>Lab</b> for experimental rigs. Find the full guide in <b>Frontier Academy</b> on the title screen.</p></article>
          <article><h3><ShieldCheck/>Upgrade backup</h3><p>Before you continue or replace an older company, we keep a copy in Load game → Backups. The protected copy stays in that slot until you delete it. Export a file before uninstalling or clearing data.</p></article>
          <article><h3>Offline by default</h3><p>Your four saves and social accounts live on this device. In-game AI is simulated. An optional service in the Playground only connects when you choose to send a prompt.</p></article>
          </div>
          <Performance value={graphics} onChange={graphicsChanged}/>
        </div>}
      </div>
      <footer>
        {error&&<p role="alert">{error}</p>}
        {receipt&&<p role="status">{receipt}</p>}
        {busy?<p>{page==='delete'?'Deleting save…':'Securing your company…'}</p>:page==='delete'?<>
          <button className="setup-go cf-backups" autoFocus onClick={back}>Cancel</button>
          <button className="setup-go danger" disabled={removing===null} onClick={()=>{if(removing!==null)void erase(removing)}}>Delete permanently</button>
        </>:page==='mode'?<button className="setup-go" onClick={()=>goto('profile')}>Next <ArrowRight/></button>:page==='backups'?<button className="setup-go" onClick={()=>goto('load')}>Back to saves</button>:page==='profile'||page==='start'?<>
          <div className="setup-sign">
            <Logo logo={profile.logo} color={profile.color} size={26}/>
            <span>{profile.name.trim()||'Your company'}</span>
            {page==='start'&&<small><Building2 size={16}/>{mode.mode==='challenge'?'Scenario HQ':mode.mode==='sandbox'?'Private campus':diff.room} · {base.city}</small>}
          </div>
          {page==='profile'?<button className="setup-go" type="submit" form="profile-form" disabled={!canStart}>Next <ArrowRight/></button>:
            <button className="setup-go" disabled={!games.length} onClick={()=>begin({state:startCompany(profile,mode),speed:0,audio},'start')}>Found company <ArrowRight/></button>}
        </>:page==='load'||page==='settings'?<><button className="setup-go cf-backups" onClick={()=>goto('backups')}><History/>Backups</button><button className="setup-go" onClick={()=>goto('import')}><FileInput/>Import save</button></>:
          page==='replace'?<button className="setup-go danger" disabled={over===null} onClick={()=>{if(over!==null&&pending)void install(over,pending)}}>Replace {over!==null?games[over]?.state.founder.name:'selected slot'}</button>:
          <button className="setup-go" onClick={load} disabled={!code.trim()||!games.length}>Import company <ArrowRight/></button>}
      </footer>
    </section>}
  </main>
}
