import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Building2, Check, ChevronRight, CircleHelp, FileInput, FolderOpen, MapPin, Play, Plus, Settings2, Volume2, VolumeX } from 'lucide-react'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { difficulties, type Difficulty, type Founder } from '../expansion'
import { countries, countryById } from '../business'
import { foundCompany } from '../sim/world'
import { symbols } from '../logo'
import { sound } from '../audio'
import { parseSave, readSlots, slotIds, type Save, type Slot } from '../saves'
import { Avatar, Logo } from './Identity'
import { Title } from './Title'
import { money, dateLabel } from './shared'
import './welcome.css'

type Page = 'home' | 'profile' | 'start' | 'load' | 'settings' | 'import' | 'replace'
type Saves = Awaited<ReturnType<typeof readSlots>>
const colors=['#49edc2','#5ddaff','#8f99ff','#c393ff','#ff80a7','#ffad62','#fff180','#bcf36c']
const setup:Founder={avatar:0,name:'',ceo:'',logo:0,color:colors[0],country:'us',difficulty:'normal',mission:'Make AI accessible'}
const pages:Record<Page,string>={
  home:'',profile:'Create your company',start:'Choose your starting point',load:'Load game',
  settings:'Settings',import:'Import a save',replace:'Choose a slot to replace'
}
const previous:Record<Page,Page>={home:'home',profile:'home',start:'profile',load:'home',settings:'home',import:'load',replace:'home'}
type Props={start:(slot:Slot,save:Save)=>void; initial:Page; initialAudio:boolean}
export function Welcome({start,initial,initialAudio}:Props) {
  const [games,setGames]=useState<Saves>([])
  const [page,setPage]=useState<Page>(initial)
  const [profile,setProfile]=useState(setup)
  const [audio,setAudio]=useState(initialAudio)
  const [pending,setPending]=useState<Save|null>(null)
  const [over,setOver]=useState<Slot|null>(null)
  const [code,setCode]=useState('')
  const [error,setError]=useState('')
  const scroll=useRef<HTMLDivElement>(null)
  const imported=useRef(false)
  useEffect(()=>{void readSlots().then(setGames)},[])
  useEffect(()=>{sound.enable(audio)},[audio])
  function toggleSound(){
    setAudio(!audio)
    try {localStorage.setItem('cf.sound',String(!audio))}catch{}
  }
  function goto(next:Page){setPage(next);setError('');setOver(null)}
  function back(){
    if(page==='home'){
      if(Capacitor.isNativePlatform()) void NativeApp.minimizeApp()
    }else if(page==='replace')goto(imported.current?'import':'start')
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
  const current=slotIds.filter(i=>games[i]).sort((a,b)=>games[b]!.savedAt-games[a]!.savedAt)[0]
  const update=(change:Partial<Founder>)=>setProfile(p=>({...p,...change}))
  const base=countryById(profile.country)
  const diff=difficulties[profile.difficulty]
  const canStart=profile.name.trim()&&profile.ceo.trim()&&profile.mission.trim()
  const enter=(slot:Slot)=>{
    const data=games[slot]
    if(data) start(slot,{state:data.state,speed:data.speed,audio})
  }
  const begin=(save:Save,fromImport:boolean)=>{
    if(!games.length)return
    const empty=slotIds.find(id=>!games[id])
    if(empty!==undefined)start(empty,save)
    else {imported.current=fromImport;setPending(save);goto('replace')}
  }
  const ready=useMemo(()=>code?parseSave(code):null,[code])
  const load=()=>{
    const save=ready
    if(!save){setError('That save is incomplete. Copy the full code from Settings in v1 or v2.');return}
    begin({...save,audio},true)
  }
  return <main className={'welcome '+(page==='home'?'':'welcome-inside')} style={{'--accent':profile.color} as CSSProperties}
    onClickCapture={e=>{if((e.target as Element).closest('button'))sound.click()}}>
    <div className="sunset" aria-hidden="true"/>
    {page==='home'?<>
      <div className="stars" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{
        left:(33+(i*13.9)%64)+'%',top:(12+(i*53)%83)+'%',animationDelay:-(i%9)+'s',animationDuration:(6+i%10)+'s'
      }}/>)}</div>
      <button className="menu-audio" aria-label={audio?'Mute':'Enable sound'} onClick={toggleSound}>{audio?<Volume2/>:<VolumeX/>}</button>
      <div className="title-screen">
        <Title/>
        <nav aria-label="Main menu" className="title-actions">
          {current!==undefined&&<button onClick={()=>enter(current)} className="primary" aria-label="Continue">
            <Play fill="currentColor"/><span>Continue<small>{games[current]!.state.founder.name}</small></span><ChevronRight/></button>}
          <button className={current===undefined?'primary':''} onClick={()=>goto('profile')}><Plus/>New game<ChevronRight/></button>
          <button onClick={()=>goto('load')}><FolderOpen/>Load game<ChevronRight/></button>
          <button onClick={()=>goto('settings')}><Settings2/>Settings<ChevronRight/></button>
        </nav>
      </div>
      <span className="menu-build">v2.0.0</span>
    </>:<section className="setup-window">
      <header>
        <button aria-label="Back" onClick={back}><ArrowLeft/></button>
        <h2>{pages[page]}</h2>
        {(page==='profile'||page==='start')&&<span>{page==='profile'?'01':'02'} / 02</span>}
      </header>
      <div className="setup-scroll" ref={scroll} key={page}>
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
          <div className="difficulty">
            <h3>Difficulty</h3>
            {(Object.keys(difficulties) as Difficulty[]).map(k=><button key={k} aria-pressed={k===profile.difficulty} onClick={()=>update({difficulty:k})}>
              <span>{difficulties[k].label}</span><b>{k==='sandbox'?'Unlimited':money(difficulties[k].cash)}</b>
            </button>)}
          </div>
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
              <div><Building2/>{diff.room}</div>
              <p>Start on day one with no employees, equipment or customers. Buy your first rig and train a model to make your first sale.</p>
            </div>
          </div>
        </div>}
        {(page==='load'||page==='replace')&&<div className="company-list">
          {page==='replace'&&<p>All four slots are in use. Choose which company to replace. You can go back without losing progress.</p>}
          {slotIds.map(id=>{
            const data=games[id]
            if(!data)return <button key={id} className="slot empty" onClick={()=>goto('profile')}><Plus/>Empty slot {id+1}<span>New game</span></button>
            const {founder,day,cash}=data.state
            return <button className="slot" key={id} aria-pressed={over===id} onClick={()=>page==='replace'?setOver(id):enter(id)}>
              <Logo logo={founder.logo} color={founder.color} size={34}/>
              <div><strong>{founder.name}</strong><small>{founder.ceo} · {difficulties[founder.difficulty].label}</small></div>
              <div><b>{founder.difficulty==='sandbox'?'Unlimited':money(cash)}</b><small>{dateLabel(day)}</small></div>
              <ChevronRight/>
            </button>
          })}
        </div>}
        {page==='import'&&<div className="from-v1">
          <p>In your other game, open Settings and tap <b>Copy save</b>. Paste the entire code here. Your company will take the next empty slot.</p>
          <textarea value={code} placeholder="Paste a v1 or v2 save code" aria-label="Save code" rows={5} spellCheck={false} onChange={e=>{setCode(e.target.value);setError('')}}/>
          {error&&<p role="alert">{error}</p>}
          {ready&&<p>Ready to import <b>{ready.state.founder.name}</b> · Day {ready.state.day}</p>}
        </div>}
        {page==='settings'&&<div className="home-settings">
          <button onClick={toggleSound}>{audio?<Volume2/>:<VolumeX/>}Sound effects & ambience <b>{audio?'On':'Off'}</b></button>
          <article><h3><CircleHelp/>How to play</h3><p>Found a company and use Build to install your first consumer rig. Name and train a model in Models, test it in the Playground, then announce your release on Social.</p><p>Tap a person or object to inspect it. Tap empty floor to walk, drag to pan and pinch to zoom. Open the company menu to manage your founder, visit the world map, meet employees and raise funding.</p></article>
          <article><h3>Offline by default</h3><p>Your four saves and social accounts live on this device. In-game AI is simulated. An optional service in the Playground only connects when you choose to send a prompt.</p></article>
        </div>}
      </div>
      <footer>
        {page==='profile'||page==='start'?<>
          <div className="setup-sign"><Logo logo={profile.logo} color={profile.color} size={26}/><span>{profile.name.trim()||'Your company'}</span></div>
          {page==='profile'?<button className="setup-go" type="submit" form="profile-form" disabled={!canStart}>Next <ArrowRight/></button>:
            <button className="setup-go" disabled={!games.length} onClick={()=>begin({state:foundCompany(profile),speed:1,audio},false)}>Found company <ArrowRight/></button>}
        </>:page==='load'||page==='settings'?<button className="setup-go" onClick={()=>goto('import')}><FileInput/>Import save</button>:
          page==='replace'?<button className="setup-go danger" disabled={over===null} onClick={()=>{if(over!==null&&pending)start(over,pending)}}>Replace {over!==null?games[over]?.state.founder.name:'selected slot'}</button>:
          <button className="setup-go" onClick={load} disabled={!code.trim()||!games.length}>Import company <ArrowRight/></button>}
      </footer>
    </section>}
  </main>
}
