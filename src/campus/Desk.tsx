import Mark from '../brand/Mark'
import { GraduationCap,Footprints,LayoutGrid } from 'lucide-react'
import AriaFace from '../aria/AriaFace'
import {Coach} from '../lead/Coach'
import { useMemo, type ReactNode } from 'react'
import {
  Boxes,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  CloudFog,
  CloudLightning,
  CloudRain,
  Cpu,
  Factory,
  Flag,
  FlaskConical,
  Globe2,
  HardHat,
  Inbox,
  Landmark,
  MapPin,
  MessagesSquare,
  Microscope,
  MonitorPlay,
  Pause,
  PanelsTopLeft,
  Play,
  Plus,
  Radio,
  Server,
  Settings,
  Sun,
  Thermometer,
  TrendingUp,
  UsersRound,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap,
} from 'lucide-react'
import type { GameState, Stats } from '../sim'
import { buildCost, buildingStarter } from '../sim'
import { scenarios, stages } from '../campaign'
import { analyze, estateOf } from '../works'
import { attached, CH, CW, getWorks, locationOf, siteName, starterAt, type Kind } from '../works/site'
import { siteLevel } from '../expansion'
import { unreadCount } from '../social'
import { dateLabel, money, LossChart } from '../ui/shared'
import { Emblem } from '../ui/Title'
import { Logo } from '../ui/Identity'
import District from '../district/District'
import type { CameraMemory } from '../district/types'
import { terms } from '../commissions/terms'
import { commissionSummary, inspect } from '../commissions'
import { yard } from './route'
import './desk.css'

export type Route = import('../guided/year').Route45
  | 'race' | 'awards' | 'council' | 'brand' | 'tower'
  | 'aria' | 'academy' | 'tour' | 'menu' | 'milestones' | 'devices' | 'rank'
  | 'campus'
  | 'lab'
  | 'build'
  | 'models'
  | 'team'
  | 'finance'
  | 'company'
  | 'social'
  | 'global'
  | 'news'
  | 'settings'
  | 'site'
  | 'commissions'
  | 'playground'
  | 'manager'
  | 'install'
  | 'works'
  | 'discovery'
  | 'infra'
  | 'campaign'
  | 'fleet'
  | 'events'
export type Navigate = (key: Route, detail?: string) => void
type Session = { s: GameState; m: Stats; nav: Navigate; lab: boolean; site: number }
type Speed = 0 | 1 | 2 | 5
const quantity = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const count = (v: number) => quantity.format(v)
const watts = (v: number) =>
  v > 0 && v < 0.001
    ? Math.round(v * 1e6) + ' W'
    : v < 1
      ? Number((v * 1000).toFixed(1)) + ' kW'
      : count(v) + ' MW'

export function Instruments({
  s,
  m,
  nav,
  speed,
  run,
  endPractice,
  audio,
  mute,
}: Session & { endPractice?:()=>void; speed: Speed; run: (n: Speed) => void; audio: boolean; mute: () => void }) {
  const compact=s.guidance?.compact
  const critical = m.throttle > 0 || m.temp > 44
  return (
    <header className={'yard-head'+(compact?' easy-head':'')}>
      <button
        className="yard-company"
        onClick={() => nav('company')}
        aria-label="Company menu"
        title="Company, marketing and offices"
      >
        {s.brand?<Mark s={s} size={36}/>:<Logo size={36} color={s.founder.color} logo={s.founder.logo} />}
        <div>
          <b>{s.founder.name}</b>
          <small>
            {s.business.removed ? 'Founder' : 'CEO'} · {s.founder.ceo}
          </small>
        </div>
        <ChevronDown />
      </button>
      <div className="yard-meters">
        <button onClick={() => nav('finance')} data-alarm={s.cash < 0}>
          <Wallet />
          <span>
            <small>Cash</small>
            <b>{s.campaign?.unlimited ? 'Unlimited' : money(s.cash)}</b>
          </span>
        </button>
        <button onClick={() => nav('finance')}>
          <TrendingUp />
          <span>
            <small>{compact?'Profit/mo':s.guidance?.plain?'Revenue/mo':'MRR'}</small>
            <b>{money(compact?m.net:m.mrr)}</b>
          </span>
        </button>
        <button onClick={() => nav('finance')}>
          <UsersRound />
          <span>
            <small>Users</small>
            <b>{count(m.users)}</b>
          </span>
        </button>
        {!compact&&<button onClick={() => nav('site')}>
          <Zap />
          <span>
            <small>Power</small>
            <b>{watts(m.power + m.fleetPower)}</b>
          </span>
        </button>}
        {!compact&&<button onClick={() => nav('site')} data-alarm={critical}>
          <Thermometer />
          <span>
            <small>Lab temp</small>
            <b>{m.temp.toFixed(1)}°C</b>
          </span>
        </button>}
      </div>
      {endPractice?<button className="practice45" aria-label="Return to company" onClick={endPractice}>Practice<br/>Return to company</button>:<div className="yard-date">
        <small>Day {s.day.toLocaleString('en-US')}</small>
        <b>{dateLabel(s.day)}</b>
      </div>}
      <div className="yard-speed">
        {([0, 1, 2, 5] as const).map((v) => (
          <button
            key={v}
            aria-label={v ? v + 'x speed' : 'Pause'}
            aria-pressed={speed === v}
            title={v ? v + '× speed' : speed ? 'Pause (Space)' : 'Resume (Space)'}
            onClick={() => run(!speed && !v ? 1 : v)}
          >
            {v ? v + '×' : <Pause fill="currentColor" size={15} />}
          </button>
        ))}
      </div>
      <button
        className="yard-quiet"
        title={audio ? 'Mute audio' : 'Enable audio'}
        aria-pressed={audio}
        onClick={mute}
      >
        {audio ? <Volume2 /> : <VolumeX />}
      </button>
      <button className="yard-settings" aria-label="Settings" title="Settings" onClick={() => nav('settings')}>
        <Settings />
      </button>
    </header>
  )
}

export function Campus({
  s,
  nav,
  site,
  choose,
  stamp,
  camera,
}: Session & { camera: { current?: CameraMemory }; choose: (id: number) => void; stamp: string }) {
  const e = useMemo(() => estateOf(s, site), [s, site])
  const report = useMemo(() => analyze(s, e), [s, e])
  const loc = locationOf(s, site)
  const fleet = s.fleet?.sites ?? []
  const current = fleet.find((f) => f.id === site)
  const level = Math.min(
    8,
    Math.max(
      siteLevel(s),
      current ? current.tier + 3 : 0,
      e.rooms.length > 1 ? e.rooms.length + 2 : 0,
      report.lab >= 6 ? 8 : 0,
    ),
  )
  const sky = { clear: Sun, rain: CloudRain, storm: CloudLightning, fog: CloudFog }
  const Weather = sky[report.sky]
  const racks = report.racks + attached(s, site)
  const order = s.commissions?.order
  const clients =
    s.commissions?.records.reduce(
      (mask, r, i) => (r.wins || (order?.status === 'live' && order.client === i) ? mask | (1 << i) : mask),
      0,
    ) ?? 0
  const pick = (id: number) => {
    const kind = report.cells[id]?.kind as Kind
    if (kind === 'office') nav('company')
    else if (kind === 'hall') nav('works', yard(site, id))
    else if (kind === 'research') nav('discovery')
    else nav('works', yard(site, null, id))
  }
  return (
    <div className="yard-scene">
      <District
        key={site + stamp}
        camera={camera}
        clients={clients}
        overview
        campus
        cells={report.cells}
        width={CW}
        height={CH}
        selected={null}
        preview={null}
        orientation={0}
        overlay="none"
        onPick={pick}
        day={s.day}
        city={loc.city}
        country={loc.id}
        level={level}
        style={s.founder.interior}
        active={!!(s.training || s.liveId)}
        weather={report.sky}
      />
      <div className="yard-location">
        <MapPin size={16} />
        <b>{loc.city}</b>
        <ChevronDown size={14} />
        <select
          aria-label="Campus location"
          value={site}
          onChange={(ev) => {
            const id = Number(ev.target.value)
            if (id === -1) nav('fleet')
            else choose(id)
          }}
        >
          {[0, ...fleet.map((f) => f.id)].map((i) => (
            <option key={i} value={i}>
              {locationOf(s, i).city} · {siteName(s, i)}
            </option>
          ))}
          <option value={-1}>Manage regional sites</option>
        </select>
      </div>
      <button className="yard-climate" title="Enter this data center" onClick={() => nav('works', yard(site, starterAt))}>
        <Weather size={17} />
        {Number(report.ambient.toFixed(1))}°C <span /> <Server size={16} />
        {count(racks)} {racks === 1 ? 'rack' : 'racks'}
      </button>
    </div>
  )
}

function RackDrawing() {
  // Perspective cutaway of the linked starter rig.
  return (
    <svg aria-hidden="true" viewBox="0 0 120 92" className="yard-parts" fill="none">
      <path stroke="#728590" opacity=".5" d="M1 63 67 87 119 58M3 38 56 11 119 35M2 42 56 15 119 39" />
      <path d="M14 24 53 7 105 24 66 43Z" fill="#869ca4" />
      <path d="M14 24 66 43V83L14 63Z" fill="#3e525d" />
      <path d="M66 43 105 24V64L66 83Z" fill="#1d292f" />
      {[0, 1, 2].map((i) => (
        <g transform={'translate(0 ' + i * 12 + ')'} key={i}>
          <path d="m17 28 46 17v9L17 37z" fill="#17222a" stroke="#6a8791" />
          <path d="m69 45 33-16v8L69 53z" fill="#10191e" />
          <path d="m20 32 13 5m3 1 13 5" stroke="#455c69" strokeWidth="2" />
          <path d="m53 44 6 2" stroke={i === 2 ? '#ff8b48' : '#70ebc8'} strokeWidth="3" />
          <path d="m74 46 24-12" stroke="#476775" strokeDasharray="1 2" strokeWidth="3" />
        </g>
      ))}
      <g transform="matrix(1 .32 -1 .48 58 24)">
        <rect width="23" height="23" x="-11.5" y="-11.5" rx="3" fill="#223643" stroke="#dbe3e4" />
        <rect x="-6" y="-6" width="12" height="12" fill="#ff9e53" />
        <path
          d="M-16-10V10M16-10V10M-10-16H10M-10 16H10"
          stroke="#d6dfdf"
          strokeDasharray="2 2"
          strokeWidth="5"
        />
      </g>
    </svg>
  )
}
function Allocation({ s, allocate }: { s: GameState; allocate: (v: number) => void }) {
  return (
    <label className="yard-split">
      <span>
        Training <b>{s.allocation}%</b>
      </span>
      <span>
        Live <b>{100 - s.allocation}%</b>
      </span>
      <input
        type="range"
        aria-label="Training allocation"
        min={0}
        max={100}
        step={1}
        value={s.allocation}
        onChange={(e) => allocate(e.currentTarget.valueAsNumber)}
        style={{
          background: 'linear-gradient(to right,#ff924e ' + s.allocation + '%,#74d2c0 ' + s.allocation + '%)',
        }}
      />
    </label>
  )
}

export function Shift({
  s,
  m,
  nav,
  lab,
  site,
  allocate,
  hide,
}: Session & { allocate: (v: number) => void; hide: () => void }) {
  const works = getWorks(s),
    manager = works.manager
  const job = commissionSummary(s),
    campaign = s.campaign
  const model = s.models.at(-1)
  const fresh = !model && !s.training
  const starter = buildingStarter(s) && fresh && !m.rawCompute
  const guide = starter && !lab && site === 0
  const short = m.demand > m.tokens && !!s.liveId
  const protectedDays = (campaign?.importedUntil ?? 0) - s.day
  const challenge = campaign?.mode === 'challenge' ? scenarios[campaign.scenario] : null
  const training = s.training
  const order = s.commissions?.order
  const live = order?.status === 'live' ? { order, need: terms(order), status: inspect(s, order, m) } : null
  const urgent = s.discovery?.crisis ? 'events' : works.crisis ? 'manager' : s.poach ? 'team' : null
  const subject = training
    ? training.name
    : s.launch
      ? 'Launch in ' + (s.launch.day - s.day) + 'd'
      : model && s.liveId !== model.id
        ? model.name + ' ready'
        : model
          ? m.live.name
          : starter
            ? guide ? 'Your first rack' : 'Start a lab rig'
            : !m.rawCompute
              ? 'Restore compute'
              : 'Build your first model'
  const task = training
    ? Math.floor(training.progress) +
      '% · ' +
      (m.daysLeft === Infinity ? 'Needs compute' : m.daysLeft + ' days left')
    : s.launch
      ? 'Review schedule'
      : model && s.liveId !== model.id
        ? 'Plan release'
        : model
          ? 'Manage models'
          : starter
            ? guide ? 'Open data center' : 'Install rig · ' + money(buildCost(s, 'rig'))
            : !m.rawCompute
              ? 'Shop equipment'
              : 'Start training'
  const needRack = live?.order.client === 0 && !live.status.ok
  const stage = campaign?.stage ?? 0
  const stageLabel = challenge?.name ?? stages[stage][0]
  return (
    <aside className="yard-desk">
      <div className="yard-label">
        <button onClick={() => nav('campaign')} title={stageLabel}>
          <Flag />
          {challenge ? 'Challenge' : 'Stage ' + (stage + 1)} <span> / </span>{' '}
          {challenge?.name ?? campaign?.mode ?? 'career'}
        </button>
        <button onClick={hide} title="Hide shift panel" aria-label="Hide shift panel">
          <X />
        </button>
      </div>
      <div className="yard-flow">
        {!!s.effects.outage&&<button className="yard-urgent" onClick={()=>nav('council')}><CircleAlert/>Grid out · {Math.max(1,s.effects.outage-s.day)}d · Backup power</button>}
        {urgent && (
          <button className="yard-urgent" onClick={() => nav(urgent)}>
            <CircleAlert />
            {urgent === 'events'
              ? 'Review incident'
              : urgent === 'manager'
                ? 'Campus emergency'
                : 'Rival offer · ' + (s.poach!.deadline - s.day) + 'd left'}
          </button>
        )}
        {short && (
          <button className="yard-urgent" onClick={() => nav('fleet', 'cloud')}>
            <Zap />
            {count(m.demand - m.tokens)} tokens/s short · Rent compute
          </button>
        )}
        {protectedDays > 0 && (
          <button className="yard-urgent" onClick={() => nav('campaign')}>
            <Flag />
            {protectedDays}d protected · Transfer report
          </button>
        )}
        {challenge && campaign && (
          <button className="yard-urgent" onClick={() => nav('campaign')}>
            {challenge.name} · {campaign.streak} / {challenge.goal}d
          </button>
        )}
        <Coach s={s} m={m} nav={nav}/>
        <button
          className={'yard-request' + (job.pending ? ' ready' : '')}
          onClick={() => nav('commissions')}
          aria-label="Commissions"
        >
          <span>
            <Inbox />
            {job.active ? job.client : 'Commissions'}
            <ChevronRight />
          </span>
          <b>{job.active || job.pending ? job.title : job.subtitle}</b>
          <p>
            {job.active
              ? job.progress + ' / ' + job.goal + ' days served · ' + job.left + 'd left'
              : job.pending
                ? job.subtitle
                : job.offers
                  ? 'Take on a paying client.'
                  : 'Existing clients are preparing new work.'}
          </p>
          {live && (
            <strong className="yard-job-hint">
              {live.status.ok
                ? 'On target'
                : live.order.client === 0
                  ? live.status.detail
                  : live.order.client === 1
                    ? 'Train ' + live.need.specialty + ' · ' + live.need.size + '+'
                    : !s.liveId
                      ? 'Release a public model'
                      : live.status.detail}
            </strong>
          )}
          {job.active && <progress value={job.progress} max={job.goal} />}
        </button>
        <div className="yard-task">
          {needRack ? (
            <>
              <RackDrawing />
              <small>Ferry terminal</small>
              <h2>Add a server rack</h2>
              <p>Supply {(live.need.cu * 0.9).toFixed(1)} CU with a new rack on a wired row.</p>
              <button className="yard-primary" onClick={() => nav('works', 'rack')}>
                <Server />
                Review a rack
              </button>
            </>
          ) : (
            <>
              {starter && <RackDrawing />}
              <small>
                {training
                  ? 'Training'
                  : model
                    ? s.liveId === model.id
                      ? 'Serving · ' + count(m.users) + ' users'
                      : 'Model lab'
                    : starter
                      ? 'First installation'
                      : 'Compute · ' + count(m.rawCompute) + ' CU'}
              </small>
              <h2>{subject}</h2>
              {starter && <p>{guide ? 'Step inside to find a wired bay for your first server.' : 'This GPU also connects to your first data center.'}</p>}
              {training && <LossChart data={training.loss} />}
              <button
                className="yard-primary"
                onClick={() => guide ? nav('works', yard(site, starterAt)) : nav(starter ? 'install' : fresh && !m.rawCompute ? 'build' : 'models')}
              >
                {guide ? <Server /> : starter ? <Plus /> : <Cpu />}
                {task}
              </button>
              {!starter && !!m.rawCompute && <Allocation s={s} allocate={allocate} />}
            </>
          )}
        </div>
        <div className="yard-links">
          <button onClick={()=>nav('milestones')}><Flag/><span>Milestones</span><ChevronRight/></button>
          <button onClick={() => nav('manager')}>
            <HardHat />
            <span>Manager</span>
            <b>{works.proposal ? 'Review bid' : manager.mode}</b>
          </button>
          <button onClick={() => nav('works', yard(site, starterAt))}>
            <Server />
            <span>Data center 01</span>
            <b>Enter</b>
          </button>
          <button onClick={() => nav('build')}>
            <Boxes />
            <span>Lab equipment</span>
            <ChevronRight />
          </button>
          <button onClick={() => nav('playground')}>
            <MonitorPlay />
            <span>Playground</span>
            <ChevronRight />
          </button>
          <button onClick={() => nav('campaign')}>
            <ClipboardList />
            <span>{stageLabel}</span>
            <ChevronRight />
          </button>
        </div>
      </div>
    </aside>
  )
}

export function Dock({
  s,
  m,
  nav,
  lab,
  site,
  view,
  collapsed,
  toggle,
  speed,
  run,
}: Session & {
  view: string | null
  collapsed: boolean
  toggle: () => void
  speed: Speed
  run: (n: Speed) => void
}) {
  const countNews = unreadCount(s.social)
  const alert = !!(s.works?.proposal || s.works?.crisis)
  const latest = s.news[0]
  const job = commissionSummary(s)
  const link = (route: Route, icon: ReactNode, label: string, notify = false, detail?: string) => (
    <button
      key={route}
      data-key={route}
      aria-pressed={view === route}
      aria-label={label}
      onClick={() => nav(route, detail)}
    >
      {icon}
      <span>{label}</span>
      {notify && <i />}
    </button>
  )
  return (
    <footer className="yard-foot">
      <nav aria-label="Management" className={s.guidance?.compact?'guide45-dock':''}>
        {s.guidance?.compact?<>{link('menu',<LayoutGrid/>,'Menu')}
          {link('office45',<Building2/>,'Company',!!s.poach)}
          {link('works',<Server/>,'Data center',alert,yard(site,starterAt))}
          {link('ai45',<Cpu/>,'AI models',!!s.models.length&&!s.liveId)}
          {link('business45',<Landmark/>,'Business',s.cash<0)}
          {link('social', <MessagesSquare/>, 'Social', !!countNews)}
          {link('world45',<Globe2/>,'World')}
          {link('aria',<AriaFace/>,'ARIA')}
          {lab&&link('campus',<Building2/>,'Campus')}
        </>:<>
        {link('menu',<LayoutGrid/>,'Menu',!!(s.poach||s.discovery?.crisis||countNews))}
        {link('works', <Server />, 'Data center', alert, yard(site, starterAt))}
        {link(lab ? 'campus' : 'lab', lab ? <Building2 /> : <FlaskConical />, lab ? 'Campus' : 'Lab')}
        {link(
          'models',
          <Cpu />,
          'Models',
          !!(s.models.length && s.models.at(-1)?.id !== s.liveId && !s.training),
        )}
        {link('discovery', <Microscope />, 'Discovery', !!s.discovery?.crisis)}
        {link('infra', <Factory />, 'Dispatch')}
        {link('team', <UsersRound />, 'Staff', !!s.poach)}
        {link('finance', <Landmark />, 'Finance', s.cash < 0)}
        {link('social', <MessagesSquare />, 'Social', !!countNews)}
        {link('global', <Globe2 />, 'Global')}
        {link('tour',<Footprints/>,'CEO walk')}
        {link('aria',<AriaFace/>,'ARIA')}
        {link('academy',<GraduationCap/>,'Academy')}</>}
        <button
          data-key="expand"
          aria-pressed={!collapsed && !view}
          onClick={toggle}
          aria-label={collapsed || view ? 'Show shift panel' : 'Hide operations'}
          title="Shift panel"
        >
          <PanelsTopLeft />
          {(job.pending || alert) && <i />}
        </button>
      </nav>
      <div className="yard-wire">
        {s.guidance?.compact?<button className="yard-bulletin" onClick={()=>nav('inbox')}><Inbox/><b>Inbox</b><span>{s.guidance.reports.length?'CEO report · Day '+s.guidance.reports[0].day:'Company updates'}</span></button>:<button className="yard-bulletin" onClick={() => nav('news')} aria-label="News">
          <Radio />
          <b>WIRE</b>
          <span>{latest?.title ?? 'No company news yet'}</span>
        </button>}
        <button onClick={() => nav('commissions')} title="Commissions">
          <Inbox />
          {job.pending
            ? 'Result'
            : job.active
              ? job.left + 'd left'
              : job.offers === 1
                ? '1 brief'
                : job.offers + ' briefs'}
        </button>
        {s.guidance?.compact?<button onClick={()=>nav('academy')}><GraduationCap size={16}/> Academy</button>:<button onClick={() => nav('campaign')}>
          <Emblem size={17} />
          {count(m.rawCompute)} CU
        </button>}
        <button className="yard-play" onClick={() => run(speed ? 0 : 1)}>
          {speed ? <Pause /> : <Play />}
          {speed ? 'Pause · ' + speed + '×' : 'Start clock'}
        </button>
      </div>
    </footer>
  )
}
