import { lazy, Suspense, type CSSProperties } from 'react'
import {
  HardHat, Factory, Microscope, Landmark, Flag,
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
  RadioTower,
  Rocket,
} from 'lucide-react'
import type { GameState, Stats } from '../sim'
import { countries, countryById, type Country } from '../business'
import { land } from '../business/atlas'
import { balance, emptyFrontier, studies, startStudy, studyGate } from '../sim/frontier'
import { forecast } from '../fleet'
import { money, dateLabel } from './shared'
import './global.css'

const Fleet = lazy(() => import('../fleet/Fleet'))
const Products = lazy(() => import('../products/Products'))
const Silicon = lazy(() => import('../silicon/Silicon'))
const Enterprise = lazy(() => import('../enterprise/Enterprise'))
const Empire = lazy(() => import('../empire/Empire'))
const Works=lazy(()=>import('../works/Works'))
const Discovery=lazy(()=>import('../discovery/Discovery'))
const Infra=lazy(()=>import('../infra/Infra'))
const Economy=lazy(()=>import('../economy/Economy'))
const Campaign=lazy(()=>import('../campaign/Campaign'))
const directory = {
  works: ['Construction', HardHat,'#ffd38b','Rooms · Manager · Plans'],
  infra: ['Dispatch',Factory,'#68e8fd','Equipment · Jobs · Energy'],
  discovery: ['Discovery',Microscope,'#bfa3ff','Research · Teams · Events'],
  economy: ['World markets',Landmark,'#5fefc6','Regions · Rivals · Treasury'],
  campaign: ['Career',Flag,'#ffb083','Goals · Statements · Help'],
  fleet: ['Data centers', Server, '#63e6ff', 'Build campuses · Order GPUs'],
  enterprise: ['Enterprise', Handshake, '#ffcf76', 'Phone makers · Contracts'],
  products: ['Products', Boxes, '#bf9aff', 'Apps · Robotics · Business'],
  silicon: ['Silicon', Cpu, '#67ebba', 'Design and manufacture chips'],
  empire: ['Boardroom', Building2, '#9faeff', 'Markets · M&A · Live events'],
  frontier: ['AGI research', BrainCircuit, '#ffa9c5', '5T to 100T · Safety trials'],
} as const
type Area = keyof typeof directory
export type GlobalPage = Area | 'overview'
export type Destination = { page: GlobalPage; initial?: string }
type Props = {
  s: GameState
  m: Stats
  update: (fn: (d: GameState) => void | string) => void
  dest: Destination
  go: (page: GlobalPage, initial?: string) => void
  close: () => void
  train: () => void
  speed:number
  setSpeed:(v:0|1|2|5)=>void
}
const num = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 })
const xy = (c: Country) => [360 + c.lon * 2, 180 - c.lat * 2]
function Network({ s }: { s: GameState }) {
  const hq = countryById(s.founder.country)
  const [x, y] = xy(hq)
  const sites = new Set([hq.id, ...s.business.centers, ...(s.fleet?.sites.map((a) => a.country) ?? [])])
  return (
    <svg className="gx-map" viewBox="0 12 720 290" aria-label="Campus connections">
      <defs>
        <pattern id="gx-grid" width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="2" fill="#49899b" />
        </pattern>
        <radialGradient id="gx-aura">
          <stop stopColor="#47ecce" stopOpacity=".55" />
          <stop offset="1" stopColor="#47ecce" stopOpacity="0" />
        </radialGradient>
      </defs>
      {Object.entries(land).map(([key, d]) => (
        <path
          key={key}
          d={d}
          fill={sites.has(key) ? '#298888' : 'url(#gx-grid)'}
          stroke="#4c9cb5"
          strokeWidth=".55"
        />
      ))}
      {countries.map((c) => {
        const [a, b] = xy(c)
        const active = sites.has(c.id)
        return (
          <g key={c.id}>
            {active && c.id !== hq.id && (
              <path
                d={`M${x} ${y} Q${(a + x) / 2} ${Math.min(y, b) - Math.min(90, Math.abs(x - a) * 0.3)} ${a} ${b}`}
                stroke="#88ffe1"
                strokeWidth="2.5"
                fill="none"
              />
            )}
            {active && <circle cx={a} cy={b} r="34" fill="url(#gx-aura)" />}
            <circle cx={a} cy={b} r={active ? 6 : 2.5} fill={active ? '#affff1' : '#6dabc0'} />
          </g>
        )
      })}
      <circle cx={x} cy={y} r="13" stroke="#aefdea" strokeWidth="2" fill="none" />
    </svg>
  )
}
function Overview({ s, m, go, update }: Props) {
  const horizon = s.fleet ? forecast(s.fleet, m) : Infinity
  const short = m.demand > m.tokens
  const text = short
    ? num(m.demand - m.tokens) + ' t/s short'
    : !m.demand
      ? 'No traffic'
      : Number.isFinite(horizon)
        ? '~' + num(horizon) + ' days to capacity'
        : num(m.tokens - m.demand) + ' t/s spare'
  return (
    <div className="gx-scroll">
      <div className="gx-home">
        <div className="gx-network">
          <div className="gx-top">
            <span>
              <RadioTower size={15} /> NETWORK
            </span>
            <b>
              {num(m.fleetSites)} {m.fleetSites === 1 ? 'campus' : 'campuses'} · {num(m.fleetRacks)}{' '}
              {m.fleetRacks === 1 ? 'rack' : 'racks'}
            </b>
          </div>
          <Network s={s} />
          <div className="gx-numbers">
            <div>
              Core users<strong>{num(m.users)}</strong>
            </div>
            <div>
              App users<strong>{num(m.appUsers)}</strong>
            </div>
            <div>
              Uptime
              <strong style={{ color: short ? '#ff9488' : '#67e8c4' }}>
                {(Math.floor(m.uptime * 10) / 10).toFixed(1)}%
              </strong>
            </div>
          </div>
          <div className="gx-gauge">
            <i
              style={{
                width: Math.min(100, (100 * m.demand) / Math.max(m.tokens, 1)) + '%',
                background: short ? '#ff9488' : '#5fe4d2',
              }}
            />
          </div>
          <div className="gx-load">
            <span>
              {num(m.demand)} / {num(m.tokens)} tokens/s
            </span>
            <b>{text}</b>
          </div>
          <div className="gx-actions">
            <button onClick={() => go('fleet', 'cloud')}>
              <Zap size={15} />
              Rent compute
            </button>
            <button
              aria-pressed={!!s.frontier?.auto}
              onClick={() =>
                update((d) => {
                  const f = (d.frontier ??= emptyFrontier())
                  f.auto = !f.auto
                  balance(d)
                })
              }
            >
              Auto split · {s.frontier?.auto ? 'On' : 'Off'}
            </button>
          </div>
          <small>
            Auto split reserves 10% above current demand and trains with spare GPUs. Moving the slider
            restores manual control.
          </small>
        </div>
        <div className="gx-grid">
          {(Object.keys(directory) as Area[]).map((k) => {
            const [title, Icon, color, desc] = directory[k]
            const tag = {
              works: s.works?.crisis?'Alert':s.works?.proposal?'Review':s.works?.manager.mode,
              infra: (s.infra?.jobs.length??0)+' jobs',
              economy: s.rivals.length+' labs',
              campaign: 'Stage '+((s.campaign?.stage??0)+1),
              discovery: s.discovery?.crisis?'Incident':s.discovery?.completed.length+' projects',
              fleet: num(m.fleetPower) + ' MW',
              enterprise: (s.enterprise?.deals.length ?? 0) + ' active',
              products: (s.products?.apps.length ?? 0) + ' apps',
              silicon: 'R&D',
              empire: s.empire?.bid ? 'Bid pending' : 'HQ',
              frontier: (s.frontier?.stage ?? 0) + ' / 4',
            }[k]
            return (
              <button key={k} onClick={() => go(k)} style={{ '--gx': color } as CSSProperties}>
                <div>
                  <Icon size={24} />
                  <span>{tag}</span>
                  <ArrowUpRight size={17} />
                </div>
                <strong>{title}</strong>
                <small>{desc}</small>
              </button>
            )
          })}
        </div>
      </div>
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
  const title = page === 'overview' ? 'Global operations' : directory[page][0]
  const Page =
    page==='infra'?Infra:page==='discovery'?Discovery:page==='economy'?Economy:page==='works'?Works:page === 'silicon'
        ? Silicon
        : page === 'enterprise'
          ? Enterprise
          : page === 'products'
            ? Products
            : Empire
  return (
    <div className="gx">
      <header className="gx-head">
        {page === 'overview' ? (
          <Globe2 color="#57e7b2" />
        ) : (
          <button onClick={() => go('overview')} aria-label="Back to Global">
            <ChevronLeft />
          </button>
        )}
        <strong>{title}</strong>
        <span>{s.founder.name}</span>
        <div>
          <span>{dateLabel(s.day)}</span>
          <b>{s.campaign?.unlimited ? 'Unlimited' : money(s.cash)}</b>{' '}
          <em>{(Math.floor(m.uptime * 10) / 10).toFixed(1)}% uptime</em>
        </div>
        {['works','discovery','economy','infra','campaign'].includes(page)&&<select className="gx-time" aria-label="Simulation speed" value={props.speed} onChange={e=>props.setSpeed(+e.target.value as 0|1|2|5)}>
          <option value="0">Paused</option>{[1,2,5].map(n=><option key={n} value={n}>{n}×</option>)}
        </select>}
        <button onClick={close} aria-label="Close Global">
          <X size={20} />
        </button>
      </header>
      <div className="gx-content">
        <Suspense fallback={<div className="loading">OPENING {title.toUpperCase()}</div>}>
          {page === 'overview' ? (
            <Overview {...props} />
          ) : page==='fleet'?(
            <Fleet s={s} update={update} initial={initial} design={id=>go('works','site:'+id)} />
          ) : page==='campaign'?(
            <Campaign s={s} update={update} initial={initial} go={go}/>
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
