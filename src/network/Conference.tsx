import { useState, type CSSProperties } from 'react'
import { Radio, Tickets } from 'lucide-react'
import { dateLabel, money } from '../ui/shared'
import Mark from '../brand/Mark'
import { Avatar } from '../ui/Identity'
import { creators } from '../social'
import type { Props } from './Network'
import {
  keynote,
  keynoteError,
  portfolio,
  quote,
  question,
  venues,
  productions,
  hosts,
  guests,
  themes,
  type Keynote,
} from './index'

const sets = [
  ['#054c56', '#7dffe3'],
  ['#85382a', '#ffbe77'],
  ['#242561', '#a1bfff'],
]
function Stage({
  s,
  k,
  product,
  live,
  person,
}: {
  s: Props['s']
  k: Keynote
  product: string
  live: boolean
  person: string
}) {
  const [back, light] = sets[k.theme]
  return (
    <div className="nw-stage" style={{ '--set': back, '--light': light } as CSSProperties}>
      <div className="nw-feature">
        <Mark size={44} s={s} />
        <b>{k.title}</b>
        <span>{product}</span>
      </div>
      <svg className="nw-rig" viewBox="0 0 500 235" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="spot-nw" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={light} stopOpacity=".64" />
            <stop offset="1" stopColor={light} stopOpacity=".01" />
          </linearGradient>
          <linearGradient id="deck-nw" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#000" />
            <stop offset=".42" stopColor={back} />
            <stop offset="1" stopColor="#03071a" />
          </linearGradient>
        </defs>
        <path d="M0 169H500V235H0Z" fill="url(#deck-nw)" />
        {[0, 1].map((i) => (
          <g key={i} transform={i ? 'translate(500 0) scale(-1 1)' : ''}>
            <path
              d="M-5 0H73V169H-5M0 10L73 35L0 57L73 85L0 110L73 132L0 160"
              stroke={back}
              strokeWidth="4"
              fill="#050b15"
            />
            {Array.from({ length: 4 + k.venue }, (_, j) => (
              <rect
                key={j}
                x={8 + 9 * j}
                y={75 - 6 * j}
                width="6"
                height={76 + 6 * j}
                fill={light}
                opacity={0.18 + 0.083 * j}
              />
            ))}
            <path d="M0 171H68L115 201H250" stroke={light} fill="none" strokeWidth="2" />
            <g className="nw-beam">
              <path d="M65 5L74 5L244 200L80 200Z" fill="url(#spot-nw)" />
              {k.production > 0 && <path d="M143 5H151L99 205H-5Z" fill="url(#spot-nw)" />}
              {k.production === 2 && <path d="M36 5H48L140 200H50Z" fill="url(#spot-nw)" />}
            </g>
            <path d="M0 0H250V9H0Z" fill="#020816" />
            {Array.from({ length: 10 }, (_, j) => (
              <circle key={j} cx={19 + j * 24} cy="6" r="2" fill={light} />
            ))}
          </g>
        ))}
        {Array.from({ length: 15 + k.venue * 9 }, (_, j) => {
          const y = 210 + (j % 3) * 7
          return (
            <g
              key={j}
              transform={'translate(' + ((j * 179) % 500) + ' ' + y + ')'}
              opacity={0.78 + (j % 3) * 0.11}
              fill="#030914"
            >
              <circle r="7" stroke={back} cx="0" cy={j % 4} />
              <path d="M-14 37V17Q-14 6 0 6T14 17V37Z" />
              {j % 5 === 2 && <rect x="7" y="-7" fill={light} width="10" height="5" />}
            </g>
          )
        })}
      </svg>
      <div className="nw-presenter">
        <Avatar
          avatar={k.host === 0 ? s.founder.avatar : k.host === 1 ? 3 : 4}
          color={s.founder.color}
          size={38}
        />
        <span>{person}</span>
      </div>
      <span className="nw-live">
        <Radio />
        {live ? 'On air' : 'Preview'}
      </span>
    </div>
  )
}
export default function Conference({ s, m, update }: Props) {
  const products = portfolio(s)
  const event = s.network?.event
  const [k, setK] = useState<Keynote>(() => ({
    title: s.founder.name.slice(0, 30) + ' Connect',
    target: products.find((p) => p.model?.id === s.liveId)?.id ?? products[0]?.id ?? '',
    venue: 0,
    production: 0,
    press: 0,
    host: 0,
    theme: 0,
    demo: false,
    price: 20,
  }))
  const [confirm, setConfirm] = useState(false)
  const [archived, setArchived] = useState(false)
  const set = (next: Partial<Keynote>) => {
    setK({ ...k, ...next })
    setConfirm(false)
  }
  const chosen = products.find((p) => p.id === k.target)
  const fresh = chosen?.model && !chosen.model.release && s.liveId !== chosen.model.id
  const error = keynoteError(s, k)
  const bill = quote(k)
  const list = (key: 'venue' | 'production' | 'press' | 'host' | 'theme', label: string, items: string[]) => (
    <label>
      {label}
      <select aria-label={label} value={k[key]} onChange={(e) => set({ [key]: Number(e.target.value) })}>
        {items.map((item, i) => {
          const cost =
            quote({ ...k, [key]: i }) - quote({ ...k, [key]: 0 }) + (key === 'venue' ? venues[0].cost : 0)
          return (
            <option value={i} key={i}>
              {item}
              {cost ? ' · ' + money(cost) : ''}
            </option>
          )
        })}
      </select>
    </label>
  )
  const speaker = (h: number) =>
    h === 0
      ? s.founder.ceo
      : h === 1
        ? (s.staff.find((p) => p.role === 'research')?.name ?? hosts[1])
        : 'Mara & Theo'
  const show = !!event && (archived || event.day + 30 > s.day)
  if (show) {
    const e = event,
      open = e.day + 2 >= s.day
    const answers =
      e.choice === 'qa'
        ? ['Thanks for taking questions directly from our lab.', 'Can we keep the discussion going on Relay?']
        : e.choice === 'show'
          ? [
              e.encore ? 'That was the demo I came for.' : 'The screen froze midway through.',
              'Can we try the same input tomorrow?',
            ]
          : ['How does ' + e.name + ' handle peak traffic?', 'Can we see one more live example?']
    return (
      <section key="event" className="nw-show">
        <div className="nw-col">
          <h2>
            {open ? 'Developer conference' : 'Conference highlights'} · {dateLabel(e.day)}
          </h2>
          <Stage s={s} k={e} product={e.name} live={open} person={e.presenter} />
          <p>
            {venues[e.venue].name} · {productions[e.production].name} · {guests[e.press]}
            {e.demo ? ' · Live demo' : ''}
          </p>
          {answers.map((text, i) => (
            <div className="nw-reply" key={i}>
              <Avatar avatar={i + 1} color="#9c9cff" size={28} />
              <div>
                <b>{creators[i + 1][0]}</b>
                <div>{text}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="nw-col">
          <small>Production spend · {money(e.cost)}</small>
          <h2>{e.views.toLocaleString('en-US')} views</h2>
          <div className="nw-card">
            <b>
              {e.leads.toLocaleString('en-US')} new users · {e.sentiment}% opening approval
            </b>
            {e.debut && (
              <p>
                {e.name} launched commercially at ${e.price}/mo. The model launch report tracks its separate
                release audience.
              </p>
            )}
            {!!e.preorders && (
              <p>
                +{e.preorders.toLocaleString('en-US')} potential buyers per day through {dateLabel(e.until)}. Keep
                production stocked.
              </p>
            )}
            {!!e.installs && (
              <p>
                +{e.installs.toLocaleString('en-US')} users of {e.name}.
              </p>
            )}
            <p>
              {e.sentiment < 40
                ? 'The broadcast struggled. Check your inference capacity before the next event.'
                : e.sentiment >= 75
                  ? 'Strong reviews earned +3 trust.'
                  : 'Your broadcast reached the community.'}
            </p>
          </div>
          {!e.choice && open ? (
            <div className="nw-card">
              <b>One follow-up · until {dateLabel(e.day + 2)}</b>
              <p>
                Take questions for +3 trust or demo again for wider reach. A failed encore costs 6 trust. Aim for
                98% uptime with working inference.
              </p>
              <p>Now · {m.tokens ? m.uptime.toFixed(1) + '%' : 'no inference'}</p>
              <div className="nw-row">
                <button onClick={() => update((d) => question(d, 'qa'))}>Host Q&amp;A</button>
                <button className="nw-primary" onClick={() => update((d) => question(d, 'show'))}>
                  Encore demo
                </button>
              </div>
            </div>
          ) : (
            <p>
              {!e.choice
                ? 'The audience discussion has closed.'
                : e.choice === 'qa'
                  ? 'Your Q&A earned +3 trust.'
                  : e.encore
                    ? 'Encore delivered. +2 trust.'
                    : 'Encore interrupted. −6 trust.'}
            </p>
          )}
          {e.day + 30 > s.day ? (
            <small>Next production slot · {dateLabel(e.day + 30)}</small>
          ) : (
            <button className="nw-primary" onClick={() => setArchived(false)}>
              Plan next event
            </button>
          )}
        </div>
      </section>
    )
  }
  return (
    <section className="nw-show">
      <div className="nw-col">
        <h2>Developer conference</h2>
        <Stage
          s={s}
          k={k}
          product={chosen?.label ?? 'No product selected'}
          live={false}
          person={speaker(k.host)}
        />
        <small>
          {venues[k.venue].name} · {venues[k.venue].base.toLocaleString('en-US')} base viewers
        </small>
        <p>
          Go live every 30 days. Your audience grows with followers, marketing skill, press and better production.
          Watch capacity before choosing a live demo.
        </p>
        {event && <button onClick={() => setArchived(true)}>Last broadcast</button>}
      </div>
      <div className="nw-col">
        <div className="nw-row">
          <Tickets />
          <b>Production plan</b>
          <span className="nw-grow" />
          <small>{money(s.cash)} available</small>
        </div>
        <label>
          Event name
          <input value={k.title} maxLength={42} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label>
          Featured release
          <select value={k.target} onChange={(e) => set({ target: e.target.value })}>
            {!products.length && <option>Train a model to begin</option>}
            {products.map((p) => (
              <option value={p.id} key={p.id}>
                {p.label} · {p.detail}
              </option>
            ))}
          </select>
        </label>
        {!!fresh && (
          <label>
            Launch price · ${k.price}/mo
            <input
              type="range"
              min={5}
              max={100}
              value={k.price}
              onChange={(e) => set({ price: Number(e.target.value) })}
            />
          </label>
        )}
        <div className="nw-fields">
          {list(
            'venue',
            'Venue',
            venues.map((v) => v.name),
          )}
          {list('host', 'Speaker', hosts)}
          {list(
            'production',
            'Production',
            productions.map((v) => v.name),
          )}
          {list('press', 'Audience', guests)}
          {list('theme', 'Stage lighting', themes)}
          <label>
            Demo
            <select
              value={k.demo ? 'live' : 'recorded'}
              onChange={(e) => set({ demo: e.target.value === 'live' })}
            >
              <option value="recorded">Recorded</option>
              <option value="live">Live · $12K</option>
            </select>
          </label>
        </div>
        {k.demo && (
          <p>
            A live demo is risky below 97% uptime. Now · {m.tokens ? m.uptime.toFixed(1) + '%' : 'no inference'}.
          </p>
        )}
        {error && <p className="nw-warn">{error}</p>}
        <button className="nw-primary" disabled={!!error} onClick={() => setConfirm(true)}>
          Review event · {money(bill)}
        </button>
      </div>
      {confirm && (
        <div className="nw-shade">
          <section className="nw-dialog" role="dialog">
            <h2>{k.title}</h2>
            <p>
              {venues[k.venue].name} · {speaker(k.host)} · {guests[k.press]} · {k.demo ? 'Live' : 'Recorded'} demo
            </p>
            <p>
              {fresh
                ? 'This launches ' +
                  chosen.label +
                  ' as your live commercial model at $' +
                  k.price +
                  '/mo and replaces the current endpoint.'
                : 'Feature ' + chosen?.label + ' without changing your live model.'}{' '}
              The company pays {money(bill)} now. Your next production slot opens in 30 days.
            </p>
            <div className="nw-row">
              <button onClick={() => setConfirm(false)}>Edit plan</button>
              <button
                className="nw-primary"
                disabled={!!error}
                onClick={() => {
                  setConfirm(false)
                  update((d) => keynote(d, k, bill))
                }}
              >
                Go live · {money(bill)}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}
