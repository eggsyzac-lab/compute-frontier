import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  Building2,
  CandlestickChart,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  Factory,
  Globe2,
  Handshake,
  Layers,
  Landmark,
  MapPin,
  Network,
  RadioTower,
  ScanSearch,
  ShieldCheck,
  UsersRound,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { countries, countryById, decide, sitePrice, siteRent, valuation } from '../business'
import { land } from '../business/atlas'
import { buyers, sectors } from '../enterprise/catalog'
import { market } from '../empire/market'
import { manage, targetPrice, tender } from '../empire'
import { price, openSite } from '../fleet'
import { stats } from '../sim/metrics'
import type { GameState } from '../sim/types'
import { money } from '../ui/shared'
import { chiefs, places, strategies } from './profiles'
import { capacity, bidPressure } from './rivals'
import { clamp, pct, type Lab } from './state'
import {
  credit,
  debtService,
  economicAssets,
  economyEffects,
  equipmentPrice,
  issueQuote,
  localLand,
  order,
  owned,
  partnershipQuote,
  regionalQuote,
  tradeQuote,
} from './finance'
import './economy.css'

type Update = (fn: (draft: GameState) => void | string) => void
type Props = { s: GameState; update: Update; initial?: string }
type Request = { title: string; detail: string; apply: Parameters<Update>[0] }
type Pane = { s: GameState; ask: (title: string, detail: string, apply: Request['apply']) => void }
const tabs = [
  { id: 'world', label: 'Regions', Icon: Globe2 },
  { id: 'rivals', label: 'Rivals', Icon: ScanSearch },
  { id: 'exchange', label: 'Exchange', Icon: CandlestickChart },
  { id: 'treasury', label: 'Treasury', Icon: Landmark },
]
const scale = (v: number) => pct(v) + '×'
const gain = (v: number) => (v > 0 ? '+' : '') + pct(v * 100) + '%'
const pretty = (v: number) => Math.round(v).toLocaleString('en-US')
const dollars = (v: number) => (v < 0 ? '−' : '') + '$' + pretty(Math.abs(v))

function Approval({ request, close, update }: { request: Request; close: () => void; update: Update }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} className="eco4-prompt" onCancel={close} aria-labelledby="eco4-title">
      <div className="e4-label">
        <ShieldCheck size={15} />
        Executive approval
      </div>
      <h3 id="eco4-title">{request.title}</h3>
      <p>{request.detail}</p>
      <div className="e4-actions">
        <button autoFocus onClick={close}>
          Cancel
        </button>
        <button
          className="e4-primary"
          onClick={() => {
            close()
            update(request.apply)
          }}
        >
          Confirm
        </button>
      </div>
    </dialog>
  )
}

function Figures({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="e4-figures">
      {rows.map(([key, value]) => (
        <div key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
function Band({ children }: { children: ReactNode }) {
  return <div className="e4-band">{children}</div>
}
function Signed({ amount }: { amount: number }) {
  return (
    <span className={amount < 0 ? 'e4-loss' : 'e4-gain'}>
      {amount > 0 ? '+' : ''}
      {money(amount)}
    </span>
  )
}

const project = (id: string) => {
  const c = countryById(id)
  return [360 + 2 * c.lon, 180 - 2 * c.lat]
}
function route(a: string, b: string) {
  const [x, y] = project(a),
    [u, v] = project(b)
  const midY = Math.max(12, Math.min(y, v) - Math.abs(x - u) * 0.12)
  return 'M' + x + ' ' + y + ' Q' + (x + u) / 2 + ' ' + midY + ' ' + u + ' ' + v
}

function World({ s, ask, region }: Pane & { region?: string }) {
  const [id, setId] = useState(region && places.has(region) ? region : s.founder.country)
  const actions = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(false)
  const [layer, setLayer] = useState(0)
  const layers = ['Sites', 'Demand', 'Power', 'Rivals']
  const [via, setVia] = useState('')
  const [x, y] = project(id)
  const e = s.economy!,
    c = countryById(id),
    p = places.get(id)!,
    d = e.districts[id]
  const q = regionalQuote(s, id)
  const rivals = e.labs.filter((l) => l.sites.includes(id))
  const anchors = countries.filter((t) => id !== t.id && owned(s, t.id))
  const hub = anchors.find((t) => t.id === via) ?? anchors[0]
  const b = q.branch
  const line = hub ? regionalQuote(s, id, hub.id) : null
  const hasOffice = s.business.offices.includes(id)
  const hasCenter = s.business.centers.includes(id)
  const count = s.fleet?.sites.filter((t) => t.country === id).length ?? 0
  const factory = price(s, id, 0)
  const change = (next: string) => {
    setId(next)
    setVia('')
  }
  const tint = (key: string) => {
    if (key === 'other') return '#243a4c'
    if (!layer) return key === id ? '#2f9e92' : owned(s, key) ? '#266363' : '#385669'
    const v =
      layer === 1
        ? places.get(key)!.demand
        : layer === 2
          ? countryById(key).power
          : e.labs.filter((l) => l.sites.includes(key)).length
    const score = layer === 1 ? (v - 1.12) * 4 : layer === 2 ? (1 - v) * 3 : (2 - v) * 0.48
    return score > 0.58
      ? '#2bb699'
      : score > 0.03
        ? '#2a8078'
        : score > -0.36
          ? '#596778'
          : score > -0.8
            ? '#a9744d'
            : '#c86047'
  }
  const open = (kind: 'office' | 'center') => {
    const title = kind === 'office' ? 'regional office' : 'data center'
    ask(
      'Open a ' + title + ' in ' + c.city + '?',
      dollars(sitePrice(c, kind)) +
        ' to build, then ' +
        dollars(siteRent(c, kind)) +
        ' each month. ' +
        (kind === 'office'
          ? 'Reach more local subscribers.'
          : 'Add compute and reduce the cost of a campus here.'),
      (draft) => decide(draft, { type: 'site', kind, country: id, exit: false }),
    )
  }
  return (
    <div className="e4-split e4-atlas">
      <div className="e4-map">
        <div className="e4-location">
          <MapPin size={16} />
          <select
            value={id}
            aria-label="Select an operating region"
            onChange={(ev) => change(ev.target.value)}
          >
            {countries.map((t) => (
              <option value={t.id} key={t.id}>
                {t.city} · {t.name}
                {owned(s, t.id) ? ' ✓' : ''}
              </option>
            ))}
          </select>
          <button
            className="e4-layer"
            title="Cycle map layers"
            aria-label={'Map layer · ' + layers[layer]}
            onClick={() => setLayer((layer + 1) % layers.length)}
          >
            <Layers size={16} />
            {layers[layer]}
          </button>
          <button
            title={zoom ? 'Show world' : 'Zoom to market'}
            aria-label={zoom ? 'Show world' : 'Zoom to market'}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
        </div>
        <svg
          className="e4-globe"
          viewBox={zoom ? [clamp(x - 115, 0, 490), clamp(y - 65, 0, 186), 230, 130].join(' ') : '0 0 720 310'}
          aria-label="Operating regions"
        >
          <defs>
            <pattern id="e4-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="#2f5267" strokeWidth=".9" />
            </pattern>
            <linearGradient id="e4-water" x2="0" y2="1">
              <stop stopColor="#183047" />
              <stop offset="1" stopColor="#0b1d30" />
            </linearGradient>
          </defs>
          <rect width="720" height="340" fill="url(#e4-water)" />
          <rect width="720" height="340" fill="url(#e4-grid)" />
          {Object.entries(land).map(([key, path]) => (
            <path
              key={key}
              d={path}
              fill={tint(key)}
              stroke="#101f31"
              strokeWidth=".65"
              onClick={key === 'other' ? undefined : () => change(key)}
              style={{ cursor: key === 'other' ? 'default' : 'pointer' }}
            />
          ))}
          {e.branches.map((branch) => (
            <path
              key={branch.id}
              d={route(branch.id, branch.link || s.founder.country)}
              stroke={branch.link ? '#63f4c8' : '#83bcf2'}
              strokeWidth="1.6"
              fill="none"
              strokeDasharray={branch.link ? '' : '5 4'}
              pointerEvents="none"
            />
          ))}
          {anchors.length && !b && id !== s.founder.country ? (
            <path
              d={route(s.founder.country, id)}
              stroke="#a8cbe5"
              fill="none"
              strokeDasharray="4 6"
              strokeWidth="1.7"
              pointerEvents="none"
            />
          ) : null}
          {countries.map((t) => {
            const [cx, cy] = project(t.id),
              picked = id === t.id,
              active = owned(s, t.id),
              partner = e.branches.some((x) => x.id === t.id)
            const color = picked ? '#ffdb8b' : active ? '#64f0c0' : '#a6c9f3'
            return (
              <g
                key={t.id}
                transform={'translate(' + cx + ' ' + cy + ') scale(' + (zoom ? 0.48 : 1) + ')'}
                style={{ cursor: 'pointer' }}
                onClick={() => change(t.id)}
              >
                {picked && <circle r={14} stroke={color} strokeWidth={1.9} fill="#ffdb8b30" />}
                <circle r={picked ? 7 : active ? 6 : 4.4} fill={color} stroke="#10273a" strokeWidth={2} />
                {partner && <path d="M-4 -8V-19H7L4 -15L7 -11H-4" fill="#64f0c0" stroke="#10273a" />}
                <circle r={11} fill="transparent" />
              </g>
            )
          })}
        </svg>
        {layer === 0 ? (
          <div className="e4-legend">
            <span>Selected</span>
            <span>Owned · {countries.filter((x) => owned(s, x.id)).length}</span>
            <span>Available</span>
          </div>
        ) : (
          <div className="e4-key">
            <span>{layer === 1 ? 'Weak' : layer === 2 ? 'Expensive' : 'Crowded'}</span>
            <i />
            <span>{layer === 1 ? 'Strong' : layer === 2 ? 'Cheap' : 'Open'}</span>
          </div>
        )}
      </div>
      <div className="e4-scroll" key={id}>
        <div className="e4-label">
          {c.name} · {p.currency} index {pct(d.fx * 100)}
        </div>
        <h3>
          {c.city}
          {id === s.founder.country && <em>HQ</em>}
          <button className="e4-jump" onClick={() => actions.current?.scrollIntoView({ block: 'start' })}>
            Build <ChevronDown size={15} />
          </button>
        </h3>
        <p>
          {q.present
            ? [
                hasOffice && 'Office',
                hasCenter && 'Data center',
                count > 0 && count + ' campus' + (count === 1 ? '' : 'es'),
                b && 'Subsidiary',
              ]
                .filter(Boolean)
                .join(' · ') || 'Headquarters'
            : 'No local operations'}{' '}
          · {rivals.length} rival{rivals.length === 1 ? '' : 's'}
        </p>
        <Figures
          rows={[
            ['Land', scale(localLand(s, id))],
            ['Power / MWh', money(105 * c.power * e.power)],
            ['Demand', scale(p.demand * (1 + e.demand))],
            ['Climate', p.temperature + '°C'],
            ['Fiber', q.fiber + '/100'],
            ['Grid', q.grid + '/100'],
            ['Workforce', p.talent + '/100'],
            ['Income tax', c.tax + '%'],
            ['Stability', p.stability + '/100'],
          ]}
        />
        <p>
          Compliance {scale(c.regulation * d.policy)} · Wages {scale(c.salary)} · {pretty(q.km)} km from{' '}
          {countryById(b?.link || s.founder.country).city}.
        </p>
        <Band>
          <Building2 />
          Local operations
        </Band>
        <div ref={actions} className="e4-stack">
          {!hasOffice && (
            <button onClick={() => open('office')}>
              Regional office <b>{money(sitePrice(c, 'office'))}</b>
            </button>
          )}
          {!hasCenter && (
            <button onClick={() => open('center')}>
              Data center <b>{money(sitePrice(c, 'center'))}</b>
            </button>
          )}
          <button
            onClick={() =>
              ask(
                'Open a campus in ' + c.city + '?',
                dollars(factory) +
                  ' buys a small data center with a B200 rack and 50 bays. Manage it in Regional sites.',
                (draft) =>
                  price(draft, id, 0) > factory
                    ? 'Campus quote changed. Review the current price.'
                    : openSite(draft, id, 0),
              )
            }
          >
            50-bay campus <b>{money(factory)}</b>
          </button>
        </div>
        <Band>
          <RadioTower />
          Model distribution
        </Band>
        <p>
          License your live model through a subsidiary. Quality, local infrastructure, FX and competing
          operators set receipts.
        </p>
        <Figures
          rows={[
            [b ? 'Receipts/mo' : 'Potential/mo', money(b ? q.income : q.potential)],
            ['Overhead/mo', money(q.monthly)],
            ['Logistics', q.remaining ? q.remaining + ' days' : 'Open'],
          ]}
        />
        {!q.present ? (
          <p className="e4-warn">
            {b ? 'Distribution suspended. Restore' : 'Open'} an office or data center here to license locally.
          </p>
        ) : !s.liveId ? (
          <p className="e4-warn">Release a model to earn license revenue.</p>
        ) : null}
        {!b ? (
          <button
            className="e4-primary"
            disabled={!q.present || !s.liveId}
            onClick={() =>
              ask(
                'Form a subsidiary in ' + c.city + '?',
                dollars(q.cost) +
                  ' capital plus ' +
                  dollars(q.monthly) +
                  ' per month from today. Licensing opens in ' +
                  q.delay +
                  ' days.',
                (draft) =>
                  regionalQuote(draft, id).cost > q.cost
                    ? 'Review the updated quote.'
                    : order(draft, { kind: 'open', id }),
              )
            }
          >
            Form subsidiary · {money(q.cost)}
          </button>
        ) : (
          <>
            <Band>
              <Network />
              Private backbone
            </Band>
            {hub && line ? (
              <>
                <select aria-label="Route via" value={hub.id} onChange={(ev) => setVia(ev.target.value)}>
                  {anchors.map((t) => (
                    <option key={t.id} value={t.id}>
                      Via {t.city}
                    </option>
                  ))}
                </select>
                <p>
                  {pretty(line.km)} km · Forecast <Signed amount={line.potential - line.monthly} /> monthly.
                  Adds 1.3 points of subscriber growth over public transit.
                </p>
                {b.link !== hub.id && (
                  <button
                    className="e4-primary"
                    onClick={() =>
                      ask(
                        'Route via ' + hub.city + '?',
                        dollars(line.cable) +
                          ' to build. Running costs rise to ' +
                          dollars(line.monthly) +
                          '/mo. Existing links are retired without refund.',
                        (draft) =>
                          regionalQuote(draft, id, hub.id).cable > line.cable
                            ? 'Backbone quote changed. Review the current cost.'
                            : order(draft, { kind: 'link', id, hub: hub.id }),
                      )
                    }
                  >
                    Connect · {money(line.cable)}
                  </button>
                )}
              </>
            ) : (
              <p>Open a second location to route through your own network.</p>
            )}
            {b.link && (
              <button
                className="e4-plain"
                onClick={() =>
                  ask(
                    'Return to public transit?',
                    'Disconnect the private link to ' + countryById(b.link).city + ' without refund.',
                    (draft) => order(draft, { kind: 'link', id, hub: '' }),
                  )
                }
              >
                Disconnect {countryById(b.link).city}
              </button>
            )}
            <button
              className="e4-plain"
              onClick={() =>
                ask(
                  'Wind down distribution?',
                  'Close this subsidiary and recover ' +
                    dollars(Math.floor(b.paid * 0.4)) +
                    '. Offices and campuses stay open.',
                  (draft) => order(draft, { kind: 'close', id }),
                )
              }
            >
              Close subsidiary
            </button>
          </>
        )}
        {!!rivals.length && (
          <>
            <Band>
              <Factory />
              Competitors
            </Band>
            <p>{rivals.map((l) => l.name).join(' · ')}</p>
          </>
        )}
        <p className="e4-foot">
          All values are game assumptions. FX indices begin at 100. Power is the simulated grid price before
          company discounts. Higher grid and fiber ratings improve local sales.
        </p>
      </div>
    </div>
  )
}

function Spark({ l, wide = false }: { l: Lab; wide?: boolean }) {
  const low = Math.min(...l.history),
    high = Math.max(...l.history)
  const size = l.history.length
  const dots = l.history.map((v, i) => [
    (i * 100) / Math.max(1, size - 1),
    29 - (high === low ? 14 : ((v - low) * 27) / (high - low)),
  ])
  const path = size > 1 ? 'M' + dots.join('L') : 'M0 15H100'
  const positive = l.history[0] <= l.history[size - 1]
  return (
    <svg
      className={wide ? 'e4-chart' : 'e4-spark'}
      viewBox="0 0 100 31"
      preserveAspectRatio="none"
      role="img"
      aria-label={l.name + ' over ' + size + ' days, low ' + money(low) + ', high ' + money(high)}
      style={{ color: positive ? '#57e5bc' : '#ff987e' }}
    >
      {wide &&
        [3, 15, 28].map((y) => (
          <path
            key={y}
            d={'M0 ' + y + 'H100'}
            stroke="#3c5069"
            fill="none"
            vectorEffect="non-scaling-stroke"
            strokeDasharray="3 4"
          />
        ))}
      <path d={path + 'V31H0Z'} fill="currentColor" opacity=".09" />
      <path
        d={path}
        stroke="currentColor"
        fill="none"
        strokeWidth={wide ? 2 : 1.4}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Intel({ s, ask, i }: { i: number } & Pane) {
  const e = s.economy!,
    l = e.labs[i],
    r = s.rivals[i],
    p = chiefs[i],
    deal = partnershipQuote(s, i)
  const target = targetPrice(s, r)
  const pressure = bidPressure(s, l.name)
  if (r.name !== l.name) return <p>Acquisition pending settlement. Advance one day to see the new entrant.</p>
  return (
    <>
      <div className="e4-label">
        {p.strategy} · {sectors[p.sector].label}
      </div>
      <h3>{l.name}</h3>
      <p>
        {p.leader} · {countryById(p.home).city}
      </p>
      <p>{strategies[p.strategy]}</p>
      <Figures
        rows={[
          ['Reputation', pct(l.reputation) + '%'],
          ['Risk appetite', p.risk + '/100'],
          ['Bid modifier', (pressure > 0 ? '+' : '') + pressure],
          ['Reserves', money(l.cash)],
          ['Revenue/mo', money(l.revenue)],
          ['Profit/mo', <Signed amount={l.profit} />],
        ]}
      />
      <div className="e4-note">
        <b>Day {l.day}</b> {l.last}
      </div>
      <Band>
        <ChartNoAxesCombined />
        Research
      </Band>
      <p>
        {r.model} · {r.scores.elo} Elo · {p.chip}
      </p>
      <div className="e4-meter">
        <i style={{ width: l.progress * 100 + '%' }} />
      </div>
      <p>
        {Math.floor(l.progress * 100)}% trained · Up to {p.research}% of revenue reinvested.
      </p>
      <Band>
        <Handshake />
        Partnership
      </Band>
      {e.partner ? (
        <p>
          Distribution agreement with {e.partner.name} · {e.partner.until - s.day} days left.
        </p>
      ) : (
        <>
          <p>
            90 days · Growth {gain(deal.growth)}, power {gain(deal.power - 1)}
            {deal.equipment < 1 ? ', hardware ' + gain(deal.equipment - 1) : ''}. Your bids against this
            partner get a two-point advantage.
          </p>
          <button
            className="e4-primary"
            onClick={() =>
              ask(
                'Partner with ' + l.name + '?',
                dollars(deal.fee) + ' for 90 days of distribution. Only one agreement can run at a time.',
                (draft) =>
                  partnershipQuote(draft, i).fee > deal.fee
                    ? 'Distribution fee changed. Review the current terms.'
                    : order(draft, { kind: 'partner', index: i, name: l.name }),
              )
            }
          >
            Sign agreement · {money(deal.fee)}
          </button>
        </>
      )}
      <Band>
        <UsersRound />
        Customers
      </Band>
      <p>
        {pretty(l.subscribers)} paid seats · {Math.round((l.subscribers / capacity(l, i)) * 100)}% capacity ·{' '}
        {money(l.price)} Pro
      </p>
      <p>{l.accounts.map((id) => buyers.get(id)?.name).join(' · ') || 'No enterprise accounts yet.'}</p>
      <Band>
        <Factory />
        Footprint
      </Band>
      <p>
        {l.sites.map((id) => countryById(id).city).join(' · ')} · {l.suppliers} suppliers acquired
      </p>
      <button
        className="e4-plain"
        onClick={() =>
          ask(
            'Acquire ' + l.name + '?',
            dollars(target.cost) +
              ' for the company and future royalties. Any shares owned in this rival will settle on the next day.',
            (draft) => manage(draft, { type: 'acquire', target: l.name, max: target.cost }),
          )
        }
      >
        Acquire · {money(target.cost)}
      </button>
    </>
  )
}

function Trading({ s, ask, i }: { i: number } & Pane) {
  const e = s.economy!,
    l = e.labs[i],
    q = tradeQuote(l),
    last = l.history[l.history.length - 1]
  const [qty, setQty] = useState(1)
  if (s.rivals[i].name !== l.name)
    return <p>Equity retired. Holdings settle at the closing bid on the next day.</p>
  const trade = (units: number) => {
    const side = units > 0 ? 'Buy' : 'Sell',
      unit = units > 0 ? q.ask : q.bid
    ask(
      side + ' ' + Math.abs(units) + ' lot' + (Math.abs(units) === 1 ? '' : 's') + ' of ' + l.name + '?',
      dollars(unit * Math.abs(units)) +
        ' including spread. The company will own ' +
        pct((l.units + units) * 0.1) +
        '%.',
      (draft) => {
        const current = tradeQuote(draft.economy!.labs[i])
        if (units > 0 ? current.ask > unit : current.bid < unit)
          return 'Price moved. Check the current quote.'
        return order(draft, { kind: 'trade', index: i, name: l.name, units })
      },
    )
  }
  const change = last / Math.max(1, l.history[0]) - 1
  return (
    <>
      <div className="e4-label">CFX · {l.history.length} day history</div>
      <h3>{l.name}</h3>
      <div className="e4-price">
        {money(last)} <span className={change < 0 ? 'e4-loss' : 'e4-gain'}>{gain(change)}</span>
      </div>
      <Spark l={l} wide />
      <Figures
        rows={[
          ['Your stake', pct(l.units * 0.1) + '%'],
          ['Gain / loss', <Signed amount={l.units * q.bid - l.basis} />],
          ['Dividend/mo', money((l.units * l.dividend) / 1000)],
        ]}
      />
      <p>
        Trade with company cash. Each lot is 0.1% of equity. Quotes include a 1.5% spread per side. Maximum 25
        lots per lab.
      </p>
      <div className="e4-actions">
        {[1, 5, 10].map((n) => (
          <button key={n} aria-pressed={qty === n} onClick={() => setQty(n)}>
            {n} lot{n === 1 ? '' : 's'}
          </button>
        ))}
      </div>
      <div className="e4-actions">
        <button
          disabled={l.units + qty > 25 || s.cash < q.ask * qty}
          className="e4-primary"
          onClick={() => trade(qty)}
        >
          Buy {money(q.ask * qty)}
        </button>
        <button disabled={l.units < qty} onClick={() => trade(-qty)}>
          Sell {money(q.bid * qty)}
        </button>
      </div>
      {!!l.units && (
        <button className="e4-plain" onClick={() => trade(-l.units)}>
          Sell all {l.units} · {money(q.bid * l.units)}
        </button>
      )}
      <p className="e4-foot">
        Valuations reflect earnings, reserves, facilities, acquisitions and market conditions. Dividends come
        from positive operating profit. Prices can fall.
      </p>
    </>
  )
}

function Companies({
  s,
  ask,
  exchange,
  i,
  pick,
}: { exchange: boolean; i: number; pick: (i: number) => void } & Pane) {
  const e = s.economy!,
    held = e.labs.reduce((sum, l) => sum + l.units * tradeQuote(l).bid, 0)
  return (
    <div className="e4-split e4-companies">
      <div className="e4-book">
        <div className="e4-bookhead">
          <div className="e4-label">{exchange ? 'Portfolio value' : 'Competing labs'}</div>
          <b>{exchange ? money(held) : e.labs.length + ' operators'}</b>
        </div>
        <div className="e4-rows">
          {e.labs.map((l, n) => (
            <button className="e4-firm" key={l.name} onClick={() => pick(n)} aria-pressed={n === i}>
              <span className="e4-monogram">
                {l.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)}
              </span>
              <div>
                <strong>{l.name}</strong>
                <small>
                  {exchange ? l.units + ' lots held' : chiefs[n].strategy + ' · ' + l.sites.length + ' sites'}
                </small>
              </div>
              {exchange ? <Spark l={l} /> : <div className="e4-zone">{countryById(chiefs[n].home).city}</div>}
              <div className="e4-end">
                {exchange ? money(tradeQuote(l).ask) : s.rivals[n].scores.elo}
                <small>{exchange ? 'ask / lot' : 'Elo'}</small>
              </div>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>
      </div>
      <div className="e4-scroll" key={i}>
        {exchange ? <Trading s={s} ask={ask} i={i} /> : <Intel s={s} ask={ask} i={i} />}
      </div>
    </div>
  )
}

function Treasury({ s, ask }: Pane) {
  const [requested, setRequested] = useState(50000)
  const [term, setTerm] = useState(180)
  const e = s.economy!,
    m = stats(s),
    cycle = market(s),
    effects = economyEffects(s)
  const max = credit(s, m, 25000, term).limit
  const amount = Math.min(requested, max)
  const q = credit(s, m, amount, term)
  const issuance = issueQuote(s),
    buyback = tender(s)
  const loan = e.loan
  const sizes = Array.from(
    new Set(
      [25000, 50000, 100000, 250000, 500000, 1000000, 5e6, 25e6, 100e6, 500e6, 1e9, 5e9, max].filter(
        (n) => n <= max,
      ),
    ),
  )
  return (
    <div className="e4-split e4-treasury">
      <div className="e4-scroll">
        <div className="e4-label">Market outlook · {cycle.remaining} d</div>
        <h3>
          {cycle.name} <em>Next · {cycle.next}</em>
        </h3>
        <Figures
          rows={[
            ['Policy rate', pct(e.rate) + '%'],
            ['Inflation', pct(e.inflation) + '%'],
            ['Demand', gain(e.demand)],
            ['Electricity', scale(e.power)],
            ['Equipment', scale(equipmentPrice(s))],
            ['Cost index', pct(e.index * 100)],
          ]}
        />
        {!!e.shortage && <p className="e4-warn">Foundry shortage · +23% for {e.shortage} more days.</p>}
        <Band>
          <CircleDollarSign />
          Cash flow
        </Band>
        <dl className="e4-ledger">
          {(
            [
              ['Recurring revenue', m.mrr],
              ['Payroll & upkeep', -m.payroll - m.upkeep],
              ['Power', -m.utility],
              ['Expansion', -m.expansionExpenses],
              ['SLA penalties', -m.penalties],
              ['Taxes', -m.tax],
              ['Monthly net', m.net],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                <Signed amount={value} />
              </dd>
            </div>
          ))}
        </dl>
        <p className="e4-foot">
          Totals include {money(effects.income)} in dividends and local royalties, and{' '}
          {money(effects.expenses)} in subsidiary costs and interest. Loan principal is paid separately.
        </p>
        <Band>
          <RadioTower />
          Market wire
        </Band>
        {e.tape.length ? (
          e.tape.map((r, j) => (
            <div className="e4-news" key={j}>
              <b>D{r.day}</b>
              <span>{r.text}</span>
            </div>
          ))
        ) : (
          <p>Regional developments and major deals will appear here.</p>
        )}
      </div>
      <div className="e4-scroll">
        <div className="e4-label">Company treasury</div>
        <h3>
          {money(s.cash)} <em>Cash</em>
        </h3>
        <Figures
          rows={[
            ['Valuation', money(valuation(s))],
            ['Founder', s.business.equity + '%'],
            ['Assets¹', money(economicAssets(s))],
          ]}
        />
        <p className="e4-foot">¹ Equity portfolio and subsidiary resale value less debt.</p>
        <Band>
          <Banknote />
          Fixed-rate credit
        </Band>
        {loan ? (
          <>
            <p>
              {dollars(loan.principal)} outstanding · {loan.apr}% APR · {loan.days} days left.
            </p>
            <p>
              Next principal {dollars(debtService(loan).principal)} plus{' '}
              {dollars(debtService(loan).interest / 30)} interest. No early repayment fee.
            </p>
            <button
              className="e4-primary"
              onClick={() =>
                ask(
                  'Pay off this loan?',
                  dollars(loan.principal) + ' from the company account clears the principal.',
                  (draft) => order(draft, { kind: 'repay' }),
                )
              }
            >
              Repay {money(loan.principal)}
            </button>
          </>
        ) : (
          <>
            <div className="e4-actions">
              <select
                aria-label="Principal amount"
                value={amount}
                onChange={(ev) => setRequested(Number(ev.target.value))}
              >
                {sizes.map((a) => (
                  <option key={a} value={a}>
                    {dollars(a)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Loan duration"
                value={term}
                onChange={(ev) => setTerm(Number(ev.target.value))}
              >
                {[180, 360].map((n) => (
                  <option key={n} value={n}>
                    {n} days
                  </option>
                ))}
              </select>
            </div>
            <p>
              {q.apr}% APR · {dollars(q.fee)} fee · First payment {dollars(q.first)}. The company pays down
              the principal daily plus interest on the remaining balance.
            </p>
            <button
              className="e4-primary"
              onClick={() =>
                ask(
                  'Borrow ' + dollars(amount) + '?',
                  dollars(amount - q.fee) +
                    ' arrives after the 1% fee. ' +
                    term +
                    ' daily payments start at ' +
                    dollars(q.first) +
                    ' with ' +
                    q.apr +
                    '% fixed APR. No automatic renewal.',
                  (draft) => order(draft, { kind: 'borrow', amount, term, apr: q.apr }, stats(draft)),
                )
              }
            >
              Review loan · {money(amount)}
            </button>
            <p className="e4-foot">
              Limit {dollars(q.limit)} from revenue and earnings. Borrowing always needs your approval.
            </p>
          </>
        )}
        <Band>
          <Landmark />
          Public equity
        </Band>
        {issuance.error ? (
          <p>{issuance.error}</p>
        ) : (
          <button
            className="e4-primary"
            onClick={() =>
              ask(
                'Issue new shares?',
                dollars(issuance.amount) +
                  ' in proceeds for 5% of the enlarged company. Your stake falls to ' +
                  issuance.stake +
                  '%. The next offer opens after 180 days.',
                (draft) =>
                  issueQuote(draft).amount < issuance.amount
                    ? 'The offering changed. Review the latest proceeds.'
                    : order(draft, { kind: 'issue' }),
              )
            }
          >
            Issue 5% · {money(issuance.amount)}
          </button>
        )}
        {!!s.business.listingDay && (
          <button
            className="e4-plain"
            disabled={buyback.equity > 95}
            onClick={() =>
              ask(
                'Repurchase 2%?',
                dollars(buyback.cost) + ' from cash. Founder ownership rises to ' + buyback.equity + '%.',
                (draft) => manage(draft, { type: 'tender', max: buyback.cost }),
              )
            }
          >
            Buy back 2% · {money(buyback.cost)}
          </button>
        )}
      </div>
    </div>
  )
}

export default function Economy({ s, update, initial }: Props) {
  const focus = initial?.startsWith('rivals:') ? s.rivals.findIndex(r=>r.name === initial.slice(7)) : -1
  const [tab, setTab] = useState(focus >= 0 ? 'rivals' : tabs.some((t) => t.id === initial) ? initial : 'world')
  const [selected, pick] = useState(Math.max(0,focus))
  const [request, setRequest] = useState<Request | null>(null)
  if (!s.economy)
    return (
      <div className="eco4">
        <p>Start an Advanced campaign to open the world market.</p>
      </div>
    )
  const ask: Pane['ask'] = (title, detail, apply) => setRequest({ title, detail, apply })
  const cycle = market(s)
  return (
    <div className="eco4">
      <div className="e4-bar">
        <nav aria-label="Markets">
          {tabs.map(({ id, label, Icon }) => (
            <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id}>
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <span className="e4-cycle">
          {cycle.demand >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
          {cycle.name}
        </span>
        <strong>{pct(s.economy.rate)}% rate</strong>
      </div>
      {tab === 'world' ? (
        <World s={s} ask={ask} region={initial?.startsWith('region:') ? initial.slice(7) : undefined} />
      ) : tab === 'treasury' ? (
        <Treasury s={s} ask={ask} />
      ) : (
        <Companies key={tab} s={s} ask={ask} exchange={tab === 'exchange'} i={selected} pick={pick} />
      )}
      {request && <Approval request={request} update={update} close={() => setRequest(null)} />}
    </div>
  )
}
