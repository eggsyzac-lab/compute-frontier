import { useState, useEffect, useRef, type CSSProperties } from 'react'
import { ArrowRight, ArrowUp, ChevronLeft, Globe2, MessageCircle, RefreshCcw } from 'lucide-react'
import type { GameState, Stats, Tier } from '../sim/types'
import { planPrices } from '../sim/metrics'
import { Seal, ink, contrast } from './Mark'
import { type Draft, typeface, tiers, desks } from './index'
import { type BrandChat, trial } from './chat'

type Page = 'cover' | 'plans' | 'assistant' | 'story'
type Props = { s: GameState; m: Stats; d: Draft }
export function customStyle(d: Draft) {
  const p = ink(d.primary),
    s = ink(d.secondary)
  return {
    '--b-primary': d.primary,
    '--b-secondary': d.secondary,
    '--b-accent': d.accent,
    '--b-front': p,
    '--b-contrast': s,
    '--b-edge': contrast(d.secondary, d.primary) >= 3 ? d.primary : s,
    '--b-text': typeface(d.font),
  } as CSSProperties
}

function Chat({ s, m, d }: { s: GameState; m: Stats; d: Draft }) {
  const [ask, set] = useState(''),
    [turns, update] = useState<BrandChat[]>([])
  const scroll = useRef<HTMLDivElement>(null)
  const model = m.live.id ? m.live : s.models.at(-1)
  useEffect(() => {
    const el = scroll.current
    if (el) el.scrollTop = el.scrollHeight
  }, [turns])
  function send(prompt: string) {
    if (!prompt.trim()) return
    const answer = model
      ? trial({ ...s, founder: { ...s.founder, name: d.name } }, d, model, prompt.trim(), turns)
      : 'The welcome screen is ready. Train an AI model to test its chat responses.'
    update((old) => [...old.slice(-7), { ask: prompt.trim(), answer }])
    set('')
  }
  return (
    <div className="br-chat" data-view={d.format} data-theme={d.theme}>
      <div className="br-chatbar">
        <Seal d={d} size={26} />
        <div>
          <b>{d.assistant || 'Assistant'}</b>
          <small>
            {model?.name ?? 'No model yet'} · {d.voice}
          </small>
        </div>
        <button
          aria-label="Reset test chat"
          onClick={() => {
            update([])
            set('')
          }}
        >
          <RefreshCcw size={15} />
        </button>
      </div>
      <div ref={scroll} className="br-log" aria-live="polite">
        <p>{d.greeting}</p>
        {turns.map((t, i) => (
          <div key={i}>
            <p className="br-me">{t.ask}</p>
            <p>{t.answer}</p>
          </div>
        ))}
        {!turns.length && (
          <div>
            {['Who are you?', 'What is 12 × 8?'].map((sample) => (
              <button className="br-ask" key={sample} onClick={() => send(sample)}>
                {sample}
              </button>
            ))}
          </div>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          send(ask)
        }}
      >
        <input
          value={ask}
          onChange={(e) => set(e.target.value)}
          maxLength={140}
          placeholder="Test a prompt…"
          aria-label="Test a prompt"
        />
        <button disabled={!ask.trim()} aria-label="Send test prompt">
          <ArrowUp size={17} />
        </button>
      </form>
    </div>
  )
}

export function Storefront({ s, m, d, initial }: { initial: Page } & Props) {
  const [page, visit] = useState<Page>(initial)
  const [choice, pick] = useState<Tier>()
  const cost = planPrices(s)
  const rates = tiers.map((t) => (t === 'free' ? '$0' : '$' + cost[t]))
  const theme = d.layout === 'Journal' ? 'Day' : d.layout === 'Console' ? 'Night' : d.theme
  return (
    <section className="br-site" data-theme={theme} data-layout={d.layout} style={customStyle(d)}>
      {initial !== 'assistant' && (
        <div className="br-sitebar">
          <button aria-label="Website home" onClick={() => visit('cover')}>
            {page === 'cover' ? <Globe2 size={14} /> : <ChevronLeft size={17} />}
            {(d.symbol || 'LAB').toLowerCase()}.sim
          </button>
          <button aria-pressed={page === 'plans'} onClick={() => visit('plans')}>
            Plans
          </button>
          <button aria-pressed={page === 'assistant'} onClick={() => visit('assistant')}>
            Chat
          </button>
        </div>
      )}
      {page === 'cover' ? (
        <div className="br-cover" key={page}>
          <div className="br-stamp">
            <Seal size={30} d={d} />
            {d.name}
          </div>
          {d.layout !== 'Console' && (
            <div className="br-halo" aria-hidden="true">
              {Array.from({ length: 15 }, (_, i) => (
                <i key={i} style={{ transform: 'rotate(' + i * 10 + 'deg)' }} />
              ))}
            </div>
          )}
          <h3>{d.headline}</h3>
          <p>{d.pitch}</p>
          <button
            className="br-cta"
            onClick={() =>
              visit(d.journey === 'Plans first' ? 'plans' : d.journey === 'Read story' ? 'story' : 'assistant')
            }
          >
            {d.button}
            <ArrowRight size={15} />
          </button>
          <small>{m.live.id ? m.live.name + ' · ' + m.live.size : 'Coming soon'}</small>
        </div>
      ) : page === 'story' ? (
        <div className="br-story" key={page}>
          <Seal d={d} size={42} />
          <h3>{d.name}</h3>
          <p>{d.slogan}</p>
          <p>{d.pitch}</p>
          <p>
            {s.founder.ceo} · Founder
            <br />
            {m.users.toLocaleString('en-US')} customers
          </p>
          <button className="br-cta" onClick={() => visit('plans')}>
            Explore plans <ArrowRight size={16} />
          </button>
        </div>
      ) : page === 'plans' ? (
        <div className="br-planlist" key={page}>
          <h3>Choose a plan</h3>
          {tiers.map((t, i) => (
            <button key={t} disabled={!s.tiers[t] || !m.live.id} onClick={() => pick(t)} data-hot={t === d.focus}>
              <b>
                {d.plans[i]}
                {t === d.focus ? ' ★' : ''}
              </b>
              {!s.tiers[t] ? 'Closed' : rates[i] + ' / mo'}
            </button>
          ))}
          <p>
            {!m.live.id
              ? 'Subscriptions open when you launch a public AI.'
              : choice
                ? 'You chose ' + d.plans[tiers.indexOf(choice)] + '. Preview only. No charge.'
                : 'Select a plan to test checkout.'}
          </p>
        </div>
      ) : (
        <Chat s={s} m={m} d={d} />
      )}
    </section>
  )
}

function Uniform({ d }: { d: Draft }) {
  const suit = d.uniform === 'Suit',
    jacket = d.uniform === 'Jacket'
  return (
    <div className="br-merch">
      <svg viewBox="0 0 166 155" width="165" aria-hidden="true">
        <path
          d="M49 17 69 9H97L117 17 143 33 162 119 135 125 114 70 120 143H46L52 70 31 125 4 119 23 33Z"
          fill="#020b10"
          opacity=".24"
          transform="translate(0 5)"
        />
        <path
          d="M49 17 69 9H97L117 17 143 33 162 119 135 125 114 70 120 143H46L52 70 31 125 4 119 23 33Z"
          fill={jacket ? d.primary : d.secondary}
        />
        <path
          d="M48 18 52 70 30 125 4 119 23 33ZM117 18 114 70 136 125 162 119 143 33Z"
          fill={jacket ? d.secondary : d.primary}
        />
        <path d="M64 11 83 45 102 11Z" fill="#e8eeee" />
        <path d="M66 10 83 25 100 10 104 22 93 34 83 25 71 34 61 22Z" fill={d.accent} />
        {suit ? (
          <>
            <path d="M79 26H87L90 64 83 70 76 64Z" fill={d.accent} />
            <path d="M66 9 83 70 101 9 115 32 103 31 110 40 83 82 56 40 63 31 51 32Z" fill={d.primary} />
          </>
        ) : (
          <path d={jacket ? 'M83 40V142' : 'M83 40V60'} stroke={d.accent} strokeWidth="2" />
        )}
        <path d="M48 129H119M132 112 159 106M33 112 7 106" stroke={d.accent} fill="none" strokeWidth="3" />
      </svg>
      <div>
        <Seal d={d} size={16} />
      </div>
    </div>
  )
}
export function IdentityProof({ d, tab }: { d: Draft; tab: string }) {
  return (
    <div className="br-showcase" style={customStyle(d)}>
      <div className="br-sign">
        <Seal size={52} d={d} />
        <div>
          <b>{d.name || 'Your company'}</b>
          <p>{d.slogan}</p>
        </div>
      </div>
      {tab === 'teams' ? (
        <div className="br-chart">
          {d.departments.map((v, i) => (
            <div key={i}>
              <small>{desks[i]}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
      ) : (
        <div className="br-products">
          <Uniform d={d} />
          <div className="br-package" data-material={d.packaging}>
            <Seal d={d} size={32} />
            <b>{d.symbol}</b>
            <small>{d.assistant}</small>
          </div>
        </div>
      )}
      <div className="br-name">
        <Seal size={24} d={d} />
        <b>{d.symbol}</b>
        <MessageCircle size={17} />
        {d.assistant}
      </div>
    </div>
  )
}
