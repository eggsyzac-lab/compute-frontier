import { useLayoutEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowRight, BrainCircuit, Clock3, SlidersHorizontal } from 'lucide-react'
import { stats } from '../sim/metrics'
import { reason } from '../sim/commands'
import { specialties, workloads } from '../sim/data'
import type { Action, GameState, Specialization, Stats } from '../sim/types'
import { money } from '../ui/shared'
import { briefWarning, budgets, forecast, hillcrest, starterOption, parseBudget, planRun, project, purposes, quickDraft, suggestName, type Budget } from './trainingPlan'
import './quick.css'

const usd = (n: number) => '$' + n.toLocaleString('en-US')
const duration = (days: number) => days.toLocaleString('en-US') + (days === 1 ? ' day' : ' days')
const coverage = (value: number) => Math.floor(value * 100) / 100

type Projection = { s: GameState, m: Stats } & (
  { actions: readonly Action[], after?: never } | { after: GameState, actions?: never }
)

export function Forecast({ s, m, actions, after }: Projection) {
  const f = useMemo(() => {
    const draft = after ?? (actions && project(s, actions))
    return draft ? forecast(s, m, draft) : null
  }, [after, actions, s, m])
  if (!f) return <p className="q45-alert">The quote changed. Review the plan again.</p>
  return <section className="q45-forecast" aria-label="Financial forecast">
    <div className="q45-figures">
      <div><span>Cash after</span><strong>{money(f.cash)}</strong></div>
      <div><span>Monthly net</span><strong data-loss={f.net < 0}>{money(f.net)}</strong></div>
      <div><span>In 30 days</span><strong data-loss={f.cash30 < 0}>{money(f.cash30)}</strong></div>
    </div>
    <p>Monthly net {f.delta === 0 ? 'stays the same' : (f.delta < 0 ? 'falls' : 'rises') + ' by ' + money(Math.abs(f.delta)) + ' from ' + money(f.before)}{f.days ? ' during training' : ''}. Assumes steady demand{f.days && f.days < 30 ? ' and a return to idle' : ''}.</p>
    {f.shortage && <p className="q45-alert"><AlertTriangle size={15}/>{s.guidance?.relaxed ? 'Forecast excludes Relaxed support. Your company may need a top-up this month.' : 'You could run out of cash within a month.'}</p>}
    {m.demand > 0 && f.uptime < m.uptime && <p className="q45-alert"><AlertTriangle size={15}/>Estimated service coverage drops from {coverage(m.uptime)}% to {coverage(f.uptime)}%.</p>}
  </section>
}

type Props = { s: GameState, m: Stats, apply: (actions: Action[]) => void, go: (dest: string) => void }
export default function Quick({ s, m, apply, go }: Props) {
  const [original] = useState(() => quickDraft.get(s))
  useLayoutEffect(() => { quickDraft.delete(s) }, [s])
  const [name, setName] = useState(() => original?.name.trim() || suggestName(s))
  const [purpose, setPurpose] = useState<Specialization>(hillcrest(s)?.specialty ?? original?.specialty ?? 'Language')
  const [budget, setBudget] = useState<Budget>('Balanced')
  const [dollars, setDollars] = useState('')
  const [includeRig, setRig] = useState(false)
  const starter = useMemo(() => starterOption(s, m), [s, m])
  const rig = includeRig ? starter : null
  const lab = rig?.after ?? s
  const capacity = useMemo(() => rig ? stats(lab) : m, [rig, lab, m])
  const plan = useMemo(() => planRun(lab, capacity, purpose, budget, parseBudget(dollars)), [lab, capacity, purpose, budget, dollars])
  const draft = useMemo(() => plan.error ? null : project(lab, [{ type: 'train', config: plan.config }]), [lab, plan])
  const config = { ...plan.config, name: name.trim(), family: name.trim().slice(0, 24) }
  const action: Action = { type: 'train', config }
  const error = plan.error ?? reason(lab, action)
  const brief = draft && briefWarning(s, plan)
  const total = plan.fee + (rig?.fee ?? 0)
  const edit = () => {
    if (draft) quickDraft.set(s, config)
    else if (original) quickDraft.set(s, original)
    go('models')
  }
  if (s.training) return <div className="q45">
    <b>{s.training.name} is training · {Math.floor(s.training.progress)}%</b>
    <p>{Number.isFinite(m.daysLeft) ? 'About ' + duration(m.daysLeft) + ' left. You can train one model at a time.' : 'Training is paused. Check your GPUs and training share.'}</p>
    <div className="q45-actions"><button onClick={() => go('models')}>View training <ArrowRight size={16}/></button></div>
  </div>

  return <div className="q45">
    <div className="q45-inputs">
      <label>Model name
        <input type="text" value={name} maxLength={32} autoComplete="off" onFocus={e => e.currentTarget.select()}
          placeholder="Name your model" onChange={e => setName(e.currentTarget.value)}/>
      </label>
      <label>Purpose
        <select value={purpose} onChange={e => setPurpose(e.currentTarget.value as Specialization)}>
          {specialties.map(key => <option key={key} value={key}>{purposes[key]}</option>)}
        </select>
      </label>
      <label>Training budget
        <select value={budget} onChange={e => setBudget(e.currentTarget.value as Budget)}>
          {budgets.map(key => <option key={key}>{key}</option>)}
        </select>
      </label>
      {budget === 'Custom' && <label>Maximum fee ($)
        <input inputMode="numeric" value={dollars} placeholder="Whole dollars" maxLength={15}
          onChange={e => setDollars(e.currentTarget.value)}/>
      </label>}
    </div>
    {starter && <div className="q45-actions q45-offer">
      <button aria-pressed={!!rig} onClick={() => setRig(!rig)}>
        {rig ? 'Remove starter rig' : 'Add starter rig'} · {rig ? '−' : '+'}{usd(starter.fee)}
      </button>
      {brief && !rig ? <p className="q45-alert">{brief}</p> :
        <p>{rig ? 'Included here only. Full editor excludes this rig.' : 'Optional lab upgrade for faster training.'}</p>}
    </div>}
    {draft && <div className="q45-plan">
      <div className="q45-heading">
        <BrainCircuit size={21}/><strong>{config.size} · {purpose}</strong>
        <span><Clock3 size={15}/>About {duration(plan.days)}</span>
      </div>
      <p>{!s.models.length && 'Starter discount · '}{usd(plan.fee)} data fee · Running costs extra</p>
      <Forecast s={s} m={m} after={draft}/>
      {plan.memory > capacity.memory && <p className="q45-alert">Replies may be slow. Serving needs {plan.memory.toLocaleString('en-US')} GB and you have {(Math.floor(capacity.memory*10)/10).toLocaleString('en-US')} GB.</p>}
      {brief && (!starter || rig) && <p className="q45-alert">{brief}</p>}
      {!brief && plan.days > 90 && <p className="q45-alert">This run could take more than three months. Add capacity or try a smaller budget.</p>}
    </div>}
    {error && <p className="q45-alert" role="status">{error}</p>}
    <div className="q45-actions q45-go">
      {!draft && m.compute <= 0 && <button className="q45-start" onClick={() => go(m.reservedCompute > 0 ? 'infra' : 'engineer')}>
        {m.reservedCompute > 0 ? 'Review dispatch' : 'Check equipment'}<ArrowRight size={16}/>
      </button>}
      {draft && <button disabled={!!error} className="q45-start" onClick={() => apply(rig ? [rig.action, action] : [action])}>
        Start training · {usd(total)} <ArrowRight size={16}/>
      </button>}
      <button onClick={edit}><SlidersHorizontal size={15}/>Full editor</button>
    </div>
    {draft && <details>
      <summary>How ARIA chose this model</summary>
      <p>{!s.models.length && 'Your first 7B run gets a discount. '}The data fee is paid once. Finishing a run adds the model to your library. You choose whether to launch it.</p>
      <p>{budget === 'Lean' ? 'Lean picks our lowest-cost 7B design.' : budget === 'Balanced' ? 'Balanced looks for a model that fits your memory and can finish in 90 days.' : budget === 'Ambitious' ? 'Ambitious prioritizes size and aims to finish within a year.' : 'Custom finds the largest eligible design under your fee limit.'} {budget !== 'Custom' && budget !== 'Lean' && 'If needed, we fall back to 7B. '}Fee limit {usd(plan.cap)}. {s.frontier?.auto ? 'Auto split manages your training share.' : 'Your training share stays at ' + s.allocation + '%.'}</p>
      <p>{config.architecture} · {config.profile?.voice} voice · {config.profile?.context}K context · {config.profile?.memory} memory · {config.profile?.agents} agents · {plan.memory.toLocaleString('en-US')} GB to serve</p>
      <p>{config.mix.web}% web · {config.mix.code}% code · {config.mix.books}% licensed books · {config.mix.synthetic}% synthetic data. Human feedback is on. A {config.lr}× learning rate avoids loss spikes.</p>
      <p>{purpose} has a base demand of {workloads[purpose].demand}× compared with Language. The final load also depends on model size, design and hardware. Use Full editor to adjust any setting.</p>
    </details>}
  </div>
}
