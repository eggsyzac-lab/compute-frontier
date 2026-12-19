import Mark from '../brand/Mark'
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import {
  ArrowUp, Bot, Check, ChevronDown, Cloud, Columns2, FileText, FlaskConical,
  ImageIcon, MessageSquare, Music2, Paperclip, RotateCcw, ShieldCheck, Square,
  ThumbsDown, ThumbsUp, Upload, Video, X, type LucideIcon,
} from 'lucide-react'
import { act, reason, type GameState, type Model } from '../sim'
import { ArtCovered, Artwork } from '../media/Artwork'
import { Soundtrack } from '../media/Soundtrack'
import { localAnswer } from '../brand/chat'
import { samples, type Attachment, type Format, type Output } from './offline'
import { chatURL, requestText, type Connection } from './online'
import './playground.css'

interface Props {
  state: GameState
  change: (fn:(s:GameState)=>void)=>void
  close: ()=>void
}
interface Answer extends Output { modelId:number; name:string }
interface Turn { id:number; prompt:string; attachment?:string; answers:Answer[] }

const formats:Record<Format, {icon:LucideIcon; examples:string[]}> = {
  Chat:{icon:MessageSquare,examples:['Write a launch post','What is 45% of 280?','Sort numbers in Python']},
  Image:{icon:ImageIcon,examples:['A neon city after dark','Mountain balloons','A fox in the forest']},
  Video:{icon:Video,examples:['A voyage through space','A robot at work','Waves on the beach']},
  Audio:{icon:Music2,examples:['A dreamy piano loop','Arcade synth music','A quiet forest at dawn']},
}
const modeFor=(model?:Model):Format=>model?.specialty==='Image'||model?.specialty==='Audio'||model?.specialty==='Video'?model.specialty:'Chat'

function Picker({models,id,choose,label}:{models:Model[];id:number;choose:(id:number)=>void;label:string}) {
  return <label className="pg-model">
    <select aria-label={label} value={id} onChange={e=>choose(Number(e.currentTarget.value))}>
      {models.map(m=><option key={m.id} value={m.id}>{m.name} · {m.size}</option>)}
    </select><ChevronDown size={14}/>
  </label>
}

function Dialog({title,children,close}:{title:string;children:ReactNode;close:()=>void}){
  return <div className="pg-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <section role="dialog" aria-modal="true" aria-label={title} className="pg-dialog">
      <div className="pg-heading"><h3>{title}</h3>
        <button className="pg-icon" onClick={close} aria-label="Close dialog"><X size={18}/></button>
      </div>
      {children}
    </section>
  </div>
}

function Documents({pick,close}:{pick:(d:Attachment)=>void;close:()=>void}){
  const [error,fail]=useState('')
  async function read(e:ChangeEvent<HTMLInputElement>){
    const file=e.currentTarget.files?.[0]
    if(!file)return
    e.currentTarget.value=''
    if(!/\.(txt|md|csv)$/i.test(file.name)||file.size>65536)return fail('Choose a TXT, MD or CSV file up to 64 KB.')
    try {
      const text=await file.text()
      if(!text.trim()||text.includes('\0'))return fail('Please choose a non-empty UTF-8 text file.')
      pick({name:file.name,text})
    }catch{fail('Couldn’t read this file. Choose another or try a sample.')}
  }
  return <Dialog title="Test a document" close={close}>
    <p>Choose a sample or a text file. Documents stay on this device and clear when you leave the playground.</p>
    {samples.map(sample=><button className="pg-doc" key={sample.name} onClick={()=>pick(sample)}>
      <FileText size={17}/><span>{sample.name}<small>{sample.text.slice(0,76)}…</small></span>
    </button>)}
    <label className="pg-upload"><Upload size={16}/>Choose TXT, MD or CSV · 64 KB
      <input type="file" accept=".txt,.csv,.md,text/plain,text/csv,text/markdown" onChange={read}/>
    </label>
    {error&&<p role="alert">{error}</p>}
  </Dialog>
}

function Provider({connect,close}:{connect:(c:Connection)=>void;close:()=>void}){
  const [url,setURL]=useState('')
  const [model,setModel]=useState('')
  const [key,setKey]=useState('')
  const [consent,setConsent]=useState(false)
  const endpoint=chatURL(url)
  const ok=endpoint&&model.trim()&&consent
  return <Dialog title="Optional online AI" close={close}>
    <p>Use your own OpenAI-compatible text provider. Your simulated lab models and media tools remain offline. Providers may charge for usage.</p>
    <label>HTTPS endpoint
      <input type="url" autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="https://provider.example/v1" value={url} onChange={e=>{setConsent(false);setURL(e.currentTarget.value)}}/>
    </label>
    {url&&!endpoint&&<p role="alert">Enter a valid HTTPS URL without login details or query parameters.</p>}
    <label>Provider model ID<input type="text" autoComplete="off" autoCapitalize="none" spellCheck={false} value={model} maxLength={100} onChange={e=>setModel(e.currentTarget.value)}/></label>
    <label>API key if required<input type="password" autoComplete="off" value={key} maxLength={1024} onChange={e=>setKey(e.currentTarget.value)}/></label>
    <p>Only the current prompt, model ID and optional key go to the endpoint when you tap Send. The key stays in memory until you disconnect or close this screen. Use a trusted endpoint that supports browser requests.</p>
    <label className="pg-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.currentTarget.checked)}/>
      I agree to send prompts to {endpoint?.hostname||'this provider'} for this session.
    </label>
    <button className="pg-primary" disabled={!ok} onClick={()=>{if(ok)connect({url:endpoint.href,key,model:model.trim()})}}>Enable online chat</button>
  </Dialog>
}

const Reply = memo(function Reply({answer,prompt,state,rate}:{answer:Answer;prompt:string;state:GameState;rate:(id:number,helpful:boolean)=>void}){
  const disabled=answer.modelId?reason(state,{type:'rate',id:answer.modelId,helpful:true}):null
  const model=state.models.find(m=>m.id===answer.modelId)
  return <article className="pg-reply">
    <header className="pg-heading"><Bot size={17}/><strong>{answer.name}</strong>
      {model?<small>{model.specialty??'Language'} · {model.scores.elo} Elo</small>:<small>Online</small>}
    </header>
    {answer.format==='Chat'?<>
      <p>{answer.text}</p>
      {answer.code&&<pre>{answer.code}</pre>}
    </>:answer.format==='Audio'?<Soundtrack seed={answer.seed} prompt={prompt}/>:
      <div className="pg-art">
        <Artwork seed={answer.seed} animated={answer.format==='Video'} prompt={prompt} controls/>
      </div>}
    {model&&<footer>
      {disabled?<span>{model.ratingDay===state.day?'Feedback recorded · '+(model.feedback?.helpful??0)+' helpful / '+(model.feedback?.flagged??0)+' flagged':disabled}</span>:<>
        <button onClick={()=>rate(model.id,true)}><ThumbsUp size={14}/>Helpful</button>
        <button onClick={()=>rate(model.id,false)}><ThumbsDown size={14}/>Flag issue</button>
      </>}
    </footer>}
  </article>
})

export function Playground({state,change,close}:Props){
  const [left,chooseLeft]=useState(state.models[state.models.length-1]?.id??0)
  const [right,chooseRight]=useState(state.models[state.models.length-2]?.id??0)
  const [compare,setCompare]=useState(false)
  const [mode,setMode]=useState<Format>(()=>modeFor(state.models[state.models.length-1]))
  const [doc,setDoc]=useState<Attachment>()
  const [dialog,setDialog]=useState<'documents'|'online'|null>(null)
  const [connection,connect]=useState<Connection>()
  const [draft,edit]=useState('')
  const [turns,setTurns]=useState<Turn[]>([])
  const [pending,wait]=useState(false)
  const [error,fail]=useState('')
  const lastTurn=useRef<HTMLDivElement>(null)
  const sequence=useRef(0)
  const controller=useRef<AbortController|null>(null)
  const models=useMemo(()=>state.models.slice().reverse(),[state.models])
  const model=models.find(m=>m.id===left)
  const next=models.find(m=>m.id===right)
  const endpoint=connection&&chatURL(connection.url)
  const format=formats[mode]
  const selection=model?(compare&&next?[model,next]:[model]):[]
  const samplesList=doc?['Summarize this file','What are the key points?']:format.examples
  const latestId=turns[turns.length-1]?.id

  useEffect(()=>{
    const turn=lastTurn.current
    if(!turn)return
    const room=turn.parentElement?.clientHeight??0
    // On shorter landscape screens, start at the answer so playback
    // controls are visible as soon as the scene appears.
    const answer=turn.querySelector('.pg-answers')
    if(answer&&turn.clientHeight>room)answer.scrollIntoView({block:'start'})
    else turn.scrollIntoView({block:'start'})
  },[latestId])
  useEffect(()=>()=>controller.current?.abort(),[])
  function reset(){
    setTurns([]);fail('');setDoc(undefined);edit('')
  }
  function setProvider(value?:Connection){
    reset();connect(value);setMode('Chat');setCompare(false);setDialog(null)
  }
  function setFormat(value:Format){
    setMode(value);setDoc(undefined);fail('')
  }
  function add(turn:Turn){
    setTurns(prev=>[...prev.slice(-9),turn])
    edit('');fail('')
  }
  const rate=useCallback((id:number,helpful:boolean)=>{
    change(s=>{Object.assign(s,act(s,{type:'rate',id,helpful}))})
  },[change])
  async function send(text:string){
    const prompt=text.trim()
    if(!prompt||pending||controller.current)return
    const id=++sequence.current
    if(connection){
      const request=new AbortController()
      controller.current=request
      wait(true);fail('')
      const timeout=window.setTimeout(()=>request.abort(),25000)
      try {
        const response=await requestText(connection,prompt,request.signal)
        add({id,prompt,answers:[{name:connection.model,modelId:0,format:'Chat',text:response,seed:0}]})
      }catch(e){fail(e instanceof Error?e.message:'Unable to request a completion.')}
      finally{clearTimeout(timeout);controller.current=null;wait(false)}
      return
    }
    if(!model)return
    const answers=selection.map(m=>{
      const previous=turns.filter(t=>!t.attachment && t.answers.some(a=>a.modelId===m.id && a.format==='Chat'))
      return {...localAnswer(state,m,prompt,mode,doc,previous.map(t=>t.prompt)),name:m.name,modelId:m.id}
    })
    add({id,prompt,attachment:doc?.name,answers})
  }

  return <div className="pg-app">
    <header className="pg-top">
      {state.brand?<Mark s={state} size={23}/>:<FlaskConical size={20}/>}
      <h2>Playground</h2>
      <span className="pg-company">{state.founder.name}</span>
      <button className={'pg-connect'+(connection?' online':'')} disabled={pending} onClick={()=>connection?setProvider():setDialog('online')}>
        {connection?<><Cloud size={15}/>Disconnect</>:<><ShieldCheck size={15}/>Offline <span>· Online options</span></>}
      </button>
      <button className="pg-icon" disabled={pending} onClick={reset} aria-label="Clear chat"><RotateCcw size={17}/></button>
      <button className="pg-icon" onClick={close} aria-label="Exit playground"><X size={20}/></button>
    </header>
    {dialog==='documents'&&<Documents pick={d=>{setDoc(d);setMode('Chat');setDialog(null)}} close={()=>setDialog(null)}/>}
    {dialog==='online'&&<Provider connect={setProvider} close={()=>setDialog(null)}/>}
    {model||connection?<div className="pg-body">
      <div className="pg-selectors">
        {connection?<div className="pg-address"><Cloud size={16}/>{connection.model} · Sends to {endpoint?.host}</div>:<>
          <Picker models={models} id={left} label="Test model" choose={n=>{
            if(n===right)chooseRight(left)
            chooseLeft(n);setFormat(modeFor(models.find(m=>m.id===n)))
          }}/>
          {compare&&<Picker models={models.filter(m=>m.id!==left)} id={right} label="Comparison model" choose={chooseRight}/>}
          <button className="pg-compare" aria-pressed={compare} disabled={!next} title={!next?'Train another model to compare responses':'Compare model outputs'} onClick={()=>setCompare(!compare)}>
            <Columns2 size={16}/>Compare
          </button>
          {!compare&&<small>{model?.specialty??'Language'} · {model?.scores.elo} Elo</small>}
        </>}
      </div>
      <div className="pg-scroll" aria-live="polite" inert={!!dialog}>
        <ArtCovered.Provider value={!!dialog}>
        {!turns.length?<div className="pg-empty">
          <div className="pg-emblem"><format.icon size={28}/></div>
          <h3>{connection?'Try your provider':compare?'One prompt, two models':mode==='Chat'?(state.brand?state.brand.assistant+' · ':'Test ')+model?.name:'Create '+(mode==='Audio'?'music':mode==='Image'?'an image':'a clip')}</h3>
          <p>{connection?'Each message is a separate request. History and lab data stay private.':
            doc?'I’ll search this document for your answer.':
            mode==='Chat'?(state.brand?state.brand.greeting+' · ':'')+'Offline simulation. Rate answers to help future versions of this family.':
            'Simulated output generated on this device. Choose a scene or describe your own.'}</p>
          {!connection&&<div className="pg-samples">
            {samplesList.map(t=><button key={t} onClick={()=>send(t)}>{t}</button>)}
          </div>}
        </div>:turns.map(turn=><div key={turn.id} className="pg-turn" ref={turn.id===latestId?lastTurn:undefined}>
          <div className="pg-request">{turn.attachment&&<small>{turn.attachment}</small>}{turn.prompt}</div>
          <div className="pg-answers">
            {turn.answers.map(a=><Reply key={a.modelId} answer={a} prompt={turn.prompt} state={state} rate={rate}/>)}
          </div>
        </div>)}
        </ArtCovered.Provider>
      </div>
      <div className="pg-sendbox">
        {error&&<p role="alert">{error}</p>}
        {pending&&<p>Waiting for {endpoint?.host}…</p>}
        {doc&&<button className="pg-file" onClick={()=>setDoc(undefined)}><FileText size={14}/>{doc.name}<X size={14}/></button>}
        <form onSubmit={e=>{e.preventDefault();void send(draft)}}>
          {!connection&&<>
            <label className="pg-format"><format.icon size={16}/>{mode}<ChevronDown size={13}/>
              <select aria-label="Output format" value={mode} onChange={e=>setFormat(e.currentTarget.value as Format)}>
                {Object.keys(formats).map(f=><option key={f}>{f}</option>)}
              </select>
            </label>
            <button type="button" aria-label="Attach document" className="pg-icon" onClick={()=>setDialog('documents')}><Paperclip size={19}/></button>
          </>}
          <input type="text" value={draft} enterKeyHint="send" autoComplete="off" aria-label="Prompt" maxLength={1800} disabled={pending} onChange={e=>edit(e.currentTarget.value)}
            placeholder={connection?'Send a prompt to your provider…':doc?'Ask about the file…':mode==='Chat'?'Type a test prompt…':'Describe your '+mode.toLowerCase()+'…'}/>
          {pending?<button type="button" aria-label="Stop request" className="pg-icon" onClick={()=>controller.current?.abort()}><Square size={17}/></button>:
            <button type="submit" className="pg-icon pg-submit" aria-label="Send" disabled={!draft.trim()}><ArrowUp size={20}/></button>}
        </form>
      </div>
    </div>:<div className="pg-empty">
      <div className="pg-emblem"><Bot size={28}/></div>
      <h3>Train your first model</h3>
      <p>Once training finishes, test the model here before you launch it. You can compare versions side by side.</p>
      <button className="pg-primary" onClick={close}><Check size={16}/>Back to the lab</button>
    </div>}
  </div>
}
