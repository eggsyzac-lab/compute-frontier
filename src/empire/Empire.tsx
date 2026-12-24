import { useState } from 'react'
import {
  BadgeCheck,
  Building2,
  Globe2,
  History,
  Landmark,
  Mic2,
  Radio,
  ShieldCheck,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { countryById } from '../business'
import { networks, totalFollowers } from '../social'
import { money, dateLabel } from '../ui/shared'
import { market } from './market'
import {
  type Decision,
  conferences,
  directorPay,
  empireEffects,
  executives,
  formats,
  manage,
  newEmpire,
  roles,
  royalty,
  takeoverLimit,
  targetPrice,
  tender,
  votes,
} from '.'
import './empire.css'

type Props = {
  s: GameState
  update: (action: (draft: GameState) => string | void) => void
  initial?: string
}
const tabs = [
  ['board', 'Board', Landmark],
  ['markets', 'Markets', Globe2],
  ['events', 'Events', Mic2],
  ['history', 'History', History],
] as const
const count = (n: number) => n.toLocaleString('en-US')
const pct = (n: number) => Math.round(n * 100) + '%'
export default function Empire({ s, update, initial }: Props) {
  const p = s.empire ?? newEmpire()
  const [tab, setTab] = useState(
    tabs.find((t) => t[0] === initial)?.[0] ?? (p.bid ? 'markets' : p.leakUntil > s.day ? 'events' : 'board'),
  )
  const [quote, setQuote] = useState<{ name: string; amount: number } | null>(null)
  const cycle = market(s)
  const b = s.business
  const costs = empireEffects(s)
  const buyback = tender(s)
  const act = (a: Decision) => {
    setQuote(null)
    update((g) => manage(g, a))
  }
  const confirm = (name: string, amount: number) => {
    if (quote?.name !== name || amount > quote.amount) return setQuote({ name, amount })
    act(
      name === 'buyback'
        ? { type: 'tender', max: quote.amount }
        : { type: 'acquire', target: name, max: quote.amount },
    )
  }
  const label = (name: string) => (quote?.name === name ? 'Confirm' : 'Buy')
  const event = p.event
  const peak = Math.max(1, ...p.history.map((x) => x.users))
  const trends = networks
    .flatMap((app) => s.social.channels[app].posts.map((post) => ({ app, post })))
    .filter((x) => x.post.mentions && x.post.day > s.day - 10)
    .sort((a, b) => b.post.views - a.post.views)
    .slice(0, 3)
  return (
    <div className="em-page">
      <nav aria-label="Company strategy">
        {tabs.map(([id, name, Icon]) => (
          <button
            key={id}
            aria-pressed={id === tab}
            onClick={() => {
              setTab(id)
              setQuote(null)
            }}
          >
            <Icon size={15} />
            {name}
            {((id === 'events' && (event || p.leakUntil > s.day)) || (id === 'markets' && p.bid)) && <i />}
          </button>
        ))}
      </nav>
      <div className="em-scroll" key={tab}>
        {b.removed && (
          <article className="em-alert">
            Your interim CEO holds signing authority. Regain the CEO seat at 45% confidence in Investors.
          </article>
        )}
        {tab === 'board' && (
          <>
            <article className="em-lead">
              <Landmark />
              <div>
                <strong>
                  {s.founder.ceo} · {b.removed ? 'Founder' : 'CEO'}
                </strong>
                <p>
                  {b.equity}% ownership · {b.confidence}% board confidence · {money(costs.expenses)}/mo
                  leadership payroll
                </p>
              </div>
            </article>
            <h3>Executive appointments</h3>
            <p>
              Each appointment costs one month of pay up front, then the listed monthly salary. Releasing a
              director is free.
            </p>
            <div className="em-grid">
              {roles.map((role) => {
                const person = executives[role],
                  hired = p.team.includes(role)
                return (
                  <article key={role}>
                    <small>
                      {role} · {money(person.salary)}/mo
                    </small>
                    <strong>{person.name}</strong>
                    <p>{person.effect}</p>
                    <button
                      disabled={b.removed}
                      className={hired ? '' : 'em-bright'}
                      onClick={() => act({ type: 'exec', role })}
                    >
                      {hired ? 'Release' : 'Appoint'} {role}
                    </button>
                  </article>
                )
              })}
            </div>
            <h3>
              Regional directors · {p.directors.length} / {b.offices.length}
            </h3>
            <p>
              Open regional offices on the Company world map. Each director adds four growth points and one
              proxy vote.
            </p>
            {b.offices.map((id) => {
              const c = countryById(id)
              return (
                <article className="em-line" key={id}>
                  <Building2 size={18} />
                  <div>
                    <strong>{c.city}</strong>
                    <p>
                      {c.name} · {money(directorPay(id))}/mo
                    </p>
                  </div>
                  <button disabled={b.removed} onClick={() => act({ type: 'director', id })}>
                    {p.directors.includes(id) ? 'Release' : 'Appoint'}
                  </button>
                </article>
              )
            })}
          </>
        )}
        {tab === 'markets' && (
          <>
            {p.bid && (
              <article className="em-alert">
                <strong>
                  {p.bid.name} wants your seat · {p.bid.deadline - s.day} days left
                </strong>
                <p>
                  Defend the company by {dateLabel(p.bid.deadline)} to keep your CEO position. Founder stake,
                  confidence, executives and directors contribute votes.
                </p>
                <div className="em-inline">
                  <button disabled={votes(s) < 51} onClick={() => act({ type: 'defend', by: 'vote' })}>
                    Vote · {votes(s)} / 51
                  </button>
                  <button onClick={() => act({ type: 'defend', by: 'legal' })}>
                    Legal defense · {money(p.bid.fee)}
                  </button>
                </div>
              </article>
            )}
            <article className="em-lead">
              <TrendingUp />
              <div>
                <strong>
                  {cycle.name}
                  {cycle.active ? ' · ' + cycle.next + ' in ' + cycle.remaining + 'd' : ''}
                </strong>
                <p>
                  {cycle.active
                    ? 'Equity ' +
                      pct(cycle.price) +
                      ' · Demand ' +
                      pct(cycle.demand + 1) +
                      ' · Energy ' +
                      pct(cycle.power)
                    : 'An IPO or one million users exposes the company to 30-day market cycles.'}
                </p>
              </div>
            </article>
            <article className="em-line">
              <div>
                <strong>Share buyback · {b.equity}% founder stake</strong>
                <p>
                  {b.listingDay
                    ? 'Retire 2% of outstanding shares at a 3% premium. New ownership ' +
                      buyback.equity +
                      '%.'
                    : 'List the company in Investors to authorize buybacks.'}
                </p>
              </div>
              <button
                disabled={b.removed || !b.listingDay || buyback.equity > 95}
                onClick={() => confirm('buyback', buyback.cost)}
              >
                {label('buyback')} · {money(buyback.cost)}
              </button>
            </article>
            <p>
              Listed founders with less than 50% ownership and less than 65% confidence face proxy battles in
              recessions.
            </p>
            <h3>
              Subsidiaries · {p.holdings.length} / {takeoverLimit} · {money(costs.income)}/mo
            </h3>
            {p.holdings.map((h) => (
              <article key={h.name} className="em-line">
                <ShieldCheck size={18} />
                <div>
                  <strong>{h.name}</strong>
                  <p>{h.model}</p>
                </div>
                <small>+{money(royalty(h.value, s))}/mo</small>
              </article>
            ))}
            <h3>Rival buyouts</h3>
            <p>
              Quotes include a 25% premium and the value of audience distribution. Royalties follow the market.
              A new lab joins Arena after each takeover. Manage the acquired brand in AI rivals → Group.
            </p>
            <div className="em-grid">
              {s.rivals.map((r) => {
                const { value, cost } = targetPrice(s, r)
                return (
                  <article key={r.name}>
                    <small>{r.scores.elo} ELO</small>
                    <strong>{r.name}</strong>
                    <p>
                      {r.model} · {money(royalty(value, s))}/mo royalties
                    </p>
                    <button
                      className="em-bright"
                      disabled={b.removed || p.holdings.length >= takeoverLimit}
                      onClick={() => confirm(r.name, cost)}
                    >
                      {label(r.name)} · {money(cost)}
                    </button>
                  </article>
                )
              })}
            </div>
          </>
        )}
        {tab === 'events' && (
          <>
            {p.leakUntil > s.day && (
              <article className="em-alert">
                <strong>Prototype leaked · {p.leakUntil - s.day} days left</strong>
                <p>Address the story across your accounts to restore seven reputation points.</p>
                <button onClick={() => act({ type: 'respond' })}>Publish CEO response</button>
              </article>
            )}
            {event ? (
              <article className="em-live">
                <small>
                  <Radio size={15} /> ON AIR · DAY {s.day - event.start + 1} / 3
                </small>
                <strong>
                  {conferences[event.format].name} · {event.model}
                </strong>
                <p>
                  {count(event.viewers)} viewers ·{' '}
                  {event.mode
                    ? event.mode === 'demo'
                      ? 'Live demo'
                      : 'Audience Q&A'
                    : 'Choose your segment'}
                </p>
                <div className="em-chat">
                  {event.mode === 'demo' ? (
                    <>
                      <b>@theobuilds</b> Can you try a harder coding problem?
                    </>
                  ) : event.mode === 'qa' ? (
                    <>
                      <b>@datawithsana</b> What did you learn from the safety tests?
                    </>
                  ) : (
                    <>
                      <b>@piaframes</b> Watching from Accra. Will you show the new model live?
                    </>
                  )}
                </div>
                <p>Close Global and run the clock to continue the stream.</p>
                {!event.mode && (
                  <div className="em-inline">
                    <button disabled={b.removed} onClick={() => act({ type: 'stage', mode: 'demo' })}>
                      Demo · +35% reach
                    </button>
                    <button disabled={b.removed} onClick={() => act({ type: 'stage', mode: 'qa' })}>
                      Q&A · +5 reputation
                    </button>
                  </div>
                )}
              </article>
            ) : (
              <article className="em-lead">
                <BadgeCheck />
                <div>
                  <strong>{s.founder.ceo} · CEO broadcast</strong>
                  <p>
                    {count(totalFollowers(s.social))} followers · {s.social.reputation}% reputation
                  </p>
                </div>
              </article>
            )}
            <h3>
              Book a conference
              {p.nextEvent > s.day ? ' · ' + (p.nextEvent - s.day) + 'd until next booking' : ''}
            </h3>
            <p>
              Three-day programs run on game time. Uptime and enabled plans affect signups. Your social
              accounts carry the recap.
            </p>
            <div className="em-grid">
              {formats.map((format) => {
                const c = conferences[format]
                return (
                  <article key={format}>
                    <strong>{c.name}</strong>
                    <p>{c.detail}</p>
                    <button
                      className="em-bright"
                      disabled={b.removed || !!event || s.day < p.nextEvent}
                      onClick={() => act({ type: 'conference', format })}
                    >
                      Book · {money(c.cost)}
                    </button>
                  </article>
                )
              })}
            </div>
            <h3>Trending mentions · last ten days</h3>
            {trends.length === 0 && <p>Launch a model or book a conference to start the conversation.</p>}
            {trends.map(({ app, post }) => (
              <article key={post.id}>
                <small>
                  {app} · #{post.tag} · {count(post.views)} views
                </small>
                <p>{post.text}</p>
              </article>
            ))}
          </>
        )}
        {tab === 'history' && (
          <>
            <article className="em-lead">
              <Trophy />
              <div>
                <strong>
                  {s.founder.name} · Day {count(s.day)}
                </strong>
                <p>
                  Founded in {countryById(s.founder.country).city} by {s.founder.ceo}
                </p>
              </div>
            </article>
            <h3>Milestones · {p.awards.length}</h3>
            <div className="em-grid">
              {p.awards.map((x) => (
                <article key={x.text}>
                  <small>{dateLabel(x.day)}</small>
                  <strong>{x.text}</strong>
                </article>
              ))}
            </div>
            {!p.awards.length && (
              <p>Milestones start recording at your first monthly report or first executive decision.</p>
            )}
            <h3>Growth · 30-day statements</h3>
            {p.history.length ? (
              <>
                <div className="em-chart" aria-label="Users over the last 24 statements">
                  {[...p.history].reverse().map((m) => (
                    <i style={{ height: pct(m.users / peak) }} key={m.day} />
                  ))}
                </div>
                <div className="em-report">
                  <b>Day</b>
                  <b>Users</b>
                  <b>MRR</b>
                  <b>Profit</b>
                </div>
                {p.history.map((m) => (
                  <div key={m.day} className="em-report">
                    <span>{m.day}</span>
                    <span>{count(m.users)}</span>
                    <span>{money(m.mrr)}</span>
                    <span>{money(m.profit)}</span>
                  </div>
                ))}
              </>
            ) : (
              <p>First report due on day {s.day + 30 - (s.day % 30)}.</p>
            )}
            <h3>Decision log</h3>
            {p.journal.map((j, i) => (
              <article key={i}>
                <small>{dateLabel(j.day)}</small>
                <p>{j.text}</p>
              </article>
            ))}
            {!p.journal.length && <p>Appointments, buyouts and event results will appear here.</p>}
          </>
        )}
      </div>
    </div>
  )
}
