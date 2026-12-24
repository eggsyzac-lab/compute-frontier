import {Previous} from '../lead/Trail'
import { useState } from 'react'
import {
  X,
  HelpCircle,
  Factory as Works,
  Cpu,
  Layers,
  ArrowRight,
  Smartphone,
  Monitor,
  Store,
  Search,
  Globe,
  Mail,
  Cloud,
  Film,
  Wallet,
  Code,
  Briefcase,
  BadgeCheck,
  ShoppingBag,
  Timer,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { money, dateLabel } from '../ui/shared'
import { locked } from '../progression'
import { Chip } from '../silicon/Silicon'
import {
  createSilicon,
  engineers,
  memoryOptions,
  nodes,
  profiles,
  rating,
  siliconAction,
  type Blueprint,
} from '../silicon'
import { Finish } from '../devices/Design'
import { kinds, lineFor, specs } from '../devices/load'
import Mark from '../brand/Mark'
import Plant from './Plant'
import { active, appKeys, programs, service, ventureLedger, type AppKey } from './platform'
import { adjustApp, expansion, gate, invest, startApp, audience } from '.'
import '../devices/devices.css'
import './factory.css'

type Props = {
  s: GameState
  m: Stats
  update: (fn: (draft: GameState) => string | void) => void
  close: () => void
  guide: (topic: string) => void
  go: (key: string, detail?: string) => void
  initial?: string
}
const count = (n: number) => n.toLocaleString('en-US')
const icon = {
  mobile: Smartphone,
  desktop: Monitor,
  store: Store,
  search: Search,
  browser: Globe,
  mail: Mail,
  drive: Cloud,
  streaming: Film,
  wallet: Wallet,
  dev: Code,
  suite: Briefcase,
}
const tabs = [
  ['assembly', 'Assembly', Works],
  ['gpu', 'GPU studio', Cpu],
  ['software', 'Software', Layers],
] as const

function Buy({
  pay,
  cost,
  s,
  reason,
  label,
}: {
  pay: () => void
  cost: number
  s: GameState
  reason?: string
  label: string
}) {
  const [pending, ask] = useState(false)
  const error = reason || (s.cash < cost ? 'Insufficient company cash.' : '')
  return (
    <>
      {error ? (
        <p className="dv-neg">{error}</p>
      ) : (
        pending && (
          <p className="dv-confirm">
            Pay ${count(cost)} now. {money(s.cash - cost)} remaining.
          </p>
        )
      )}
      <button
        className="dv-primary"
        disabled={!!error}
        onClick={() => {
          if (pending) pay()
          ask(!pending)
        }}
      >
        {pending ? 'Confirm' : label} · {money(cost)}
      </button>
      {pending && <button onClick={() => ask(false)}>Cancel</button>}
    </>
  )
}
function Assembly({ s, update, go }: Props) {
  const v = s.venture,
    lines = s.devices?.lines ?? [],
    orders = lines.filter((x) => x.order)
  return (
    <main className="dv-columns">
      <div className="dv-left">
        <div className="dv-scene">
          <div className="dv-badge">
            <span>Assembly floor</span>
            <strong>{orders.length} running</strong>
          </div>
          <Plant s={s} />
          <h2>{v?.assembly ? 'Precision works ' + v.assembly : 'Contract assembly'}</h2>
          <p>
            {orders.length
              ? orders.map((x) => x.name + ' · ' + dateLabel(x.order!.due)).join(' / ')
              : 'Design a device to start production. Existing models can order new batches.'}
          </p>
        </div>
        <div className="dv-block">
          <h3>
            <ShoppingBag size={18} />
            Product catalog
          </h3>
          <p>
            {lines.length} active lines · {count(lines.reduce((sum, l) => sum + l.sold, 0))} total units sold
          </p>
          {kinds.map((k) => {
            const line = lineFor(s, k)
            return (
              <button key={k} className="vf-line" onClick={() => go('devices', k)}>
                <span>{specs[k].label}</span>
                <strong>{line?.name ?? 'Design'}</strong>
                <ArrowRight size={15} />
              </button>
            )
          })}
        </div>
      </div>
      <div className="dv-controls">
        {v?.construction && (
          <div className="dv-block">
            <h3>
              <Timer size={18} />
              Opening {dateLabel(v.construction.due)}
            </h3>
            <p>
              Run the clock for {v.construction.due - s.day} more days to finish {v.construction.kind}.
            </p>
          </div>
        )}
        {(['assembly', 'retail'] as const).map((k) => {
          const { cost, days, level } = expansion(s, k)
          const wing = k === 'assembly'
          return (
            <div className="dv-block" key={k}>
              <div className="dv-row">
                <h3>
                  {wing ? <Works size={18} /> : <Store size={18} />}
                  {wing ? 'Assembly wings' : 'Retail stores'}
                </h3>
                <strong className="dv-pos">Tier {level} / 6</strong>
              </div>
              <div className="vf-tiers">
                {Array.from({ length: 6 }, (_, i) => (
                  <i key={i} className={i < level ? 'vf-lit' : ''} />
                ))}
              </div>
              <p>
                {wing
                  ? 'Each wing adds 20% of base output and cuts production costs by 3% on new orders.'
                  : 'Each group of stores attracts 8% more buyers across all device lines.'}
              </p>
              <div className="dv-row">
                <span>Current gain</span>
                <strong>
                  {wing
                    ? '+' + level * 20 + '% output · −' + level * 3 + '% costs'
                    : '+' + level * 8 + '% demand'}
                </strong>
              </div>
              {level < 6 && (
                <>
                  <p>
                    {days} days to build · adds {money(wing ? 185000 : 86000)} per month
                  </p>
                  {!v?.construction && (
                    <Buy
                      key={level}
                      s={s}
                      reason={gate(s)}
                      cost={cost}
                      label={wing ? 'Build wing' : 'Open stores'}
                      pay={() => update((d) => invest(d, k, cost))}
                    />
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </main>
  )
}
function GPU({ s, go, update }: Props) {
  const z = s.silicon ?? createSilicon()
  const [chip, set] = useState<Blueprint>(
    () =>
      z.project?.spec ?? {
        name: s.founder.name.slice(0, 16) + ' X' + (z.designs.length + 1),
        node: z.node,
        architecture: 0,
        cooling: 0,
        cores: 90,
        memory: memoryOptions(z.node)[1],
        mode: 1,
        color: s.brand?.primary ?? '#ff9156',
      },
  )
  const score = rating(chip)
  const list = (label: string, options: string[], value: number, change: (n: number) => void) => (
    <label>
      {label}
      <select value={value} onChange={(e) => change(+e.target.value)}>
        {options.map((name, i) => (
          <option key={name} value={i}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
  const blocked = locked(s, 'silicon')
  return (
    <main className="dv-columns">
      <div className="dv-left">
        <div className="dv-scene">
          <div className="dv-badge">
            <span>{nodes[chip.node].name}</span>
            <strong>{chip.memory / 1024} TB</strong>
          </div>
          <Chip spec={chip} />
          <h2>{chip.name || 'Custom GPU'}</h2>
          <div className="dv-row dv-live">
            <strong>{count(score.compute)} compute</strong>
            <strong>{score.power.toFixed(3)} MW</strong>
            <strong>{money(score.base)} base</strong>
          </div>
          <p>Per accelerator rack · {count(Math.round(score.compute / score.power))} compute per MW</p>
        </div>
        <div className="dv-block">
          <h3>Semiconductor floor</h3>
          <Plant s={s} wafer />
          <p>
            {z.fabs} fabs · {z.orders.length} orders · {z.designs.length} designs ·{' '}
            {count(z.designs.reduce((n, d) => n + d.stock, 0))} racks ready
          </p>
          <button onClick={() => go('silicon', 'foundry')}>
            Manufacture in Silicon <ArrowRight size={16} />
          </button>
          <p>
            Research chiplets, 3D stack and wafer scale with your Silicon team. Completed designs also unlock
            derivative processors in Devices.
          </p>
          <button onClick={() => go('silicon', 'team')}>Manage team and research</button>
        </div>
      </div>
      <div className="dv-controls">
        {z.project && (
          <div className="dv-block">
            <h3>
              <Timer size={18} />
              {z.project.spec?.name ?? 'Process research'}
            </h3>
            <p>
              Project active · {Math.ceil(z.project.left / z.team)} days left. Complete this project before
              funding another.
            </p>
            <div className="dv-gauge">
              <i style={{ width: 100 * (1 - z.project.left / z.project.total) + '%' }} />
            </div>
          </div>
        )}
        <div className="dv-block">
          <h3>
            <Cpu size={18} />
            Rack design
          </h3>
          <label>
            Model name
            <input maxLength={26} value={chip.name} onChange={(e) => set({ ...chip, name: e.target.value })} />
          </label>
          <div className="dv-custom">
            {list(
              'Process',
              nodes.slice(0, z.node + 1).map((n) => n.name),
              chip.node,
              (node) => set({ ...chip, node, memory: memoryOptions(node)[1] }),
            )}
            {list('Architecture', ['Vector', 'Matrix', 'Edge'], chip.architecture ?? 0, (architecture) =>
              set({ ...chip, architecture }),
            )}
            {list(
              'Memory',
              memoryOptions(chip.node).map((x) => x / 1024 + ' TB HBM'),
              memoryOptions(chip.node).indexOf(chip.memory),
              (i) => set({ ...chip, memory: memoryOptions(chip.node)[i] }),
            )}
            {list(
              'Clock',
              profiles.map((x) => x.label),
              chip.mode,
              (mode) => set({ ...chip, mode }),
            )}
            {list('Cooling', ['Air', 'Liquid', 'Immersion'], chip.cooling ?? 0, (cooling) =>
              set({ ...chip, cooling }),
            )}
            <label>
              Core density · {chip.cores}%
              <input
                type="range"
                min="50"
                max="100"
                value={chip.cores}
                onChange={(e) => set({ ...chip, cores: +e.target.value })}
              />
            </label>
          </div>
          <p>
            Matrix favors compute. Edge cuts energy use. Advanced cooling costs more and raises performance per
            watt.
          </p>
          <p>Signature finish</p>
          <Finish s={s} color={chip.color ?? '#ff9156'} pick={(color) => set({ ...chip, color })} />
          {z.team ? (
            <>
              <p>
                {Math.ceil(score.work / z.team)} design days · {money(score.fee)} development
              </p>
              {!z.project && (
                <Buy
                  key={JSON.stringify(chip)}
                  s={s}
                  cost={score.fee}
                  reason={blocked || (!chip.name.trim() ? 'Enter a model name.' : undefined)}
                  label="Fund design"
                  pay={() => update((d) => siliconAction(d, { type: 'design', spec: chip }))}
                />
              )}
            </>
          ) : (
            <>
              <p>Hire the chip architect to begin. Adds {money(engineers[0].salary)} per month.</p>
              <Buy
                s={s}
                reason={blocked}
                cost={engineers[0].fee}
                label="Hire architect"
                pay={() => update((d) => siliconAction(d, { type: 'hire' }))}
              />
            </>
          )}
        </div>
      </div>
    </main>
  )
}
function Offer({ s, m, k, update }: { s: GameState; m: Stats; k: AppKey; update: Props['update'] }) {
  const offer = programs[k],
    app = service(s, k)
  const [name, rename] = useState(app?.name ?? (s.founder.name.slice(0, 10) + ' ' + offer[0]).slice(0, 26))
  const [price, tag] = useState(app?.price ?? offer[4])
  const Icon = icon[k]
  const projected = audience(s, m, { key: k, name, price, due: s.day, users: 0, change: 0, paused: false })
  return (
    <div className="dv-block">
      <h3>
        <Icon size={19} />
        {offer[0]}
      </h3>
      <p>{offer[1]}</p>
      {app ? (
        <h2>{app.name}</h2>
      ) : (
        <label>
          Service name
          <input value={name} onChange={(e) => rename(e.target.value)} maxLength={26} />
        </label>
      )}
      {app && app.due > s.day ? (
        <>
          <p className="dv-pos">
            Launching {dateLabel(app.due)} · {app.due - s.day} days left
          </p>
          <div className="dv-gauge">
            <i style={{ width: 100 * (1 - (app.due - s.day) / offer[3]) + '%' }} />
          </div>
          <p>Run the clock to launch. Set price and manage availability after release.</p>
        </>
      ) : (
        <>
          {app && (
            <div className="dv-values">
              <div>
                <span>Accounts</span>
                <strong>{count(app.users)}</strong>
              </div>
              <div>
                <span>Daily change</span>
                <strong>{count(app.change)}</strong>
              </div>
              <div>
                <span>MRR</span>
                <strong>{money(app.paused ? 0 : app.users * app.price)}</strong>
              </div>
            </div>
          )}
          <label>
            Subscription · ${price} per month
            <input type="range" min="1" max={offer[4] * 3} value={price} onChange={(e) => tag(+e.target.value)} />
          </label>
          <div className="dv-row">
            <span>Market rate</span>
            <strong>${offer[4]} / mo</strong>
          </div>
          <div className="dv-row">
            <span>Potential subscribers</span>
            <strong>{count(projected)}</strong>
          </div>
          <p>
            At this reach you need {count(Math.ceil(offer[6] * projected))} t/s. Audience grows with uptime, brand
            reputation and the live model.
          </p>
          <p>
            Monthly cost · {money(offer[2] * 0.012)} plus $
            {(offer[4] * (k === 'streaming' ? 0.53 : 0.24)).toFixed(2)} per subscriber.
          </p>
          {app ? (
            <>
              {price > app.price && (
                <p className="dv-neg">
                  Raising prices immediately loses {count(Math.ceil(app.users * (1 - app.price / price)))}{' '}
                  accounts.
                </p>
              )}
              <button
                className="dv-primary"
                disabled={price === app.price}
                onClick={() => update((d) => adjustApp(d, k, price, app.paused))}
              >
                Apply price
              </button>
              <button onClick={() => update((d) => adjustApp(d, k, app.price, !app.paused))}>
                {app.paused ? 'Resume' : 'Pause'} service
              </button>
              <p>Pausing stops billing, costs and inference. Accounts decline 18% each day while paused.</p>
            </>
          ) : (
            <>
              <p>Development takes {offer[3]} days. Service starts automatically.</p>
              <Buy
                s={s}
                key={name + ':' + price}
                reason={gate(s, k) || (!name.trim() ? 'Name your service.' : undefined)}
                cost={offer[2]}
                label="Start development"
                pay={() => update((d) => startApp(d, k, name, price))}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
function Software({ s, m, update }: Props) {
  const [k, pick] = useState<AppKey>('mobile')
  const books = ventureLedger(s)
  return (
    <main className="dv-columns">
      <div className="dv-left">
        <div className="dv-scene">
          <div className="dv-badge">
            <span>Software</span>
            <strong>{appKeys.filter((k) => active(s, k)).length} live</strong>
          </div>
          <div className="vf-apps">
            {appKeys.map((key) => {
              const Icon = icon[key],
                a = service(s, key)
              return (
                <button key={key} aria-pressed={key === k} onClick={() => pick(key)}>
                  <Icon size={19} />
                  {programs[key][0]}
                  {a && (
                    <i>{active(s, key) ? <BadgeCheck size={14} /> : a.paused ? 'Off' : <Timer size={14} />}</i>
                  )}
                </button>
              )
            })}
          </div>
          <div className="dv-values">
            <div>
              <span>MRR</span>
              <strong>{money(books.income)}</strong>
            </div>
            <div>
              <span>All factory costs / mo</span>
              <strong>{money(books.expenses)}</strong>
            </div>
            <div>
              <span>App load</span>
              <strong>{count(books.load)} t/s</strong>
            </div>
          </div>
        </div>
      </div>
      <div key={k} className="dv-controls">
        <Offer s={s} m={m} k={k} update={update} />
      </div>
    </main>
  )
}
export default function Factory(props: Props) {
  const { s, initial, close, go, guide } = props
  const [tab, pick] = useState(initial ?? 'assembly')
  return (
    <section className="dv vf" aria-label="Factory">
      <header><Previous/>
        <Mark s={s} size={27} />
        <h1>Factory</h1>
        <span>{s.founder.name}</span>
        <strong>{money(s.cash)}</strong>
        <button onClick={() => go('devices')}>Devices</button>
        <button aria-label="Factory guide" onClick={() => guide(tab==='software'?'61':tab==='gpu'?'60':'59')}>
          <HelpCircle size={18} />
        </button>
        <button aria-label="Close factory" onClick={close}>
          <X size={18} />
        </button>
      </header>
      <nav>
        {tabs.map(([k, title, Icon]) => (
          <button key={k} aria-pressed={tab === k} onClick={() => pick(k)}>
            <Icon size={16} />
            {title}
          </button>
        ))}
      </nav>
      <div key={tab} className="dv-scroll">
        {tab === 'software' ? (
          <Software {...props} />
        ) : tab === 'gpu' ? (
          <GPU {...props} />
        ) : (
          <Assembly {...props} />
        )}
      </div>
    </section>
  )
}
