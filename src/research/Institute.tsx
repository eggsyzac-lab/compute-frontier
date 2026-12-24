import {Previous} from '../lead/Trail'
import { useRef, useLayoutEffect, useState } from 'react'
import { ArrowUpRight, BookOpen, Check, ChevronRight, FlaskConical, GraduationCap, Minus, Plus, X } from 'lucide-react'
import type {GameState,Stats} from '../sim/types'
import { stats } from '../sim/metrics'
import { money } from '../ui/shared'
import {
  campusCost, campusLimit, campusUpkeep, departments, emptyInstitute, enrollment,
  faculty, facultyCost, groupSize, openInstitute, seats, staffInstitute, startTrial,
  trialRequirements, trials
} from '.'
import './institute.css'

type Props={
  s:GameState
  m:Stats
  update:(fn:(draft:GameState)=>string|void)=>void
  close:()=>void
  guide:(topic:string)=>void
  go:(key:string,detail?:string)=>void
  initial?:string
}

// An isometric campus grows as each charter opens. The buildings share a
// projection and orientation but have different heights and façade details.
function Campus({count}:{count:number}){
  return <svg viewBox="0 0 340 164" aria-hidden="true">
    <defs>
      <linearGradient id="ai44glass" x2="1" y2="1"><stop stopColor="#6da9b6"/><stop offset="1" stopColor="#305373"/></linearGradient>
      <pattern id="ai44grid" width="32" height="16" patternUnits="userSpaceOnUse"><path d="M0 8L16 0L32 8L16 16Z" stroke="#5c9399" opacity=".33" fill="none"/></pattern>
      <g id="ai44tree"><path d="M0 0v-9" stroke="#daac79" strokeWidth="2"/><path d="M0-3l-5-3l5-16l5 16z" fill="#487e70"/><path d="M0-3l-5-3l5-16Z" fill="#84c8a0"/></g>
    </defs>
    <path fill="url(#ai44grid)" d="M0 0H340V164H0Z"/>
    <path fill="#203644" stroke="#447282" d="M6 89L158 13L332 100L180 176Z"/>
    <path d="M14 85L175 166M45 70L206 151M104 42L265 123M91 130L243 54M132 150L284 74" stroke="#5c7780" strokeWidth="6"/>
    <path d="M14 85L175 166M45 70L206 151M104 42L265 123M91 130L243 54M132 150L284 74" stroke="#b0c9c0" strokeDasharray="5 5" strokeWidth=".7"/>
    {[[76,58,3,7],[158,65,7,0],[231,61,3,5],[120,86,5,2],[277,93,5,3],[60,100,3,6],[184,114,8,1],[220,140,4,4]].map(([x,y,n,id])=>{
      const h=n*6
      return <g key={id} transform={'translate('+x+' '+y+')'} opacity={count===0&&id===0?.54:1}>
        <path d="M0 0L35 17L8 30L-27 13Z" fill="#365957" stroke="#628e7b"/>
        {id<Math.max(1,count)&&<>
          <path d={'M-24 13v-'+h+'l32 16v'+h+'z'} fill="url(#ai44glass)"/>
          <path d={'M8 29v-'+h+'l24 -12v'+h+'z'} fill="#193b51"/>
          {Array.from({length:n},(_,a)=><g key={a} transform={'translate(0 '+(-a*6)+')'}>
            <path d="M-24 13L8 29L32 17" fill="none" stroke="#9fb9bc" strokeWidth="1.5"/>
            <path d="M-22 11L6 25M11 24L30 14.5" stroke={id===0?'#ffce86':'#9bdfdc'} strokeDasharray="4 2" strokeWidth="1.1" opacity={a%3?.5:.95}/>
          </g>)}
          <g transform={'translate(0 '+(-h)+')'}>
            <path d="M-24 13L0 1L32 17L8 29Z" fill="#e6ede5"/>
            <path d="M-15 11L-1 4L22 15L8 22Z" fill="#769baa" stroke="#b3cbcf"/>
            <path d="M-8 12L1 7L17 15L8 20Z" fill="#304951"/>
            {id===0&&<path d="M2 12V-12l10 5L2 -2" stroke="#f5d091" fill="#e4854a"/>}
          </g>
        </>}
      </g>
    })}
    {[[66,117],[106,132],[116,137],[53,110],[181,155],[260,141],[313,112],[299,119],[25,98],[150,115]].map(([x,y])=><use key={x} href="#ai44tree" x={x} y={y}/>)}
  </svg>
}

export default function Institute({s,m,update,guide,close,go,initial}:Props){
  const [testing,switchTab]=useState(initial==='trials')
  const panel=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{if(panel.current)panel.current.scrollTop=0},[testing])
  const i=s.institute??emptyInstitute()
  const total=enrollment(i)
  const full=total===i.campuses*seats
  const t=trials[i.stage]
  const needs=trialRequirements(s,m)
  const ready=needs.every(r=>r.pass)
  const route=(k:string)=>k==='staffing'?switchTab(false):go(k)
  return <section className="ai44" aria-label="AI university">
    <header><Previous/>
      <GraduationCap size={23}/>
      <h2>AI university</h2>
      <b>{money(s.cash)}</b>
      <button aria-label="Research guide" onClick={()=>guide(testing?'55':'50')}><BookOpen size={18}/></button>
      <button aria-label="Close university" onClick={close}><X size={20}/></button>
    </header>
    <div className="ai44-body">
      <aside>
        <div className="ai44-visual"><Campus count={i.campuses}/><strong>{i.campuses} / {campusLimit} campuses</strong></div>
        <dl>
          <dt>Faculty seats</dt><dd>{total} / {i.campuses*seats}</dd>
          <dt>Payroll / mo</dt><dd>{money(facultyCost(i))}</dd>
          <dt>Upkeep / mo</dt><dd>{money(i.campuses*campusUpkeep)}</dd>
        </dl>
        {i.campuses<campusLimit&&<>
          <button className="ai44-act" disabled={s.cash<campusCost} onClick={()=>update(openInstitute)}>
            <Plus size={16}/>{i.campuses?'Add campus':'Open university'} · {money(campusCost)}
          </button>
          <p>100 more seats · {money(campusUpkeep)}/mo upkeep</p>
        </>}
      </aside>
      <article ref={panel}>
        <nav>
          <button aria-pressed={!testing} onClick={()=>switchTab(false)}>Faculty</button>
          <button aria-pressed={testing} onClick={()=>switchTab(true)}><FlaskConical size={16}/>Trials · {i.stage}/3</button>
          <button onClick={()=>go('models')}>Models <ArrowUpRight size={15}/></button>
        </nav>
        {!testing?<div key="faculty">
          <p>{!i.campuses?'Open a university to hire beyond the 24-person specialist limit. ':full?'All seats are taken. ':''}Hire or release 10 at a time. Each change costs one month of team pay.</p>
          {departments.map(r=>{
            const team=faculty[r]
            return <section key={r}>
              <div className="ai44-line"><h3>{team.label}</h3><strong>{m.skill[r]} skill</strong></div>
              <p>{team.summary}</p>
              <div className="ai44-line">
                <span>+{team.skill*groupSize} skill · {money(team.salary*groupSize)}/mo</span>
                <div className="ai44-step">
                  <button aria-label={'Release 10 '+team.label} disabled={!i.staff[r]||s.cash<team.salary*groupSize} onClick={()=>update(d=>staffInstitute(d,r,-groupSize))}><Minus size={16}/></button>
                  <b>{i.staff[r]}</b>
                  <button aria-label={'Hire 10 '+team.label} disabled={full||s.cash<team.salary*groupSize} onClick={()=>update(d=>staffInstitute(d,r,groupSize))}><Plus size={16}/></button>
                </div>
              </div>
            </section>
          })}
          <button className="ai44-act" onClick={()=>switchTab(true)}>View experimental trials <ChevronRight size={16}/></button>
        </div>:<div key="trials">
          <div className="ai44-steps">{trials.map((v,j)=><span key={v.size} data-pass={i.stage>=j}>{j<i.stage&&<Check size={15}/>}{v.size}</span>)}</div>
          {t?<section>
            <div className="ai44-line"><h3>{t.name}</h3><strong>{t.size}</strong></div>
            <p>{t.brief}</p>
            {needs.map(n=><button className="ai44-check" key={n.why} disabled={n.pass} onClick={()=>route(n.key)}>{n.why}{n.pass?<Check size={16}/>:<ChevronRight size={16}/>}</button>)}
            <p>Trials use 10% of training throughput. Keep all requirements met for {t.days} days of evaluation.</p>
            {i.remaining?<><progress value={t.days-i.remaining} max={t.days}/><p>{ready?'Evaluating':'Paused · restore requirements'} · {i.remaining} days left</p></>:
              <button className="ai44-act" disabled={!ready||s.cash<t.cost} onClick={()=>update(d=>startTrial(d,stats(d)))}>
                {s.cash<t.cost?'Save for trial':'Start trial'} · {money(t.cost)} · {t.days} days
              </button>}
          </section>:<section>
            <h3>Quadrillion scale unlocked</h3>
            <p>You can now train 1Q models. Select 1Q in Family &amp; architecture. Check serving VRAM before taking it live.</p>
            <button className="ai44-act" onClick={()=>go('models')}>Design a model <ChevronRight size={16}/></button>
          </section>}
        </div>}
      </article>
    </div>
  </section>
}
