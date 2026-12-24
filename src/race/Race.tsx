import { useState, useEffect, useRef, type ReactNode } from 'react'
import { BookOpen, ChevronLeft, Radio, Trophy, ArrowUpRight } from 'lucide-react'
import { capacity } from '../economy/rivals'
import { chiefs, strategies } from '../economy/profiles'
import { manage, targetPrice, royalty, takeoverLimit } from '../empire'
import type { GameState, Stats } from '../sim/types'
import { planPrices } from '../sim/metrics'
import { dateLabel, money } from '../ui/shared'
import {
  direct,
  pressure,
  league,
  marketShare,
  inferred,
  deskFee,
  specialties,
  pendingName,
  estimate,
  strategy,
  responseQuote,
  raceFeed,
  type Response,
} from '.'
import { cycle, salary, integrate } from './group'
import './race.css'

type Change = (d: GameState) => string | void
type Props = {
  s: GameState
  m: Stats
  go: (key: string, detail?: string) => void
  initial?: string
  update: (change: Change) => void
  close: () => void
  guide: (topic: string) => void
}
const tabs = ['Compare', 'Launches', 'Respond', 'Group', 'Pressure'] as const
type Page = (typeof tabs)[number]
const press = [
  [0, 'Quiet'],
  [0.5, 'Friendly'],
  [1, 'Standard'],
  [2, 'Fierce'],
] as const
const compact = (n: number) => money(n).replace('$', '')
const fmt = (n: number) => n.toLocaleString('en-US')
// Compare plans on the simulator's 0.18 token/s, 30-day Pro usage basis.
const equivalent = (price: number) => +((price * 1e6) / (0.18 * 30 * 86400)).toFixed(2)
const eventLabel = (k: string) =>
  k === 'teaser' ? 'Preview' : k === 'patch' ? 'Update' : k === 'delay' ? 'Delayed' : 'Release'

function Confirm({
  cancel,
  accept,
  children,
}: {
  cancel: () => void
  accept: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog className="race-prompt" onCancel={cancel} ref={ref} aria-label="Review action">
      <h3>Review action</h3>
      {children}
      <div className="r46-flex">
        <button onClick={cancel} autoFocus>
          Cancel
        </button>
        <button className="r46-main" onClick={accept}>
          Confirm
        </button>
      </div>
    </dialog>
  )
}
export default function Race({ s, m, update, go, initial, close, guide }: Props) {
  const [start, name, savedSort] = initial?.startsWith('46|') ? initial.slice(3).split('|') : [initial, initial]
  const [tab, page] = useState<Page>(tabs.find((t) => t.toLowerCase() === start?.toLowerCase()) ?? 'Compare')
  const [sort, sortBy] = useState(savedSort ?? 'Elo')
  const [focus, select] = useState(name)
  const [prompt, ask] = useState<{ body: ReactNode; change: Change } | null>(null)
  const scroll = useRef<HTMLElement>(null)
  const a = s.race,
    e = s.economy
  const rows = league(s).sort((x, y) =>
    sort === 'Reach'
      ? y.users - x.users
      : sort === 'Next'
        ? (estimate(s, x.index) ?? 1e8) - (estimate(s, y.index) ?? 1e8)
        : y.elo - x.elo,
  )
  const row = rows.find((x) => x.name === focus) ?? rows[0]
  const i = row.index,
    r = s.rivals[i],
    run = a?.runs[i],
    l = e?.labs[i],
    p = chiefs[i]
  const matched = l && r.name === l.name
  const due = matched ? estimate(s, i) : undefined
  const cost = targetPrice(s, r)
  const entries = raceFeed(s)
  const feed = entries.filter((x) => ['release', 'delay', 'teaser', 'patch'].includes(x.kind))
  const mine = m.live.scores,
    theirs = r.scores
  const own = inferred(mine, m.live.specialty),
    projected = inferred(theirs, specialties[i])
  const active = a?.response && a.response.until > s.day ? a.response : null
  const compare = (next: string) => {
    select(next)
    page('Compare')
    scroll.current?.scrollTo(0, 0)
  }
  const change = (next: Page) => {
    page(next)
    scroll.current?.scrollTo(0, 0)
  }
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('cf:detail', { detail: '46|' + tab + '|' + row.name + '|' + sort }))
  }, [tab, row.name, sort])
  function metric(label: string, ours: number, them: number, max = 100) {
    return (
      <div className="r46-metric" key={label}>
        <span>{label}</span>
        <b>{m.live.id ? ours : '—'}</b>
        <div>
          <i style={{ width: Math.min(100, (ours / max) * 100) + '%' }} />
          <i style={{ width: Math.min(100, (them / max) * 100) + '%' }} />
        </div>
        <strong>{them}</strong>
      </div>
    )
  }
  const blocked = (s.council?.industry?.openUntil ?? 0) > s.day
  const currentLabel = press.find(([level]) => level === e?.competition)?.[1] ?? 'Scenario'
  return (
    <div className="race46">
      <header>
        <button onClick={close} aria-label="Back from AI rivals">
          <ChevronLeft />
        </button>
        <h2>AI rivals</h2>
        <span>{marketShare(s).toFixed(2)}% share</span>
        <nav data-nav-scroll>
          {tabs.map((t) => (
            <button key={t} aria-pressed={t === tab} onClick={() => change(t)}>
              {t}
            </button>
          ))}
        </nav>
        <button onClick={() => guide('99')} aria-label="AI rivals guide">
          <BookOpen />
        </button>
      </header>
      <div className="r46-split">
        <aside data-nav-scroll>
          <label>
            <Trophy size={15} /> {rows.length} labs{' '}
            <select aria-label="Sort labs" value={sort} onChange={(ev) => sortBy(ev.target.value)}>
              <option>Elo</option>
              <option>Reach</option>
              <option>Next</option>
            </select>
          </label>
          {rows.map((x, n) => (
            <button key={x.name} aria-pressed={x.index === i} onClick={() => compare(x.name)}>
              <small>{n + 1}</small>
              <span>
                {x.name}
                <small>{s.rivals[x.index].model}</small>
              </span>
              <strong>
                {sort === 'Elo'
                  ? x.elo
                  : sort === 'Reach'
                    ? compact(x.users)
                    : estimate(s, x.index)
                      ? estimate(s, x.index) + 'd'
                      : '—'}
              </strong>
            </button>
          ))}
        </aside>
        <main ref={scroll} data-nav-scroll>
          {!a && (
            <p className="r46-note">
              Resume for one day to open a field of 26 competitors. Current results are preserved.
            </p>
          )}
          {tab === 'Compare' && (
            <>
              <section className="r46-banner">
                <div>
                  <small>
                    {specialties[i]} · {p.strategy} · {row.share.toFixed(2)}% share
                  </small>
                  <h1>{r.name}</h1>
                  <p>
                    {r.model} · {compact(row.users)} users · Pro {money(r.price ?? 20)}/mo
                  </p>
                </div>
                <div className="r46-flex">
                  <button onClick={() => go('social', r.name)}>
                    <Radio size={16} /> Posts
                  </button>
                  <button className="r46-main" onClick={() => change('Respond')}>
                    Respond <ArrowUpRight size={16} />
                  </button>
                </div>
              </section>
              <div className="r46-key">
                <b>{m.live.id ? m.live.name + ' · ' + money(planPrices(s).pro) + '/mo' : 'No live model'}</b>
                <strong>{r.model}</strong>
              </div>
              {metric('Arena Elo', mine.elo, theirs.elo, 1950)}
              {metric('MMLU', mine.mmlu, theirs.mmlu)}
              {metric('SWE-Bench', mine.swe, theirs.swe)}
              {metric('GPQA', mine.gpqa, theirs.gpqa)}
              <details>
                <summary>Six estimated abilities</summary>
                {(Object.keys(projected) as (keyof typeof projected)[]).map((key) =>
                  metric(key, own[key], projected[key]),
                )}
                <p>Estimates combine general, coding and science scores with the model’s specialty.</p>
              </details>
              {matched && (
                <>
                  <details>
                    <summary>Service estimates</summary>
                    {metric('Trust', Math.round(s.social.reputation), Math.round(l.reputation))}
                    {metric(
                      'Uptime %',
                      +m.uptime.toFixed(1),
                      +(100 - Math.max(0, l.subscribers / capacity(l, i) - 0.85) * 15).toFixed(1),
                    )}
                    {metric(
                      'Context K',
                      m.live.profile?.context ?? 8,
                      Math.min(2048, 8 * 4 ** Math.min(4, Math.floor(l.generation / 5))),
                      2048,
                    )}
                    {metric(
                      '$/M tokens',
                      equivalent(planPrices(s).pro),
                      equivalent(l.price),
                      Math.max(50, equivalent(planPrices(s).pro), equivalent(l.price)),
                    )}
                    <p>
                      At local capacity, your service sends {compact(Math.round(m.tokens))} tokens/s. {r.name}{' '}
                      could send about {compact(Math.round(capacity(l, i) * 0.18))} tokens/s. Rival uptime and
                      context use seat load and generation. Token prices convert a Pro plan to one million
                      tokens at typical use.
                    </p>
                  </details>
                  <h3>
                    {p.leader} · {p.chip}
                  </h3>
                  <p>
                    {strategies[p.strategy]} {l.sites.length} sites serve {fmt(l.subscribers)} local paid seats.
                  </p>
                  {run && (
                    <>
                      <p>
                        {money(run.budget)}/mo research · {run.count} releases · {fmt(run.switched)} accounts
                        switched to this lab today.
                      </p>
                      <p>Recent models · {run.last.join(' / ')}</p>
                    </>
                  )}
                  <p>
                    {pendingName(s, i)} · {Math.floor(l.progress * 100)}% trained ·{' '}
                    {due ? 'about ' + due + ' days left' : 'pace pending'}
                  </p>
                  <progress max={1} value={l.progress} />
                  <div className="r46-flex">
                    <button onClick={() => change('Launches')}>Launch radar</button>
                    <button onClick={() => go('economy', 'rivals:' + r.name)}>Market data</button>
                    <button onClick={() => change('Group')}>Acquire lab</button>
                  </div>
                </>
              )}
              <p>
                Share compares your core accounts with rival audiences across licensees. All leaders, events,
                model names and scores are simulated, including those for real companies.
              </p>
            </>
          )}
          {tab === 'Launches' && (
            <>
              <div className="r46-key">
                <h2>Launch radar</h2>
                <button onClick={() => go('social', 'rivals')}>All posts</button>
              </div>
              {a && !a.desk && (
                <section className="r46-note">
                  <p>
                    Open a research desk for one fee. Forecast every funded model and get alerts when a close
                    competitor announces a launch.
                  </p>
                  <button
                    onClick={() =>
                      ask({
                        body: <p>Open the intelligence desk for {money(deskFee)} once?</p>,
                        change: (d) => direct(d, 'desk', deskFee),
                      })
                    }
                  >
                    Open desk · {money(deskFee)}
                  </button>
                </section>
              )}
              <p>
                {a?.desk
                  ? 'Forecasts use current training pace. Funding and shortages can change the date.'
                  : 'Only announced launch dates are shown here.'}
              </p>
              {a?.runs
                .map((line, j) => ({
                  line,
                  j,
                  days: a.desk ? estimate(s, j) : line.due ? line.due - s.day : undefined,
                }))
                .filter((x) => x.days !== undefined && x.line.name === s.rivals[x.j].name)
                .sort((x, y) => x.days! - y.days!)
                .map(({ line, j, days }) => (
                  <button key={line.name} className="r46-line" onClick={() => compare(line.name)}>
                    <span>
                      {line.name} · {pendingName(s, j)}
                      <small>
                        {line.due ? 'Announced' : 'Forecast'} · {Math.round(e!.labs[j].progress * 100)}% trained
                      </small>
                    </span>
                    <strong>{dateLabel(s.day + days!)}</strong>
                  </button>
                ))}
              <h3>Release log</h3>
              {!feed.length && <p>Labs will post once a trial reaches its first milestone.</p>}
              {feed.map((x) => (
                <button
                  className="r46-line"
                  key={x.id}
                  disabled={!rows.some((y) => x.name === y.name)}
                  onClick={() => compare(x.name)}
                >
                  <span>
                    {x.name} · {x.model}
                    <small>{x.text}</small>
                  </span>
                  <strong>
                    {eventLabel(x.kind)}
                    <small>{dateLabel(x.day)}</small>
                  </strong>
                </button>
              ))}
            </>
          )}
          {tab === 'Respond' && (
            <>
              <h2>Challenge {r.name}</h2>
              <p>
                {r.model} is priced at {money(r.price ?? 20)}.{' '}
                {m.live.id
                  ? Math.abs(mine.elo - theirs.elo) +
                    ' Elo ' +
                    (mine.elo >= theirs.elo ? 'behind' : 'ahead of') +
                    ' your live model.'
                  : 'Launch a model to compete.'}{' '}
                {fmt(a?.switched ?? 0)} accounts switched to competing labs today.
              </p>
              <div className="r46-flex">
                <button onClick={() => go('models')}>Launch or reprice</button>
                <button onClick={() => go('quick')}>Train</button>
                <button onClick={() => go('marketing')}>Campaign</button>
                <button onClick={() => go('social', r.name)}>Join discussion</button>
              </div>
              {active ? (
                <p className="r46-note">
                  {strategy[active.type].title} · {active.until - s.day} days left.
                </p>
              ) : (
                <h3>One response for 30 days</h3>
              )}
              {(Object.keys(strategy) as Response[]).map((type) => {
                const item = strategy[type],
                  price = responseQuote(s, type)
                return (
                  <button
                    key={type}
                    className="r46-line"
                    disabled={!!active || !a}
                    onClick={() =>
                      ask({
                        body: (
                          <p>
                            {item.title} for {money(price)}? {item.body} This covers the company for 30 days.
                          </p>
                        ),
                        change: (d) => direct(d, type, price),
                      })
                    }
                  >
                    <span>
                      {item.title}
                      <small>{item.body}</small>
                    </span>
                    <strong>{money(price)}</strong>
                  </button>
                )
              })}
              <p>
                Responses cover all rivals. Publishing evaluations and loyalty credits require a live model.
                Accelerating requires active training.
              </p>
            </>
          )}
          {tab === 'Group' && (
            <>
              <h2>Acquire {r.name}</h2>
              <p>
                Keep the brand, its models and its team. A new startup fills its Arena slot.{' '}
                {a
                  ? 'The quote includes a distribution premium.'
                  : 'Distribution premiums start when the new field opens.'}{' '}
                Royalties use local earnings value. Your shares settle tomorrow.
              </p>
              <button
                className="r46-main"
                disabled={blocked || !matched || (s.empire?.holdings.length ?? 0) >= takeoverLimit}
                onClick={() =>
                  ask({
                    body: (
                      <p>
                        Buy {r.name} for {fmt(cost.cost)} dollars? Its current model is {r.model}.{' '}
                        {cost.cost <= s.cash
                          ? 'Cash remaining · ' + money(s.cash - cost.cost)
                          : 'Shortfall · ' + money(cost.cost - s.cash)}
                        . This purchase is permanent.
                      </p>
                    ),
                    change: (d) => manage(d, { type: 'acquire', target: r.name, max: cost.cost }),
                  })
                }
              >
                Acquire · {money(cost.cost)}
              </button>
              {blocked && (
                <p className="r46-note">
                  The open access pledge pauses new purchases until {dateLabel(s.council!.industry!.openUntil!)}
                  .
                </p>
              )}
              <h3>
                Owned brands · {s.empire?.holdings.length ?? 0} / {takeoverLimit}
              </h3>
              <p>
                Independent teams release upgrades and grow royalty value by 1.5% on each of the first 12
                releases. Integration moves the latest model to your library and the lead to your payroll. It
                ends separate upgrades and preserves royalties.
              </p>
              {s.empire?.holdings.map((h) => (
                <section className="r46-note" key={h.name}>
                  <b>
                    {h.name} · {h.model}
                  </b>
                  <p>
                    {money(royalty(h.value, s))}/mo royalties ·{' '}
                    {!h.lab
                      ? 'Legacy license'
                      : h.lab.integrated
                        ? 'Integrated'
                        : h.lab.staff + ' staff · Next release ' + dateLabel(h.lab.date + cycle(h.lab))}
                  </p>
                  {h.lab && !h.lab.integrated && (
                    <button
                      onClick={() =>
                        ask({
                          body: (
                            <p>
                              Move {h.model} and its research lead to your company? Salary adds{' '}
                              {money(salary(h.lab!))}/mo. Independent upgrades end permanently.
                            </p>
                          ),
                          change: (d) => integrate(d, h.name, h.model),
                        })
                      }
                    >
                      Integrate · {money(salary(h.lab))}/mo
                    </button>
                  )}
                </section>
              ))}
            </>
          )}
          {tab === 'Pressure' && (
            <>
              <h2>Competition · {currentLabel}</h2>
              <p>
                Set launch pace, bidding pressure and subscriber switching. Quiet keeps the leaderboard active
                and disables direct switching and competing bids.
              </p>
              <div className="r46-flex">
                {press.map(([v, label]) => (
                  <button
                    key={v}
                    aria-pressed={e?.competition === v}
                    onClick={() =>
                      v === 2
                        ? ask({
                            body: (
                              <p>
                                Activate Fierce? After 30 days of negative cash, an interim CEO takes over. You
                                keep the company and can regain your seat in Investors.
                              </p>
                            ),
                            change: (d) => pressure(d, v),
                          })
                        : update((d) => pressure(d, v))
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="r46-note">
                {!a
                  ? 'Resume for a day to join the race.'
                  : s.day - a.since < 60
                    ? 'No extra switching for ' + (60 + a.since - s.day) + ' more days.'
                    : m.users < 10000
                      ? 'Switching starts at 10,000 core users.'
                      : 'Accounts won by rivals today · ' + fmt(a.switched)}
              </p>
              <p>
                Choose Fierce here to add bankruptcy protection. After 30 consecutive days below zero, an
                interim CEO takes over and your salary stops. Restore profit before the next board review, then
                call a reinstatement vote at 45% confidence.
              </p>
              {a?.insolvency !== undefined && (
                <p>Fierce cash rule active · {a.insolvency} / 30 days below zero.</p>
              )}
              {s.business.removed && <button onClick={() => go('investors')}>Open Investors</button>}
              <p>
                After 60 days, switching increases gradually over 120 days. Beginner guidance reduces this extra
                pressure by 65%. Good uptime, competitive prices, a strong sales team and loyal app users help
                retain customers. Ordinary churn and outages still apply.
              </p>
              <p>
                Labs invest actual revenue in models. Breakthroughs depend on hardware, research funding and
                available sites. A high-risk lab may spend extra to launch just before your scheduled event.
              </p>
            </>
          )}
        </main>
      </div>
      {prompt && (
        <Confirm
          cancel={() => ask(null)}
          accept={() => {
            update(prompt.change)
            ask(null)
          }}
        >
          {prompt.body}
        </Confirm>
      )}
    </div>
  )
}
