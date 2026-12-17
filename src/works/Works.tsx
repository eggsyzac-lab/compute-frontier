import { useMemo, useRef, useState } from 'react'
import {
  Archive,
  ArrowUpRight,
  BatteryCharging,
  Boxes,
  Building2,
  Cable,
  ChevronRight,
  ClipboardCheck,
  Construction,
  Crosshair,
  DoorOpen,
  Factory,
  Fan,
  FlaskConical,
  Focus,
  HardHat,
  Layers,
  Map,
  Move,
  Network,
  PanelRightClose,
  PanelRightOpen,
  PencilRuler,
  Plus,
  Power,
  RadioTower,
  RotateCw,
  Route,
  Save,
  Scissors,
  Server,
  ShieldCheck,
  Snowflake,
  SunMedium,
  Thermometer,
  Trash2,
  TriangleAlert,
  Undo2,
  UtilityPole,
  Warehouse,
  Waves,
  Wind,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { wiredBay } from '../campus/route'
import { siteLevel } from '../expansion'
import { availableHardware, productById } from '../infra/catalog'
import { money } from '../ui/shared'
import District from '../district/District'
import Manager, { type Control } from './Authority'
import {
  W,
  H,
  CW,
  CH,
  analyze,
  attached,
  brief,
  build,
  canUpgrade,
  costOf,
  estateOf,
  getWorks,
  indoor,
  isPath,
  isSocket,
  landCost,
  lines,
  locationOf,
  names,
  outdoor,
  quote,
  rollback,
  savePattern,
  serviceRoute,
  siteExists,
  siteName,
  starterAt,
  title,
  type Kind,
  type Order,
  type Rollback,
} from './index'
import './works.css'
import { constructionTarget } from '../campus/route'

const icons: Partial<Record<Kind, LucideIcon>> = {
  rack: Server,
  air: Fan,
  liquid: Snowflake,
  immersion: Waves,
  power: UtilityPole,
  switch: Network,
  battery: BatteryCharging,
  lab: FlaskConical,
  corridor: Route,
  cable: Zap,
  fiber: Cable,
  pipe: Waves,
  wire: Layers,
  strip: Scissors,
  hall: Warehouse,
  office: Building2,
  road: Route,
  tower: RadioTower,
  substation: UtilityPole,
  generator: Power,
  solar: SunMedium,
  turbine: Wind,
  research: FlaskConical,
  warehouse: Boxes,
  checkpoint: ShieldCheck,
  move: Move,
  erase: Trash2,
  upgrade: ArrowUpRight,
  repair: Wrench,
  land: Map,
  gate: DoorOpen,
}
const tabs = [
  ['inspect', 'Inspect', Crosshair],
  ['build', 'Build', Construction],
  ['plans', 'Plans', PencilRuler],
  ['manager', 'Manager', HardHat],
] as const
type Panel = (typeof tabs)[number][0]
const services: Kind[] = ['wire', 'cable', 'fiber', 'pipe', 'strip']
const labels: Partial<Record<Kind, string>> = {
  corridor: 'Aisle',
  liquid: 'Chiller',
  switch: 'Switch',
  power: 'Panel',
  air: 'Air',
  immersion: 'Immersion',
  lab: 'Lab',
  rack: 'Rack',
  cable: 'Cable',
  fiber: 'Fiber',
  wire: 'All lines',
  pipe: 'Pipe',
  strip: 'Strip',
  checkpoint: 'Security',
  substation: 'Substation',
  tower: 'Tower',
  solar: 'Solar',
  turbine: 'Wind',
  hall: 'Hall',
  research: 'Research',
  generator: 'Generator',
  road: 'Road',
  land: 'Land',
  warehouse: 'Depot',
}
const layers = {
  none: ['Natural', ''],
  heat: ['Heat', 'Rack temperature · 49°C slows service, 64°C accelerates wear.'],
  power: ['Power', 'Panel load · red circuits need more power.'],
  cooling: ['Coverage', 'Cooling coverage · add pipes, chillers or air.'],
  airflow: ['Airflow', 'Airflow · align fans with racks and leave a gap.'],
  network: ['Network', 'Fiber load · a second switch shares traffic.'],
  usage: ['Utilization', 'Delivered capacity · offline racks show zero.'],
}
type Layer = keyof typeof layers
const number = (n: number, digits = 1) => Number(n.toFixed(digits)).toLocaleString('en-US')
const watts = (v: number) => (v < 1 ? number(v * 1000, 2) + ' kW' : number(v, 2) + ' MW')
const coord = (i: number, w: number) => String.fromCharCode(65 + (i % w)) + (Math.floor(i / w) + 1)
const cash = (v: number) => '$' + v.toLocaleString('en-US')
const facing = ['North', 'East', 'South', 'West']
function ToolIcon({ kind }: { kind: Kind }) {
  const Icon = icons[kind] ?? Focus
  return <Icon size={17} />
}
export default function Works({ s, update, initial, train }: Control & { initial?: string; train: () => void }) {
  const [start] = useState(() => constructionTarget(s,initial))
  const [site, setSite] = useState(start.site)
  const [hall, setHall] = useState<number | null>(start.hall)
  const [tab, setTab] = useState<Panel>(initial === 'manager' ? 'manager' : initial==='rack'?'build':'inspect')
  const [closed, setClosed] = useState(false)
  const [path, setPath] = useState<number[]>(start.path)
  const [tool, setTool] = useState<Kind>(initial==='rack'?'rack':'inspect')
  const [from, setFrom] = useState<number>()
  const [dir, setDir] = useState(0)
  const [layer, setLayer] = useState<Layer>('none')
  const [sku, setSku] = useState('finch-1')
  const [pattern, setPattern] = useState<number>()
  const [planName, setPlanName] = useState('')
  const [undo, setUndo] = useState<Rollback | null>(null)
  const [note, setNote] = useState('')
  const scroll = useRef<HTMLDivElement>(null)
  const w = getWorks(s),
    m = w.manager
  const e = useMemo(() => estateOf(s, site), [s, site])
  const analysis = useMemo(() => analyze(s, e), [s, e])
  const location = locationOf(s, site)
  const room = e.rooms.find((r) => r.at === hall)
  const roomReport = analysis.rooms.find((r) => r.at === hall)
  const campus = !room
  const width = campus ? CW : W
  const cells = roomReport?.cells ?? analysis.cells
  const selected = path.at(-1) ?? null
  const tile = selected === null ? undefined : (room?.cells ?? e.map).find((t) => t.i === selected)
  const cell = selected === null ? undefined : cells[selected]
  const selectedKind = cell?.kind as Kind | undefined
  const reserved = selected !== null && isSocket(hall, selected)
  const unit = tile?.sku ? productById.get(tile.sku) : undefined
  const stock = useMemo(() => availableHardware(s).filter((p) => p.compute > 0), [s])
  const part = stock.find((x) => x.id === sku) ?? stock[0]
  const installing = tool !== 'inspect' || pattern !== undefined
  const order: Order = {
    site,
    room: hall,
    kind: tool,
    indices: pattern !== undefined ? [0] : path,
    dir,
    from,
    pattern,
    sku: tool === 'rack' ? part.id : undefined,
  }
  const estimate = installing && (selected !== null || pattern !== undefined) ? quote(s, order) : null
  const proposal = estimate && typeof estimate === 'object' ? estimate : null
  const forecast = proposal ? analyze(s, proposal.after) : null
  const predicted =
    selected !== null
      ? (forecast?.rooms.find((r) => r.at === hall)?.cells ?? forecast?.cells)?.[selected]
      : undefined
  const previewReport = pattern !== undefined ? forecast?.rooms.find((r) => r.at === hall) : undefined
  const previewCells = previewReport?.cells
  const delta = forecast ? forecast.compute - analysis.compute : 0
  const denied = !!proposal && proposal.amount > 0 && s.cash < proposal.amount
  const current = e.rooms.findIndex((r) => r.at === hall)
  const back = undo && undo.day === s.day && estateOf(s, undo.previous.id).edits === undo.revision
  const alert = w.crisis || w.proposal
  const mode = { auto: 'Auto', review: 'Review', manual: 'Manual' }[m.mode]
  const report = previewReport ?? roomReport ?? analysis
  const level = Math.min(
    8,
    Math.max(
      siteLevel(s),
      site ? (s.fleet?.sites.find((x) => x.id === site)?.tier ?? 0) + 3 : 0,
      e.rooms.length > 1 ? e.rooms.length + 2 : 0,
      analysis.lab >= 6 ? 8 : 0,
    ),
  )
  const previewKind = tool === 'move' ? (room?.cells ?? e.map).find((t) => t.i === from)?.kind : tool
  const summary = room ? 'Hall ' + String(current + 1).padStart(2, '0') : 'Campus'
  const heading = pattern !== undefined ? w.patterns[pattern]?.name : names[tool]
  const rackBay = room && tab === 'inspect' && selected === null ? wiredBay(room) : -1
  const suggested = tab === 'inspect' && selected !== null && room ? serviceRoute(room, selected) : []
  const linesOn = cell ? lines.filter((k) => cell[k]) : []
  const moved = () => {
    setClosed(false)
    scroll.current?.scrollTo(0, 0)
  }
  function change(next: Panel, keep = false) {
    moved()
    setTab(next)
    setTool('inspect')
    setFrom(undefined)
    setPattern(undefined)
    setNote('')
    if (!keep) setPath([])
  }
  function area(next: number | null, id = site) {
    change('inspect')
    setHall(next)
    setSite(id)
    setDir(0)
  }
  function choose(k: Kind, index?: number) {
    change('build')
    setTool(k)
    if (index !== undefined) {
      if (k === 'move') {
        setFrom(index)
        setDir(tile?.dir ?? 0)
      } else setPath([index])
    }
  }
  function pick(indices: number[]) {
    if (!indices.length) return
    setNote('')
    moved()
    if (!installing || pattern !== undefined) {
      change('inspect')
      setPath([indices[indices.length - 1]])
    } else setPath(isPath(tool) ? indices : [indices[indices.length - 1]])
  }
  function review(o: Order) {
    area(o.room, o.site)
    setTool(o.kind)
    setTab('build')
    setPath(o.indices)
    if (o.sku) setSku(o.sku)
  }
  function confirm() {
    update((d) => {
      const result = build(d, order)
      if (typeof result === 'string') return result
      setUndo(result)
      change('inspect', true)
      setNote(
        (proposal?.summary ?? 'Project') +
          ' · ' +
          (result.delta < 0 ? '+' : '−') +
          money(Math.abs(result.delta)),
      )
    })
  }
  function undoLast() {
    if (!undo) return
    update((d) => {
      const error = rollback(d, undo)
      if (error) return error
      const prev = undo.previous
      area(prev.rooms.some((r) => r.at === hall) ? hall : starterAt, prev.id)
      setUndo(null)
      setNote('Last order reversed')
    })
  }
  function option(k: Kind) {
    const cost = k === 'land' ? landCost(s, site) : k === 'wire' ? 106 : costOf(s, k, part.id)
    return (
      <button key={k} onClick={() => choose(k)} data-on={tool === k} className="wk-option">
        <ToolIcon kind={k} />
        <span>
          {labels[k] ?? names[k]}
          <small>{cost ? money(cost) + (isPath(k) ? ' / tile' : '') : 'Free'}</small>
        </span>
      </button>
    )
  }
  const areaSelector = (
    <select
      value={hall ?? -1}
      aria-label="Campus or hall"
      onChange={(ev) => area(Number(ev.target.value) < 0 ? null : Number(ev.target.value))}
    >
      <option value={-1}>Campus</option>
      {e.rooms.map((r, i) => (
        <option key={r.at} value={r.at}>
          Hall {String(i + 1).padStart(2, '0')} · {coord(r.at, CW)}
        </option>
      ))}
    </select>
  )
  return (
    <div className="wk" data-closed={closed}>
      <div className="wk-stage">
        <div className="wk-bar">
          <select
            aria-label="Facility"
            value={site}
            onChange={(ev) => area(starterAt, Number(ev.target.value))}
          >
            <option value={0}>{siteName(s, 0)}</option>
            {s.fleet?.sites.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          {areaSelector}
          <select
            value={layer}
            aria-label="Overlay"
            data-on={layer !== 'none'}
            onChange={(ev) => setLayer(ev.target.value as Layer)}
          >
            {Object.entries(layers).map(([key, v]) => (
              <option key={key} value={key}>
                {v[0]}
              </option>
            ))}
          </select>
          <button title="Undo last order" aria-label="Undo last order" disabled={!back} onClick={undoLast}>
            <Undo2 />
          </button>
          <button aria-label={closed ? 'Show tools' : 'Hide tools'} onClick={() => setClosed(!closed)}>
            {closed ? <PanelRightOpen /> : <PanelRightClose />}
          </button>
        </div>
        <div className="wk-scene">
          <District
            key={site + '-' + hall}
            cells={previewCells ?? cells}
            width={width}
            height={campus ? CH : H}
            selected={selected}
            path={path}
            preview={installing && pattern === undefined ? (previewKind ?? null) : null}
            orientation={dir}
            overlay={layer}
            onPick={(i) => pick([i])}
            onPath={pick}
            day={s.day}
            campus={campus}
            city={location.city}
            country={location.id}
            level={level}
            style={s.founder.interior}
            active={!!(s.training || s.liveId)}
            weather={analysis.sky}
            blocked={!!(denied || typeof estimate === 'string')}
          />
          <div className="wk-read">
            {previewCells && <small>Plan preview</small>}
            <div>
              <Thermometer />
              {report.peak}°<span />
              <Zap />+{watts(report.mw)}
            </div>
            {layer !== 'none' && <small>{layers[layer][1]}</small>}
          </div>
          {alert || analysis.off || analysis.hot ? (
            <button
              className="wk-pin"
              onClick={() => {
                if (alert) change('manager')
                else {
                  setLayer('heat')
                  change('inspect')
                }
              }}
            >
              <TriangleAlert />
              {w.crisis ? 'Crisis' : w.proposal ? 'Review' : analysis.hot ? 'Heat' : 'Offline'}
            </button>
          ) : null}
        </div>
      </div>
      {!closed && (
        <aside className="wk-tools">
          <nav>
            {tabs.map(([key, label, Icon]) => (
              <button
                key={key}
                aria-label={key === 'manager' ? 'Managers' : label}
                data-on={tab === key}
                onClick={() => change(key, key === 'inspect')}
              >
                <Icon />
                {label}
                {key === 'manager' && alert && <i />}
              </button>
            ))}
          </nav>
          <div className="wk-body" ref={scroll}>
            {tab === 'manager' && <Manager s={s} update={update} review={review} />}
            {tab === 'inspect' && (
              <div className="wk-stack">
                {note && (
                  <p role="status" className="wk-success">
                    {note}
                  </p>
                )}
                {note && tile?.kind === 'rack' && !cell?.issue && !s.training && !s.models.length &&
                  !s.commissions?.order && report.compute > 0 && (
                  <button className="wk-go" onClick={train}><FlaskConical />Train your first model</button>
                )}
                {cell && selected !== null && selectedKind ? (
                  <div className="wk-stack">
                    <div className="wk-title">
                      <ToolIcon kind={selectedKind} />
                      <h3>
                        {tile ? title(tile) : reserved && !cell.quantity ? 'Linked bay' : names[selectedKind]}
                      </h3>
                      <button className="wk-icon" aria-label="Deselect" onClick={() => setPath([])}>
                        <X />
                      </button>
                    </div>
                    <div className="wk-line">
                      <span>
                        {summary} · {coord(selected, width)}
                      </span>
                      {tile && <b>{tile.base ? 'Built in' : 'Tier ' + ['I', 'II', 'III'][tile.grade - 1]}</b>}
                    </div>
                    {cell.issue && (
                      <p className="wk-warn">
                        <TriangleAlert />
                        {cell.issue}
                      </p>
                    )}
                    {!!suggested.length && cell.issue && (
                      <button
                        className="wk-go"
                        onClick={() => {
                          choose('wire')
                          setPath(suggested)
                        }}
                      >
                        <Cable />
                        Plan connection
                      </button>
                    )}
                    {tile?.kind === 'hall' && (
                      <button className="wk-go" onClick={() => area(selected)}>
                        <DoorOpen />
                        Enter data center
                        <ChevronRight />
                      </button>
                    )}
                    {selectedKind === 'locked' && (
                      <button className="wk-go" onClick={() => choose('land', selected)}>
                        Purchase · {money(landCost(s, site))}
                      </button>
                    )}
                    {reserved && (
                      <p>
                        {cell.quantity
                          ? number(cell.quantity) + ' linked rack' + (cell.quantity > 1 ? 's' : '')
                          : 'Reserved bay'}{' '}
                        from {site ? 'Fleet' : 'HQ'}. Upgrade the original equipment in{' '}
                        {site ? 'Fleet' : 'Build'}. These bays are metered there.
                      </p>
                    )}
                    {!tile && !reserved && selectedKind !== 'locked' && (
                      <>
                        <button className="wk-go" onClick={() => choose(campus ? 'hall' : 'rack', selected)}>
                          <Plus />
                          {campus ? 'Build data center' : 'Place rack'}
                        </button>
                        <button onClick={() => change('build')}>More equipment</button>
                      </>
                    )}
                    {tile && !tile.base && (
                      <div className="wk-pair">
                        {tile.kind === 'rack' && tile.health < 100 && (
                          <button onClick={() => choose('repair', selected)}>
                            <Wrench />
                            Repair
                          </button>
                        )}
                        {canUpgrade(tile) && (
                          <button onClick={() => choose('upgrade', selected)}>
                            <ArrowUpRight />
                            Retrofit
                          </button>
                        )}
                        <button onClick={() => choose('move', selected)}>
                          <Move />
                          Move
                        </button>
                        <button onClick={() => choose('erase', selected)}>
                          <Trash2 />
                          Remove
                        </button>
                      </div>
                    )}
                    {unit && (
                      <>
                        <div className="wk-line">
                          <span>Delivered</span>
                          <b>
                            {number(
                              unit.compute * (cell.delivery ?? 0) * (1 + 0.4 * ((tile?.grade ?? 1) - 1)),
                            )}{' '}
                            CU
                          </b>
                        </div>
                        <div className="wk-line">
                          <span>Condition</span>
                          <b>{number(cell.health ?? 0)}%</b>
                        </div>
                        <div className="wk-line">
                          <span>Power</span>
                          <b>{watts(cell.draw ?? 0)}</b>
                        </div>
                      </>
                    )}
                    {brief[selectedKind] && <p>{brief[selectedKind]}</p>}
                    {!campus && (
                      <>
                        <div className="wk-line">
                          <span>Underfloor</span>
                          <b>{linesOn.join(' · ') || 'No lines'}</b>
                        </div>
                        {!!suggested.length && !cell.issue && (
                          <button
                            onClick={() => {
                              choose('wire')
                              setPath(suggested)
                            }}
                          >
                            <Cable />
                            Plan connection
                          </button>
                        )}
                        <div className="wk-line">
                          <span>Temperature</span>
                          <b>{cell.temperature}°C</b>
                        </div>
                        <div className="wk-line">
                          <span>Cooling / Airflow</span>
                          <b>
                            {cell.cooling}% / {cell.airflow}%
                          </b>
                        </div>
                        <div className="wk-line">
                          <span>Panel / Fiber load</span>
                          <b>
                            {cell.power}% / {cell.network}%
                          </b>
                        </div>
                        <div className="wk-line">
                          <span>Service access</span>
                          <b>{cell.service ? 'Priority' : cell.access ? 'Clear' : 'Blocked'}</b>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="wk-title">
                      <Factory />
                      <h3>{location.city}</h3>
                      <b>{summary}</b>
                    </div>
                    {!campus && rackBay >= 0 && (
                      <div className="wk-start">
                        <button className="wk-go" onClick={() => choose('rack', rackBay)}>
                          <Server />Preview rack
                        </button>
                        <p>Bay {coord(rackBay, W)} has power, fiber and cooling. Review the price before you install.</p>
                      </div>
                    )}
                    <div className="wk-line">
                      <span>{campus ? 'Land parcels' : 'Linked racks'}</span>
                      <b>
                        {campus
                          ? e.land.length + ' / ' + CW * CH
                          : number(room?.at === starterAt ? attached(s, site) : 0)}
                      </b>
                    </div>
                    <div className="wk-line">
                      <span>Installed racks</span>
                      <b>
                        {report.racks} · {number(report.compute)} CU
                      </b>
                    </div>
                    <div className="wk-line">
                      <span>Operating cost</span>
                      <b>{money(analysis.expenses)}/mo</b>
                    </div>
                    <button className="wk-go" onClick={() => change('build')}>
                      <Construction />
                      Build in {summary}
                      <ChevronRight />
                    </button>
                    <p>
                      {campus
                        ? 'Select a data center to enter. Connect buildings to the office with roads.'
                        : 'Tap a machine to inspect it. Use Build to place equipment by hand.'}
                    </p>
                    <button onClick={() => area(campus ? starterAt : null)}>
                      {campus ? <DoorOpen /> : <Map />}
                      {campus ? 'Enter data center 01' : 'View campus'}
                    </button>
                    <button onClick={() => change('manager')}>
                      <HardHat />
                      Manager · {mode}
                      <ChevronRight />
                    </button>
                    {(analysis.off > 0 || analysis.hot > 0) && (
                      <section className="wk-alert">
                        <strong>Attention required</strong>
                        {analysis.rooms
                          .filter((r) => r.off || r.hot)
                          .map((r) => (
                            <button
                              key={r.at}
                              onClick={() => {
                                area(r.at)
                                setPath([
                                  r.cells.findIndex(
                                    (c, i) =>
                                      c.kind === 'rack' &&
                                      !isSocket(r.at, i) &&
                                      (c.disabled || (c.temperature ?? 0) >= 64),
                                  ),
                                ])
                                setLayer('heat')
                              }}
                            >
                              {coord(r.at, CW)} · {r.off} off · {r.hot} hot
                            </button>
                          ))}
                      </section>
                    )}
                    <h4>Campus utilities</h4>
                    <div className="wk-line">
                      <span>Supply limit</span>
                      <b>{watts(analysis.cap)}</b>
                    </div>
                    <div className="wk-line">
                      <span>Renewables</span>
                      <b>{watts(analysis.supply)}</b>
                    </div>
                    <div className="wk-line">
                      <span>Water</span>
                      <b>{number(analysis.water)} m³/mo</b>
                    </div>
                    <div className="wk-line">
                      <span>Research stations</span>
                      <b>{analysis.lab}</b>
                    </div>
                    <div className="wk-line">
                      <span>Outside · {analysis.sky}</span>
                      <b>{number(analysis.ambient)}°C</b>
                    </div>
                    <div className="wk-line">
                      <span>Humidity</span>
                      <b>{analysis.humidity}%</b>
                    </div>
                    <p>Figures cover local additions only. Linked racks remain on their original bills.</p>
                    <p>Open more campuses in Fleet. Use the facility selector above to visit them.</p>
                  </>
                )}
              </div>
            )}
            {tab === 'build' && !installing && (
              <div className="wk-stack">
                <div className="wk-title">
                  <Construction />
                  <h3>{summary}</h3>
                  <b>{money(s.cash)}</b>
                </div>
                <p>Choose a tool. Tap or drag on the map, then confirm the quote.</p>
                <div className="wk-pair">{(campus ? [...outdoor, 'land' as const] : indoor).map(option)}</div>
                {!campus && (
                  <>
                    <h4>Underfloor routes</h4>
                    <div className="wk-pair">{services.map(option)}</div>
                  </>
                )}
                <button onClick={() => area(campus ? starterAt : null)}>
                  {campus ? 'Enter data center 01' : 'View campus'}
                </button>
                <p>Tap installed equipment in Inspect to relocate, upgrade, repair or dismantle.</p>
              </div>
            )}
            {(tab === 'build' || tab === 'plans') && installing && (
              <div className="wk-stack">
                <div className="wk-title">
                  <ToolIcon kind={tool} />
                  <h3>{heading}</h3>
                  <button className="wk-icon" aria-label="Cancel tool" onClick={() => change(tab)}>
                    <X />
                  </button>
                </div>
                {tool === 'rack' && (
                  <select
                    value={part.id}
                    aria-label="Rack hardware"
                    onChange={(ev) => setSku(ev.target.value)}
                  >
                    {stock.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name} · {money(p.cost)}
                      </option>
                    ))}
                  </select>
                )}
                {proposal ? (
                  <div className="wk-stack">
                    <button className="wk-go" disabled={denied} onClick={confirm}>
                      <ClipboardCheck />
                      {tool === 'erase' ? 'Salvage +' : 'Confirm '}
                      {cash(Math.abs(proposal.amount))}
                    </button>
                    {denied && (
                      <p className="wk-warn">Need {cash(Math.ceil(proposal.amount - s.cash))} more.</p>
                    )}
                    {predicted?.issue && (
                      <p className="wk-warn">
                        <TriangleAlert />
                        {predicted.issue}
                      </p>
                    )}
                    {forecast && (
                      <div className="wk-line">
                        <span>Campus change</span>
                        <b>
                          {delta >= 0 ? '+' : ''}
                          {number(delta)} CU
                        </b>
                      </div>
                    )}
                    {forecast && (
                      <div className="wk-line">
                        <span>Operating cost</span>
                        <b>{money(forecast.expenses)}/mo</b>
                      </div>
                    )}
                    {forecast && forecast.lab !== analysis.lab && (
                      <div className="wk-line">
                        <span>Research stations</span>
                        <b>{forecast.lab}</b>
                      </div>
                    )}
                    {forecast &&
                      (forecast.lost > analysis.lost ||
                        (forecast.off > analysis.off && forecast.racks <= analysis.racks)) && (
                        <p className="wk-warn">This change interrupts service.</p>
                      )}
                  </div>
                ) : typeof estimate === 'string' ? (
                  <p className="wk-warn">{estimate}</p>
                ) : (
                  <div className="wk-line">
                    <span>Estimate</span>
                    <b>
                      {tool === 'land'
                        ? money(landCost(s, site))
                        : tool === 'move'
                          ? '3% of cost'
                          : tool === 'wire'
                            ? '≤ $106'
                            : money(costOf(s, tool, part.id))}
                      {isPath(tool) ? ' / tile' : ''}
                    </b>
                  </div>
                )}
                {pattern === undefined && !['upgrade', 'repair', 'erase'].includes(tool) && (
                  <>
                    <p>
                      {isPath(tool)
                        ? 'Drag across the map to plan a continuous route.'
                        : selected === null
                          ? 'Tap a bay or drag the handle onto the map.'
                          : 'Tap a different tile to adjust placement.'}
                    </p>
                    {!isPath(tool) && tool !== 'land' && (
                      <div className="wk-pair">
                        <button
                          className="wk-grip"
                          aria-label="Drag onto map"
                          onPointerDown={(event) => {
                            event.currentTarget.setPointerCapture(event.pointerId)
                          }}
                          onPointerMove={(event) => {
                            if (event.currentTarget.hasPointerCapture(event.pointerId))
                              drag(event, 'move', previewKind)
                          }}
                          onPointerUp={(event) => {
                            if (event.currentTarget.hasPointerCapture(event.pointerId))
                              drag(event, 'drop', previewKind)
                          }}
                          onPointerCancel={(event) => drag(event, 'cancel', previewKind)}
                        >
                          <Move />
                          Drag
                        </button>
                        <button aria-label="Rotate equipment" onClick={() => setDir((dir + 1) % 4)}>
                          <RotateCw />
                          {facing[dir]}
                        </button>
                      </div>
                    )}
                  </>
                )}
                {brief[tool] && <p>{brief[tool]}</p>}
                {tool === 'rack' && (
                  <>
                    <p>{part.brief}</p>
                    {part.kind === 'quantum' && (
                      <p className="wk-warn">Experimental · needs adjacent powered immersion.</p>
                    )}
                    <div className="wk-line">
                      <span>Compute</span>
                      <b>{number(part.compute)} CU</b>
                    </div>
                    <div className="wk-line">
                      <span>Memory</span>
                      <b>{number(part.memory)} GB</b>
                    </div>
                    <div className="wk-line">
                      <span>Draw</span>
                      <b>{watts(part.power)}</b>
                    </div>
                    <div className="wk-line">
                      <span>Fiber</span>
                      <b>{number(part.network)} Gbps</b>
                    </div>
                    <p>Striped rows carry power, fiber and coolant. Tap an empty bay to preview your server.</p>
                  </>
                )}
                <button onClick={() => change(tab)}>Back to {tab === 'build' ? 'tools' : 'plans'}</button>
              </div>
            )}
            {tab === 'plans' && !installing && (
              <div className="wk-stack">
                <div className="wk-title">
                  <PencilRuler />
                  <h3>Blueprints</h3>
                  <b>{w.patterns.length} / 8</b>
                </div>
                {!room ? (
                  <>
                    <p>Enter a data center to copy its layout or apply a blueprint.</p>
                    <button onClick={() => area(starterAt)}>Enter data center 01</button>
                  </>
                ) : (
                  <>
                    <p>
                      Save additions and service routes from {summary}. Copies use current prices and start at
                      tier I.
                    </p>
                    <input
                      placeholder="Blueprint name"
                      aria-label="Blueprint name"
                      maxLength={30}
                      value={planName}
                      onChange={(ev) => setPlanName(ev.target.value)}
                    />
                    <button
                      className="wk-go"
                      disabled={w.patterns.length >= 8}
                      onClick={() =>
                        update((d) => {
                          const err = savePattern(d, site, room.at, planName)
                          if (!err) {
                            setPlanName('')
                            setNote('Blueprint saved')
                          }
                          return err
                        })
                      }
                    >
                      <Save />
                      Save layout
                    </button>
                    {note && <p className="wk-success">{note}</p>}
                    {w.patterns.map((p, i) => (
                      <div className="wk-plan" key={i}>
                        <button
                          onClick={() => {
                            change('plans')
                            setPattern(i)
                          }}
                        >
                          <Archive />
                          <span>
                            {p.name}
                            <small>{p.cells.length} additions</small>
                          </span>
                        </button>
                        <button
                          aria-label={'Delete ' + p.name}
                          onClick={() =>
                            update((d) => {
                              d.works?.patterns.splice(i, 1)
                              setNote('Plan removed')
                            })
                          }
                        >
                          <Trash2 />
                        </button>
                      </div>
                    ))}
                    <p>
                      Tap a saved plan to inspect the full quote. Copies retain existing routes. Occupied bays
                      block placement.
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </aside>
      )}
    </div>
  )
}

function drag(
  { clientX, clientY }: { clientX: number; clientY: number },
  phase: 'move' | 'drop' | 'cancel',
  preview?: string,
) {
  window.dispatchEvent(new CustomEvent('district-drag', { detail: { clientX, clientY, phase, preview } }))
}
