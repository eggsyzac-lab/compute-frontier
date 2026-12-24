import { BookOpen,Smartphone,ChartNoAxesColumnIncreasing } from 'lucide-react'
import { locked } from '../progression'
import { lazy, Suspense, useEffect, useState } from 'react'
import {
  HardHat,
  Factory,
  Microscope,
  Landmark,
  Flag,
  ChevronLeft,
  ChevronRight,
  X,
  Globe2,
  Cpu,
  Server,
  Boxes,
  Building2,
  BrainCircuit,
  Handshake,
  Zap,
  ArrowUpRight,
  Check,
  LockKeyhole,
  LocateFixed,
  ChevronDown,
  UsersRound,
  ZoomIn,
  ZoomOut,
  Split,
  Rocket,
} from 'lucide-react'
import type { GameState, Stats } from '../sim'
import { countries, countryById, type Country } from '../business'
import { places } from '../economy/profiles'
import { land } from '../business/atlas'
import { balance, emptyFrontier, studies, startStudy, studyGate } from '../sim/frontier'
import { forecast } from '../fleet'
import { applyAction } from '../sim/commands'
import { stats } from '../sim/metrics'
import { money, dateLabel } from './shared'
import './global.css'

const Fleet = lazy(() => import('../fleet/Fleet'))
const Products = lazy(() => import('../products/Products'))
const Silicon = lazy(() => import('../silicon/Silicon'))
const Enterprise = lazy(() => import('../enterprise/Enterprise'))
const Empire = lazy(() => import('../empire/Empire'))
const Works = lazy(() => import('../works/Works'))
const Discovery = lazy(() => import('../discovery/Discovery'))
const Infra = lazy(() => import('../infra/Infra'))
const Economy = lazy(() => import('../economy/Economy'))
const Campaign = lazy(() => import('../campaign/Campaign'))
const directory = {
  works: ['Data center', HardHat, 'Server halls · Construction · Plans'],
  infra: ['Dispatch', Factory, 'Equipment · Jobs · Energy'],
  discovery: ['Discovery', Microscope, 'Research · Teams · Events'],
  economy: ['World markets', Landmark, 'Regions · Rivals · Treasury'],
  campaign: ['Career', Flag, 'Goals · Statements · Help'],
  fleet: ['Regional sites', Server, 'Open data centers · Order GPUs'],
  enterprise: ['Enterprise', Handshake, 'Phone makers · Contracts'],
  products: ['Products', Boxes, 'Apps · Robotics · Business'],
  silicon: ['Silicon', Cpu, 'Design and manufacture chips'],
  empire: ['Boardroom', Building2, 'Markets · M&A · Live events'],
  frontier: ['AGI research', BrainCircuit, '5T to 100T · Safety trials'],
} as const
type Area = keyof typeof directory
export type GlobalPage = Area | 'overview'
export type Destination = { page: GlobalPage; initial?: string }
type Props = {
  previous?:()=>void
  beforeDemolish?:()=>Promise<boolean>
  s: GameState
  m: Stats
  update: (fn: (d: GameState) => void | string) => void
  guide:(topic:string)=>void
  launchPage:(key:string)=>void
  dest: Destination
  go: (page: GlobalPage, initial?: string) => void
  close: () => void
  train: () => void
  speed: number
  setSpeed: (v: 0 | 1 | 2 | 5) => void
}
const num = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })
const xy = (c: Country) => [360 + c.lon * 2, 180 - c.lat * 2]
const compact = (n: number) =>
  n >= 1e9 ? num(n / 1e9) + 'B' : n >= 1e6 ? num(n / 1e6) + 'M' : n >= 1e4 ? num(n / 1000) + 'K' : num(n)
const byCity = [...countries].sort((a, b) => a.city.localeCompare(b.city, 'en'))
const layers = ['Network', 'Power', 'Demand'] as const
type Layer = (typeof layers)[number]
function route(a: Country, b: Country) {
  const [x, y] = xy(a),
    [u, v] = xy(b)
  const apex = Math.max(8, Math.min(y, v) - Math.min(76, Math.abs(x - u) * 0.28))
  return 'M' + x + ' ' + y + ' Q' + (x + u) / 2 + ' ' + apex + ' ' + u + ' ' + v
}

function Atlas({
  s,
  current,
  choose,
  sites,
}: {
  s: GameState
  current: Country
  choose: (id: string) => void
  sites: Set<string>
}) {
  const [layer, setLayer] = useState<Layer>('Network')
  const [zoom, setZoom] = useState(false)
  const hq = countryById(s.founder.country)
  const [x, y] = xy(current)
  const link = (id: string) => s.economy?.branches.find((b) => b.id === id)?.link
  const scale = zoom ? 0.44 : 1
  const box = zoom ? [x - 151, y - 68, 302, 136] : [12, 0, 696, 300]
  function tint(id: string) {
    if (id === 'other') return '#344950'
    if (layer === 'Network') {
      if (current.id === id) return 'url(#gx-chosen)'
      return sites.has(id) ? '#2c8c80' : '#546c72'
    }
    const demand = places.get(id)!.demand * (1 + (s.economy?.demand ?? 0))
    const price = countryById(id).power * (s.economy?.power ?? 1)
    const value = layer === 'Demand' ? demand : price
    const colors = layer === 'Demand' ? ['#354b56', '#4a907e', '#99efc4'] : ['#324f62', '#ac8c54', '#ff994d']
    return colors[value < 0.8 ? 0 : value < 1 ? 1 : value < 1.15 ? 2 : value < 1.3 ? 3 : 4]
  }
  // The nearest marker wins when several cities share a finger-sized area.
  // The location selector is an equivalent keyboard and small-screen control.
  function selectPoint(e: React.MouseEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM()
    if (!matrix) return
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse())
    let best = 15 / matrix.a
    let found = (e.target as Element).getAttribute('data-country')
    for (const c of countries) {
      const [u, v] = xy(c)
      const gap = Math.hypot(u - point.x, v - point.y)
      if (gap < best) {
        best = gap
        found = c.id
      }
    }
    if (found && places.has(found)) choose(found)
  }
  const side = !zoom && x > 513 ? -1 : 1
  const labelY = y > 182 ? -38 : 38
  return (
    <div className="gx-atlas">
      <div className="gx-layers" aria-label="Map layer" role="group">
        {layers.map((l) => (
          <button key={l} aria-pressed={l === layer} onClick={() => setLayer(l)}>
            {l}
          </button>
        ))}
      </div>
      <div className="gx-focus">
        <button
          aria-label="Return to headquarters"
          title="Return to headquarters"
          onClick={() => {
            choose(hq.id)
            setZoom(false)
          }}
        >
          <LocateFixed size={18} />
        </button>
        <button
          aria-label={zoom ? 'Show whole network' : 'Zoom to selected region'}
          title={zoom ? 'Show whole network' : 'Zoom to selected region'}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
        </button>
      </div>
      <svg
        className="gx-map"
        viewBox={box.join(' ')}
        aria-label={'Operating regions · ' + layer}
        onClick={selectPoint}
      >
        <defs>
          <linearGradient id="gx-chosen" x2="0" y2="1">
            <stop stopColor="#f4a566" />
            <stop offset="1" stopColor="#ab5e36" />
          </linearGradient>
          <pattern id="gx-dots" width="4" height="4" patternUnits="userSpaceOnUse">
            <circle cx="1.5" cy="1.5" r=".8" fill="#1c2a30" />
          </pattern>
          <pattern id="gx-sea" width="60" height="45" patternUnits="userSpaceOnUse">
            <path d="M0 0H60V45H0Z" stroke="#93c0bf" strokeOpacity=".1" strokeWidth=".5" fill="none" />
            <path
              d="M0 3V0H3M57 0H60V3M60 42V45H57M3 45H0V42"
              stroke="#9cd6cd"
              strokeOpacity=".35"
              fill="none"
            />
          </pattern>
          <path id="gx-coasts" d={Object.values(land).join(' ')} />
        </defs>
        <rect x="-520" y="-300" width="1800" height="960" fill="url(#gx-sea)" />
        <g pointerEvents="none">
          <use
            href="#gx-coasts"
            stroke="#85b8b5"
            strokeOpacity=".08"
            strokeWidth={8 * scale}
            fill="#15252e"
            strokeLinejoin="round"
          />
          <use
            href="#gx-coasts"
            stroke="#547475"
            strokeWidth={1.5 * scale}
            transform={'translate(0 ' + 3 * scale + ')'}
            fill="#1c3236"
          />
        </g>
        {Object.entries(land).map(([id, d]) => (
          <path
            key={id}
            data-country={id}
            d={d}
            fill={tint(id)}
            stroke={current.id === id ? '#ffc094' : '#1c3038'}
            strokeWidth={id === current.id ? 1.3 : 0.75}
          />
        ))}
        <use href="#gx-coasts" fill="url(#gx-dots)" opacity=".55" pointerEvents="none" />
        <g pointerEvents="none" fill="none">
          {countries
            .filter((c) => sites.has(c.id) && c.id !== hq.id)
            .map((c) => (
              <path
                key={c.id}
                d={route(countryById(link(c.id) || hq.id), c)}
                stroke="#82f0d0"
                strokeWidth={1.6 * scale}
                strokeOpacity=".85"
              />
            ))}
          {!sites.has(current.id) && (
            <path d={route(hq, current)} stroke="#ffb46f" strokeDasharray="5 5" strokeWidth={1.7 * scale} />
          )}
        </g>
        {countries.map((c) => {
          const [u, v] = xy(c)
          const active = sites.has(c.id)
          const selected = c.id === current.id
          return (
            <g
              key={c.id}
              transform={'translate(' + u + ' ' + v + ') scale(' + scale + ')'}
              className="gx-port"
            >
              <title>
                {c.city} · {c.name}
              </title>
              {active && <circle r="10" fill="#4bedc2" fillOpacity=".23" />}
              {c.id === hq.id ? (
                <path d="M0-8 8 0 0 8-8 0Z" fill="#74edcb" stroke="#142930" strokeWidth="2" />
              ) : (
                <circle
                  r={active ? 5 : 3.6}
                  fill={selected ? '#ff9951' : active ? '#73edcb' : '#c6d7d9'}
                  stroke="#132229"
                  strokeWidth="1.6"
                />
              )}
              <circle r="10" fill="transparent" />
            </g>
          )
        })}
        <g pointerEvents="none" transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}>
          <path
            d={'M' + side * 8 + ' ' + labelY * 0.21 + 'L' + side * 38 + ' ' + labelY + 'h' + side * 20}
            stroke="#ffac6e"
            strokeWidth="1.5"
            fill="none"
          />
          <circle r="11" stroke="#ffae6c" strokeWidth="1.8" fill="none" />
          <circle className="gx-pulse" r="12" stroke="#ffae6c" strokeWidth="1.6" fill="none" />
          <g transform={'translate(' + side * 38 + ' ' + labelY + ')'}>
            <rect
              x={side === 1 ? 0 : -146}
              y="-13"
              width="146"
              height="26"
              fill="#111d23"
              stroke="#ffac6e"
              rx="3"
            />
            <text x={side * 73} y="5" textAnchor="middle" fontSize="14" fontWeight="650" fill="#fff5df">
              {current.id === hq.id ? 'HQ · ' : ''}
              {current.city}
            </text>
          </g>
        </g>
      </svg>
      <div className="gx-key">
        {layer === 'Network' ? (
          <>
            <i />
            {sites.size} / {countries.length} regions
          </>
        ) : (
          <>
            {layer === 'Power' ? 'Cheap' : 'Low'} <span data-layer={layer} />{' '}
            {layer === 'Power' ? 'Costly' : 'High'}
          </>
        )}
      </div>
    </div>
  )
}

function Allocation({ s, m, close, update }: Pick<Props, 's' | 'm' | 'close' | 'update'>) {
  const [training, setTraining] = useState(s.allocation)
  // Moving the slider previews the same throughput formula used by the
  // daily simulation. Only committing the split changes automation.
  const projection = stats({ ...s, allocation: training })
  return (
    <section className="gx-allocation" aria-label="Compute allocation">
      <div>
        <strong>Compute allocation</strong>
        <button autoFocus aria-label="Close allocation" onClick={close}>
          <X size={17} />
        </button>
      </div>
      <p>
        {m.fleetSites} {m.fleetSites === 1 ? 'campus' : 'campuses'} · {num(m.fleetRacks)} racks ·{' '}
        {num(m.fleetPower)} MW
      </p>
      <p>
        Auto split targets 10% more capacity than current demand and trains with spare GPUs. Applying a manual
        split turns it off.
      </p>
      <div>
        <b>Training {training}%</b>
        <b>Inference {100 - training}%</b>
      </div>
      <input
        type="range"
        aria-label="Training share"
        min={0}
        max={100}
        value={training}
        onChange={(e) => setTraining(e.currentTarget.valueAsNumber)}
      />
      <div>
        <span>Projected output</span>
        <strong>{num(projection.tokens)} tokens/s</strong>
      </div>
      <div>
        <span>Current demand</span>
        <strong>{num(m.demand)} tokens/s</strong>
      </div>
      <button
        className="gx-commit"
        onClick={() => {
          update((d) => applyAction(d, { type: 'allocate', value: training }) ?? undefined)
          close()
        }}
      >
        Apply manual split
      </button>
    </section>
  )
}
function Overview({ s, m, go, update, dest, launchPage }: Props) {
  const region = dest.initial?.startsWith('region:') ? dest.initial.slice(7) : ''
  const [id, choose] = useState(places.has(region) ? region : s.founder.country)
  useEffect(()=>{window.dispatchEvent(new CustomEvent('cf:detail',{detail:'region:'+id}))},[id])
  const [allocation, showAllocation] = useState(false)
  const c = countryById(id),
    p = places.get(c.id)!
  const hq = id === s.founder.country
  const fleet = s.fleet?.sites ?? []
  const sites = new Set([
    s.founder.country,
    ...s.business.centers,
    ...s.business.offices,
    ...fleet.map((a) => a.country),
    ...(s.economy?.branches.map((b) => b.id) ?? []),
  ])
  const yards = [...(hq ? [{ id: 0, name: 'Headquarters' }] : []), ...fleet.filter((t) => t.country === id)]
  const horizon = s.fleet ? forecast(s.fleet, m) : Infinity
  const short = m.demand > m.tokens
  const load = short
    ? compact(m.demand - m.tokens) + ' t/s short'
    : !m.demand
      ? 'No traffic'
      : Number.isFinite(horizon)
        ? '~' + compact(horizon) + 'd to capacity'
        : compact(m.tokens - m.demand) + ' t/s spare'
  const tags: Record<Area, string> = {
    works: s.works?.crisis ? 'Alert' : s.works?.proposal ? 'Review' : (s.works?.manager.mode ?? 'Auto'),
    infra: (s.infra?.jobs.length ?? 0) + ' jobs',
    economy: s.rivals.length + ' labs',
    campaign: 'Stage ' + ((s.campaign?.stage ?? 0) + 1),
    discovery: s.discovery?.crisis ? 'Incident' : (s.discovery?.completed.length ?? 0) + ' done',
    fleet: compact(m.fleetRacks) + ' racks',
    enterprise: (s.enterprise?.deals.length ?? 0) + ' deals',
    products: (s.products?.apps.length ?? 0) + ' apps',
    silicon: 'R&D',
    empire: s.empire?.bid ? 'Bid' : 'HQ',
    frontier: (s.frontier?.stage ?? 0) + ' / 4',
  }
  const openYard = (site: number) => go('works', 'yard:' + site + ':-1')
  return (
    <div className="gx-home">
      <nav className="gx-grid" aria-label="Departments" inert={allocation}>
        {(Object.keys(directory) as Area[]).map((k) => {
          const [title, Icon, desc] = directory[k]
          const alert =
            (k === 'works' && (s.works?.crisis || s.works?.proposal)) ||
            (k === 'discovery' && s.discovery?.crisis)
          return (
            <button
              key={k}
              aria-label={title}
              title={desc}
              data-alert={!!alert}
              onClick={() =>
                go(
                  k,
                  alert
                    ? k === 'works'
                      ? 'manager'
                      : 'events'
                    : k === 'economy'
                      ? 'region:' + id
                      : undefined,
                )
              }
            >
              <Icon />
              <strong>{title}</strong>
              <span>{locked(s,k)?(k==='enterprise'?'10K users':'10M users'):tags[k]}</span>
              <ChevronRight />
            </button>
          )
        })}
        <button aria-label="Devices" onClick={()=>launchPage('devices')}><Smartphone/><strong>Devices</strong><span>{locked(s,'devices')?'1M users':'Hardware'}</span><ChevronRight/></button>
        <button aria-label="AI rivals" onClick={()=>launchPage('race')}><ChartNoAxesColumnIncreasing/><strong>AI rivals</strong><span>Launch radar</span><ChevronRight/></button>
        <button aria-label="Valuation ranking" onClick={()=>launchPage('rank')}><ChartNoAxesColumnIncreasing/><strong>Valuation ranking</strong><span>$100T</span><ChevronRight/></button>
      </nav>
      <section className="gx-region" inert={allocation}>
        <Atlas s={s} current={c} choose={choose} sites={sites} />
        <div className="gx-brief">
          <div className="gx-place">
            <small>{c.name}</small>
            <label>
              <strong>{c.city}</strong>
              <ChevronDown size={15} />
              <select aria-label="Select region" value={id} onChange={(e) => choose(e.target.value)}>
                {byCity.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.city} · {t.name}
                    {sites.has(t.id) ? ' ✓' : ''}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="gx-quote">
            <small>Power</small>
            <strong>{money(105 * c.power * (s.economy?.power ?? 1))}/MWh</strong>
          </div>
          <div className="gx-quote">
            <small>Demand</small>
            <strong>{(p.demand * (1 + (s.economy?.demand ?? 0))).toFixed(2)}×</strong>
          </div>
          <div className="gx-quote gx-fiber">
            <small>Fiber</small>
            <strong>{Math.min(100, p.fiber + (s.economy?.districts[id]?.upgrade ?? 0))}/100</strong>
          </div>
          <div className="gx-local-actions">
            <button
              onClick={() => go('economy', 'region:' + id)}
              className={yards.length ? '' : 'gx-primary'}
            >
              Market <ArrowUpRight size={15} />
            </button>
            {yards.length === 1 && (
              <button className="gx-primary" onClick={() => openYard(yards[0].id)}>
                {hq ? 'Visit HQ' : 'Visit site'}
                <ChevronRight size={15} />
              </button>
            )}
            {yards.length > 1 && (
              <label className="gx-primary">
                Visit site <ChevronDown size={15} />
                <select aria-label="Open campus" value="" onChange={(e) => openYard(+e.target.value)}>
                  <option value="" disabled>
                    Choose a campus
                  </option>
                  {yards.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </section>
      <footer className="gx-traffic" inert={allocation}>
        <div className="gx-users">
          <UsersRound size={20} />
          <div>
            <small>Core users</small>
            <strong>{compact(m.users)}</strong>
          </div>
          <div>
            <small>App users</small>
            <strong>{compact(m.appUsers)}</strong>
          </div>
        </div>
        <button
          className="gx-flow"
          data-short={short}
          aria-label="Preview compute allocation"
          aria-expanded={allocation}
          onClick={() => showAllocation(!allocation)}
        >
          <div>
            <b>
              {compact(m.demand)} / {compact(m.tokens)} tokens/s
            </b>
            <span>
              {load} <ChevronDown size={14} />
            </span>
          </div>
          <div className="gx-gauge">
            <i style={{ width: Math.min(100, (100 * m.demand) / Math.max(m.tokens, 1)) + '%' }} />
          </div>
        </button>
        <button onClick={() => go('fleet', 'cloud')}>
          <Zap size={15} /> Rent compute
        </button>
        <button
          title="Reserve 10% above demand. Train with spare GPUs."
          aria-pressed={!!s.frontier?.auto}
          onClick={() =>
            update((d) => {
              const f = (d.frontier ??= emptyFrontier())
              f.auto = !f.auto
              balance(d)
            })
          }
        >
          <Split size={15} /> Auto split · {s.frontier?.auto ? 'On' : 'Off'}
        </button>
      </footer>
      {allocation && (
        <div
          className="gx-veil"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              showAllocation(false)
            }
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) showAllocation(false)
          }}
        >
          <Allocation m={m} s={s} update={update} close={() => showAllocation(false)} />
        </div>
      )}
    </div>
  )
}
function Research({ s, m, train, update }: Props) {
  const f = s.frontier ?? emptyFrontier()
  const gate = studyGate(s, m)
  return (
    <div className="gx-scroll">
      <section className="gx-studies">
        <header>
          <div>
            <h2>Frontier program</h2>
            <p>Train each model with RLHF, then fund a study. Keep both teams staffed or research pauses.</p>
          </div>
          <button onClick={train}>
            <Rocket size={16} /> Models
            <ChevronRight size={14} />
          </button>
        </header>
        <p>
          Team today · {m.skill.research} research · {m.skill.safety} safety · {num(m.memory)} GB memory
        </p>
        {studies.map((p, i) => (
          <article key={p.name} data-active={i === f.stage}>
            <div className="gx-status">
              {i < f.stage ? <Check /> : i > f.stage ? <LockKeyhole /> : <BrainCircuit />}
              {p.size}
            </div>
            <div>
              <h3>{p.name}</h3>
              <p>{p.bonus}</p>
              <small>
                {p.research} research · {p.safety} safety · {p.days} days · {money(p.cost)}
              </small>
              {i === f.stage && gate && <p className="gx-warning">{gate}</p>}
              {i === f.stage && f.remaining > 0 && <progress max={p.days} value={p.days - f.remaining} />}
            </div>
            {i === f.stage ? (
              f.remaining ? (
                <b>{f.remaining} days left</b>
              ) : (
                <button onClick={() => update(startStudy)} disabled={!!gate}>
                  Fund {money(p.cost)}
                </button>
              )
            ) : (
              <b>{i < f.stage ? 'Complete' : 'Locked'}</b>
            )}
          </article>
        ))}
      </section>
    </div>
  )
}
export default function Global(props: Props) {
  const {
    dest: { page, initial },
    m,
    s,
    go,
    close,
    update,
  } = props
  const previousRegion = initial?.startsWith('region:')
    ? initial
    : initial?.startsWith('yard:')
      ? 'region:' +
        (s.fleet?.sites.find((t) => t.id === Number(initial.split(':')[1]))?.country ?? s.founder.country)
      : undefined
  const title = page === 'overview' ? 'Global operations' : directory[page][0]
  const Page =
    page === 'infra'
      ? Infra
      : page === 'discovery'
        ? Discovery
        : page === 'economy'
          ? Economy
          : page === 'silicon'
            ? Silicon
            : page === 'enterprise'
              ? Enterprise
              : page === 'products'
                ? Products
                : Empire
  return (
    <div className="gx">
      <header className="gx-head">
        {props.previous ? <button onClick={props.previous} aria-label="Back to previous screen"><ChevronLeft/></button> : page === 'overview' ? (
          <Globe2 color="#ff8b48" />
        ) : (
          <button onClick={() => go('overview', previousRegion)} aria-label="Open Global operations">
            <Globe2 />
          </button>
        )}
        <strong>{title}</strong>
        <span>{s.founder.name}</span>
        <div>
          <span>{dateLabel(s.day)}</span>
          <b>{s.campaign?.unlimited ? 'Unlimited' : money(s.cash)}</b>{' '}
          <em>{(Math.floor(m.uptime * 10) / 10).toFixed(1)}% uptime</em>
        </div>
        {['works', 'discovery', 'economy', 'infra', 'campaign'].includes(page) && (
          <select
            className="gx-time"
            aria-label="Simulation speed"
            value={props.speed}
            onChange={(e) => props.setSpeed(+e.target.value as 0 | 1 | 2 | 5)}
          >
            <option value="0">Paused</option>
            {[1, 2, 5].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        )}
        <button aria-label="Explain this department" onClick={()=>props.guide(({overview:'11',works:initial==='manager'?'16':'15',infra:'23',discovery:'20',economy:'26',campaign:'33',fleet:'25',enterprise:'24',products:'27',silicon:'28',empire:'31',frontier:'32'})[page])}><BookOpen size={17}/></button>
        <button onClick={close} aria-label="Close Global">
          <X size={20} />
        </button>
      </header>
      <div className="gx-content">
        <Suspense fallback={<div className="loading">OPENING {title.toUpperCase()}</div>}>
          {locked(s,page)?<section className="lead-locked"><LockKeyhole/><h2>{locked(s,page)}</h2><p>Free, Pro and Ultra customers all count. The unlock stays with this company.</p><button className="lead-btn" onClick={()=>props.launchPage('milestones')}>View milestones</button><button className="lead-btn" onClick={()=>props.guide(page==='enterprise'?'24':'28')}>Read the guide</button></section>:page === 'overview' ? (
            <Overview {...props} />
          ) : page === 'works' ? (
            <Works beforeDemolish={props.beforeDemolish} s={s} update={update} initial={initial} train={props.train} />
          ) : page === 'fleet' ? (
            <Fleet s={s} update={update} initial={initial} design={(id) => go('works', 'site:' + id)} />
          ) : page === 'campaign' ? (
            <Campaign s={s} update={update} initial={initial} go={go} />
          ) : page === 'frontier' ? (
            <Research {...props} />
          ) : (
            <Page key={page} s={s} update={update} initial={initial} />
          )}
        </Suspense>
      </div>
    </div>
  )
}
