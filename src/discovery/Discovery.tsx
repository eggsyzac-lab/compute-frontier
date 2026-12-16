import { useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Atom,
  Award,
  BadgeCheck,
  Banknote,
  BatteryCharging,
  Blocks,
  Bot,
  BrainCircuit,
  BriefcaseBusiness,
  Cable,
  Check,
  ChevronRight,
  CircuitBoard,
  ClipboardList,
  Clock,
  Cpu,
  Fingerprint,
  FlaskConical,
  Gauge,
  GitFork,
  HardHat,
  HeartPulse,
  History,
  Hourglass,
  Layers,
  Lock,
  Microscope,
  Orbit,
  RadioTower,
  RotateCcw,
  ScrollText,
  Settings2,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  UsersRound,
  ChartNoAxesCombined,
  type LucideIcon,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { money, dateLabel } from '../ui/shared'
import {
  availableLabs,
  bonuses,
  budgets,
  decisionDays,
  discoveryEffects,
  estimate,
  fee,
  launch,
  outcomes,
  patent,
  respond,
  revise,
  royalty,
} from '.'
import { benefits, fields, projects, type Benefit, type Project } from './catalog'
import { incidents, metrics, type Incident } from './events'
import {
  contribution,
  cultures,
  manageTeam,
  productivity,
  retention,
  roles,
  roster,
  salary,
  setCulture,
  shifts,
  teamLimit,
  workshop,
} from './people'
import './discovery.css'

type Props = { s: GameState; update: (fn: (draft: GameState) => void | string) => void; initial?: string }
const tabs = ['research', 'workforce', 'events', 'patents', 'effects']
const tabLabels = ['Research', 'Workforce', 'Decisions', 'Patents', 'Effects']
const tabSymbols = [GitFork, UsersRound, RadioTower, Award, ChartNoAxesCombined]
const symbols = [
  Cpu,
  BrainCircuit,
  Snowflake,
  BatteryCharging,
  Sun,
  Cable,
  Bot,
  Settings2,
  Fingerprint,
  Atom,
  Layers,
  Microscope,
]
const teamSymbols = [
  Blocks,
  CircuitBoard,
  HardHat,
  FlaskConical,
  ShieldCheck,
  Banknote,
  Settings2,
  Gauge,
  BriefcaseBusiness,
  Award,
]
const format = (val: number) => String(Number(val.toFixed(2)))
const theme = (color: string) => ({ '--dx-accent': color }) as CSSProperties
function Header({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="dx-kicker">
      <Icon size={14} />
      {children}
    </div>
  )
}

// An illustrated silicon carrier with different dies for each research field.
function Carrier({ field }: { field: number }) {
  const id = useId().replaceAll(':', '')
  const Glyph = symbols[field]
  return (
    <svg aria-hidden="true" viewBox="0 0 152 108" className="dx-carrier">
      <defs>
        <linearGradient id={id + 'steel'} x1="0" y1=".5" x2="1" y2=".8">
          <stop stopColor="#9aaec4" />
          <stop offset=".38" stopColor="#4b6680" />
          <stop offset=".52" stopColor="#97aabf" />
          <stop offset=".53" stopColor="#304660" />
          <stop offset="1" stopColor="#6b89a4" />
        </linearGradient>
        <linearGradient id={id + 'glass'} x2=".55" y2="1">
          <stop stopColor="currentColor" />
          <stop offset="1" stopColor="#315571" />
        </linearGradient>
      </defs>
      <g fill="none" stroke="currentColor" opacity=".44">
        {[0, 6, 12, 18].map((y) => (
          <path
            key={y}
            transform={'translate(0,' + y + ')'}
            d="M1 32l18 9h8l18 9M105 48l24-12h10l13-6M21 91l26-13M101 73l28 14h12l11 6"
          />
        ))}
      </g>
      <path d="M12 66L76 32l64 34-64 34Z" fill="#020b19" />
      {[12, 6, 0].map((y, i) => (
        <g key={y} transform={'translate(0,' + y + ')'}>
          <path d="M18 49l58 30 58-30v5l-58 30-58-30Z" fill={'url(#' + id + 'steel)'} />
          <path
            d="M18 49l58-30 58 30-58 30Z"
            fill={i === 2 ? '#2b4862' : '#0f2239'}
            stroke="#9cb2ca"
            strokeWidth=".8"
          />
          {i === 2 && (
            <g fill="currentColor">
              {Array.from({ length: 10 }, (_, j) => (
                <path
                  key={j}
                  d={
                    'M' +
                    (29 + j * 4.5) +
                    ' ' +
                    (52 + j * 2.35) +
                    'l4 -2 2 1 -4 2Z M' +
                    (123 - j * 4.5) +
                    ' ' +
                    (52 + j * 2.35) +
                    'l-4 -2 -2 1 4 2Z'
                  }
                />
              ))}
            </g>
          )}
        </g>
      ))}
      <path d="M34 43l42 22 42-22v9L76 74 34 52Z" fill="#112235" />
      <path d="M34 43l42-22 42 22-42 22Z" fill={'url(#' + id + 'glass)'} stroke="currentColor" />
      <path d="M46 43l30-16 30 16-30 16Z" fill="#101c2f" stroke="#aac7dc" strokeWidth=".6" />
      <g transform="translate(76 43) scale(1.15 .9) translate(-12 -12)">
        <Glyph size={24} strokeWidth={1.8} />
      </g>
      <path d="M54 28L21 11H5M97 58l39 19h10" fill="none" stroke="currentColor" strokeDasharray="3 2" />
      <circle cx="5" cy="11" r="2" fill="currentColor" />
      <circle cx="146" cy="77" r="2" fill="currentColor" />
    </svg>
  )
}

type JumpProps = { pick: (id: number) => void }
function ResearchTree({ s, p, pick }: { s: GameState; p: Project } & JumpProps) {
  const d = s.discovery!
  const branch = fields[p.field]
  const start = p.field * 9
  const group = projects.slice(start, start + 9)
  const selected = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    selected.current?.scrollIntoView({ block: 'nearest' })
  }, [p.id])
  return (
    <div className="dx-tree-panel">
      <div className="dx-choice">
        <select
          aria-label="Research field"
          value={p.field}
          onChange={(e) => {
            const index = Number(e.target.value)
            pick(
              projects.find((item) => item.field === index && !d.completed.includes(item.id))?.id ??
                index * 9,
            )
          }}
        >
          {fields.map((f, i) => (
            <option value={i} key={i}>
              {f.label} · {d.completed.filter((id) => projects[id].field === i).length}/9
            </option>
          ))}
        </select>
        <b>
          {d.completed.length}/{projects.length}
        </b>
      </div>
      <div className="dx-scroll dx-plan">
        <div className="dx-tree">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {group.flatMap((q, k) =>
              q.needs
                .filter((id) => id >= start && id < start + 9)
                .map((id) => {
                  const parent = id - start
                  const x = parent === 0 ? 50 : parent % 2 === 1 ? 25 : 75
                  const y = Math.ceil(parent / 2) * 20 + 10
                  const to = k % 2 === 1 ? 25 : 75
                  return (
                    <path
                      key={id + '-' + k}
                      d={'M' + x + ' ' + y + 'V' + (y + 10) + 'H' + to + 'V' + (y + 20)}
                      stroke={d.completed.includes(id) ? branch.color : '#46576d'}
                      vectorEffect="non-scaling-stroke"
                      fill="none"
                      strokeWidth="1.5"
                    />
                  )
                }),
            )}
          </svg>
          {group.map((q) => {
            const done = d.completed.includes(q.id)
            const blocked = q.needs.some((id) => !d.completed.includes(id))
            const active = d.project?.id === q.id
            const Icon = active ? Hourglass : done ? Check : blocked ? Lock : symbols[q.field]
            const focus = q.id === p.id
            return (
              <button
                type="button"
                key={q.id}
                ref={focus ? selected : undefined}
                aria-pressed={focus}
                className={'dx-node ' + (done ? 'done' : active ? 'active' : blocked ? 'locked' : 'open')}
                onClick={() => pick(q.id)}
              >
                <Icon size={15} />
                <span>{q.name}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Licensing({ s, update, p }: { p: Project } & Props) {
  const d = s.discovery!
  const filed = d.patents.includes(p.id)
  const licensed = d.licensed.includes(p.id)
  const rate = bonuses(d).licensing - (p.benefit === 'licensing' && !licensed ? p.boost / 2 : 0)
  return (
    <>
      <div className="dx-line">
        <Header icon={BadgeCheck}>{licensed ? 'Licensed' : filed ? 'Private patent' : 'In use'}</Header>
        <strong>
          {benefits[p.benefit]} +{format(p.boost * (licensed ? 0.5 : 1))}%
        </strong>
      </div>
      <p>
        Licensing earns {money(royalty(p, rate))}/mo and halves the internal bonus. Withdraw at any time to
        restore the full bonus.
      </p>
      {!filed ? (
        <button
          className="dx-primary"
          disabled={s.cash < fee(p)}
          onClick={() => update((draft) => patent(draft, p.id, 'file'))}
        >
          File patent · {money(fee(p))}
        </button>
      ) : (
        <button
          className={licensed ? 'dx-secondary' : 'dx-primary'}
          onClick={() => update((draft) => patent(draft, p.id, licensed ? 'withdraw' : 'license'))}
        >
          {licensed ? 'Withdraw license' : 'License for ' + money(royalty(p, rate)) + '/mo'}
        </button>
      )}
    </>
  )
}
function Study({ s, update, p, pick, openTeam }: { p: Project; openTeam: () => void } & Props & JumpProps) {
  const [budget, setBudget] = useState(1)
  const [cancel, confirm] = useState(false)
  const d = s.discovery!
  const active = d.project
  const run = active?.id === p.id ? active : null
  const done = d.completed.includes(p.id)
  const labs = availableLabs(s)
  const { blocked, needs, speed, risk, cost, researchers } = estimate(s, p, run?.budget ?? budget, labs)
  const field = fields[p.field]
  const days = Math.ceil((p.days - (run?.progress ?? 0)) / speed)
  return (
    <section className="dx-body dx-scroll">
      <div className="dx-hero">
        <div>
          <Header icon={p.experimental ? Orbit : FlaskConical}>
            {p.experimental ? 'Experimental' : field.label}
          </Header>
          <h2>{p.name}</h2>
          {!done && (
            <strong>
              {benefits[p.benefit]} +{format(p.boost)}%
            </strong>
          )}
        </div>
        <Carrier field={p.field} />
      </div>
      <p>{p.detail}</p>
      {done ? (
        <Licensing s={s} update={update} p={p} />
      ) : (
        <>
          <div className="dx-line dx-technical">
            <span>
              <Clock />~{days}d
            </span>
            <span>
              <AlertTriangle />
              {run?.review === 'passed' ? 'Passed' : (run?.risk ?? risk) + '% risk'}
            </span>
            <span>
              <Microscope />
              {p.labs ? labs + '/' + p.labs : labs} labs
            </span>
            <span>
              <UsersRound />
              {researchers} R&amp;D
            </span>
          </div>
          {blocked && (
            <div className="dx-warning">
              <p>{blocked}</p>
              {needs.length ? (
                needs.map((id) => (
                  <button key={id} onClick={() => pick(id)}>
                    {projects[id].name}
                    <ArrowRight size={15} />
                  </button>
                ))
              ) : !researchers && p.position > 0 ? (
                <button onClick={openTeam}>
                  Recruit scientists <ArrowRight size={15} />
                </button>
              ) : null}
            </div>
          )}
          {run ? (
            <>
              <div className="dx-line">
                <b>
                  {run.review === 'setback'
                    ? 'Validation failed'
                    : blocked
                      ? 'Research paused'
                      : budgets[run.budget].name + ' experiment'}
                </b>
                <strong>{Math.floor((run.progress * 100) / p.days)}%</strong>
              </div>
              <progress value={run.progress} max={p.days} />
              {run.review === 'setback' ? (
                <>
                  <p>
                    Replicate the result with an outside lab to keep all progress or restart from 20% at no
                    charge. Both choices clear the review.
                  </p>
                  <button
                    className="dx-primary"
                    disabled={s.cash < Math.ceil(p.cost * 0.22)}
                    onClick={() => update((draft) => revise(draft, p.id, true))}
                  >
                    Replicate · {money(Math.ceil(p.cost * 0.22))}
                  </button>
                  <button
                    className="dx-secondary"
                    onClick={() => update((draft) => revise(draft, p.id, false))}
                  >
                    <RotateCcw size={16} /> Rework from 20%
                  </button>
                </>
              ) : (
                <p>Resume the game clock to advance. A failed review at 60% requires your decision.</p>
              )}
              {cancel ? (
                <div className="dx-split">
                  <button
                    className="dx-danger"
                    onClick={() =>
                      update((draft) => {
                        if (draft.discovery?.project?.id === p.id) draft.discovery.project = null
                      })
                    }
                  >
                    Abandon without refund
                  </button>
                  <button onClick={() => confirm(false)}>Keep</button>
                </div>
              ) : (
                <button className="dx-secondary" onClick={() => confirm(true)}>
                  Cancel experiment
                </button>
              )}
            </>
          ) : active ? (
            <button className="dx-secondary" onClick={() => pick(active.id)}>
              Current project · {projects[active.id].name}
              <ArrowRight size={15} />
            </button>
          ) : (
            <>
              <div className="dx-split">
                {budgets.map((b, i) => (
                  <button aria-pressed={i === budget} key={i} onClick={() => setBudget(i)}>
                    {b.name}
                  </button>
                ))}
              </div>
              <button
                className="dx-primary"
                disabled={!!blocked || s.cash < cost}
                onClick={() => update((draft) => launch(draft, p.id, budget))}
              >
                {s.cash < cost ? 'Need ' + money(cost - s.cash) + ' more' : 'Start research · ' + money(cost)}
                <ArrowRight size={16} />
              </button>
              <p>
                Paid up front. Failed reviews at 60% cost time or funds. Build a research center or connect a
                science bench to increase lab capacity.
              </p>
            </>
          )}
        </>
      )}
    </section>
  )
}

function Patents({ s, update, pick }: Props & JumpProps) {
  const d = s.discovery!
  const { income } = discoveryEffects(s)
  const [id, choose] = useState(d.completed.at(-1) ?? 0)
  const p = projects[id]
  return (
    <div className="dx-panes" style={theme(fields[p.field].color)}>
      <section className="dx-body dx-scroll">
        <div className="dx-line">
          <Header icon={Award}>{d.patents.length} patents</Header>
          <strong>{money(income)}/mo</strong>
        </div>
        {!d.completed.length ? (
          <p>Complete any research project to file your first patent.</p>
        ) : (
          d.completed
            .slice()
            .reverse()
            .map((id) => (
              <button className="dx-item" key={id} aria-pressed={p.id === id} onClick={() => choose(id)}>
                <BadgeCheck size={17} />
                <span>{projects[id].name}</span>
                <small>
                  {d.licensed.includes(id) ? 'Licensed' : d.patents.includes(id) ? 'Private' : 'Unfiled'}
                </small>
              </button>
            ))
        )}
      </section>
      <section className="dx-body dx-scroll" key={id}>
        <div className="dx-hero">
          <div>
            <Header icon={ScrollText}>Intellectual property</Header>
            <h2>{d.completed.length ? p.name : 'Patent office'}</h2>
          </div>
          <Carrier field={p.field} />
        </div>
        {d.completed.length > 0 && <Licensing s={s} update={update} p={p} />}
        <button className="dx-secondary" onClick={() => pick(id)}>
          Go to research <ArrowRight size={15} />
        </button>
      </section>
    </div>
  )
}

function Workforce({ s, update, selected }: { selected: number } & Props) {
  const d = s.discovery!
  const [i, pick] = useState(selected)
  const [fire, setFire] = useState(false)
  const bonus = bonuses(d)
  const t = d.teams[i]
  const r = roles[i]
  const Icon = teamSymbols[i]
  const { cost, gain } = workshop(d, i, bonus.skill)
  const payroll = discoveryEffects(s).expenses
  const { count, skill, days, morale, fatigue } = t
  const staff = d.teams.reduce((n, r) => n + r.count, 0)
  const bonusValue = contribution(d, i) * (i === 9 ? 1 : 1 + bonus.productivity / 100)
  const rows = [
    ['Skill', skill],
    ['Morale', morale],
    ['Fatigue', fatigue],
  ] as const
  return (
    <div className="dx-panes" style={theme('#83e6cf')}>
      <section className="dx-body dx-scroll">
        <div className="dx-line">
          <Header icon={UsersRound}>
            {staff} {staff === 1 ? 'employee' : 'employees'}
          </Header>
          <b>{money(payroll)}/mo</b>
        </div>
        <label className="dx-line">
          Culture
          <select
            disabled={d.cultureUntil > s.day}
            value={d.culture}
            onChange={(e) => {
              const value = Number(e.target.value)
              update((draft) => setCulture(draft, value))
            }}
          >
            {cultures.map((culture, j) => (
              <option key={j} value={j}>
                {culture.name}
              </option>
            ))}
          </select>
        </label>
        <p>
          {cultures[d.culture].detail}{' '}
          {d.cultureUntil > s.day ? 'Review on ' + dateLabel(d.cultureUntil) + '.' : 'Changes last 30 days.'}
        </p>
        <div className="dx-directory">
          {roles.map((r, j) => {
            const Glyph = teamSymbols[j]
            return (
              <button
                className="dx-item"
                key={j}
                onClick={() => {
                  pick(j)
                  setFire(false)
                }}
                aria-pressed={i === j}
              >
                <Glyph size={17} />
                <span>{r.name}</span>
                <b>{d.teams[j].count}</b>
                <ChevronRight size={14} />
              </button>
            )
          })}
        </div>
        <p>Department hires are additional to your individual specialists.</p>
      </section>
      <section key={i} className="dx-body dx-scroll">
        <div className="dx-line">
          <Header icon={Icon}>{r.department}</Header>
          <b>
            {count} · {money(salary(d, i))}/mo
          </b>
        </div>
        <h2>{r.name}</h2>
        <p>{r.focus}</p>
        <strong>
          {benefits[r.benefit]} +{format(count ? bonusValue : r.strength)}% {count ? '' : 'base'}
        </strong>
        <button
          className="dx-primary"
          disabled={count >= teamLimit || s.cash < r.salary}
          onClick={() => update((draft) => manageTeam(draft, i, 'hire'))}
        >
          {count >= teamLimit
            ? 'Department full'
            : count
              ? 'Add member · ' + money(r.salary)
              : 'Establish team · ' + money(r.salary)}
        </button>
        <p>Recruitment fee plus {money(r.salary)} base salary per month, per hire.</p>
        {count > 0 && (
          <>
            <div className="dx-bars">
              {rows.map(([name, n]) => (
                <div key={name} style={name === 'Fatigue' ? theme('#f9b775') : undefined}>
                  <div className="dx-line">
                    {name} <b>{Math.floor(n)}</b>
                  </div>
                  <progress value={n} max={100} />
                </div>
              ))}
            </div>
            <div className="dx-line dx-technical">
              <span>
                <Clock />
                {Math.floor(days)} days
              </span>
              <span>
                <Gauge />
                {Math.round(productivity(d, t) * 100)}% output
              </span>
              <span>
                <HeartPulse />
                {Math.floor(retention(t, bonus.retention))}% retention
              </span>
            </div>
            <label className="dx-line">
              Shift {t.shift === 3 ? '· ' + shifts[roster(t)] : ''}
              <select
                value={t.shift}
                onChange={(e) => {
                  const option = Number(e.target.value)
                  update((draft) => manageTeam(draft, i, 'shift', option))
                }}
              >
                {shifts.map((name, j) => (
                  <option key={j} value={j} disabled={j === 3 && !t.lead}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <p>
              Overtime boosts output and pay by 25%. Recovery cuts output by 34%. Fatigue above 42 or morale
              below 75 risks a resignation every 30 days.
            </p>
            <button
              className="dx-secondary"
              disabled={s.cash < cost || gain <= 0 || s.day < t.trained}
              onClick={() => update((draft) => manageTeam(draft, i, 'train'))}
            >
              {gain <= 0
                ? 'Fully trained'
                : s.day < t.trained
                  ? 'Next workshop in ' + (t.trained - s.day) + ' days'
                  : 'Workshop +' + format(gain) + ' skill · ' + money(cost)}
            </button>
            {t.lead ? (
              <Header icon={BadgeCheck}>Director appointed</Header>
            ) : (
              <>
                <button
                  className="dx-secondary"
                  disabled={skill < 65 || days < 30 || s.cash < r.salary * 2}
                  onClick={() => update((draft) => manageTeam(draft, i, 'promote'))}
                >
                  Appoint director · {money(r.salary * 2)}
                </button>
                <p>
                  Requires 65 skill and 30 days of experience. Adds 15% output and automatic shift management
                  for {money(0.75 * r.salary)}/mo.
                </p>
              </>
            )}
            {fire ? (
              <div className="dx-split">
                <button
                  className="dx-danger"
                  onClick={() => {
                    setFire(false)
                    update((draft) => manageTeam(draft, i, 'release'))
                  }}
                >
                  {count === 1 ? 'Close team' : 'Release one · −5 morale'}
                </button>
                <button onClick={() => setFire(false)}>Keep</button>
              </div>
            ) : (
              <button className="dx-secondary" onClick={() => setFire(true)}>
                Reduce staff
              </button>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function effect(event: Incident, impact: number, duration: number) {
  if (!impact) return event.opportunity ? 'No training bonus' : 'No disruption'
  return metrics[event.metric] + ' ' + (impact > 0 ? '+' : '') + impact + '% for ' + duration + ' days'
}
function Decisions({ s, update, show }: { show: (i: number) => void } & Props) {
  const d = s.discovery!
  const c = d.crisis
  const e = c && incidents[c.id]
  const current = d.history[0]
  return (
    <div className="dx-panes" style={theme(e && !e.opportunity ? '#ffc179' : '#73e1cb')}>
      <section className="dx-body dx-scroll">
        {e && c ? (
          <div>
            <div className="dx-line">
              <Header icon={e.opportunity ? Sparkles : AlertTriangle}>{e.label}</Header>
              <b>
                {Math.max(0, c.day + decisionDays - s.day)}{' '}
                {c.day + decisionDays - s.day === 1 ? 'day' : 'days'} left
              </b>
            </div>
            <h2>{e.title}</h2>
            <p>
              {c.site} · {dateLabel(c.day)}
            </p>
            <p className="dx-brief">{e.summary}</p>
            <div className="dx-warning">
              <Header icon={Clock}>Default if time runs out</Header>
              <p>{e.fallback}</p>
              <strong>{effect(e, outcomes(s)[2].impact, e.duration)}</strong>
            </div>
            <button className="dx-secondary" onClick={() => show(e.role)}>
              {roles[e.role].name}
              <ChevronRight size={14} />
            </button>
          </div>
        ) : (
          <>
            <div className="dx-hero">
              <div>
                <Header icon={RadioTower}>Dispatch</Header>
                <h2>All clear</h2>
              </div>
              <Carrier field={5} />
            </div>
            {current?.until > s.day && (
              <div className="dx-warning">
                <Header icon={Activity}>{incidents[current.id].title}</Header>
                <strong>{effect(incidents[current.id], current.impact, current.until - s.day)}</strong>
              </div>
            )}
            <p>
              Time-sensitive decisions appear as the company grows. You have seven days to choose a response
              before the team follows its default plan.
            </p>
            <p>
              Staff your departments for more options. Experienced teams and discoveries in the affected field
              reduce disruptions.
            </p>
            <button className="dx-secondary" onClick={() => show(7)}>
              Review operations <ChevronRight size={15} />
            </button>
          </>
        )}
      </section>
      <section className="dx-body dx-scroll" key={c?.day ?? 0}>
        {e && c ? (
          <>
            <Header icon={ClipboardList}>Choose a response</Header>
            {outcomes(s).map((o, i) => (
              <button
                disabled={!!o.blocked}
                key={i}
                className="dx-answer"
                onClick={() => update((draft) => respond(draft, e.id, i))}
              >
                <b>
                  {o.name}
                  <ChevronRight size={16} />
                </b>
                <span>{effect(e, o.impact, o.duration)}</span>
                <small>
                  {o.spent ? money(o.spent) : 'Free'}
                  {o.rep ? ' · +' + o.rep + ' reputation' : ''}
                  {o.fatigue ? ' · +' + o.fatigue + ' fatigue' : ''}
                </small>
                {o.blocked && <em>{o.blocked}</em>}
              </button>
            ))}
          </>
        ) : (
          <>
            <Header icon={History}>Decision archive</Header>
            {!d.history.length ? (
              <p>Your last 18 decisions will appear here with their costs and effects.</p>
            ) : (
              d.history.map((h) => {
                const event = incidents[h.id]
                return (
                  <article key={h.day} className="dx-record">
                    <small>
                      {dateLabel(h.day)} · {h.spent ? money(h.spent) : 'No charge'}
                    </small>
                    <b>{event.title}</b>
                    <p>{[event.contract, event.dispatch, event.fallback][h.answer]}</p>
                    <strong>{effect(event, h.impact, h.until - h.day)}</strong>
                  </article>
                )
              })
            )}
          </>
        )}
      </section>
    </div>
  )
}

const descriptions: Record<Benefit, string> = {
  training: 'Accelerate model training on the same compute budget.',
  inference: 'Generate more tokens per second for a given serving capacity.',
  growth: 'Increase organic customer acquisition.',
  cooling: 'Extract more heat with your existing cooling equipment.',
  reliability: 'Slow equipment wear by dividing the wear rate by the reliability multiplier.',
  power: 'Reduce power use and waste heat on compute equipment.',
  pace: 'Shorten experiments. Individual research specialists can further improve speed.',
  licensing: 'Earn higher monthly royalties on each licensed patent.',
  retention: 'Reduce the chance of losing a team member when fatigue is high or morale drops.',
  skill: 'Increase skill gained during department workshops.',
  resilience: 'Negotiate lower fees for external incident responses.',
  productivity: 'Raise the output of all departments except the executive team.',
}
function Effects({ s, pick }: { s: GameState } & JumpProps) {
  const d = s.discovery!
  const bonus = bonuses(d)
  const [selected, select] = useState<Benefit>('training')
  const index = projects.filter((p) => p.benefit === selected)
  const metrics = Object.keys(benefits) as Benefit[]
  const sources = roles
    .map((role, i) => ({
      ...role,
      amount: contribution(d, i) * (i === 9 ? 1 : 1 + bonus.productivity / 100),
    }))
    .filter((r) => r.benefit === selected && r.amount)
  const effect = discoveryEffects(s)
  return (
    <div className="dx-panes" style={theme('#9ecfff')}>
      <section className="dx-body dx-scroll">
        <Header icon={ChartNoAxesCombined}>Research and team bonuses</Header>
        {metrics.map((metric) => (
          <button
            key={metric}
            aria-pressed={metric === selected}
            className="dx-item"
            onClick={() => select(metric)}
          >
            <span>{benefits[metric]}</span>
            <b>+{format(bonus[metric])}%</b>
            <ChevronRight size={14} />
          </button>
        ))}
      </section>
      <section className="dx-body dx-scroll" key={selected}>
        <div className="dx-line">
          <Header icon={Gauge}>Combined benefit</Header>
          <strong>+{format(bonus[selected])}%</strong>
        </div>
        <h2>{benefits[selected]}</h2>
        <p>{descriptions[selected]}</p>
        {selected in effect && (
          <p>
            Current multiplier including temporary decisions ·{' '}
            {effect[selected as keyof typeof effect].toFixed(3)}×
          </p>
        )}
        {sources.map((r) => (
          <div className="dx-line" key={r.name}>
            <b>{r.name}</b>
            <strong>+{format(r.amount)}%</strong>
          </div>
        ))}
        <Header icon={GitFork}>Related projects</Header>
        {index.map((p) => (
          <button className="dx-item" key={p.id} onClick={() => pick(p.id)}>
            {d.completed.includes(p.id) ? <Check size={14} /> : <FlaskConical size={14} />}
            <span>{p.name}</span>
            <small>
              {d.licensed.includes(p.id) ? 'Licensed · ' : ''}+
              {format(p.boost * (d.licensed.includes(p.id) ? 0.5 : 1))}%
            </small>
            <ChevronRight size={14} />
          </button>
        ))}
      </section>
    </div>
  )
}

export default function Discovery({ s, update, initial }: Props) {
  const d = s.discovery
  const [tab, setTab] = useState(
    d?.crisis ? 'events' : initial && tabs.includes(initial) ? initial : 'research',
  )
  const [selected, choose] = useState(d?.project?.id ?? 0)
  const [team, selectTeam] = useState(3)
  if (!d) return null
  const p = projects[selected]
  const show = (i: number) => {
    selectTeam(i)
    setTab('workforce')
  }
  const pick = (id: number) => {
    choose(id)
    setTab('research')
  }
  return (
    <div className="dx-shell">
      <nav aria-label="Discovery">
        {tabs.map((key, i) => {
          const Icon = tabSymbols[i]
          return (
            <button key={key} aria-pressed={key === tab} onClick={() => setTab(key)}>
              <Icon size={16} />
              {tabLabels[i]}
              {i === 2 && d.crisis && <i />}
            </button>
          )
        })}
      </nav>
      {tab === 'research' ? (
        <div className="dx-panes" style={theme(fields[p.field].color)}>
          <ResearchTree s={s} p={p} pick={pick} />
          <Study key={p.id} s={s} update={update} p={p} pick={pick} openTeam={() => show(3)} />
        </div>
      ) : tab === 'effects' ? (
        <Effects s={s} pick={pick} />
      ) : tab === 'patents' ? (
        <Patents s={s} update={update} pick={pick} />
      ) : tab === 'workforce' ? (
        <Workforce s={s} update={update} selected={team} />
      ) : (
        <Decisions s={s} update={update} show={show} />
      )}
    </div>
  )
}
