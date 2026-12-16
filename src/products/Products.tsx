import { useState } from 'react'
import {
  Boxes,
  Bot,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CodeXml,
  FlaskConical,
  Image,
  Layers3,
  MessageCircle,
  Mic,
  Monitor,
  Music,
  Network,
  Plus,
  Search,
  Split,
  Star,
  Stethoscope,
  Video,
  Workflow,
  X,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { money } from '../ui/shared'
import {
  services,
  productKinds,
  colors,
  teamSizes,
  devPay,
  robotCost,
  robotPrice,
  buildDays,
  workload,
  productEffects,
  configure,
  productError,
  routingPreview,
  setRoute,
  competitor,
  pauseProduct,
  retireProduct,
  fabricate,
  contribution,
  type AppProduct,
  type ProductDraft,
  type ProductKind,
} from './index'
import './products.css'

const icons = {
  assistant: MessageCircle,
  business: BriefcaseBusiness,
  code: CodeXml,
  search: Search,
  video: Video,
  music: Music,
  image: Image,
  agents: Workflow,
  voice: Mic,
  science: FlaskConical,
  medical: Stethoscope,
  api: Network,
  cloud: Boxes,
  os: Monitor,
  robotics: Bot,
}
const n = (v: number) => v.toLocaleString('en-US')
type Props = { s: GameState; update: (action: (draft: GameState) => string | void) => void; initial?: string }
function Tile({ kind, color }: { kind: ProductKind; color: number }) {
  const Icon = icons[kind]
  return (
    <span className="pd-tile" style={{ color: colors[color] }}>
      <Icon size={19} />
    </span>
  )
}
function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="pd-metric">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  )
}
function Editor({
  s,
  update,
  kind,
  app,
  done,
  cancel,
}: Props & { kind: ProductKind; app?: AppProduct; done: (id: number) => void; cancel: () => void }) {
  const spec = services[kind]
  const rival = competitor(s, kind)
  const [form, setForm] = useState<ProductDraft>(
    () =>
      app ?? {
        kind,
        name: (s.founder.name.slice(0, 21) + ' ' + spec.suffix).trim(),
        model: s.liveId,
        price: spec.price,
        team: 1,
        color: productKinds.indexOf(kind) % colors.length,
      },
  )
  const change = (patch: Partial<ProductDraft>) => setForm({ ...form, ...patch })
  const warning = productError(s, form, app?.id)
  const model = s.models.find((m) => m.id === form.model)
  const days = buildDays(form, app?.progress)
  return (
    <section className="pd-page">
      <div className="pd-head">
        <Tile kind={kind} color={form.color} />
        <div>
          <strong>{spec.label}</strong>
          <p>{spec.brief}</p>
        </div>
        {app && (
          <button className="pd-icon" aria-label="Cancel edits" onClick={cancel}>
            <X />
          </button>
        )}
      </div>
      <div className="pd-form">
        <label>
          Product name
          <input value={form.name} maxLength={32} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <fieldset>
          <legend>Brand color</legend>
          <div className="pd-swatches">
            {colors.map((color, i) => (
              <button
                key={color}
                style={{ color }}
                aria-pressed={form.color === i}
                aria-label={['Mint', 'Blue', 'Lilac', 'Pink', 'Gold', 'Lime'][i]}
                onClick={() => change({ color: i })}
              >
                <i>{form.color === i && <Check size={15} />}</i>
              </button>
            ))}
          </div>
        </fieldset>
        <label className="pd-full">
          Serving model · {spec.best} recommended
          <select value={form.model} onChange={(e) => change({ model: Number(e.target.value) })}>
            {s.models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.size} · {m.specialty ?? 'Language'} · {m.scores.elo} Elo
              </option>
            ))}
          </select>
        </label>
        <label>
          Monthly price ($)
          <input
            type="number"
            inputMode="numeric"
            value={form.price || ''}
            onChange={(e) => change({ price: Number(e.target.value) })}
          />
        </label>
        <label>
          Developers
          <select value={form.team} onChange={(e) => change({ team: Number(e.target.value) })}>
            {teamSizes.map((size) => (
              <option key={size} value={size}>
                {n(size)} · {money(size * devPay)}/mo
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="pd-note">
        {rival.name} charges ${rival.price}/mo · {rival.elo} Elo.{' '}
        {model && <>Your model scores {model.scores.elo} Elo. </>}Larger teams build faster and attract more
        customers.
      </p>
      {!!days && (
        <div className="pd-line">
          <span>Launch in ~{days} days</span>
          <b>{app ? 'In development' : money(spec.setup) + ' upfront'}</b>
        </div>
      )}
      {warning && <p className="pd-warn">{warning}</p>}
      <button
        className="pd-primary"
        disabled={!!warning}
        onClick={() => {
          const id = app?.id ?? s.products?.nextId ?? 1
          update((d) => configure(d, form, app?.id))
          done(id)
        }}
      >
        {app ? 'Save changes' : 'Start development · ' + money(spec.setup)}
      </button>
    </section>
  )
}
function Factory({ s, update, app }: Props & { app: AppProduct }) {
  const [units, setUnits] = useState(100)
  return (
    <div className="pd-shop">
      <strong>Robot factory</strong>
      <p>
        {n(app.inventory)} in stock · {n(app.sold)} shipped at {money(robotPrice)} each. Support subscriptions
        start on delivery.
      </p>
      <div className="pd-bar">
        <select
          aria-label="Robot batch size"
          value={units}
          onChange={(e) => setUnits(Number(e.target.value))}
        >
          {[1, 10, 100, 1000, 10000, 100000, 1000000].map((v) => (
            <option key={v} value={v}>
              {n(v)} units
            </option>
          ))}
        </select>
        <button
          className="pd-main"
          disabled={s.cash < units * robotCost}
          onClick={() => update((d) => fabricate(d, app.id, units))}
        >
          Produce · {money(units * robotCost)}
        </button>
      </div>
    </div>
  )
}
function Detail({ s, update, app, edit }: Props & { app: AppProduct; edit: () => void }) {
  const [confirm, setConfirm] = useState(false)
  const model = s.models.find((m) => m.id === app.model)
  const stats = contribution(s, app)
  const rival = competitor(s, app.kind)
  const spec = services[app.kind]
  const live = app.progress >= 100
  const lo = Math.min(...app.history),
    hi = Math.max(...app.history)
  return (
    <section className="pd-page">
      <div className="pd-head">
        <Tile kind={app.kind} color={app.color} />
        <div>
          <strong>{app.name}</strong>
          <p>
            {spec.label} · {model?.name} · ${app.price}/mo
          </p>
        </div>
        <button className="pd-plain" onClick={edit}>
          Edit
        </button>
      </div>
      {!live ? (
        <div className="pd-dev">
          <div className="pd-line">
            <b>In development</b>
            <span>~{buildDays(app, app.progress)} days to launch</span>
          </div>
          <div className="pd-track">
            <div style={{ width: app.progress + '%' }} />
          </div>
        </div>
      ) : (
        <>
          <div className="pd-stats">
            <Metric label="Subscribers" value={n(app.users)} />
            <Metric label="Revenue / mo" value={money(stats.income)} />
            <Metric
              label="Rating"
              value={
                <>
                  <Star size={13} />
                  {app.rating.toFixed(2)} / 5
                </>
              }
            />
            <Metric label="Developers" value={n(app.team)} />
            <Metric label="Net / mo¹" value={money(stats.income - stats.expenses)} />
            <Metric label="Tokens / sec" value={n(stats.demand)} />
          </div>
          {app.history.length > 1 && (
            <div className="pd-trend">
              <div>
                <b>
                  {app.delta > 0 ? '+' : ''}
                  {n(app.delta)} today
                </b>
                <p>Subscribers · {app.history.length} days</p>
              </div>
              <svg
                viewBox="0 0 200 46"
                preserveAspectRatio="none"
                role="img"
                aria-label="Subscribers over time"
              >
                <polyline
                  stroke={colors[app.color]}
                  fill="none"
                  strokeWidth={2.5}
                  points={app.history
                    .map((v, i) =>
                      [
                        (i * 200) / (app.history.length - 1),
                        hi === lo ? 23 : 42 - ((v - lo) * 38) / (hi - lo),
                      ].join(','),
                    )
                    .join(' ')}
                />
              </svg>
            </div>
          )}
        </>
      )}
      {app.kind === 'robotics' && <Factory s={s} update={update} app={app} />}
      <p className="pd-note">
        {live ? '¹ After team payroll, before shared infrastructure. ' : ''}
        {n(app.team)} developers cost {money(stats.expenses)}/mo. {rival.name} competes at ${rival.price}/mo
        with {rival.elo} Elo. {spec.best} models attract more subscribers.
      </p>
      {confirm ? (
        <div className="pd-shop">
          <p>Close {app.name} permanently? You lose all subscribers, stock and setup costs.</p>
          <div className="pd-bar">
            <button className="pd-plain" onClick={() => setConfirm(false)}>
              Keep product
            </button>
            <button className="pd-retire" onClick={() => update((d) => retireProduct(d, app.id))}>
              Confirm closure
            </button>
          </div>
        </div>
      ) : (
        <div className="pd-bar">
          {live && (
            <button className="pd-plain" onClick={() => update((d) => pauseProduct(d, app.id))}>
              {app.paused ? 'Resume service' : 'Pause service'}
            </button>
          )}
          <button className="pd-retire" onClick={() => setConfirm(true)}>
            {live ? 'Retire product' : 'Cancel project'}
          </button>
        </div>
      )}
      {live && <p>Pausing stops billing and GPU use. Payroll continues and 5% of subscribers leave daily.</p>}
    </section>
  )
}
function Routing({ s, update }: Props) {
  const live = s.models.find((m) => m.id === s.liveId)
  const choices = s.models.filter((m) => live && workload(m) < workload(live))
  const current = s.products?.routing
  const [model, setModel] = useState(current?.model || choices[0]?.id || 0)
  const [percent, setPercent] = useState(current?.percent || 75)
  const preview = routingPreview(s, { model, percent })
  const active = routingPreview(s)
  const valid = choices.some((m) => m.id === model)
  return (
    <div className="pd-layout">
      <aside className="pd-page pd-route">
        <Split />
        <strong>Live routing</strong>
        <Metric label="Free accounts" value={n(s.users.free)} />
        <Metric label="On lighter model" value={n(active.switched)} />
        <Metric label="Tokens saved / sec" value={n(active.savings)} />
        {current?.percent && !active.savings ? (
          <p>Routing is on standby until the selected model saves compute.</p>
        ) : null}
      </aside>
      <section className="pd-page">
        <strong>Free tier routing</strong>
        <p>
          Move free accounts to a lighter model. Paid subscribers keep {live?.name ?? 'your flagship'}.
          Products keep their own models.
        </p>
        {choices.length ? (
          <>
            <div className="pd-form">
              <label className="pd-full">
                Lighter model
                <select value={valid ? model : ''} onChange={(e) => setModel(Number(e.target.value))}>
                  <option value="" disabled>
                    Choose a model
                  </option>
                  {choices.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} · {m.size} · {m.scores.elo} Elo
                    </option>
                  ))}
                </select>
              </label>
              <label className="pd-full">
                Share of free users · {percent}%
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={percent}
                  onChange={(e) => setPercent(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="pd-stats">
              <Metric label="Routed users" value={n(preview.switched)} />
              <Metric label="Saved tokens / s" value={n(preview.savings)} />
              <Metric label="Extra departures / day" value={n(preview.churn)} />
            </div>
            <p>Lower Elo increases daily departures from the free tier.</p>
            <button
              className="pd-primary"
              disabled={!valid || (current?.model === model && current.percent === percent)}
              onClick={() => update((d) => setRoute(d, { model, percent }))}
            >
              Apply routing
            </button>
          </>
        ) : (
          <p className="pd-note">
            Train a smaller or more efficient model than your live model to unlock routing. Try a 7B model
            when serving a 70B flagship.
          </p>
        )}
        {!!current?.percent && (
          <button className="pd-plain" onClick={() => update((d) => setRoute(d, { percent: 0, model: 0 }))}>
            Return everyone to flagship
          </button>
        )}
      </section>
    </div>
  )
}
export default function Products({ s, update, initial }: Props) {
  const apps = s.products?.apps ?? []
  const request = productKinds.find((k) => k === initial)
  const [tab, setTab] = useState(
    initial === 'routing' ? 'routing' : request || initial === 'new' || !apps.length ? 'new' : 'apps',
  )
  const [kind, setKind] = useState<ProductKind>(request ?? 'assistant')
  const [selected, select] = useState(apps[0]?.id)
  const [editing, edit] = useState(false)
  const current = apps.find((a) => a.id === selected) ?? apps[0]
  const totals = productEffects(s)
  const done = (id: number) => {
    select(id)
    edit(false)
    setTab('apps')
  }
  return (
    <div className="pd-studio">
      <nav className="pd-nav">
        {(
          [
            ['apps', 'My products', Layers3],
            ['new', 'New product', Plus],
            ['routing', 'Routing', Split],
          ] as const
        ).map(([key, title, Icon]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key)
              edit(false)
            }}
          >
            <Icon size={16} />
            {title}
          </button>
        ))}
        <div>
          {n(totals.users)} paid · <b>{money(totals.income)} MRR</b>
        </div>
      </nav>
      {tab === 'routing' ? (
        <Routing s={s} update={update} />
      ) : tab === 'apps' && !current ? (
        <section className="pd-page pd-empty">
          <ChartNoAxesCombined />
          <strong>No products yet</strong>
          <p>Launch your first product to build a separate subscription business.</p>
          <button className="pd-main" onClick={() => setTab('new')}>
            Choose a product
          </button>
        </section>
      ) : (
        <div className="pd-layout" key={tab}>
          <aside className="pd-list">
            {tab === 'new'
              ? productKinds.map((k, i) => (
                  <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>
                    <Tile kind={k} color={i % colors.length} />
                    <span>
                      <b>{services[k].label}</b>
                      <small>
                        {money(services[k].setup)} · {services[k].best}
                      </small>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                ))
              : apps.map((a) => (
                  <button key={a.id} aria-pressed={a === current} onClick={() => done(a.id)}>
                    <Tile kind={a.kind} color={a.color} />
                    <span>
                      <b>{a.name}</b>
                      <small>
                        {a.paused
                          ? 'Paused'
                          : a.progress < 100
                            ? Math.floor(a.progress) + '% built'
                            : money(a.users * a.price) + '/mo'}
                      </small>
                    </span>
                    <ChevronRight size={14} />
                  </button>
                ))}
          </aside>
          {tab === 'new' ? (
            <Editor key={kind} s={s} update={update} kind={kind} done={done} cancel={() => edit(false)} />
          ) : editing ? (
            <Editor
              key={current.id}
              s={s}
              update={update}
              kind={current.kind}
              app={current}
              done={done}
              cancel={() => edit(false)}
            />
          ) : (
            <Detail key={current.id} s={s} update={update} app={current} edit={() => edit(true)} />
          )}
        </div>
      )}
    </div>
  )
}
