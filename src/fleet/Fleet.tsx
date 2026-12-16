import { useState, useMemo, useRef, type ReactNode } from 'react'
import {
  ArrowUpCircle,
  BatteryCharging,
  Building2,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Cpu,
  Gauge,
  Plus,
  Snowflake,
  Sun,
  Users,
  Wind,
  Zap,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { stats } from '../sim/metrics'
import { countries, countryById } from '../business'
import Campus from '../game/Campus'
import { money } from '../ui/shared'
import {
  addWorks,
  campuses,
  fleetEffects,
  forecast,
  install,
  inventory,
  leaseQuote,
  leaseRate,
  manualLease,
  marketLimit,
  needed,
  newFleet,
  openSite,
  price,
  quoteOrder,
  rackPrice,
  resale,
  retire,
  routeSite,
  routes,
  setPolicy,
  shutdown,
  siteStats,
  upgradeSite,
  works,
  type Build,
  type Card,
  type Route,
  type Site,
} from '.'
import './fleet.css'

const tabs = [
  ['centers', 'Sites', Building2],
  ['gpu', 'GPU orders', Cpu],
  ['energy', 'Power', Zap],
  ['cloud', 'Cloud', Cloud],
] as const
type Page = (typeof tabs)[number][0]
type Edit = (draft: GameState) => string | void
type Props = { s: GameState; update: (action: Edit) => void; initial?: string; design?:(id:number)=>void }
type Brief = { s: GameState; site: Site; send: (action: Edit) => void }
const num = (a: number) => a.toLocaleString('en-US', { maximumFractionDigits: 1 })
const nshort = (a: number) =>
  a >= 1e9 ? num(a / 1e9) + 'B' : a >= 1e6 ? num(a / 1e6) + 'M' : a >= 10000 ? num(a / 1e3) + 'K' : num(a)
const mw = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' MW'
const list = Object.keys(routes) as Route[]
const reason: Record<Route, string> = {
  auto: 'Follows the lab’s compute slider. Any unused training capacity stays in standby.',
  inference: 'All these servers handle live users and enterprise requests.',
  training: 'Reserved for model research. Stays on standby between training runs.',
  cloud: 'All these servers are available for cloud tenants. Earnings depend on demand.',
}
const pcts = (n: number) => num(n * 100) + '%'
function GaugeLine({
  title,
  current,
  max,
  unit = '',
}: {
  title: string
  current: number
  max: number
  unit?: string
}) {
  const fill = Math.min(100, (100 * current) / Math.max(0.001, max))
  return (
    <div className={'fl-gauge' + (current > max ? ' fl-red' : '')}>
      <div>
        <span>{title}</span>
        <b>
          {nshort(current)} / {nshort(max)} {unit}
        </b>
      </div>
      <i>
        <span style={{ width: fill + '%' }} />
      </i>
    </div>
  )
}
function Metrics({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className="fl-metrics">
      {rows.map(([label, v]) => (
        <div key={label}>
          <span>{label}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
}
function Routes({ value, onSelect }: { value: Route; onSelect: (r: Route) => void }) {
  return (
    <div className="fl-routes">
      {list.map((k) => (
        <button key={k} onClick={() => onSelect(k)} aria-pressed={value === k}>
          {routes[k]}
        </button>
      ))}
    </div>
  )
}
function Amount({
  label,
  value,
  set,
  quick,
}: {
  label: string
  value: number
  set: (n: number) => void
  quick: number[]
}) {
  return (
    <div className="fl-amount">
      <label>
        {label}
        <input
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="0"
          value={value || ''}
          onChange={(e) =>
            set(Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(Number(e.target.value) || 0))))
          }
        />
      </label>
      <div className="fl-chiprow">
        {Array.from(new Set(quick)).map((n) => (
          <button key={n} aria-pressed={n === value} onClick={() => set(n)}>
            {n === 0 ? 'Off' : nshort(n)}
          </button>
        ))}
      </div>
    </div>
  )
}
function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="fl-block">
      <h3>{label}</h3>
      {children}
    </section>
  )
}
function Picture({ site, s }: { site: Site; s: GameState }) {
  const m = siteStats(s, site)
  return (
    <div className="fl-art">
      <Campus
        tier={site.tier}
        racks={m.count}
        capacity={campuses[site.tier].slots}
        plants={site.solar + site.wind + site.fusion}
        mode={site.route}
        temp={m.temp}
        day={s.day}
        color={s.founder.color}
        city={countryById(site.country).city}
        solar={site.solar}
        wind={site.wind}
        fusion={site.fusion}
        gpu={m.gpu}
      />
    </div>
  )
}

function Selector({ sites, current, pick }: { sites: Site[]; current: Site; pick: (n: number) => void }) {
  const currentIdx = sites.findIndex((x) => x.id === current.id)
  const start = Math.max(0, Math.min(currentIdx - 24, sites.length - 50))
  const choose = (offset: number) => pick(sites[(sites.length + currentIdx + offset) % sites.length].id)
  return (
    <div className="fl-selector">
      {sites.length > 1 && (
        <button aria-label="Previous campus" onClick={() => choose(-1)}>
          <ChevronLeft />
        </button>
      )}
      <select aria-label="Selected campus" value={current.id} onChange={(e) => pick(Number(e.target.value))}>
        {start > 0 && <option value={sites[0].id}>First · {sites[0].name}</option>}
        {sites.slice(start, start + 50).map((x) => (
          <option value={x.id} key={x.id}>
            {x.name} · {campuses[x.tier].slots.toLocaleString()} bays
          </option>
        ))}
        {start + 50 < sites.length && (
          <option value={sites[sites.length - 1].id}>Last · {sites[sites.length - 1].name}</option>
        )}
      </select>
      {sites.length > 1 && (
        <button aria-label="Next campus" onClick={() => choose(1)}>
          <ChevronRight />
        </button>
      )}
    </div>
  )
}

function Create({ s, send, cancel }: { s: GameState; send: (edit: Edit) => void; cancel?: () => void }) {
  const [tier, setTier] = useState(0)
  const [country, setCountry] = useState(s.founder.country)
  const [name, setName] = useState('')
  const [route, setRoute] = useState<Route>('inference')
  const c = countryById(country)
  const cost = price(s, country, tier)
  const site: Site = {
    id: s.fleet?.next ?? 1,
    country,
    tier,
    route,
    name: name.trim() || c.city + ' ' + (s.fleet?.next ?? 1),
    lots: [{ id: 'b200', count: 1 }],
    health: 100,
    crews: 1,
    substation: 0,
    cooling: 0,
    solar: 0,
    wind: 0,
    fusion: 0,
  }
  const info = siteStats(s, site)
  return (
    <div className="fl-split">
      <div className="fl-left">
        <div className="fl-heading">
          <h2>New campus</h2>
          {cancel && <button onClick={cancel}>Cancel</button>}
        </div>
        <div className="fl-stack">
          {campuses.map((spec, i) => (
            <button key={spec.name} className="fl-spec" onClick={() => setTier(i)} aria-pressed={tier === i}>
              <span>
                {spec.name}
                <small>
                  {num(spec.slots)} racks · {pcts(spec.efficiency)} compute
                </small>
              </span>
              <b>{money(price(s, country, i))}</b>
            </button>
          ))}
        </div>
        <p>
          Open a campus to order GPUs and build power plants. You can open multiple campuses in the same city.
          Existing regional data centers give a 10% local construction discount.
        </p>
      </div>
      <div className="fl-right">
        <div className="fl-fields">
          <label>
            Location
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              {countries.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.city} · {p.power}× power{s.business.centers.includes(p.id) ? ' · −10%' : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            Campus name
            <input
              maxLength={32}
              placeholder={site.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        </div>
        <p>
          Includes one B200, grid access, liquid cooling and one operations crew. Estimated running cost{' '}
          <b>{money(info.expenses)}/mo</b>.
        </p>
        <button
          className="fl-main"
          disabled={s.cash < cost}
          onClick={() => send((d) => openSite(d, country, tier, name, route))}
        >
          <Plus />
          Open campus · {money(cost)}
        </button>
        {s.cash < cost && (
          <p className="fl-warn">Need {money(cost - s.cash)} more. Cloud rentals can cover shortfalls now.</p>
        )}
        <Routes value={route} onSelect={setRoute} />
        <p>{reason[route]}</p>
        <Picture site={site} s={s} />
      </div>
    </div>
  )
}

function Overview({ s, site, send, page }: { page: (p: Page) => void } & Brief) {
  const [close, setClose] = useState(false)
  const info = siteStats(s, site)
  const next = campuses[site.tier + 1]
  const cost = next ? price(s, site.country, site.tier + 1) - price(s, site.country, site.tier) : 0
  const leased = site.route === 'cloud'
  return (
    <>
      <Section label="Workload">
        <Routes value={site.route} onSelect={(route) => send((d) => routeSite(d, site.id, route))} />
        <p>{reason[site.route]}</p>
        <Metrics
          rows={[
            [leased ? 'For rent' : 'Compute', nshort(info.compute)],
            ['VRAM', nshort(info.memory) + ' GB'],
            ['Health', num(site.health) + '%'],
          ]}
        />
        <div className="fl-pair">
          <button className="fl-main" onClick={() => page('gpu')}>
            <Cpu />
            Order GPUs
          </button>
          <button onClick={() => page('energy')}>
            <BatteryCharging />
            Utilities
          </button>
        </div>
      </Section>
      <Section label="Operations">
        <GaugeLine title="Power" current={info.peak} max={info.grid + info.generated} unit="MW" />
        <GaugeLine title="Cooling" current={info.heat} max={info.cooling} unit="MW" />
        <GaugeLine title="Crew coverage" current={info.count} max={info.staffed} unit="racks" />
        <Metrics
          rows={[
            ['Power bill', money(info.electric)],
            ['Payroll', money(info.crew)],
            ['Total / mo', money(info.expenses)],
          ]}
        />
        <p>
          Each crew services 25 racks. Short staffing or excessive heat wears out hardware. With cooling and
          coverage restored, crews recover health daily.
        </p>
      </Section>
      <Section label="Manage campus">
        {next && (
          <>
            <p>
              {next.name} · {num(next.slots)} bays · {pcts(next.efficiency)} compute efficiency. Current
              equipment stays installed.
            </p>
            <button
              className="fl-wide"
              disabled={s.cash < cost}
              onClick={() => send((d) => upgradeSite(d, site.id))}
            >
              <ArrowUpCircle />
              Expand · {money(cost)}
            </button>
          </>
        )}
        {info.count > 0 ? (
          <p>Retire all racks in GPU orders to close a campus.</p>
        ) : (
          <button
            className="fl-wide fl-warn"
            onClick={() => (close ? send((d) => shutdown(d, site.id)) : setClose(true))}
          >
            {close ? 'Confirm closure' : 'Close campus'} · {money(campuses[site.tier].cost * 0.35)}
          </button>
        )}
      </Section>
    </>
  )
}
function Orders({ s, site, send, stock }: { stock: Map<string, Card> } & Brief) {
  const [gpu, setGpu] = useState('b300')
  const [quantity, setQuantity] = useState(1)
  const [support, setSupport] = useState(true)
  const [retiring, retiringId] = useState('')
  const [amount, setAmount] = useState(1)
  const item = stock.get(gpu) ?? stock.get('b200')!
  const free = campuses[site.tier].slots - siteStats(s, site, stock).count
  const qty = Math.min(20000, quantity)
  const quote = quoteOrder(s, site, item, qty, support)
  const valid =
    quantity > 0 && quantity <= free && quantity <= (item.stock ?? Infinity) && s.cash >= quote.total
  const forecast = useMemo(() => {
    if (!qty || qty > free || !s.fleet) return null
    const used = campuses[site.tier].slots - free
    const hypothetical = {
      ...site,
      health: (site.health * used + 100 * qty) / (used + qty),
      lots: [...site.lots, { id: item.id, count: qty }],
      crews: site.crews + quote.crews,
      substation: site.substation + quote.substation,
      cooling: site.cooling + quote.cooling,
    }
    const m = stats({
      ...s,
      fleet: { ...s.fleet, sites: s.fleet.sites.map((x) => (x === site ? hypothetical : x)) },
    })
    return { stats: m, info: siteStats(s, hypothetical) }
  }, [s, site, qty, item.id, free, quote.crews, quote.substation, quote.cooling])
  return (
    <>
      <Section label="GPU orders">
        <select aria-label="Accelerator" value={gpu} onChange={(e) => setGpu(e.target.value)}>
          {[...stock.values()].map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} ·{' '}
              {item.stock === undefined ? money(rackPrice(s, item)) : num(item.stock) + ' in stock'} ·{' '}
              {num(item.compute)} CU
            </option>
          ))}
        </select>
        <Metrics
          rows={[
            ['Compute / rack', nshort(item.compute) + ' CU'],
            ['VRAM', nshort(item.memory) + ' GB'],
            ['Draw', mw(item.power)],
          ]}
        />
        {item.stock !== undefined && (
          <p>
            Made in-house · Order additional stock via Silicon → Foundry. Installation consumes your
            manufactured racks.
          </p>
        )}
        <Amount
          label="Racks to install"
          value={quantity}
          set={setQuantity}
          quick={[1, ...[10, 100, 1000].filter((n) => n < free), ...(free > 0 ? [free] : [])]}
        />
        <label className="fl-check">
          <input type="checkbox" checked={support} onChange={(e) => setSupport(e.target.checked)} />
          Include extra crews, power and cooling
        </label>
        {!!quote.extra && (
          <p>
            {quote.crews} crews · {quote.substation} substations · {quote.cooling} chillers. Adds{' '}
            {money(quote.extra)} to the order.
          </p>
        )}
        {valid && forecast && (
          <div className="fl-quote">
            <span>After order</span>
            <b>
              {site.route === 'cloud'
                ? nshort(forecast.info.compute) + ' CU for lease'
                : site.route === 'training'
                  ? nshort(forecast.stats.trainingCompute) + ' training CU'
                  : nshort(forecast.stats.tokens) +
                    ' tokens/s · ' +
                    forecast.stats.uptime.toFixed(1) +
                    '% uptime'}
            </b>
          </div>
        )}
        <button
          className="fl-wide fl-main"
          disabled={!valid}
          onClick={() => {
            send((d) => install(d, site.id, item.id, quantity, support))
            setQuantity(1)
          }}
        >
          <Cpu />
          Install {num(quantity)} · {money(quote.total)}
          {quote.discount > 0 && item.cost > 0 ? ' (−' + pcts(quote.discount) + ')' : ''}
        </button>
        {!valid && (
          <p className="fl-warn">
            {!quantity
              ? 'Enter a rack count.'
              : quantity > free
                ? 'Only ' + num(free) + ' empty bays. Expand the site or retire older racks.'
                : quantity > (item.stock ?? Infinity)
                  ? 'Insufficient manufactured stock.'
                  : 'Need ' + money(quote.total - s.cash) + ' more.'}
          </p>
        )}
        {forecast && forecast.info.delivered < 0.99 && (
          <p className="fl-warn">
            Only {pcts(forecast.info.delivered)} of potential output. Check utilities and crew coverage.
          </p>
        )}
        <p>
          Bulk discounts at 10, 100 and 1,000 racks. Older generations get cheaper yearly.{' '}
          {s.effects.shortage ? 'Supply shortage adds 35% to retail prices.' : ''}
        </p>
      </Section>
      <Section label="Installed racks">
        {!site.lots.length && <p>No racks installed.</p>}
        {site.lots.map((lot) => (
          <div key={lot.id} className="fl-lot">
            <div className="fl-heading">
              <b>
                {num(lot.count)} × {stock.get(lot.id)?.name || 'Custom silicon'}
              </b>
              <button
                onClick={() => {
                  retiringId(retiring === lot.id ? '' : lot.id)
                  setAmount(1)
                }}
              >
                {retiring === lot.id ? 'Cancel' : 'Retire'}
              </button>
            </div>
            {retiring === lot.id && (
              <>
                <Amount label="Retire permanently" value={amount} set={setAmount} quick={[1, lot.count]} />
                <p>Custom silicon has no resale value. External equipment returns up to 25% of list price.</p>
                <button
                  className="fl-wide fl-warn"
                  disabled={!amount || amount > lot.count}
                  onClick={() => {
                    send((d) => retire(d, site.id, lot.id, amount))
                    retiringId('')
                  }}
                >
                  Retire {num(amount)} · recover {money(resale(s, site, lot.id, amount))}
                </button>
              </>
            )}
          </div>
        ))}
      </Section>
    </>
  )
}

const powerIcons = {
  solar: Sun,
  wind: Wind,
  fusion: BatteryCharging,
  crews: Users,
  substation: Zap,
  cooling: Snowflake,
}
function Energy({ s, site, send }: Brief) {
  const [which, setWhich] = useState<Build>('solar')
  const [qty, setQty] = useState(1)
  const spec = works[which]
  const m = siteStats(s, site)
  const after = siteStats(s, { ...site, [which]: site[which] + Math.min(100000, qty) })
  const change = m.expenses - after.expenses
  return (
    <>
      <Section label="Power & operations">
        <GaugeLine title="Peak power" current={m.peak} max={m.grid + m.generated} unit="MW" />
        <GaugeLine title="Heat removal" current={m.heat} max={m.cooling} unit="MW" />
        <GaugeLine title="Crew coverage" current={m.count} max={m.staffed} unit="racks" />
        <Metrics
          rows={[
            ['On-site', mw(m.generated)],
            ['Grid', mw(m.grid)],
            ['PUE', m.pue.toFixed(2)],
          ]}
        />
        <p>
          {s.effects.outage ? 'Outage · grid limited to 32%. ' : ''}
          {s.effects.heatwave ? 'Heatwave · extra cooling required. ' : ''}Local plants supply this campus
          first, reducing utility costs and shielding racks from outages.
        </p>
      </Section>
      <Section label="Build facilities">
        <div className="fl-work">
          {(Object.keys(works) as Build[]).map((k) => {
            const Icon = powerIcons[k]
            return (
              <button key={k} aria-pressed={k === which} onClick={() => setWhich(k)}>
                <Icon />
                {works[k].label}
                <small>
                  {works[k].unit} · {site[k]} built
                </small>
              </button>
            )
          })}
        </div>
        <Amount label="Units" value={qty} set={setQty} quick={[1, 5, 10, 25, 100]} />
        <div className="fl-quote">
          <span>{change > 0 ? 'Savings' : 'Added costs'} / mo</span>
          <b>{money(Math.abs(change))}</b>
        </div>
        <button
          className="fl-wide fl-main"
          disabled={qty < 1 || qty + site[which] > 100000 || s.cash < spec.cost * qty}
          onClick={() => send((d) => addWorks(d, site.id, which, qty))}
        >
          <Plus />
          {spec.label} · {money(spec.cost * qty)}
        </button>
      </Section>
    </>
  )
}

function CloudDesk({ s, send }: { s: GameState; send: (edit: Edit) => void }) {
  const f = s.fleet ?? newFleet(s.day)
  const m = stats(s),
    totals = fleetEffects(s)
  const [lease, setLease] = useState(f.lease)
  const [burst, setBurst] = useState(f.burstCap)
  const [capex, setCapex] = useState(f.capex)
  const [reserve, setReserve] = useState(f.reserve)
  const missing = needed(m)
  const rec = Math.min(1e9, f.lease + f.burst + missing)
  const days = forecast(f, m)
  const dirty = burst !== f.burstCap || capex !== f.capex || reserve !== f.reserve
  const estimate = useMemo(() => stats({ ...s, fleet: { ...f, lease, burst: 0 } }), [s, lease])
  return (
    <div className="fl-split">
      <div className="fl-left">
        <Section label="Inference forecast">
          <GaugeLine title="Demand" current={m.demand} max={m.tokens} unit="tokens/s" />
          <Metrics
            rows={[
              ['Uptime', m.uptime.toFixed(1) + '%'],
              ['Rented', nshort(f.lease + f.burst) + ' CU'],
              ['Rent / mo', money((f.lease + f.burst) * leaseRate)],
            ]}
          />
          <p className={days <= 7 ? 'fl-warn' : ''}>
            {!m.live.id
              ? 'Launch your first model to track traffic.'
              : !days
                ? 'At capacity. Add inference or rent compute below.'
                : days === Infinity
                  ? 'No sustained demand increase measured.'
                  : 'At recent growth, spare capacity runs out in about ' + num(days) + ' days.'}
          </p>
        </Section>
        <Section label="Sell spare capacity">
          <Metrics
            rows={[
              ['Offered', nshort(totals.leased) + ' CU'],
              ['Buyer limit', nshort(marketLimit(s))],
              ['Income / mo', money(totals.income)],
            ]}
          />
          <p>
            Set a campus workload to Lease out. Buyers pay {money(leaseQuote(s))}/CU per month at today’s
            rate. Unsold capacity still draws power.
          </p>
        </Section>
      </div>
      <div className="fl-right">
        <Section label="Emergency cloud">
          <p>
            Rent dedicated inference immediately at {money(leaseRate)} per compute unit per month. Charged
            daily until canceled.
          </p>
          {missing > 0 && (
            <button className="fl-wide" onClick={() => setLease(rec)}>
              <Gauge />
              Target 10% headroom · {nshort(rec)} CU
            </button>
          )}
          <Amount label="Manual lease · CU" value={lease} set={setLease} quick={[0, 500, 5000, 50000]} />
          <div className="fl-quote">
            <span>Projected uptime</span>
            <b>
              {estimate.uptime.toFixed(1)}% · {nshort(estimate.tokens)} tokens/s
            </b>
          </div>
          <button
            className="fl-main fl-wide"
            disabled={lease === f.lease || lease > 1e9}
            onClick={() => send((d) => manualLease(d, lease))}
          >
            {lease ? 'Set lease · ' + money(lease * leaseRate) + '/mo' : 'End manual lease'}
          </button>
          {lease > 0 && s.cash < (lease * leaseRate) / 30 && (
            <p className="fl-warn">Keep at least one day of rent in cash.</p>
          )}
        </Section>
        <Section label="Auto expansion">
          <p>
            Daily controller targets 10% spare inference. Set zero to switch each option off. Manual leases
            are separate.
          </p>
          <Amount
            label="Burst rental limit · $/mo"
            value={burst}
            set={setBurst}
            quick={[0, 100000, 1e6, 10e6]}
          />
          <p>
            Rent only during shortages. Currently using {num(f.burst)} CU for {money(f.burst * leaseRate)}/mo.
          </p>
          {s.works?<p>Set monthly building limits and approvals in Construction → Manager.</p>:<>
          <Amount
            label="Construction limit · $/30 days"
            value={capex}
            set={setCapex}
            quick={[0, 5e6, 50e6, 1e9]}
          />
          <p>
            Buy B200s at dedicated inference sites, or open a new small site in your home city.{' '}
            {money(f.spent)} spent this cycle. New buildings incur monthly overhead.
          </p></>}
          <Amount
            label="Minimum cash reserve · $"
            value={reserve}
            set={setReserve}
            quick={[0, 1e6, 10e6, 100e6]}
          />
          <button
            className="fl-wide fl-main"
            disabled={!dirty}
            onClick={() => send((d) => setPolicy(d, burst, capex, reserve))}
          >
            {dirty ? 'Apply spending limits' : 'Limits saved'}
          </button>
        </Section>
      </div>
    </div>
  )
}

export default function Fleet({ s, update, initial, design }: Props) {
  const [page, setPage] = useState<Page>(tabs.find((t) => t[0] === initial)?.[0] ?? 'centers')
  const f = s.fleet ?? newFleet(s.day)
  const [id, setId] = useState(f.sites[0]?.id ?? 1)
  const [create, setCreate] = useState(false)
  const here = f.sites.find((x) => x.id === id) ?? f.sites[0]
  const stock = useMemo(() => inventory(s), [s])
  const info = here ? siteStats(s, here, stock) : null
  const totals = useMemo(() => fleetEffects(s), [s])
  const pane = useRef<HTMLDivElement>(null)
  const change = (p: Page) => {
    setPage(p)
    setCreate(false)
    pane.current?.scrollTo(0, 0)
  }
  return (
    <div className="fl-root">
      <nav>
        {tabs.map(([id, name, Icon]) => (
          <button aria-pressed={page === id} key={id} onClick={() => change(id)}>
            <Icon />
            {name}
          </button>
        ))}
        <div>
          <span>
            {num(totals.sites)} {totals.sites === 1 ? 'campus' : 'campuses'} · {num(totals.racks)}{' '}
            {totals.racks === 1 ? 'rack' : 'racks'}
          </span>
          <b>{money(totals.expenses)}/mo</b>
        </div>
      </nav>
      {page === 'cloud' ? (
        <CloudDesk s={s} send={update} />
      ) : !here || create ? (
        <Create
          s={s}
          cancel={here ? () => setCreate(false) : undefined}
          send={(edit) => {
            update(edit)
            setId(f.next)
            setCreate(false)
          }}
        />
      ) : (
        <div className="fl-split">
          <div className="fl-left">
            <div className="fl-heading">
              <h2>
                {num(f.sites.length)} {f.sites.length === 1 ? 'campus' : 'campuses'}
              </h2>
              <button onClick={() => setCreate(true)}>
                <Plus />
                New campus
              </button>
            </div>
            <Selector
              sites={f.sites}
              current={here}
              pick={(n) => {
                setId(n)
                pane.current?.scrollTo(0, 0)
              }}
            />
            <Picture site={here} s={s} />
            {design&&<button className="fl-wide fl-main" onClick={()=>design(here.id)}>Design this campus</button>}
            <div className="fl-place">
              <b>{countryById(here.country).city}</b>
              <span>{routes[here.route]}</span>
            </div>
            <GaugeLine title="Bays" current={info!.count} max={campuses[here.tier].slots} />
            <Metrics
              rows={[
                ['Output', pcts(info!.delivered)],
                ['Draw', mw(info!.mw)],
                ['Heat', num(info!.temp) + '°C'],
              ]}
            />
            {info!.delivered < 0.99 && (
              <p className="fl-warn">Reduced output · Check staffing, cooling and available power.</p>
            )}
            <p>
              {campuses[here.tier].name} · {info!.gpu} · {money(info!.expenses)}/mo
            </p>
          </div>
          <div className="fl-right" key={here.id + '-' + page} ref={pane}>
            {page === 'centers' ? (
              <Overview site={here} s={s} page={change} send={update} />
            ) : page === 'gpu' ? (
              <Orders site={here} s={s} stock={stock} send={update} />
            ) : (
              <Energy site={here} s={s} send={update} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}
