import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpLeft,
  ArrowUpRight,
  BookOpen,
  Building2,
  Check,
  ChevronRight,
  Cpu,
  Footprints,
  MapPin,
  MessageCircle,
  Network,
  Pause,
  Play,
  Route,
  Server,
  UsersRound,
  X,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import District from '../district/District'
import { siteLevel } from '../expansion'
import { Avatar } from '../ui/Identity'
import { money } from '../ui/shared'
import { CH, CW, H, W, estateOf, locationOf, siteExists, siteName } from '../works/site'
import { analyze } from '../works/grid'
import { wiredBay, yard } from '../campus/route'
import { address, fiberRoute } from './route'
import { FounderWalk } from './walker'
import { inspect, number, requestSteps, type Report } from './inspect'
import './tour.css'

type Props = {
  s: GameState
  m: Stats
  site: number
  close: () => void
  go: (dest: string, initial?: string) => void
  guide: (topic: string) => void
}
const directions = [
  [ArrowDownRight, 'south east', 'd', 'arrowright'],
  [ArrowDownLeft, 'south west', 's', 'arrowdown'],
  [ArrowUpLeft, 'north west', 'a', 'arrowleft'],
  [ArrowUpRight, 'north east', 'w', 'arrowup'],
] as const
const checklist = [
  ['power', 'Power'],
  ['switch', 'Fiber'],
  ['liquid', 'Cooling'],
  ['rack', 'Rack'],
] as const
const steps = [UsersRound, Network, Server, Cpu, MessageCircle]

export default function Tour({ site: id, ...props }: Props) {
  const s = props.s,
    site = siteExists(s, id) ? id : 0
  const [hall, setHall] = useState<number | null>(null)
  const [door, setDoor] = useState<number>()
  const estate = useMemo(() => estateOf(s, site), [s, site])
  const report = useMemo(() => analyze(s, estate), [s, estate])
  const view = (value: number | null) => {
    if (value === null && hall !== null) setDoor(hall)
    setHall(value)
  }
  return (
    <WalkScene
      key={site + '-' + hall}
      {...props}
      site={site}
      hall={hall}
      door={door}
      setHall={view}
      estate={estate}
      report={report}
    />
  )
}

type ViewProps = Props & {
  hall: number | null
  door?: number
  setHall: (at: number | null) => void
  estate: ReturnType<typeof estateOf>
  report: Report
}
function WalkScene({ s, m, site, close, go, guide, hall, door, setHall, estate, report }: ViewProps) {
  const room = report.rooms.find((v) => v.at === hall)
  const plan = estate.rooms.find((a) => a.at === hall)
  const cells = room?.cells ?? report.cells
  const campus = !room,
    w = campus ? CW : W
  const city = locationOf(s, site)
  const [actor] = useState(
    () => new FounderWalk(cells, w, s.founder.avatar, s.founder.color, campus, campus ? door : undefined),
  )
  const [selected, select] = useState<number | null>(null)
  const [status, setStatus] = useState<'idle' | 'walking' | 'arrived' | 'blocked'>('idle')
  const [visited, visit] = useState<string[]>([])
  const [overlay, setOverlay] = useState('none')
  const [step, changeStep] = useState(0)
  const [playing, play] = useState(false)
  const [flow, showFlow] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const details = selected === null ? null : inspect(estate, report, hall, selected)
  const picked = selected !== null && cells[selected]
  const inReach = details && status === 'arrived'
  const rack = useMemo(() => {
    if (picked && picked.kind === 'rack') return selected!
    const local = cells.findIndex((c) => c.kind === 'rack' && !c.quantity && !c.disabled)
    if (local >= 0) return local
    const connected = cells.findIndex((c) => c.kind === 'rack' && !c.disabled)
    return connected >= 0 ? connected : cells.findIndex((c) => c.kind === 'rack')
  }, [cells, picked, selected])
  const stops = useMemo(
    () =>
      checklist.map(([kind, label]) => {
        const i = kind === 'rack' ? rack : cells.findIndex((c) => c.kind === kind)
        return { i, label, kind }
      }),
    [cells, rack],
  )
  const open = plan ? wiredBay(plan) : -1
  const trace = useMemo(() => fiberRoute(cells, w, rack), [cells, w, rack])
  const walk = (i: number) => {
    if (i < 0 || !cells[i]) return
    select(i)
    setStatus('walking')
    body.current?.scrollTo(0, 0)
    if (
      !actor.walkTo(i, () => {
        setStatus('arrived')
        const kind = cells[i].kind
        visit((prev) => (prev.includes(kind) ? prev : [...prev, kind]))
      })
    )
      setStatus('blocked')
  }
  const command = (i: number) => {
    showFlow(false)
    play(false)
    walk(i)
  }
  const move = (dir: number) => command(actor.adjacent(dir))
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (
        body.current?.closest('[inert]') ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement
      )
        return
      const key = e.key.toLowerCase()
      const i = directions.findIndex((a) => a[2] === key || a[3] === key)
      if (i >= 0) {
        e.preventDefault()
        e.stopPropagation()
        move(i)
      }
    }
    window.addEventListener('keydown', handle, true)
    return () => window.removeEventListener('keydown', handle, true)
  })
  useEffect(() => {
    actor.trace =
      !campus && ((flow && (step === 1 || step === 2)) || (!flow && picked && picked.kind === 'rack'))
        ? trace
        : []
    return () => {
      actor.trace = []
    }
  }, [actor, flow, step, trace, picked, campus])
  useEffect(() => {
    if (!flow || !playing) return
    const timer = setTimeout(() => {
      if (step === 4) play(false)
      else changeStep((current) => current + 1)
    }, 3900)
    return () => clearTimeout(timer)
  }, [flow, playing, step])
  const tab = (i: number) => {
    play(false)
    changeStep(i)
    body.current?.scrollTo(0, 0)
  }
  const route = requestSteps(s, m)
  const [stage, reading, explanation] = route[step]
  const hallId = estate.rooms[0]?.at
  const focus = details && details.kind === 'hall'
  const access = room ? number(room.peak) + '°C peak' : number(report.ambient) + '°C outside'
  const guideNumber = flow ? '11' : campus ? '1' : '15'
  const enter = () => {
    if (inReach && focus && selected !== null) setHall(selected)
    else if (hallId !== undefined) command(hallId)
  }
  const next = stops.find((t) => t.i >= 0 && !visited.includes(t.kind))
  const scene = site ? s.fleet?.sites.find((r) => r.id === site) : null
  const level = Math.min(
    8,
    Math.max(
      siteLevel(s),
      scene ? scene.tier + 3 : 0,
      estate.rooms.length > 1 ? estate.rooms.length + 2 : 0,
      report.lab >= 6 ? 8 : 0,
    ),
  )
  const customers = s.commissions?.records.reduce(
    (mask, r, i) =>
      r.wins || (s.commissions?.order?.status === 'live' && s.commissions.order.client === i)
        ? mask | (1 << i)
        : mask,
    0,
  )
  const action = (i?: number) => go('works', yard(site, hall, i))
  const normal = () => {
    showFlow(false)
    play(false)
  }
  return (
    <section className="tr43" aria-label="CEO walk">
      <header>
        <Avatar avatar={s.founder.avatar} color={s.founder.color} size={34} />
        <div className="tr43-name">
          <b>CEO walk</b>
          <small>{s.founder.ceo}</small>
        </div>
        <div className="tr43-loc">
          <MapPin size={16} />
          <span>{siteName(s, site)}</span>
        </div>
        <select
          aria-label="Tour location"
          value={hall ?? -1}
          onChange={(e) => setHall(+e.target.value === -1 ? null : +e.target.value)}
        >
          <option value={-1}>Campus</option>
          {estate.rooms.map((v, i) => (
            <option key={v.at} value={v.at}>
              Hall {String(i + 1).padStart(2, '0')}
            </option>
          ))}
        </select>
        <button className="tr43-guide" onClick={() => guide(guideNumber)} aria-label="Open tour guide">
          <BookOpen size={18} />
          <span>Guide</span>
        </button>
        <button className="tr43-close" aria-label="Close CEO walk" onClick={close}>
          <X size={20} />
        </button>
      </header>
      <div className="tr43-view">
        <District
          cells={cells}
          width={w}
          height={campus ? CH : H}
          selected={selected}
          preview={null}
          orientation={0}
          overlay={overlay}
          onPick={command}
          day={s.day}
          campus={campus}
          city={city.city}
          country={city.id}
          level={level}
          style={s.founder.interior}
          active={!!(s.training || s.liveId)}
          weather={report.sky}
          clients={customers}
          walker={actor}
          overview={campus}
        />
        {campus ? (
          <div className="tr43-weather">
            {city.city} · {access}
          </div>
        ) : (
          <select
            aria-label="Hall view"
            className="tr43-overlay"
            value={overlay}
            onChange={(e) => setOverlay(e.target.value)}
          >
            <option value="none">Natural</option>
            <option value="heat">Heat</option>
            <option value="cooling">Cooling</option>
            <option value="airflow">Airflow</option>
            <option value="power">Power</option>
            <option value="network">Network</option>
            <option value="usage">Delivery</option>
          </select>
        )}
        <div className="tr43-pad" role="group" aria-label="Walk one tile">
          {directions.map(([Icon, name], dir) => (
            <button key={name} aria-label={'Walk ' + name} onClick={() => move(dir)}>
              <Icon size={19} />
            </button>
          ))}
        </div>
      </div>
      <aside>
        <nav>
          <button aria-pressed={!flow} onClick={normal}>
            <Footprints size={16} />
            Walk
          </button>
          <button
            aria-pressed={flow}
            onClick={() => {
              showFlow(true)
              changeStep(0)
              play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
              body.current?.scrollTo(0, 0)
            }}
          >
            <Route size={16} />
            AI request
          </button>
        </nav>
        <div className="tr43-scroll" ref={body}>
          {flow ? (
            <div className="tr43-flow">
              <div className="tr43-kicker">
                {s.liveId ? 'Company example' : 'Before launch'} · {step + 1}/5
              </div>
              <div className="tr43-lane" data-playing={playing}>
                {route.map(([name], i) => {
                  const Icon = steps[i]
                  return (
                    <button
                      key={name}
                      aria-label={'Show ' + name}
                      aria-pressed={step === i}
                      onClick={() => tab(i)}
                    >
                      <Icon size={17} />
                    </button>
                  )
                })}
              </div>
              <h2>{stage}</h2>
              <b>{reading}</b>
              <p>{explanation}</p>
              <div className="tr43-controls">
                <button
                  aria-label={playing ? 'Pause example' : 'Play example'}
                  onClick={() => {
                    if (!playing && step === 4) changeStep(0)
                    play(!playing)
                  }}
                >
                  {playing ? <Pause size={18} /> : <Play size={18} />}
                </button>
                <button
                  className="tr43-main"
                  onClick={() => {
                    if (step === 4) {
                      changeStep(0)
                      play(true)
                    } else tab(step + 1)
                  }}
                >
                  {step === 4 ? 'Replay' : 'Next step'}
                  <ChevronRight size={17} />
                </button>
              </div>
              {step === 4 && s.liveId > 0 && (
                <p>
                  Company MRR is {money(m.mrr)}. Keeping a model available protects subscription renewals and
                  helps avoid service penalties.
                </p>
              )}
              <p>
                Readings cover your whole company. This walkthrough sends no data and uses no paid capacity.
              </p>
              <button className="tr43-link" onClick={() => go(s.liveId ? 'global' : 'models')}>
                {s.liveId ? 'Review allocation' : 'Open models'}
                <ChevronRight size={16} />
              </button>
            </div>
          ) : (
            <>
              {details && selected !== null ? (
                <div aria-live="polite">
                  <div className="tr43-kicker">
                    {status === 'walking' ? 'Walking' : status === 'blocked' ? 'Out of reach' : 'Inspecting'}{' '}
                    · {details.bay}
                  </div>
                  <h2>{details.name}</h2>
                  {status === 'blocked' && (
                    <p className="tr43-warning">
                      {details.kind === 'locked'
                        ? 'Outside your land.'
                        : 'No clear route. Leave an aisle beside this machine.'}
                    </p>
                  )}
                  {details.issue && <p className="tr43-warning">{details.issue}</p>}
                  {focus && (
                    <button className="tr43-main" disabled={!inReach} onClick={enter}>
                      <Server size={16} />
                      {inReach
                        ? 'Enter data center'
                        : status === 'walking'
                          ? 'Approaching hall…'
                          : 'Entrance blocked'}
                    </button>
                  )}
                  {focus && status === 'blocked' && (
                    <p>Switch to a hall in the top menu for a remote inspection.</p>
                  )}
                  {details.kind === 'office' && (
                    <button className="tr43-main" onClick={() => go('company')}>
                      <Building2 size={17} />
                      Company menu
                    </button>
                  )}
                  {details.kind === 'gate' && (
                    <button className="tr43-main" onClick={() => setHall(null)}>
                      Return to campus
                    </button>
                  )}
                  {!campus && next && status === 'arrived' && (
                    <button className="tr43-link" onClick={() => command(next.i)}>
                      Check {next.label.toLowerCase()}
                      <ChevronRight size={17} />
                    </button>
                  )}
                  <dl>
                    {details.details.map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <p>{details.description}</p>
                  {details.kind === 'rack' && (
                    <p>
                      {s.liveId
                        ? m.live.name +
                          ' is live. Your company has ' +
                          number(m.inferenceCompute, 2) +
                          ' compute units available to answer customers.'
                        : 'No public model yet. Start a training run from Models.'}
                    </p>
                  )}
                  {details.kind === 'rack' && (
                    <p>
                      {trace.length
                        ? 'Blue dashes follow the fiber to a working switch.'
                        : 'No working fiber route.'}
                    </p>
                  )}
                  <button className="tr43-link" onClick={() => action(selected)}>
                    Open in Data center
                    <ChevronRight size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <div className="tr43-kicker">{campus ? 'Campus tour' : city.city + ' · ' + access}</div>
                  <h2>{campus ? 'Visit the server hall' : 'Inside the data center'}</h2>
                  <p>
                    {campus
                      ? 'Tap a destination to walk there. Look for the orange Data center sign.'
                      : rack < 0
                        ? 'Your hall has utilities but no servers. Check the power, fiber and cooling, then use Add rack to review a quote.'
                        : 'Tap a rack to inspect it. Walk to the power panel, switch and chiller to check this hall.'}
                  </p>
                </>
              )}
              {campus ? (
                <>
                  {!focus && hallId !== undefined && (
                    <button className="tr43-main" onClick={enter}>
                      <Footprints size={17} />
                      Walk to data center
                    </button>
                  )}
                  {!details && (
                    <dl>
                      <div>
                        <dt>Halls</dt>
                        <dd>{report.rooms.length}</dd>
                      </div>
                      <div>
                        <dt>Local costs</dt>
                        <dd>{money(report.expenses)}/mo</dd>
                      </div>
                      <div>
                        <dt>Company MRR</dt>
                        <dd>{money(m.mrr)}/mo</dd>
                      </div>
                      <div>
                        <dt>Core users</dt>
                        <dd>{number(m.users)}</dd>
                      </div>
                    </dl>
                  )}
                </>
              ) : (
                <>
                  {!details && next && (
                    <button className="tr43-main" onClick={() => command(next.i)}>
                      Check {next.label.toLowerCase()}
                      <ChevronRight size={17} />
                    </button>
                  )}
                  <div className="tr43-kicker">
                    {next
                      ? 'Inspection stops'
                      : rack < 0
                        ? 'Utilities checked · No rack'
                        : 'Inspection complete'}
                  </div>
                  <div className="tr43-stops">
                    {stops.map(({ kind, i, label }) => (
                      <button
                        key={kind}
                        onClick={() => (i < 0 ? action(open < 0 ? undefined : open) : command(i))}
                      >
                        {visited.includes(kind) && <Check size={14} />}
                        {i < 0 ? (kind === 'rack' ? 'Add rack' : 'Add ' + label) : label}
                        {i >= 0 && <small>{address(i, W)}</small>}
                      </button>
                    ))}
                  </div>
                  <button className="tr43-link" onClick={() => setHall(null)}>
                    Return to campus
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
              {!details && (
                <p className="tr43-help">
                  Tap to walk or use WASD. Drag to pan and pinch to zoom. The company clock stays paused.
                </p>
              )}
            </>
          )}
        </div>
      </aside>
    </section>
  )
}
