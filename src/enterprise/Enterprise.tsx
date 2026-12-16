import { useState, type CSSProperties, type ReactNode } from 'react'
import {
  Activity,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CarFront,
  Check,
  ChevronRight,
  CircleAlert,
  Clock3,
  Cloud,
  FileSignature,
  Handshake,
  History,
  Landmark,
  RadioTower,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react'
import { stats } from '../sim/metrics'
import type { GameState, Stats } from '../sim/types'
import { dateLabel, money } from '../ui/shared'
import {
  accept,
  cancel,
  defaultOffer,
  emptyEnterprise,
  enterpriseEffects,
  equivalent,
  qualify,
  submit,
  termDays,
  terms,
  toggleRenew,
  withdraw,
  type Deal,
  type Offer,
} from './index'
import {
  buyers,
  customers,
  sectors,
  stages,
  delivery,
  levels,
  type Customer,
  type Package,
  type Sector,
} from './catalog'
import './enterprise.css'

type Props = {
  s: GameState
  update: (action: (draft: GameState) => string | void) => void
  initial?: string
}
const tabs = [
  ['market', 'Clients', BriefcaseBusiness],
  ['bids', 'Bids', Clock3],
  ['active', 'Contracts', Handshake],
  ['reports', 'Results', History],
] as const
type Tab = (typeof tabs)[number][0]
const badges = {
  phones: Smartphone,
  tech: Sparkles,
  cloud: Cloud,
  government: Landmark,
  telco: RadioTower,
  bank: Building2,
  auto: CarFront,
  business: BriefcaseBusiness,
}
const colors = ['#68ddff', '#bdadff', '#65f2cb', '#ffba87', '#efa3dc', '#92baff']
const hue = (c: Customer) => ({ '--buyer': colors[customers.indexOf(c) % colors.length] }) as CSSProperties
const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format
const exact = (n: number) => n.toLocaleString('en-US')

function Triplet({ data }: { data: [string, ReactNode][] }) {
  return (
    <div className="ent3-stats">
      {data.map(([key, value]) => (
        <div key={key}>
          <small>{key}</small>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
}
function Options({
  label,
  choices,
  value,
  set,
}: {
  label: string
  choices: readonly string[]
  value: number
  set: (v: Package) => void
}) {
  return (
    <div className="ent3-options" role="group" aria-label={label}>
      <small>{label}</small>
      {choices.map((name, i) => (
        <button key={name} aria-pressed={i === value} onClick={() => set(i as Package)}>
          {name}
        </button>
      ))}
    </div>
  )
}
function Profile({ c }: { c: Customer }) {
  const Icon = badges[c.sector]
  return (
    <div className="ent3-profile" style={hue(c)}>
      <div>
        <small>{sectors[c.sector].label} · Simulated tender</small>
        <h2>{c.name}</h2>
        <p>{c.need}</p>
      </div>
      {c.sector === 'phones' ? (
        <div aria-hidden className="ent3-phone">
          <Sparkles />
          <span />
          <span />
        </div>
      ) : (
        <Icon aria-hidden />
      )}
    </div>
  )
}

function Economics({ s, p }: { s: GameState; p: Offer }) {
  const t = terms(p)
  return (
    <div className="ent3-block">
      <Triplet
        data={[
          ['Monthly fee', money(t.fee)],
          ['Support / mo', money(t.expenses)],
          ['Contract value', money((t.fee * termDays(p)) / 30)],
        ]}
      />
      <Triplet
        data={[
          ['Integration', money(t.setup)],
          ['Required uptime', t.sla + '%'],
          ['Penalty / day', money(Math.ceil(t.penalty / 30))],
        ]}
      />
      <p>
        {exact(equivalent(s, p))} tokens/s of primary capacity · {termDays(p)} days
      </p>
    </div>
  )
}
function Quote({ s, c, m, update, onSent }: Props & { c: Customer; m: Stats; onSent: () => void }) {
  const [p, setP] = useState(() => defaultOffer(c, s.liveId))
  const patch = (change: Partial<Offer>) => setP((prev) => ({ ...prev, ...change }))
  const q = qualify(s, p, m)
  const t = terms(p)
  const { unit } = sectors[c.sector]
  const workload = equivalent(s, p)
  const forecast =
    q.margin >= 0
      ? 'Leading bid'
      : q.margin >= -15 && p.price + q.margin >= 75
        ? 'Expect a counteroffer'
        : 'Rival ahead'
  return (
    <>
      <Profile c={c} />
      <div className="ent3-block">
        <Options label="Deployment" choices={stages} value={p.stage} set={(stage) => patch({ stage })} />
        <Triplet
          data={[
            [unit, short(t.seats)],
            ['Monthly fee', money(t.fee)],
            ['Term', termDays(p) + ' days'],
          ]}
        />
        <label className="ent3-flex">
          <small>Client model</small>
          <select
            aria-label="Client model"
            value={p.model}
            onChange={(e) => patch({ model: Number(e.target.value) })}
          >
            {!s.liveId && <option value={0}>Launch a model first</option>}
            {s.models.map((x) => (
              <option value={x.id} key={x.id}>
                {x.name} · {x.size} · {x.scores.elo} Elo
              </option>
            ))}
          </select>
        </label>
        <p>
          {c.focus} preferred · {t.elo}+ Elo{' '}
          {q.fit && s.liveId > 0 && <b className="ent3-ok"> · Specialty match</b>}
        </p>
        {c.sector === 'phones' && (
          <>
            <Options
              label="Integration"
              choices={delivery}
              value={p.route}
              set={(route) => patch({ route })}
            />
            <p>
              {
                [
                  'Serve every request from your data centers at the full license price.',
                  'Use FP8. Handsets share the work, cutting server traffic by 54% for 77% of the license price.',
                  'Load 7B or 70B with INT4 on phones. Cloud fallback uses 12% of server traffic and earns 49% of the license price.',
                ][p.route]
              }
            </p>
          </>
        )}
      </div>
      <div className="ent3-block">
        <div className="ent3-flex">
          <h3>
            <FileSignature /> Negotiate
          </h3>
          <b>{money(t.fee)} / mo</b>
        </div>
        <div className="ent3-range">
          <button
            aria-label="Lower price"
            disabled={p.price === 75}
            onClick={() => patch({ price: p.price - 5 })}
          >
            −
          </button>
          <input
            type="range"
            aria-label="Price against target"
            min="75"
            max="125"
            step="5"
            value={p.price}
            onChange={(e) => patch({ price: Number(e.target.value) })}
          />
          <button
            aria-label="Raise price"
            disabled={p.price === 125}
            onClick={() => patch({ price: p.price + 5 })}
          >
            +
          </button>
        </div>
        <p>
          {p.price}% of target · {money(t.base)} base monthly budget before service and delivery adjustments.
        </p>
        <Options
          label="Uptime SLA"
          choices={levels.map((_, i) => terms({ ...p, service: i as Package }).sla + '%')}
          value={p.service}
          set={(service) => patch({ service })}
        />
        <p>
          {levels[p.service]} · Higher guarantees improve your bid and fee, with stricter uptime and larger
          service penalties.
        </p>
        <div className="ent3-flex">
          <b className={q.margin >= 0 ? 'ent3-ok' : 'ent3-warn'}>{forecast}</b>
          <span>Review in {p.stage + 1}d</span>
        </div>
        <div className="ent3-vs">
          <div style={{ width: (100 * q.score) / (q.score + q.opponent) + '%' }} />
        </div>
        <div className="ent3-flex">
          <span>
            Your score <b>{q.score}</b>
          </span>
          <span>
            {q.rival} <b>{q.opponent}</b>
          </span>
        </div>
        <p>
          Win ties. A shortfall of up to 15 points may bring a lower counteroffer. A stronger model, tighter
          SLA or lower price improves your score.
        </p>
      </div>
      <Economics s={s} p={p} />
      <div className="ent3-block">
        <h3>
          <Activity /> Capacity check
        </h3>
        <p>
          Your client model needs {exact(workload)} of {exact(Math.max(0, q.available))} spare tokens/s after
          pending bids.
        </p>
        <div className="ent3-bar">
          <div
            className={workload > q.available ? 'red' : ''}
            style={{ width: Math.min(100, (100 * workload) / Math.max(1, q.available)) + '%' }}
          />
        </div>
        {q.errors.length ? (
          q.errors.map((x) => (
            <div key={x} className="ent3-error">
              <CircleAlert />
              {x}
            </div>
          ))
        ) : (
          <div className="ent3-ok ent3-error">
            <Check />
            Qualified for this rollout
          </div>
        )}
        <p>
          Integration costs {money(t.setup)} only if awarded. Cash, team and available capacity are checked
          again on decision day. Resume the clock to progress.
        </p>
        <button
          type="button"
          className="ent3-cta"
          disabled={!!q.errors.length}
          onClick={() => {
            update((draft) => submit(draft, p))
            onSent()
          }}
        >
          Submit bid · {money(t.fee)}/mo
        </button>
      </div>
      <p>
        Simulation only. Brand names illustrate fictional customers. All programs, volumes and prices are
        invented for play.
      </p>
    </>
  )
}

function Agreement({ s, c, m, d, update }: Props & { c: Customer; m: Stats; d: Deal }) {
  const [confirm, setConfirm] = useState(false)
  const t = terms(d),
    end = d.start + termDays(d)
  const age = s.day - d.start
  const unit = sectors[c.sector].unit
  return (
    <>
      <Profile c={c} />
      <div className="ent3-block">
        <h3>
          <BadgeCheck />
          {stages[d.stage]} · {short(t.seats)} {unit}
        </h3>
        <p>
          {s.models.find((x) => x.id === d.model)?.name} · {delivery[d.route]} · {levels[d.service]}
        </p>
        <div className="ent3-flex">
          <b>{end - s.day} days left</b>
          <span>Ends {dateLabel(end)}</span>
        </div>
        <div className="ent3-bar">
          <div style={{ width: (age / termDays(d)) * 100 + '%' }} />
        </div>
        <Triplet
          data={[
            ['Uptime', m.uptime + '%'],
            ['SLA', t.sla + '%'],
            ['Breach days', d.misses],
          ]}
        />
        {m.uptime < t.sla ? (
          <div className="ent3-error">
            <CircleAlert />
            Restore inference to stop service penalties.
          </div>
        ) : (
          <div className="ent3-error ent3-ok">
            <ShieldCheck />
            Meeting the uptime target
          </div>
        )}
        <p>{d.streak} consecutive breach days. Five in a row ends the agreement and damages trust.</p>
      </div>
      <Economics s={s} p={d} />
      <div className="ent3-block">
        <h3>Renewal</h3>
        <p>
          Complete the term with {Math.floor(termDays(d) * 0.05)} or fewer breach days to earn{' '}
          {4 + d.stage * 2} trust and qualify for renewal. Let the term expire to bid for a larger rollout.
        </p>
        <button
          type="button"
          className="ent3-toggle"
          role="switch"
          aria-checked={d.renew}
          onClick={() => update((v) => toggleRenew(v, c.id))}
        >
          Auto-renew on the same terms<span>{d.renew ? 'On' : 'Off'}</span>
        </button>
        {confirm && <p>Ending early costs {money(Math.ceil(t.fee / 4))} and up to four trust points.</p>}
        <div className="ent3-row">
          {confirm && (
            <button className="ent3-neutral" onClick={() => setConfirm(false)}>
              Keep contract
            </button>
          )}
          <button
            className="ent3-cancel"
            onClick={() => (confirm ? update((v) => cancel(v, c.id)) : setConfirm(true))}
          >
            {confirm ? 'Confirm termination' : 'End contract early'}
          </button>
        </div>
      </div>
    </>
  )
}

function Review({ s, c, m, update, show }: Props & { c: Customer; m: Stats; show: () => void }) {
  const b = s.enterprise!.bids.find((x) => x.client === c.id)!
  const t = terms(b)
  const { errors } = qualify(s, b, m)
  return (
    <>
      <Profile c={c} />
      <div className="ent3-block">
        <h3>
          <Clock3 />
          {b.counter ? 'Counteroffer' : 'Under review'} · {b.due - s.day}d left
        </h3>
        <p>
          {stages[b.stage]} · {short(t.seats)} {sectors[c.sector].unit} · {delivery[b.route]} with{' '}
          {s.models.find((x) => x.id === b.model)?.name}
        </p>
        {b.counter ? (
          <p>
            Match the competing offer from {b.rival} at {money(t.fee)} per month. Accept before{' '}
            {dateLabel(b.due)}.
          </p>
        ) : (
          <p>
            Decision on {dateLabel(b.due)}. Return to your lab and resume the clock.{' '}
            {b.margin >= 0 ? 'Your offer leads the contest.' : b.rival + ' has a stronger offer.'}
          </p>
        )}
      </div>
      <Economics s={s} p={b} />
      <div className="ent3-block">
        {errors.map((x) => (
          <div key={x} className="ent3-error">
            <CircleAlert />
            {x}
          </div>
        ))}
        {b.counter && (
          <button
            className="ent3-cta"
            disabled={!!errors.length}
            onClick={() => {
              update((v) => accept(v, c.id))
              show()
            }}
          >
            Accept counteroffer · {money(t.setup)} setup
          </button>
        )}
        <button className="ent3-neutral" onClick={() => update((v) => withdraw(v, c.id))}>
          {b.counter ? 'Decline offer' : 'Withdraw bid'}
        </button>
      </div>
    </>
  )
}

export default function Enterprise({ s, update, initial }: Props) {
  const e = s.enterprise ?? emptyEnterprise()
  const m = stats(s)
  const [tab, go] = useState<Tab>(tabs.find((x) => x[0] === initial)?.[0] ?? 'market')
  const [sector, setSector] = useState<Sector | 'all'>(
    initial === 'government' || initial === 'phones' ? initial : 'all',
  )
  const [selected, select] = useState('')
  const items =
    tab === 'bids'
      ? e.bids.map((b) => buyers.get(b.client)!)
      : tab === 'active'
        ? e.deals.map((b) => buyers.get(b.client)!)
        : customers.filter((c) => sector === 'all' || c.sector === sector)
  const c = items.find((v) => v.id === selected) ?? items[0]
  const deal = c && e.deals.find((d) => d.client === c.id)
  const bid = c && e.bids.find((d) => d.client === c.id)
  const effects = enterpriseEffects(s, m.uptime)
  const users = e.deals.reduce((n, x) => n + terms(x).seats, 0)
  const active = tab === 'active'
  return (
    <div className="ent3">
      <div className="ent3-tabs">
        {tabs.map(([id, name, Icon]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => go(id)}>
            <Icon />
            {name}
            {(id === 'bids' || id === 'active') && <b>{id === 'bids' ? e.bids.length : e.deals.length}</b>}
          </button>
        ))}
        <span>
          <ShieldCheck />
          Trust {e.trust}
        </span>
      </div>
      {tab === 'reports' ? (
        <div className="ent3-scroll">
          <div className="ent3-stack">
            <div className="ent3-block">
              <h3>
                <Activity /> Partner network
              </h3>
              <Triplet
                data={[
                  ['MRR', money(effects.income)],
                  ['Support / mo', money(effects.expenses)],
                  ['Fines today', money(Math.ceil(effects.penalties / 30))],
                ]}
              />
              <Triplet
                data={[
                  ['Contracts won', e.wins],
                  ['Terms served', e.completed],
                  ['Active licenses', short(users)],
                ]}
              />
              <p>
                Licenses are separate from consumer subscriptions. {exact(effects.demand)} tokens/s are
                committed across {e.deals.length} agreements. Revenue and costs accrue daily.
              </p>
            </div>
            <div className="ent3-block">
              <h3>
                <History /> Client history
              </h3>
              {!e.log.length && (
                <p>
                  Bid for a pilot in Clients to begin. You’ll see decisions, renewals and service incidents
                  here.
                </p>
              )}
              {e.log.map((item, i) => (
                <p key={i} className="ent3-entry">
                  <b className={item.bad ? 'ent3-warn' : 'ent3-ok'}>{dateLabel(item.day)}</b>
                  {item.text}
                </p>
              ))}
            </div>
          </div>
        </div>
      ) : !c ? (
        <div className="ent3-empty">
          <h3>{active ? 'No active contracts' : 'No bids awaiting a decision'}</h3>
          <p>
            {active
              ? 'Pilot agreements can open the door to larger deployments.'
              : 'Submit a proposal and return to the lab to run the clock.'}
          </p>
          <button className="ent3-cta" onClick={() => go('market')}>
            Explore {customers.length} clients
          </button>
        </div>
      ) : (
        <div className="ent3-split">
          <div className="ent3-list">
            {tab === 'market' ? (
              <select
                aria-label="Client sector"
                value={sector}
                onChange={(ev) => {
                  setSector(ev.target.value as Sector | 'all')
                  select('')
                }}
              >
                <option value="all">All sectors · {customers.length}</option>
                {Object.entries(sectors).map(([v, group]) => (
                  <option key={v} value={v}>
                    {group.label}
                  </option>
                ))}
              </select>
            ) : (
              <div className="ent3-summary">
                <small>{active ? 'Contract MRR' : 'Pending bids'}</small>
                <b>{active ? money(effects.income) : e.bids.length}</b>
              </div>
            )}
            <div className="ent3-scroll" key={tab + sector}>
              {items.map((item) => {
                const Icon = badges[item.sector]
                const signed = e.deals.find((p) => p.client === item.id)
                const proposal = e.bids.find((p) => p.client === item.id)
                return (
                  <button
                    className="ent3-client"
                    key={item.id}
                    style={hue(item)}
                    aria-pressed={item.id === c.id}
                    onClick={() => select(item.id)}
                  >
                    <i>
                      <Icon />
                    </i>
                    <span>
                      <b>{item.name}</b>
                      <small>
                        {signed
                          ? money(terms(signed).fee) + '/mo · Active'
                          : proposal
                            ? proposal.counter
                              ? 'Counteroffer'
                              : 'In review'
                            : 'Up to ' + short(item.thousands * 1000) + ' ' + sectors[item.sector].unit}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                )
              })}
            </div>
          </div>
          <div className="ent3-scroll" key={c.id + tab + (deal ? 'deal' : bid ? 'bid' : 'quote')}>
            <div className="ent3-stack">
              {deal ? (
                <Agreement s={s} update={update} d={deal} c={c} m={m} />
              ) : bid ? (
                <Review
                  s={s}
                  update={update}
                  c={c}
                  m={m}
                  show={() => {
                    select(c.id)
                    go('active')
                  }}
                />
              ) : (
                <Quote
                  s={s}
                  c={c}
                  update={update}
                  m={m}
                  onSent={() => {
                    select(c.id)
                    go('bids')
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
