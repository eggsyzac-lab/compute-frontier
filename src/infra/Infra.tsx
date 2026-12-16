import { useState, type ReactNode } from 'react'
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  Boxes,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CircleDollarSign,
  Cpu,
  Gauge,
  ListChecks,
  PlugZap,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { stats } from '../sim/metrics'
import { countryById } from '../business'
import { discoveryEffects } from '../discovery'
import { money } from '../ui/shared'
import {
  bid,
  buildPlant,
  capacity,
  contractPower,
  infraEffects,
  maxUnits,
  newInfra,
  plantKeys,
  policy,
  purchase,
  reserve,
  retire,
  salvage,
  service,
  serviceFee,
  storeCapacity,
  tariffs,
  togglePeak,
  utilities,
  utilityResale,
  withdraw,
  type InfraState,
  type Plant,
} from './index'
import { catalog, kinds, unitPrice, workloads, type Kind, type Work } from './catalog'
import { briefs, compliance, offer, priorities, tasks, tiers, type Priority } from './contracts'
import { allowance, cooling, gridPrice, order, preview, rate, resources, weather } from './dispatch'
import { Chassis, LoadChart } from './Instrument'
import './infra.css'

const tabs = {
  jobs: ['Dispatch', ListChecks],
  market: ['Contracts', BriefcaseBusiness],
  gear: ['Hardware', Cpu],
  power: ['Energy', Zap],
} as const
type Tab = keyof typeof tabs
type Input = { s: GameState; update: (fn: (draft: GameState) => void | string) => void; initial?: string }
type Panel = Input & { f: InfraState; m: Stats; go: (tab: Tab) => void }

const value = (n: number, d = 1) =>
  Number(n.toFixed(d)).toLocaleString('en-US', { maximumFractionDigits: Math.max(1, d) })
const percent = (x: number) => value(x) + '%'
const dollars = (x: number) =>
  Math.abs(x) < 100 ? (x < 0 ? '−' : '') + '$' + Math.abs(x).toFixed(2) : money(x)
const kw = (mw: number) =>
  mw < 0.001 ? value(mw * 1e6) + ' W' : mw < 1 ? value(mw * 1000) + ' kW' : value(mw, 2) + ' MW'
const kwh = (mwh: number) => (mwh < 1 ? value(mwh * 1000) + ' kWh' : value(mwh, 2) + ' MWh')
const hour = (h: number) => String(h).padStart(2, '0') + ':00'
function Row({
  children,
  selected,
  onPick,
  suffix,
}: {
  children: ReactNode
  selected?: boolean
  onPick: () => void
  suffix?: ReactNode
}) {
  return (
    <button className="if-row" aria-pressed={selected} onClick={onPick}>
      <span>{children}</span>
      {suffix ?? <ChevronRight size={16} />}
    </button>
  )
}
function Metrics({ data }: { data: [string, ReactNode][] }) {
  return (
    <div className="if-metrics">
      {data.map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
}
function Meter({ n }: { n: number }) {
  return (
    <div className="if-meter">
      <i style={{ width: Math.max(0, Math.min(100, n)) + '%' }} />
    </div>
  )
}
function Toggle({ on, set, children }: { on: boolean; set: () => void; children: ReactNode }) {
  return (
    <button className="if-toggle" aria-pressed={on} onClick={set}>
      <i>{on && <Check size={12} />}</i>
      {children}
    </button>
  )
}
function Qty({ n, set, max = maxUnits }: { n: number; set: (n: number) => void; max?: number }) {
  return (
    <div className="if-rowline">
      <label>
        Units{' '}
        <input
          aria-label="Unit quantity"
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={n || ''}
          onBlur={() => !n && set(1)}
          onChange={(ev) => set(Math.min(max, Math.max(0, Math.trunc(Number(ev.target.value)))))}
        />
      </label>
      {[1, 10, 100].map((q) => (
        <button key={q} onClick={() => set(q)} aria-pressed={n === q}>
          {q}×
        </button>
      ))}
    </div>
  )
}
function Jobs({ s, f, m, go, update }: Panel) {
  const [selected, select] = useState<number>(0)
  const [confirm, setConfirm] = useState(false)
  const [amount, edit] = useState(f.reserve)
  const j = f.jobs.find((job) => job.id === selected)
  const pool = resources(f, m)
  const last = f.last
  const log = f.history
  const pick = (i: number) => {
    select(i)
    setConfirm(false)
  }
  return (
    <div className="if-split">
      <aside>
        <Row selected={!j} onPick={() => pick(0)}>
          <strong>
            <Activity size={15} /> Annex overview
          </strong>
          <small>
            {value(pool.cu)} CU · {f.jobs.length} active
          </small>
        </Row>
        {[...f.jobs].sort(order).map((job) => (
          <Row key={job.id} selected={job.id === j?.id} onPick={() => pick(job.id)}>
            <strong>{job.customer}</strong>
            <small>
              {priorities[job.priority]} · due day {job.due}
            </small>
            <Meter n={(job.progress / job.hours) * 100} />
            <small>
              {job.bottleneck} · {percent((job.progress / job.hours) * 100)}
            </small>
          </Row>
        ))}
        <div className="if-stack">
          <button className="if-primary" onClick={() => go('market')}>
            Find work <ArrowRight size={16} />
          </button>
          <small>
            Reputation {f.trust}/100 · {f.wins} delivered · {f.failed} missed
          </small>
        </div>
      </aside>
      {j ? (
        <article key={j.id}>
          <div className="if-heading">
            <span>
              {workloads[j.kind]} · {value(j.lanes)} lanes
            </span>
            <b>{money(j.fee)}</b>
          </div>
          <h2>{j.customer}</h2>
          <p>
            {briefs[j.kind].task}. Due day {j.due}. {j.green && 'Requires 80% clean electricity.'}
          </p>
          <Meter n={(100 * j.progress) / j.hours} />
          <Metrics
            data={[
              ['Service', value(j.progress) + ' / ' + j.hours + ' h'],
              ['Target SLA', j.sla + '%'],
              ['Delivered', j.eligible ? percent(compliance(j)) : 'Pending'],
              ['Queue delay', j.delay + ' h'],
              ['Meter cost', dollars(j.cost)],
              ['Last limit', j.bottleneck],
              ['Clean share', j.progress ? percent((j.cleanHours / j.progress) * 100) : 'Pending'],
              ['Maximum penalty', money(j.penalty)],
              ['Time left', (j.due - s.day) * 24 + ' h'],
            ]}
          />
          <h3>Dispatch priority</h3>
          <div className="if-rowline">
            {priorities.map((name, i) => (
              <button
                className="if-grow"
                key={name}
                aria-pressed={i === j.priority}
                onClick={() => update((d) => policy(d, j.id, i as Priority, j.offPeak, j.pinned))}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="if-rowline">
            <Toggle
              on={j.pinned}
              set={() => update((d) => policy(d, j.id, j.priority, j.offPeak, !j.pinned))}
            >
              Reserve 50%
            </Toggle>
            {!briefs[j.kind].live && (
              <Toggle
                on={j.offPeak}
                set={() => update((d) => policy(d, j.id, j.priority, !j.offPeak, j.pinned))}
              >
                Off-peak only
              </Toggle>
            )}
          </div>
          <p>
            Reservations run first for half of each requested resource. Urgent work then takes priority, with
            earlier deadlines breaking ties. Service is measured per scheduled hour. Hours with no service
            count as queue delay.
          </p>
          {confirm ? (
            <div className="if-rowline">
              <button onClick={() => setConfirm(false)}>Keep job</button>
              <button
                className="if-danger"
                onClick={() => {
                  update((d) => withdraw(d, j.id))
                  pick(0)
                }}
              >
                Withdraw for {money(j.penalty)}
              </button>
            </div>
          ) : (
            <button className="if-danger" onClick={() => setConfirm(true)}>
              Withdraw bid and pay penalty
            </button>
          )}
        </article>
      ) : (
        <article key="overview">
          <div className="if-heading">
            <span>{countryById(s.founder.country).city} · metered annex</span>
            <Gauge size={18} />
          </div>
          <h2>{f.jobs.length ? 'Dispatch running' : 'Ready for work'}</h2>
          {!pool.cu && (
            <div className="if-callout">
              <strong>First shift</strong>
              <p>
                Install one Cairn Finch, then bid for one lane of data processing. Keep the quote below the
                buyer’s limit. You can also reserve shared compute below.
              </p>
              <button onClick={() => go('gear')}>
                <Server size={16} /> Select hardware <ArrowRight size={15} />
              </button>
            </div>
          )}
          <Metrics
            data={[
              ['Compute units', value(pool.cu) + ' CU'],
              ['Memory', value(pool.ram) + ' GB'],
              ['Data bus', value(pool.bw) + ' GB/s'],
              ['Scratch storage', value(pool.storage) + ' TB'],
              ['Network', value(pool.gbps) + ' Gb/s'],
              ['Utilization', last ? percent(last.utilization) : 'Pending'],
              ['Ports', value(pool.ports) + ' Gb/s'],
              ['Switch', value(pool.spine) + ' Gb/s'],
              ['Fiber', value(pool.uplink) + ' Gb/s'],
            ]}
          />
          <p>
            The slowest of ports, switch and fiber limits traffic. Sales and energy settle at midnight.
            Monthly upkeep of {money(infraEffects(s).expenses)} is included in operating costs.
          </p>
          <h3>Shared compute</h3>
          <p>
            {value(m.reservedCompute)} CU in use from a total {value(m.rawCompute)} CU. The main fleet keeps
            its dedicated allocations. The annex borrows up to your limit while jobs are active.
          </p>
          <div className="if-rowline">
            <label>
              CU{' '}
              <input
                type="number"
                min={0}
                max={1e9}
                inputMode="numeric"
                value={amount || ''}
                placeholder="0"
                onChange={(ev) => edit(Math.min(1e9, Math.max(0, Math.trunc(+ev.target.value))))}
              />
            </label>
            <button onClick={() => edit(0)}>Clear</button>
            <button onClick={() => edit(Math.min(1e9, Math.floor(m.rawCompute * 0.25)))}>25%</button>
            <button className="if-primary" onClick={() => update((d) => reserve(d, amount))}>
              Apply limit
            </button>
          </div>
          <p>
            Limit set to {value(f.reserve)} CU. Each borrowed CU can use up to 16 GB of spare memory. Campus
            power is billed at the source.
          </p>
          <h3>Settlement log</h3>
          {last && (
            <p>
              Day {last.day} · {dollars(last.payments)} in job settlements · {dollars(last.cost)} metered
              utilities
            </p>
          )}
          {!log.length && <p>Bid results, fees and penalties will appear here.</p>}
          {log.map((r, i) => (
            <div className="if-record" key={i}>
              <span>
                <strong>{r.customer}</strong>
                <small>
                  Day {r.day} · {r.result}{' '}
                  {r.result !== 'Outbid' && '· ' + percent(r.compliance) + ' service'}
                </small>
              </span>
              {r.result !== 'Outbid' && (
                <span>
                  <b className={r.paid >= r.cost ? 'if-good' : 'if-warn'}>{dollars(r.paid - r.cost)}</b>
                  <small>{dollars(r.cost)} energy</small>
                </span>
              )}
            </div>
          ))}
          {!!log.length && (
            <p>Net after allocated metered costs. Unassigned idle load and monthly service are separate.</p>
          )}
        </article>
      )}
    </div>
  )
}
function Market({ s, f, m, go, update }: Panel) {
  const [kind, pick] = useState<Work>('data')
  const [quote, setQuote] = useState(95)
  const [tier, setTier] = useState(0)
  const [offPeak, setOff] = useState(false)
  const [pinned, setPin] = useState(false)
  const active = f.jobs.find((j) => j.kind === kind)
  const terms = active ?? offer(s, kind, tier, quote)
  const profile = briefs[kind]
  const lanes = terms.lanes
  const closed = f.jobs.some((j) => j.kind === kind) || (f.claimed[kind] ?? 0) >= s.day
  const borrow = f.jobs.length ? m.reservedCompute : Math.min(f.reserve, m.rawCompute)
  const pool = resources(f, m, borrow)
  const { portion, limit } = allowance(pool, kind, lanes)
  const nightly = offPeak && !profile.live
  const provided = profile.days * (nightly ? 9 : 24)
  const chance = quote <= terms.limit
  const projection = pool.cu && !closed ? preview(s, m, f, terms, nightly, pinned, discoveryEffects(s)) : null
  const miss = projection?.result !== 'Delivered'
  const lastBid = f.history.find((r) => r.kind === kind && r.day >= terms.expires - 3)
  const locked = closed || !pool.cu
  return (
    <div className="if-split">
      <aside>
        <h3>Open calls · day {s.day}</h3>
        {(['data', ...tasks.filter((k) => k !== 'data')] as Work[]).map((k) => {
          const ad = offer(s, k, tier, quote)
          const pending = f.jobs.some((j) => j.kind === k) || (f.claimed[k] ?? 0) >= s.day
          return (
            <Row key={k} selected={kind === k} onPick={() => pick(k)}>
              <strong>{workloads[k]}</strong>
              <small>
                {pending
                  ? 'Closed'
                  : (briefs[k].live ? 'Live' : 'Batch') +
                    ' · ' +
                    money(ad.fee) +
                    (ad.green ? ' · Clean' : '')}
              </small>
            </Row>
          )
        })}
      </aside>
      <article key={kind + String(closed)}>
        <div className="if-heading">
          <span>
            {workloads[kind]} · closes day {terms.expires}
          </span>
          <span>{profile.live ? 'Live' : 'Batch'}</span>
        </div>
        <h2>{terms.customer}</h2>
        <p>
          {profile.task}.{' '}
          {terms.green && (
            <strong className="if-good">
              Clean power bonus included. Supply at least 80% clean electricity.
            </strong>
          )}
        </p>
        {closed && (
          <div className="if-callout">
            <strong>
              {active
                ? 'Contract in progress'
                : lastBid?.result === 'Outbid'
                  ? terms.rival + ' won this bid.'
                  : 'This bid is closed.'}
            </strong>
            <button onClick={() => go('jobs')}>
              Open dispatch <ArrowRight size={15} />
            </button>
          </div>
        )}
        <div className="if-rowline">
          <label>
            Lanes
            <select disabled={closed} value={terms.tier} onChange={(e) => setTier(+e.target.value)}>
              {tiers.map((n, i) => (
                <option key={n} value={i}>
                  {value(n)}
                </option>
              ))}
            </select>
          </label>
          <strong className="if-good">{money(terms.fee)} payout</strong>
        </div>
        <Metrics
          data={[
            ['Compute', value(profile.cu * lanes) + ' CU'],
            ['Memory', value(profile.ram * lanes) + ' GB'],
            ['Bandwidth', value(profile.bw * lanes) + ' GB/s'],
            ['Storage', value(profile.storage * lanes) + ' TB'],
            ['Connection', value(profile.gbps * lanes) + ' Gb/s'],
            ['Work', profile.hours + ' h'],
            ['Due', 'Day ' + terms.due],
            ['Service target', profile.sla + '%'],
            ['Penalty', money(terms.penalty)],
          ]}
        />
        {!closed && (
          <div className={'if-callout ' + (miss ? 'if-caution' : '')}>
            <strong>
              {projection
                ? miss
                  ? 'At risk · ' + projection.result
                  : 'Projected delivery · day ' + projection.finish
                : 'Install compute first'}
            </strong>
            {projection && (
              <>
                <p>
                  {provided} scheduled hours before deadline.{' '}
                  {portion === 1
                    ? 'Enough resources for exclusive service.'
                    : limit + ' caps isolated service at ' + percent(portion) + '.'}
                  {miss && ' Last constraint · ' + projection.limited + '.'}
                </p>
                <Metrics
                  data={[
                    ['Job complete', percent(projection.completion)],
                    ['Service', percent(projection.compliance)],
                    ['Clean share', percent(projection.clean)],
                    ['Queue delay', projection.delay + ' h'],
                    ['Meter share', dollars(projection.cost)],
                    ['Net payout', dollars(projection.net)],
                  ]}
                />
                <p>
                  Hourly projection includes the current queue, energy storage, outages and penalties. Assumes
                  today’s market and compute pool. Monthly upkeep is separate.
                </p>
              </>
            )}
            {!pool.cu && (
              <button onClick={() => go('gear')}>
                Install hardware <ArrowRight size={15} />
              </button>
            )}
          </div>
        )}
        {!closed && (
          <>
            <div className="if-rowline">
              <Toggle on={pinned} set={() => setPin(!pinned)}>
                Reserve 50%
              </Toggle>
              {!profile.live && (
                <Toggle on={nightly} set={() => setOff(!offPeak)}>
                  Off-peak only
                </Toggle>
              )}
            </div>
            <p>
              {profile.live
                ? 'Live work runs continuously. Missed hours reduce payment.'
                : 'Batch work can use off-peak hours only from 22:00 to 07:00. A late batch earns nothing.'}{' '}
              Missed service or clean energy targets incur the penalty.
            </p>
            <div className="if-heading">
              <span>Bid · {quote}%</span>
              <b className={chance ? 'if-good' : 'if-warn'}>Buyer limit {terms.limit}%</b>
            </div>
            <input
              type="range"
              aria-label="Bid price as a percentage of market"
              min="80"
              max="120"
              step="1"
              value={quote}
              onChange={(e) => setQuote(+e.target.value)}
            />
            <p>
              {chance
                ? 'Competing against ' + terms.rival + '. Winning locks this workload until settlement.'
                : 'Above the buyer’s limit. ' + terms.rival + ' will take this contract.'}
            </p>
            <button
              className="if-primary"
              disabled={locked}
              onClick={() => update((d) => bid(d, kind, tier, quote, 1, nightly, pinned))}
            >
              <BriefcaseBusiness size={16} />{' '}
              {locked
                ? 'Compute required'
                : !chance
                  ? 'Submit above limit'
                  : miss
                    ? 'Accept risk and bid ' + money(terms.fee)
                    : 'Submit bid · ' + money(terms.fee)}
            </button>
          </>
        )}
      </article>
    </div>
  )
}
function Gear({ s, f, update, go }: Panel) {
  const [filter, setFilter] = useState<Kind | 'owned' | 'all'>('cpu')
  const [sku, setSku] = useState(catalog[0].id)
  const [qty, setQty] = useState(1)
  const shown = catalog.filter(
    (p) =>
      filter === 'all' || p.kind === filter || (filter === 'owned' && f.units.some((l) => l.id === p.id)),
  )
  const item = shown.find((p) => p.id === sku) ?? shown[0]
  const lot = f.units.find((l) => l.id === item?.id)
  const cost = item ? unitPrice(s, item) : 0
  const locked = item && !s.campaign?.unlocked && s.day < item.releaseDay
  const choose = (id: string) => {
    setSku(id)
    setQty(1)
  }
  return (
    <div className="if-split">
      <aside>
        <div className="if-pick">
          <select
            aria-label="Product family"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as typeof filter)
              choose('')
            }}
          >
            <option value="owned">Installed · {f.units.length} models</option>
            <option value="all">All {catalog.length} models</option>
            {Object.entries(kinds).map(([k, name]) => (
              <option key={k} value={k}>
                {name}
              </option>
            ))}
          </select>
        </div>
        {shown.map((p) => {
          const count = f.units.find((l) => l.id === p.id)?.count
          return (
            <Row key={p.id} selected={p === item} onPick={() => choose(p.id)}>
              <strong>{p.name}</strong>
              <small>
                {p.releaseDay > s.day && !s.campaign?.unlocked
                  ? 'Ships day ' + p.releaseDay
                  : money(unitPrice(s, p)) + (p.compute ? ' · ' + value(p.compute) + ' CU' : '')}
                {count ? ' · ' + count + ' fitted' : ''}
              </small>
            </Row>
          )
        })}
      </aside>
      {item ? (
        <article key={item.id}>
          <div className="if-product">
            <div>
              <div className="if-heading">
                <span>
                  {kinds[item.kind]} · Gen {item.gen}
                </span>
              </div>
              <h2>{item.name}</h2>
              <p>{item.brief}</p>
              <strong className="if-good">{money(cost)} per unit</strong>
            </div>
            <Chassis p={item} />
          </div>
          <div className="if-rowline">
            <Qty n={qty} set={setQty} />
            <button
              className="if-primary"
              disabled={!!locked || !qty || s.cash < cost * qty}
              onClick={() => update((d) => purchase(d, item.id, qty))}
            >
              <Boxes size={17} />
              {locked
                ? 'Ships day ' + item.releaseDay
                : !qty
                  ? 'Enter quantity'
                  : s.cash < cost * qty
                    ? 'Need ' + money(cost * qty)
                    : 'Install · ' + money(cost * qty)}
            </button>
          </div>
          {lot && (
            <div className="if-callout">
              <strong>
                {value(lot.count)} installed · {percent(lot.health)} health · {value(lot.age, 0)} days in
                service
              </strong>
              <Meter n={lot.health} />
              <div className="if-rowline">
                <button
                  disabled={(lot.health >= 100 && lot.age === 0) || s.cash < serviceFee(lot)}
                  onClick={() => update((d) => service(d, item.id))}
                >
                  Refurbish all · {money(serviceFee(lot))}
                </button>
                <button
                  disabled={!qty || qty > lot.count}
                  onClick={() => update((d) => retire(d, item.id, qty))}
                >
                  Retire {qty} · +{money(salvage(lot) * qty)}
                </button>
              </div>
              <button onClick={() => go('market')}>
                Find contracts <ArrowRight size={15} />
              </button>
            </div>
          )}
          <Metrics
            data={[
              ['Compute', value(item.compute) + ' CU'],
              ['Memory', value(item.memory) + ' GB'],
              ['Bandwidth', value(item.bandwidth) + ' GB/s'],
              ['Storage', value(item.storage) + ' TB'],
              ['Connection', value(item.network) + ' Gb/s'],
              ['Power', kw(item.power)],
              ['Heat', kw(item.heat)],
              item.capacity
                ? ['Grid delivery', kw(item.capacity)]
                : ['Efficiency', value(item.efficiency) + ' CU/MW'],
              ['Reliability', value(item.reliability, 4) + '%'],
              ['Expected life', value(item.life) + ' d'],
              ['Service', money(item.maintenance) + '/mo'],
              ['Introduced', 'Day ' + item.releaseDay],
            ]}
          />
          <h3>Workload fit</h3>
          <p>
            {item.compute ? item.compatibility.map((k) => workloads[k]).join(' · ') : 'Shared by all jobs.'}
          </p>
          {!!item.compute && (
            <p>
              {item.kind === 'quantum'
                ? 'Experimental arrays only run the listed workloads.'
                : 'Other jobs run at 55% speed.'}{' '}
              Performance starts falling below 60% health. Refurbishing resets age and health.
            </p>
          )}
          <p>
            Installs here serve the remote annex only. For your live models, place processors in a server room
            through construction.
          </p>
        </article>
      ) : (
        <article>
          <h2>Annex inventory empty</h2>
          <p>Choose a product family to compare processors and add equipment.</p>
          <button onClick={() => setFilter('cpu')}>Show CPU systems</button>
        </article>
      )}
    </div>
  )
}

function Energy({ s, f, m, go, update }: Panel) {
  const [section, pick] = useState<Plant | 'meter' | 'tariff'>('meter')
  const [selected, select] = useState(12)
  const [qty, setQty] = useState(1)
  const plant = section === 'meter' || section === 'tariff' ? undefined : utilities[section]
  const today = weather(s, s.day)
  const last = f.last
  const power = resources(f, m)
  const boost = discoveryEffects(s)
  const { cool, pue } = cooling(f, today.ambient, today.humidity, boost.cooling)
  const full = (power.idle + power.dynamic) * boost.power * pue
  const h = last?.hours[selected]
  const switchSection = (next: typeof section) => {
    pick(next)
    setQty(1)
  }
  const storage = storeCapacity(f)
  const locked = !s.campaign?.unlocked && section === 'fusion' && s.day < 1801
  return (
    <div className="if-split">
      <aside>
        <Row selected={section === 'meter'} onPick={() => switchSection('meter')}>
          <strong>
            <Gauge size={15} /> Meter room
          </strong>
          <small>Energy and cooling</small>
        </Row>
        <Row selected={section === 'tariff'} onPick={() => switchSection('tariff')}>
          <strong>
            <PlugZap size={15} /> Supply terms
          </strong>
          <small>
            {tariffs[f.tariff]} · {dollars(gridPrice(s, s.day, 12))}/MWh
          </small>
        </Row>
        <h3>On-site utilities</h3>
        {plantKeys.map((k) => (
          <Row key={k} selected={section === k} onPick={() => switchSection(k)}>
            <strong>{utilities[k].name}</strong>
            <small>
              {money(utilities[k].cost)} · {f.plant[k]} installed
            </small>
          </Row>
        ))}
      </aside>
      <article key={section}>
        {section === 'meter' ? (
          <>
            <div className="if-heading">
              <span>{countryById(s.founder.country).name} · annex grid</span>
              <BatteryCharging size={18} />
            </div>
            <h2>{last ? 'Day ' + last.day + ' meter' : 'Power forecast'}</h2>
            {last && h && (
              <>
                <LoadChart hours={last.hours} selected={selected} select={select} />
                <div className="if-rowline">
                  <span>
                    {hour(selected)} · {dollars(h.price)}/MWh
                  </span>
                  <b>Load {kw(h.mw)}</b>
                  <b className="if-good">Local {kw(h.generated)}</b>
                </div>
                <input
                  type="range"
                  aria-label="Meter hour"
                  value={selected}
                  min="0"
                  max="23"
                  onChange={(e) => select(+e.target.value)}
                />
                <p>
                  Bars show tariff, with off-peak hours in blue. Lines compare facility load and local
                  generation. At {hour(selected)}, {percent(h.served)} of scheduled service ran.
                </p>
                <Metrics
                  data={[
                    ['Utility bill', dollars(last.cost)],
                    ['Load', kwh(last.energy)],
                    ['Clean supply', percent(last.renewable)],
                    ['Grid', kwh(last.grid)],
                    ['Local use', kwh(last.green)],
                    ['Fuel', kwh(last.fuel)],
                    ['Carbon', value(last.carbon) + ' kg'],
                    ['Water', value(last.water, 2) + ' m³'],
                    ['Peak temp', value(last.maxTemp) + ' °C'],
                    ['Power limits', last.shortage + ' h'],
                    ['Spilled energy', kwh(last.curtailment)],
                    ['PUE', value(last.pue, 2)],
                  ]}
                />
                <p>
                  Clean energy grade{' '}
                  {last.energy === 0
                    ? 'unrated'
                    : last.renewable >= 95
                      ? 'A+'
                      : last.renewable >= 80
                        ? 'A'
                        : last.renewable >= 50
                          ? 'B'
                          : 'C'}
                  . Clean contracts require 80% of delivered work to use renewable or zero-carbon power.
                  Stored electricity retains its source mix.
                </p>
                <h3>Today’s forecast</h3>
              </>
            )}
            <Metrics
              data={[
                ['Grid limit', kw(power.grid)],
                ['Full load', kw(full)],
                ['Noon tariff', dollars(gridPrice(s, s.day, 12)) + '/MWh'],
                ['Cooling', kw(cool)],
                ['Full heat', kw((power.idleHeat + power.dynamic) * boost.power)],
                ['Cooling PUE', value(pue, 2)],
                ['Outside', value(today.ambient) + ' °C'],
                ['Humidity', percent(today.humidity)],
                ['Emergency', kw(capacity(f, 'backup'))],
              ]}
            />
            {!last && <p>Complete one day with equipment or a contract to see the 24-hour meter history.</p>}
            <p>
              The annex has a 150 kW grid feed and air cooling. Add a power distribution unit to draw more, or
              install generation. Excess heat slows jobs and wears out equipment.
            </p>
            <div className="if-rowline">
              <button onClick={() => switchSection('tariff')}>
                Supply terms <ArrowRight size={15} />
              </button>
              <button onClick={() => go('gear')}>
                Hardware <ArrowRight size={15} />
              </button>
            </div>
          </>
        ) : section === 'tariff' ? (
          <>
            <div className="if-heading">
              <span>Electricity procurement</span>
              <ShieldCheck size={17} />
            </div>
            <h2>{tariffs[f.tariff]}</h2>
            <p>
              {f.tariff === 'spot'
                ? 'Day-ahead forecast for the national grid. Off-peak hours run from 22:00 to 07:00.'
                : dollars(f.price) +
                  ' per MWh until day ' +
                  f.ppaUntil +
                  '. Spot billing resumes automatically.'}
            </p>
            <Metrics
              data={[
                ['Night · 02:00', dollars(gridPrice(s, s.day, 2))],
                ['Noon · 12:00', dollars(gridPrice(s, s.day, 12))],
                ['Peak · 18:00', dollars(gridPrice(s, s.day, 18))],
              ]}
            />
            <h3>30-day power purchase agreements</h3>
            <p>
              Locks the price for all grid imports. The spot and fixed contracts use a simulated 23% renewable
              grid mix. The renewable agreement covers all imported power with clean supply. Grid outages
              still apply.
            </p>
            {(['fixed', 'green'] as const).map((k) => (
              <button
                key={k}
                disabled={f.ppaUntil > s.day}
                onClick={() => update((d) => contractPower(d, k))}
              >
                Sign {tariffs[k]} · {dollars(rate(s, s.day, k))}/MWh
              </button>
            ))}
            <p>
              Each agreement is binding for 30 days. The national grid may disconnect during regional outages.
              Keep backup power for live service.
            </p>
          </>
        ) : (
          plant && (
            <>
              <div className="if-heading">
                <span>Utility project</span>
                <PlugZap size={18} />
              </div>
              <h2>{plant.name}</h2>
              <p>{plant.description}</p>
              <Metrics
                data={[
                  ['Per unit', value(plant.capacity, 3) + ' ' + plant.unit],
                  ['Upkeep', money(plant.upkeep) + '/mo'],
                  ['Capital', money(plant.cost)],
                  ['Installed', value(f.plant[section])],
                  ['Capacity', value(capacity(f, section), 3) + ' ' + plant.unit],
                  ['Current service', money(f.plant[section] * plant.upkeep) + '/mo'],
                ]}
              />
              <Qty n={qty} set={setQty} />
              <div className="if-rowline">
                <button
                  className="if-primary"
                  disabled={!qty || locked || s.cash < qty * plant.cost}
                  onClick={() => update((d) => buildPlant(d, section, qty))}
                >
                  {locked
                    ? 'Opens day 1801'
                    : (s.cash < qty * plant.cost ? 'Need ' : 'Install · ') + money(qty * plant.cost)}
                </button>
                <button
                  disabled={!qty || qty > f.plant[section]}
                  onClick={() => update((d) => buildPlant(d, section, -qty))}
                >
                  Sell · +{money(utilityResale(section) * qty)}
                </button>
              </div>
            </>
          )
        )}
        {(section === 'meter' || section === 'battery' || section === 'ups' || section === 'tariff') && (
          <>
            <h3>
              Storage · {kwh(f.charge)} of {kwh(storage)}
            </h3>
            <Meter n={storage ? (100 * f.charge) / storage : 0} />
            <Toggle on={f.peak} set={() => update((d) => togglePeak(d))}>
              Use stored power at peak spot prices
            </Toggle>
            <p>
              Storage takes surplus generation and off-peak grid power at 92% efficiency. Leave peak support
              off to hold the charge for supply interruptions.
            </p>
          </>
        )}
      </article>
    </div>
  )
}

export default function Infra({ s, initial, update }: Input) {
  const [tab, go] = useState<Tab>(initial && Object.hasOwn(tabs, initial) ? (initial as Tab) : 'jobs')
  const f = s.infra ?? newInfra()
  const m = stats(s)
  const Current = { jobs: Jobs, market: Market, gear: Gear, power: Energy }[tab]
  return (
    <div className="if-console">
      <nav aria-label="Dispatch and utilities">
        {(Object.keys(tabs) as Tab[]).map((k) => {
          const [name, Icon] = tabs[k]
          return (
            <button key={k} aria-pressed={k === tab} onClick={() => go(k)}>
              <Icon size={16} />
              {name}
              {k === 'jobs' && !!f.jobs.length && <i>{f.jobs.length}</i>}
            </button>
          )
        })}
        <strong>
          <CircleDollarSign size={16} />
          {money(s.cash)}
        </strong>
      </nav>
      <Current s={s} f={f} m={m} update={update} go={go} />
    </div>
  )
}
