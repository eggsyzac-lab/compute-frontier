import {Previous} from '../lead/Trail'
import Design from './Design'
import { standard, engineering, reaction } from './parts'
import { Factory, Tablet, Monitor, Watch, Headphones, Tv, Bot, Car } from 'lucide-react'
import { useState } from 'react'
import {
  X,
  HelpCircle,
  Trophy,
  Laptop,
  Smartphone,
  Glasses,
  Speaker,
  ArrowRight,
  Cpu,
  Package,
  Check,
  AlertTriangle,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { money, dateLabel } from '../ui/shared'
import { unlocked } from '../progression'
import { availability, build, buyers, configure, goal, priceHint, quote, ranking, settingsError, toggle } from '.'
import { cloudLoad, deviceDemand, kinds, lineFor, specs, type Draft, type Kind } from './load'
import Render from './Render'
import './devices.css'

type Props = {
  s: GameState
  m: Stats
  initial?: string
  close: () => void
  go: (dest: string, detail?: string) => void
  guide: (topic: string) => void
  update: (edit: (d: GameState) => void | string) => void
}
const icons = {
  tablet: Tablet,
  desktop: Monitor,
  watch: Watch,
  earbuds: Headphones,
  tv: Tv,
  robot: Bot,
  car: Car,
  phone: Smartphone,
  laptop: Laptop,
  speaker: Speaker,
  glasses: Glasses,
}
const count = (n: number) => n.toLocaleString('en-US')
const dollars = (n: number) => (n < 0 ? '−' : '') + '$' + count(Math.abs(n))
const blank: Record<Kind, string> = {
  tablet: 'Pad',
  desktop: 'Studio',
  watch: 'Time',
  earbuds: 'Air',
  tv: 'Cinema',
  robot: 'Rover',
  car: 'Drive',
  phone: 'One',
  laptop: 'Book',
  speaker: 'Home',
  glasses: 'View',
}
const wrap = (n: number) => Math.max(0, Math.min(100, n)) + '%'
const numberInput = (v: string) => v.replace(/\D/g, '').slice(0, 7)
function Values({ items }: { items: [string, string][] }) {
  return (
    <div className="dv-values">
      {items.map(([label, n]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{n}</strong>
        </div>
      ))}
    </div>
  )
}
function Line({ s, m, kind, update, go }: Props & { kind: Kind }) {
  const line = lineFor(s, kind),
    spec = specs[kind]
  const [name, setName] = useState(line?.name ?? s.founder.name.slice(0, 20) + ' ' + blank[kind])
  const [id, choose] = useState(line?.model ?? s.liveId)
  const [local, mode] = useState(line?.local ?? false)
  const [price, tag] = useState(String(line?.price ?? spec.price))
  const [parts, setParts] = useState(line ? line.parts : standard(s))
  const [qty, setQty] = useState('10000')
  const [agreedCost, ask] = useState<number | null>(null)
  const [error, showError] = useState('')
  const units = Number(qty)
  const draft: Draft = { name: name.trim(), kind, local, model: id, price: Number(price), parts }
  const edited = !!line && (line.price !== draft.price || line.model !== draft.model)
  const pilot = s.models.find((x) => x.id === id)
  const q = quote(s, draft, units),
    fail = availability(s, draft, units)
  const consent = agreedCost === q.cost
  const demand = buyers(s, m, draft)
  const active = cloudLoad(s, draft, line?.active ?? 0)
  const delta = active - (line ? cloudLoad(s, line, line.active) : 0)
  const shortage = m.demand + q.demand + delta - m.tokens
  const permitted = !!line || unlocked(s, 'devices')
  const reset = () => {
    ask(null)
    showError('')
  }
  const save = () => {
    const issue = settingsError(s, draft)
    if (issue) {
      showError(issue)
      return
    }
    update((d) => configure(d, draft))
    reset()
  }
  const order = () => {
    if (fail) return
    if (!consent) {
      ask(q.cost)
      return
    }
    update((d) => build(d, draft, units, agreedCost))
    reset()
  }
  const locked = !permitted || !s.liveId
  return (
    <main className="dv-columns">
      <div className="dv-left">
        <div className="dv-scene">
          <div className="dv-badge">
            <span>{spec.label}</span>
            <strong>
              {line?.order
                ? 'In production'
                : line?.paused
                  ? 'Sales paused'
                  : line?.stock
                    ? 'In stores'
                    : line
                      ? 'Sold out'
                      : 'New line'}
            </strong>
          </div>
          <Render kind={kind} parts={parts} symbol={s.brand?.symbol} />
          <h2>{line?.name || name.trim() || spec.label}</h2>
          <p>{spec.description}</p>
          {parts && (
            <>
              <div className="dv-row dv-live">
                <strong>{dollars(q.unit)} / unit</strong>
                <span>{engineering(s, kind, parts).quality}/100 quality</span>
                <strong>{count(demand)} buyers/day</strong>
              </div>
              <p>Buyer panel · “{reaction(s, kind, parts, draft.price / spec.price)}”</p>
            </>
          )}
        </div>
        {line ? (
          <div className="dv-block">
            <Values
              items={[
                ['Stock', count(line.stock)],
                ['Sold today', count(line.today)],
                ['Total sold', count(line.sold)],
              ]}
            />
            {line.order && (
              <p className="dv-eta">
                <Package size={16} /> {count(line.order.units)} units due {dateLabel(line.order.due)}
              </p>
            )}
            <p>Close this window and run the clock. Delivered units sell each day unless paused.</p>
            <button onClick={() => update((d) => toggle(d, kind))}>
              {line.paused ? 'Resume sales' : 'Pause sales'}
            </button>
            <hr />
            <div className="dv-row">
              <span>Orders and setup</span>
              <strong>{money(line.cost)}</strong>
            </div>
            <div className="dv-row">
              <span>Sales after fees</span>
              <strong>{money(line.receipts)}</strong>
            </div>
            <div className="dv-row">
              <span>Cash result to date</span>
              <strong className={line.receipts >= line.cost ? 'dv-pos' : 'dv-neg'}>
                {money(line.receipts - line.cost)}
              </strong>
            </div>
            <p>
              Orders are paid up front. Sales settle directly in company cash, after a 10% sales fee rounded up.
              These one-time payments are separate from MRR.
            </p>
          </div>
        ) : (
          <div className="dv-block">
            <h3>Factory brief</h3>
            <p>
              Best fit · {spec.match.join(', ')}. A strong model, good uptime and a competitive price attract
              buyers.
            </p>
            <Values
              items={[
                ['Tooling', money(spec.setup)],
                ['Retail guide', dollars(spec.price)],
                ['Output / day', count(spec.throughput)],
              ]}
            />
            <p>
              Fund a first batch to open this line. The product name and delivery method stay fixed. You can
              update the price and AI model later.
            </p>
          </div>
        )}
      </div>
      <div className="dv-controls">
        {locked ? (
          <div className="dv-block">
            <h3>{permitted ? 'Launch an AI first' : 'Reach 1 million core users'}</h3>
            <p>
              {permitted
                ? 'Choose a trained model, open Plan launch and release it publicly to connect the factory.'
                : 'Your company can start manufacturing once it reaches one million core subscribers. Your valuation ranking is available now.'}
            </p>
            <button className="dv-primary" onClick={() => go(permitted ? 'models' : 'campaign')}>
              {permitted ? 'Open Models' : 'View Career'} <ArrowRight size={16} />
            </button>
          </div>
        ) : (
          <>
            <div className="dv-block" onChange={reset}>
              <h3>
                <Cpu size={17} /> {line ? 'Product settings' : 'Plan production'}
              </h3>
              {!line && (
                <label>
                  Product name
                  <input value={name} maxLength={28} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <div className="dv-pair">
                <label>
                  AI model
                  <select value={id} onChange={(e) => choose(+e.target.value)}>
                    {s.models.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name} · {x.size}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Retail price ($)
                  <input inputMode="numeric" value={price} onChange={(e) => tag(numberInput(e.target.value))} />
                </label>
              </div>
              <Design
                s={s}
                kind={kind}
                value={parts}
                set={(p) => {
                  setParts(p)
                  reset()
                }}
                locked={!!line?.order || !!line?.stock}
                go={go}
              />
              {!line ? (
                <div className="dv-mode">
                  {[false, true].map((value) => (
                    <button
                      key={String(value)}
                      aria-pressed={local === value}
                      onClick={() => {
                        mode(value)
                        reset()
                      }}
                    >
                      {value ? 'On device' : 'Cloud'}
                    </button>
                  ))}
                </div>
              ) : null}
              <p>
                {local
                  ? 'On device · INT4 and a 7B or 70B model. Costs 26% more to make and uses no cloud tokens.'
                  : 'Cloud · Each unit uses your servers for 360 days after sale, even if you pause sales.'}
              </p>
              {line && (
                <div className="dv-row">
                  <span>{count(line.active)} within support</span>
                  <strong>
                    {count(active)} t/s {edited ? 'preview' : 'load'}
                  </strong>
                </div>
              )}
              {edited && (
                <p>
                  Model changes also reach supported customers.{' '}
                  {delta > m.tokens - m.demand ? 'Your service will be overloaded at this setting.' : ''}
                </p>
              )}
              {error && (
                <p role="alert" className="dv-neg">
                  {error}
                </p>
              )}
              {line && (
                <button disabled={!edited} onClick={save}>
                  Save settings
                </button>
              )}
            </div>
            <div className="dv-block">
              <h3>
                <Package size={17} /> {line ? 'Next batch' : 'First batch'}
              </h3>
              <div className="dv-row">
                <span>Potential buyers / day</span>
                <strong>{count(demand)}</strong>
              </div>
              <p>
                {pilot?.specialty ?? 'Language'} · {pilot?.scores.elo} Elo.{' '}
                {demand
                  ? 'Estimates change with price, competition and demand.'
                  : 'Try lowering the price or checking your uptime.'}
              </p>
              {!line?.order ? (
                <>
                  <label>
                    Batch size
                    <input
                      value={qty}
                      inputMode="numeric"
                      onChange={(e) => {
                        setQty(numberInput(e.target.value))
                        reset()
                      }}
                    />
                  </label>
                  <div className="dv-mode">
                    {[1000, 10000, 100000].map((n) => (
                      <button
                        key={n}
                        aria-pressed={n === units}
                        onClick={() => {
                          setQty(String(n))
                          reset()
                        }}
                      >
                        {count(n)}
                      </button>
                    ))}
                  </div>
                  <Values
                    items={[
                      ['Per unit', dollars(q.unit)],
                      ['Lead time', q.days + ' days'],
                      ['Full batch load', count(q.demand) + ' t/s'],
                    ]}
                  />
                  <p>
                    {'Volume discounts at 10,000 and 100,000 units. '}
                    {s.silicon?.fabs ? 'Own fab reduces costs by 9%. ' : ''}
                    {s.effects.shortage ? 'Shortage adds 4 days and raises costs.' : ''}
                  </p>
                  <div className="dv-row">
                    <span>Factory bill</span>
                    <strong>{dollars(q.cost - q.setup)}</strong>
                  </div>
                  {!!q.setup && (
                    <div className="dv-row">
                      <span>{line ? 'Retooling' : 'One-time tooling'}</span>
                      <strong>{dollars(q.setup)}</strong>
                    </div>
                  )}
                  <div className="dv-row">
                    <span>Net if all sell</span>
                    <strong className={q.margin >= 0 ? 'dv-pos' : 'dv-neg'}>{dollars(q.margin)}</strong>
                  </div>
                  <p>
                    Includes tooling and the 10% sales fee. Excludes operating costs. Orders cannot be canceled.
                  </p>
                  {shortage > 0 && !local && (
                    <p className="dv-neg">
                      <AlertTriangle size={14} /> If all units activate together you will need {count(shortage)}{' '}
                      more t/s.
                    </p>
                  )}
                  {fail && <p className="dv-neg">{fail}</p>}
                  {agreedCost !== null && !consent && (
                    <p className="dv-neg">The supplier quote changed. Review the new cost.</p>
                  )}
                  {consent && !fail && (
                    <p className="dv-confirm">
                      Pay {dollars(q.cost)} now for {count(units)} × {draft.name}. Cash left{' '}
                      {money(s.cash - q.cost)}.
                    </p>
                  )}
                  <button className="dv-primary" disabled={!!fail} onClick={order}>
                    {consent ? 'Confirm payment' : 'Review order'} · {money(q.cost)}
                  </button>
                  {consent && <button onClick={reset}>Back to quote</button>}
                </>
              ) : (
                <p>Wait for the current batch to arrive before placing another order.</p>
              )}
              <p>{priceHint(kind)}</p>
            </div>
            <button onClick={() => go('global')}>
              Open global network · Products use {count(deviceDemand(s))} t/s <ArrowRight size={16} />
            </button>
          </>
        )}
      </div>
    </main>
  )
}
function Standings({ s, m, go }: Props) {
  const rows = ranking(s, m)
  const place = rows.findIndex((x) => x.self)
  const value = rows[place].value
  const won = value >= goal && place === 0
  return (
    <main className="dv-columns">
      <div className="dv-left">
        <div className="dv-scene dv-emblem">
          <div className="dv-badge">
            <span>Founder challenge</span>
            <strong>
              #{place + 1} of {rows.length}
            </strong>
          </div>
          <Trophy size={53} strokeWidth={1.4} />
          <h2>{money(value)}</h2>
          <p>{won ? 'Market leader · $100 trillion reached' : 'Lead the market at $100 trillion'}</p>
          <p>{value >= goal / 10 ? '✓ $10 trillion milestone' : 'First milestone · $10 trillion'}</p>
          <div className="dv-gauge">
            <i style={{ width: wrap((value / goal) * 100) }} />
          </div>
          <p>
            {won ? (
              <>
                <Check size={15} /> Goal complete
              </>
            ) : (
              money(Math.max(0, goal - value)) + ' still to go'
            )}
          </p>
        </div>
        <div className="dv-block">
          <h3>{s.founder.name}</h3>
          <p>
            Your valuation reflects cash, eligible assets, debt, 29 months of recurring revenue and 12 months of
            positive operating income.
          </p>
          <Values
            items={[
              ['Cash', money(s.cash)],
              ['MRR', money(m.mrr)],
              ['Net / mo', money(m.net)],
            ]}
          />
          <p>
            Model rankings use Arena Elo. This table uses company value. Rival market quotes are capped at $1
            trillion in this simulation.
          </p>
          <button onClick={() => go('economy')}>
            World markets <ArrowRight size={16} />
          </button>
        </div>
      </div>
      <div className="dv-block dv-table">
        <div className="dv-row">
          <h3>Company value</h3>
          <span>{dateLabel(s.day)}</span>
        </div>
        {rows.map((x, i) => (
          <div key={i} className={x.self ? 'dv-rival dv-you' : 'dv-rival'}>
            <b>{i + 1}</b>
            <div>
              <strong>
                {x.name}
                {x.self ? ' · You' : ''}
              </strong>
              <span>{x.users === undefined ? 'Private' : count(x.users) + ' users'}</span>
            </div>
            <strong>{money(x.value)}</strong>
          </div>
        ))}
      </div>
    </main>
  )
}
export default function Devices(props: Props) {
  const { s, guide, close, initial } = props
  const [tab, setTab] = useState<Kind | 'rank'>(
    initial === 'rank'
      ? 'rank'
      : kinds.includes(initial as Kind)
        ? (initial as Kind)
        : (s.devices?.lines[0]?.kind ?? 'phone'),
  )
  const rank = tab === 'rank'
  return (
    <section className="dv" aria-label="Consumer electronics and valuation">
      <header><Previous/>
        {rank ? <Trophy /> : <Cpu />}
        <h1>{rank ? 'Valuation' : 'Devices'}</h1>
        <span>{s.founder.name}</span>
        <strong>{money(s.cash)}</strong>
        <button onClick={() => props.go('factory')}>
          <Factory size={17} /> Factory
        </button>
        <button aria-label="Device guide" onClick={() => guide(tab==='rank'?'79':'56')}>
          <HelpCircle size={19} />
        </button>
        <button aria-label="Close devices" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <nav aria-label="Production lines">
        <select
          aria-label="Choose product"
          value={tab}
          className="dv-select-line"
          onChange={(e) => setTab(e.target.value as Kind)}
        >
          {rank && <option value="rank">Products</option>}
          {kinds.map((k) => (
            <option value={k} key={k}>
              {specs[k].label}
              {lineFor(s, k) ? ' · active' : ''}
            </option>
          ))}
        </select>
        {kinds.slice(0, 4).map((k) => {
          const Icon = icons[k]
          return (
            <button className="dv-quick" key={k} aria-pressed={k === tab} onClick={() => setTab(k)}>
              <Icon size={17} />
              {specs[k].label}
              {lineFor(s, k) && <i />}
            </button>
          )
        })}
        <button aria-pressed={rank} onClick={() => setTab('rank')}>
          <Trophy size={17} />
          Valuation
        </button>
      </nav>
      <div key={tab} className="dv-scroll">
        {rank ? <Standings {...props} /> : <Line {...props} kind={tab} />}
      </div>
    </section>
  )
}
