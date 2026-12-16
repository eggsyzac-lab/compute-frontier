import { useState, type CSSProperties } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  ChevronUp,
  CircleCheck,
  ClipboardCheck,
  FlaskConical,
  Gauge,
  Megaphone,
  Newspaper,
  Shield,
  Users,
  Wallet,
} from 'lucide-react'
import type { GameState, Role } from '../sim/types'
import { roleNames, roles } from '../sim/data'
import { stats } from '../sim/metrics'
import { dateLabel, money } from '../ui/shared'
import {
  approve,
  assess,
  assign,
  begin,
  createOperations,
  departments,
  keyFor,
  labels,
  leading,
  limit,
  manager,
  mode,
  modes,
  month,
  promote,
  promotion,
  snapshot,
  snooze,
  suitable,
  titles,
  type Department,
  type OperationsState,
  type Report,
} from './index'
import './operations.css'

interface Props {
  state: GameState
  change: (edit: (s: GameState) => void) => void
  close: () => void
  marketing: () => void
}
type Page = Department | 'promotions' | 'report'
type Screen = { s: GameState; o: OperationsState; change: Props['change'] }
const names = { ...labels, promotions: 'Promotions', report: 'CEO reports' }
const icons = {
  hr: Users,
  finance: Wallet,
  research: FlaskConical,
  infrastructure: Gauge,
  promotions: BadgeCheck,
  report: Newspaper,
}
const colors = {
  hr: '#77bfff',
  finance: '#ffcb78',
  research: '#bc9cff',
  infrastructure: '#51dcee',
  promotions: '#ffa6b8',
  report: '#4beac4',
}
const descriptions = {
  hr: 'Hire for an open role and keep specialists who receive rival offers.',
  finance: 'Protect API uptime by moving compute to inference. Keep at least 5% for training.',
  research: 'Cap risky learning rates at 1.2× and unlock FP8, INT4 and speculative decoding in order.',
  infrastructure:
    'Repair leaks and outages first, then service worn equipment. Only you can sell or replace a unit.',
}
const requirements = {
  hr: 'any lab specialist',
  finance: 'an enterprise salesperson',
  research: 'a scientist or CUDA engineer',
  infrastructure: 'a technician',
}
const directions = {
  manual: 'You decide everything in the regular game menus.',
  review: 'Your manager sends a recommendation for your approval.',
  auto: 'Your manager can take one action per day within these limits.',
}
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
const labelsByMode = { manual: 'Manual', review: 'Review', auto: 'Auto' }
const theme = (page: Page) => ({ '--ops-accent': colors[page] }) as CSSProperties

function CashField({ label, value, save }: { label: string; value: number; save: (value: number) => void }) {
  return (
    <label className="ops-cash">
      {label}
      <span>
        $
        <input
          aria-label={label}
          type="text"
          inputMode="numeric"
          maxLength={9}
          value={value || ''}
          placeholder="0"
          autoComplete="off"
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => save(Math.min(limit, Number(e.currentTarget.value.replace(/[^0-9]/g, ''))))}
        />
      </span>
    </label>
  )
}
function Options({ d, s, o, change }: Screen & { d: Department }) {
  const edit = (f: (config: OperationsState) => void) => change((next) => f(begin(next)))
  if (d === 'hr')
    return (
      <>
        <div className="ops-fields">
          <label>
            Hiring priority
            <select
              value={o.role}
              onChange={(e) => {
                const role = e.currentTarget.value as Role
                edit((p) => (p.role = role))
              }}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {
                    {
                      sales: 'Sales',
                      research: 'Scientist',
                      tech: 'Technician',
                      cuda: 'CUDA',
                      safety: 'Safety',
                    }[r]
                  }
                </option>
              ))}
            </select>
          </label>
          <label>
            Team target
            <select
              value={o.target}
              onChange={(e) => {
                const target = Number(e.currentTarget.value)
                edit((p) => (p.target = target))
              }}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((t) => (
                <option key={t} value={t}>
                  {t ? t + ' total' : 'Hiring off'}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {s.staff.filter((p) => p.role === o.role).length} in this role. Each hire costs one month up front,
          then monthly pay.
        </p>
        <label className="ops-check">
          <input type="checkbox" checked={o.retain} onChange={() => edit((p) => (p.retain = !p.retain))} />
          Offer two months’ pay to counter poaching
        </label>
      </>
    )
  if (d === 'finance')
    return (
      <>
        <label>
          Spare capacity target
          <select
            value={o.cushion}
            onChange={(e) => {
              const v = Number(e.currentTarget.value)
              edit((p) => (p.cushion = v))
            }}
          >
            {[25, 50, 100].map((t) => (
              <option key={t} value={t}>
                {t}% above demand
              </option>
            ))}
          </select>
        </label>
        <label className="ops-check">
          <input type="checkbox" checked={o.sales} onChange={() => edit((p) => (p.sales = !p.sales))} />
          Allow new enterprise contracts
        </label>
        {o.sales && (
          <p>
            Each contract uses one month of possible penalties against the limit. Penalties can recur if
            service drops. Check existing deals in Finance.
          </p>
        )}
      </>
    )
  if (d === 'infrastructure')
    return (
      <label>
        Service threshold
        <select
          value={o.service}
          onChange={(e) => {
            const v = Number(e.currentTarget.value)
            edit((p) => (p.service = v))
          }}
        >
          {[0, 50, 65, 80, 90].map((t) => (
            <option key={t} value={t}>
              {t ? 'Below ' + t + '% health' : 'Faults only'}
            </option>
          ))}
        </select>
      </label>
    )
  return (
    <div className="ops-technologies">
      {(['fp8', 'int4', 'speculative'] as const).map((tech, i) => (
        <span key={tech} className={s.research.includes(tech) ? 'ops-active' : ''}>
          {s.research.includes(tech) ? <CircleCheck /> : null}
          {['FP8', 'INT4', 'Decoding'][i]}
        </span>
      ))}
    </div>
  )
}

function DepartmentDesk({ d, s, o, change }: Screen & { d: Department }) {
  const p = o.plans[d],
    head = manager(s, d)
  const candidates = s.staff.filter((e) => suitable(d, e) && (!leading(o, e.id) || e === head))
  const Icon = icons[d]
  const { item, status } = assess(s, d)
  const spent = o.period === month(s.day) ? p.spent : 0
  const cycle = 30 - ((s.day - 1) % 30)
  return (
    <>
      <div className="ops-overview">
        <Icon />
        <div>
          <h2>{names[d]}</h2>
          <p>{descriptions[d]}</p>
        </div>
      </div>
      <div className="ops-grid">
        <div className="ops-stack">
          <section>
            <label>
              Department manager
              <select
                value={head?.id ?? 0}
                disabled={!candidates.length}
                onChange={(e) => {
                  const id = Number(e.currentTarget.value)
                  change((next) => assign(next, d, id))
                }}
              >
                <option value="0">{candidates.length ? 'Choose a manager' : 'No eligible specialist'}</option>
                {candidates.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} · {e.skill} skill
                  </option>
                ))}
              </select>
            </label>
            {!head && <p>Assign {requirements[d]}. Each person can lead one department. Recruit in Staff.</p>}
            <div role="group" aria-label="Delegation" className="ops-modes">
              {modes.map((m) => (
                <button
                  key={m}
                  disabled={!head && m !== 'manual'}
                  aria-pressed={p.mode === m}
                  onClick={() => change((next) => mode(next, d, m))}
                >
                  {labelsByMode[m]}
                </button>
              ))}
            </div>
            <p>{directions[p.mode]}</p>
          </section>
          <section>
            <h3>
              <Shield />
              Budget controls
            </h3>
            <div className="ops-fields">
              <CashField
                label={d === 'finance' ? 'Risk limit' : '30-day limit'}
                value={p.budget}
                save={(v) => change((next) => (begin(next).plans[d].budget = v))}
              />
              <CashField
                label="Shared reserve"
                value={o.reserve}
                save={(v) => change((next) => (begin(next).reserve = v))}
              />
            </div>
            <div className="ops-meter">
              <i style={{ width: Math.min(100, (spent / Math.max(1, p.budget)) * 100) + '%' }} />
            </div>
            <p>
              {money(spent)} used · Resets in {cycle}d. These limits cover delegated tasks. Recurring bills
              and marketing have separate budgets.
            </p>
          </section>
        </div>
        <div className="ops-stack">
          <section>
            <h3>
              <BriefcaseBusiness />
              Priorities
            </h3>
            <Options d={d} s={s} o={o} change={change} />
          </section>
          <section className="ops-task">
            <h3>
              <ClipboardCheck />
              {p.mode === 'review' ? 'Your approval' : 'Next action'}
            </h3>
            {item && (
              <>
                <strong>{item.title}</strong>
                <p>{item.reason}</p>
                {!!item.amount && <b>${fmt(item.amount)}</b>}
              </>
            )}
            {status && <p className={item ? 'ops-warn' : ''}>{status}</p>}
            {p.snooze > s.day && p.mode === 'review' && (
              <button className="ops-go" onClick={() => change((next) => mode(next, d, 'review'))}>
                Resume review
              </button>
            )}
            {item && !status && p.mode === 'review' && (
              <div className="ops-row">
                <button className="ops-alt" onClick={() => change((next) => snooze(next, d))}>
                  Defer 7d
                </button>
                <button className="ops-go" onClick={() => change((next) => approve(next, d, keyFor(item)))}>
                  Approve
                </button>
              </div>
            )}
            {item && !status && p.mode === 'auto' && (
              <p>Scheduled for the next game day if conditions still hold.</p>
            )}
          </section>
          <History o={o} filter={d} />
        </div>
      </div>
    </>
  )
}
function History({ o, filter }: { o: OperationsState; filter?: Department }) {
  const entries = (filter ? o.history.filter((e) => e.department === filter) : o.history).slice(
    0,
    filter ? 3 : 8,
  )
  if (!entries.length) return null
  return (
    <section>
      <h3>
        <Activity />
        Recent decisions
      </h3>
      {entries.map((e, i) => (
        <div key={i} className="ops-decision">
          <div>
            {e.description}
            <small>
              Day {e.day} · {e.auto ? 'Automatic' : 'Approved'} · {names[e.department]}
            </small>
          </div>
          {!!e.amount && <b>{money(e.amount)}</b>}
        </div>
      ))}
    </section>
  )
}
function Promotions({ s, o, change }: Screen) {
  const [confirm, setConfirm] = useState(0)
  return (
    <>
      <div className="ops-overview">
        <BadgeCheck />
        <div>
          <h2>Promotions</h2>
          <p>
            Each promotion adds 8 skill and 15 morale, up to 100. Pay a bonus of 25% of current salary, then
            12% more per month.
          </p>
        </div>
      </div>
      {!s.staff.length && (
        <section>
          <h3>
            <Users />
            Build your team
          </h3>
          <p>Hire a lab specialist in Staff to promote them here. Manage your marketing team in Marketing.</p>
        </section>
      )}
      <div className="ops-grid">
        {s.staff.map((p) => {
          const up = promotion(s, p)
          const dept = leading(o, p.id)
          return (
            <section key={p.id}>
              <div className="ops-person">
                <i>
                  {p.name
                    .split(' ')
                    .slice(0, 2)
                    .map((k) => k[0])
                    .join('')}
                </i>
                <div>
                  <strong>{p.name}</strong>
                  <p>
                    {roleNames[p.role]} · {titles[up.rank]}
                    {dept && ' · ' + labels[dept] + ' manager'}
                  </p>
                </div>
              </div>
              <div className="ops-row ops-numbers">
                <span>{p.skill} skill</span>
                <span>{Math.round(p.morale)} morale</span>
                <span>{money(p.salary)}/mo</span>
              </div>
              {up.blocked ? (
                <p>{up.blocked}</p>
              ) : confirm === p.id ? (
                <>
                  <p>
                    {up.title} · ${fmt(up.bonus)} now and ${fmt(up.salary)}/mo
                  </p>
                  <div className="ops-row">
                    <button className="ops-alt" onClick={() => setConfirm(0)}>
                      Cancel
                    </button>
                    <button
                      className="ops-go"
                      onClick={() => {
                        change((next) => promote(next, p.id, up.rank))
                        setConfirm(0)
                      }}
                    >
                      Confirm
                    </button>
                  </div>
                </>
              ) : (
                <button className="ops-alt" onClick={() => setConfirm(p.id)}>
                  Promote to {up.title}
                  <ChevronUp size={16} />
                </button>
              )}
            </section>
          )
        })}
      </div>
    </>
  )
}
function ReportView({ s, o }: Screen) {
  const [index, select] = useState(o.reports[0]?.day === s.day && !o.weekActions ? 1 : 0)
  const r = index ? o.reports[index - 1] : snapshot(s)
  const last = o.reports[index]
  const metrics: [
    keyof Pick<
      Report,
      'cash' | 'mrr' | 'net' | 'users' | 'followers' | 'reputation' | 'uptime' | 'payroll' | 'team'
    >,
    string,
    (n: number) => string,
  ][] = [
    ['cash', 'Cash', money],
    ['mrr', 'MRR', money],
    ['net', 'Monthly net', money],
    ['users', 'Users', fmt],
    ['followers', 'Followers', fmt],
    ['reputation', 'Reputation', (n) => fmt(n) + '/100'],
    ['team', 'Team', fmt],
    ['payroll', 'Payroll', money],
    ['uptime', 'Uptime', (n) => n.toFixed(2) + '%'],
  ]
  return (
    <>
      <div className="ops-report-bar">
        <h2>CEO reports</h2>
        <select aria-label="Report date" value={index} onChange={(e) => select(Number(e.target.value))}>
          <option value={0}>Live · Day {s.day}</option>
          {o.reports.map((item, i) => (
            <option key={item.day} value={i + 1}>
              Week {item.day / 7} · {dateLabel(item.day)}
            </option>
          ))}
        </select>
      </div>
      <p className="ops-hint">
        {last ? 'Changes since ' + dateLabel(last.day) + '. ' : ''}Reports arrive every 7 days. The latest 8
        stay on this device.
      </p>
      <div className="ops-metrics">
        {metrics.map(([k, label, format]) => {
          const delta = last ? r[k] - last[k] : 0
          const positive = k === 'payroll' ? delta < 0 : delta > 0
          const display = format === money ? money : fmt
          return (
            <div key={k}>
              <small>{label}</small>
              <b>{format(r[k])}</b>
              {last && (
                <span className={!delta ? '' : positive ? 'ops-active' : 'ops-warn'}>
                  {delta > 0 ? '+' : ''}
                  {k === 'uptime' ? delta.toFixed(2) + ' pp' : display(delta)}
                </span>
              )}
            </div>
          )
        })}
      </div>
      <div className="ops-grid">
        <section>
          <h3>
            <Activity />
            Attention
          </h3>
          {r.concerns.length ? (
            r.concerns.map((c) => <p key={c}>{c}</p>)
          ) : (
            <p>All monitored systems are stable.</p>
          )}
        </section>
        <section>
          <h3>
            <ClipboardCheck />
            Operations
          </h3>
          <strong>
            {r.actions} decisions · {money(r.spent)} spent
          </strong>
          <p>Includes promotions and delegated tasks. Salaries and advertising are tracked separately.</p>
        </section>
      </div>
      {!index && <History o={o} />}
    </>
  )
}

export function Operations({ state: s, change, close, marketing }: Props) {
  const o = s.operations ?? createOperations()
  const m = stats(s)
  const waiting = departments.filter((d) => {
    if (o.plans[d].mode !== 'review') return false
    const review = assess(s, d, m)
    return review.item && !review.status
  })
  const [page, show] = useState<Page>(waiting[0] ?? 'report')
  return (
    <div role="dialog" aria-label="Departments" className="ops" style={theme(page)}>
      <header className="ops-header">
        <button className="ops-back" aria-label="Close departments" onClick={close}>
          <ArrowLeft />
        </button>
        <h1>Departments</h1>
        <span>{s.founder.name}</span>
        <div>
          <Wallet size={16} />
          {s.founder.difficulty === 'sandbox' ? 'Unlimited' : money(s.cash)}
        </div>
      </header>
      <div className="ops-body">
        <nav aria-label="Department management">
          {(['report', ...departments, 'promotions'] as const).map((k) => {
            const Icon = icons[k]
            return (
              <button key={k} style={theme(k)} onClick={() => show(k)} aria-pressed={k === page}>
                <Icon />
                {names[k]}
                {waiting.some((q) => q === k) && <i />}
              </button>
            )
          })}
          <button style={{ '--ops-accent': '#ff8cc2' } as CSSProperties} onClick={marketing}>
            <Megaphone />
            Marketing
            <ArrowUpRight size={15} />
          </button>
        </nav>
        <main key={page}>
          <div className="ops-content">
            {page === 'report' ? (
              <ReportView s={s} o={o} change={change} />
            ) : page === 'promotions' ? (
              <Promotions s={s} o={o} change={change} />
            ) : (
              <DepartmentDesk d={page} s={s} o={o} change={change} />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
