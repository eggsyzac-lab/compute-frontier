import { useId, useState } from 'react'
import { Boxes, Check, Cpu, Factory, FlaskConical, Handshake, LockKeyhole, Timer, Users } from 'lucide-react'
import type { GameState } from '../sim/types'
import { money } from '../ui/shared'
import {
  bid,
  createSilicon,
  engineers,
  fabDays,
  fabOverhead,
  foundries,
  maxBatch,
  memoryOptions,
  nodes,
  orderQuote,
  profiles,
  rating,
  siliconAction,
  siliconEffects,
  type Blueprint,
  type SiliconState,
} from './index'
import './silicon.css'

type Props = { s: GameState; update: (action: (draft: GameState) => string | void) => void; initial?: string }
type Order = Parameters<typeof siliconAction>[1]
const tabs = [
  ['team', 'Lab', FlaskConical],
  ['design', 'Design', Cpu],
  ['foundry', 'Foundry', Factory],
  ['sales', 'Sales', Handshake],
] as const
type Tab = (typeof tabs)[number][0]
type Panel = { s: GameState; z: SiliconState; act: (order: Order) => void; go: (tab: Tab) => void }
const count = (n: number) => n.toLocaleString('en-US')
const days = (n: number) => (n === 1 ? '1 day' : count(n) + ' days')

function Progress({
  label,
  left,
  total,
  speed = 1,
}: {
  label: string
  left: number
  total: number
  speed?: number
}) {
  return (
    <div className="si-progress">
      <div className="si-line">
        <b>{label}</b>
        <span>
          <Timer />
          {days(Math.ceil(left / Math.max(1, speed)))}
        </span>
      </div>
      <progress max={total} value={total - left} />
      <small>Run the game clock to advance.</small>
    </div>
  )
}
function Project({ z }: { z: SiliconState }) {
  const p = z.project
  return (
    p && (
      <Progress
        label={p.spec?.name ?? nodes[z.node + 1].name + ' research'}
        left={p.left}
        total={p.total}
        speed={z.team}
      />
    )
  )
}

function Lab({ s, z, act, go }: Panel) {
  const person = engineers[z.team],
    next = nodes[z.node + 1]
  return (
    <>
      <section>
        <h3>
          <Users /> Engineering <em>{z.team} / 3</em>
        </h3>
        {engineers.slice(0, z.team).map((person) => (
          <div className="si-line" key={person.name}>
            <div>
              <b>{person.name}</b>
              <small>{person.title}</small>
            </div>
            <span>{money(person.salary)}/mo</span>
          </div>
        ))}
        {person && (
          <div className="si-inset">
            <b>
              {person.name} · {person.title}
            </b>
            <p>
              {person.perk} {money(person.salary)}/mo.
            </p>
            <button
              className="si-primary"
              disabled={s.cash < person.fee}
              onClick={() => act({ type: 'hire' })}
            >
              Hire {person.name.split(' ')[0]} · {money(person.fee)}
            </button>
          </div>
        )}
        {z.team > 0 && (
          <>
            <button className="si-next" onClick={() => go('design')}>
              Design an accelerator
            </button>
            <p>
              Lab speed {z.team}× · {money(siliconEffects(s).expenses)}/mo including fab overhead
            </p>
            <button
              className="si-secondary"
              disabled={!!z.project && z.team === 1}
              onClick={() => act({ type: 'release' })}
            >
              Release {engineers[z.team - 1].name}
            </button>
          </>
        )}
        {!z.team && (
          <p>
            Hire an architect to name a chip, then order complete racks for your data centers or sell to
            rivals.
          </p>
        )}
      </section>
      <section>
        <h3>
          <FlaskConical /> Architecture research
        </h3>
        <ol className="si-road">
          {nodes.map((n, i) => (
            <li className={i <= z.node ? 'si-done' : ''} key={n.name}>
              {i <= z.node ? <Check /> : <LockKeyhole />}
              <b>{n.name}</b>
              <small>{count(n.peak)} compute per rack</small>
            </li>
          ))}
        </ol>
        {z.project ? (
          <Project z={z} />
        ) : next ? (
          <>
            <div className="si-line">
              <b>{next.name}</b>
              <span>{days(Math.ceil(next.work / Math.max(1, z.team)))}</span>
            </div>
            <p>
              Unlock up to {count(memoryOptions(z.node + 1)[2])} GB and save 8% of base cost on earlier
              designs.{z.node === 1 ? ' Also unlocks your own fab.' : ''}
            </p>
            <button
              className="si-primary"
              disabled={z.team <= z.node || s.cash < next.cost}
              onClick={() => act({ type: 'research' })}
            >
              Research · {money(next.cost)}
            </button>
            {z.team <= z.node && (
              <small>
                Requires {z.node + 1} engineer{z.node ? 's' : ''}.
              </small>
            )}
          </>
        ) : (
          <p>
            All four architectures unlocked. Design a 14,500 compute rack with a wafer-scale chip on Boost.
          </p>
        )}
        {z.designs.length > 0 && (
          <button className="si-next" onClick={() => go('foundry')}>
            Manufacture a design
          </button>
        )}
      </section>
    </>
  )
}

// The die preview tracks the selected core density, memory stacks and power profile.
function Chip({ spec }: { spec: Blueprint }) {
  const id = 'si' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const color = ['#5ff1c3', '#67d6ff', '#ffbd76'][spec.mode]
  const columns = 4 + spec.node,
    rows = 2 + Math.round((spec.cores - 50) / 12.5)
  const hbm = 2 + Math.log2(spec.memory / memoryOptions(spec.node)[0])
  const ref = (suffix: string) => 'url(#' + id + suffix + ')'
  return (
    <svg
      className="si-chip"
      viewBox="0 0 320 164"
      role="img"
      aria-label={nodes[spec.node].name + ' accelerator preview'}
    >
      <defs>
        <linearGradient id={id + 'rim'} x2="1" y2="1">
          <stop stopColor="#e3edf9" />
          <stop offset=".47" stopColor="#637b9f" />
          <stop offset=".62" stopColor="#334765" />
          <stop offset="1" stopColor="#c7dbe5" />
        </linearGradient>
        <linearGradient id={id + 'core'} x2=".6" y2="1">
          <stop stopColor={color} />
          <stop offset=".57" stopColor={color} stopOpacity=".48" />
          <stop offset="1" stopColor="#18324c" />
        </linearGradient>
        <pattern width="9" height="9" patternUnits="userSpaceOnUse" id={id + 'bars'}>
          <rect width="5" height="5" fill="#ecc181" rx="1" />
        </pattern>
      </defs>
      {[-1, 1].map((dir) => (
        <g
          key={dir}
          transform={'translate(160,0) scale(' + dir + ',1)'}
          stroke={color}
          strokeOpacity=".35"
          fill="none"
        >
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={'M90 ' + (44 + i * 12) + 'h' + (32 - i * 2) + 'l19 ' + (i * 5 - 15) + 'h26'} />
          ))}
        </g>
      ))}
      <g transform="translate(49 16) skewX(-6)">
        <rect x="9" y="16" width="218" height="128" rx="9" fill="#020718" />
        <rect x="9" y="9" width="218" height="128" rx="9" fill="#134461" stroke="#427693" />
        <rect x="9" y="2" width="218" height="128" rx="9" fill="#205059" stroke={color} />
        <rect x="15" y="7" width="206" height="118" rx="8" fill={ref('bars')} />
        <rect x="30" y="11" width="176" height="110" rx="6" fill={ref('rim')} />
        <rect x="35" y="16" width="166" height="100" rx="4" fill="#0d182d" />
        {Array.from({ length: hbm }, (_, i) =>
          [42, 173].map((x) => (
            <rect
              key={x + '-' + i}
              x={x}
              y={22 + (i * 89) / hbm}
              width="20"
              height={89 / hbm - 3}
              fill="#2d4569"
              stroke="#93afdb"
            />
          )),
        )}
        {Array.from({ length: rows * columns }, (_, i) => (
          <rect
            key={i}
            x={68 + ((i % columns) * 101) / columns}
            y={22 + (Math.floor(i / columns) * 89) / rows}
            width={101 / columns - 2}
            height={89 / rows - 3}
            fill={ref('core')}
            stroke={color}
            strokeWidth=".65"
          />
        ))}
        <rect x="66" y="49" width="104" height="31" rx="3" fill="#091329" stroke={color} />
        <text
          x="118"
          y="69"
          textAnchor="middle"
          fontFamily="Space, sans-serif"
          fontWeight="700"
          fontSize="12"
          fill="#f6f9ff"
        >
          {Array.from(spec.name || 'Prototype')
            .slice(0, 12)
            .join('')}
        </text>
      </g>
    </svg>
  )
}

function Design({ s, z, act, go }: Panel) {
  const [draft, set] = useState<Blueprint>(
    () =>
      z.project?.spec ?? {
        name: 'Nova ' + (z.designs.length + 1),
        node: z.node,
        cores: 100,
        memory: memoryOptions(z.node)[1],
        mode: 1,
      },
  )
  const result = rating(draft),
    opts = memoryOptions(draft.node)
  const edit = (v: Partial<Blueprint>) => set({ ...draft, ...v })
  const duplicate = z.designs.some((d) => d.name.toLowerCase() === draft.name.trim().toLowerCase())
  return (
    <>
      <section>
        <h3>
          <Cpu />
          {nodes[draft.node].name}
          <em>Per rack</em>
        </h3>
        <Chip spec={draft} />
        <div className="si-values">
          <div>
            <small>Compute</small>
            <b>{count(result.compute)}</b>
          </div>
          <div>
            <small>GB VRAM</small>
            <b>{count(result.memory)}</b>
          </div>
          <div>
            <small>MW</small>
            <b>{result.power}</b>
          </div>
        </div>
        <small>
          Manufacture from {money(orderQuote(z, draft, z.fabs ? 2 : 0, 1).unit)} per rack. Production is
          billed separately.
        </small>
        {z.designs.length > 0 && (
          <button className="si-next" onClick={() => go('foundry')}>
            Open foundry · {z.designs.length} design{z.designs.length === 1 ? '' : 's'}
          </button>
        )}
      </section>
      <section>
        {z.project ? (
          <Project z={z} />
        ) : !z.team ? (
          <button className="si-next" onClick={() => go('team')}>
            Hire a chip architect first
          </button>
        ) : null}
        <label>
          Accelerator name
          <input
            value={draft.name}
            maxLength={26}
            placeholder="Name your chip"
            onChange={(e) => edit({ name: e.target.value })}
          />
        </label>
        {duplicate && <small>This design name is taken.</small>}
        <label>
          Architecture
          <select
            value={draft.node}
            onChange={(e) => {
              const node = +e.target.value
              edit({ node, memory: memoryOptions(node)[1] })
            }}
          >
            {nodes.map((n, i) => (
              <option value={i} key={n.name} disabled={i > z.node}>
                {n.name}
                {i > z.node ? ' · Research in Lab' : ''}
              </option>
            ))}
          </select>
        </label>
        <label>
          Active cores · {draft.cores}%
          <input
            type="range"
            min="50"
            max="100"
            step="5"
            value={draft.cores}
            onChange={(e) => edit({ cores: +e.target.value })}
          />
        </label>
        <div className="si-pick" aria-label="Memory per rack">
          {opts.map((gb) => (
            <button key={gb} aria-pressed={draft.memory === gb} onClick={() => edit({ memory: gb })}>
              {count(gb)} GB
            </button>
          ))}
        </div>
        <div className="si-pick" aria-label="Power target">
          {profiles.map((p, i) => (
            <button key={p.label} aria-pressed={draft.mode === i} onClick={() => edit({ mode: i })}>
              {p.label}
            </button>
          ))}
        </div>
        {!z.project && (
          <button
            className="si-primary"
            disabled={!z.team || !draft.name.trim() || duplicate || s.cash < result.fee}
            onClick={() => act({ type: 'design', spec: draft })}
          >
            Design · {money(result.fee)} · {days(Math.ceil(result.work / Math.max(1, z.team)))}
          </button>
        )}
      </section>
    </>
  )
}

function Stock({ z, selected, onPick }: { z: SiliconState; selected: number; onPick: (id: number) => void }) {
  const c = z.designs[selected]
  return (
    <>
      <label>
        Design
        <select value={selected} onChange={(e) => onPick(+e.target.value)}>
          {z.designs.map((d, i) => (
            <option value={i} key={i}>
              {d.name} · {count(d.stock)} ready
            </option>
          ))}
        </select>
      </label>
      <div className="si-values">
        <div>
          <small>In stock</small>
          <b>{count(c.stock)}</b>
        </div>
        <div>
          <small>Used</small>
          <b>{count(c.made - c.stock - c.sold)}</b>
        </div>
        <div>
          <small>Sold</small>
          <b>{count(c.sold)}</b>
        </div>
      </div>
    </>
  )
}

function Quantity({ n, set, max }: { n: number; set: (n: number) => void; max: number }) {
  return (
    <div className="si-qty">
      <input
        aria-label="Number of racks"
        type="number"
        inputMode="numeric"
        min={1}
        max={max}
        value={n || ''}
        placeholder="Racks"
        onChange={(e) => set(Math.max(0, Math.min(max, Math.floor(Number(e.target.value)))))}
      />
      {Array.from(new Set([1, 10, 100, max]))
        .filter((v) => v > 0 && v <= max)
        .map((v) => (
          <button key={v} onClick={() => set(v)}>
            {v === max ? 'Max' : v}
          </button>
        ))}
    </div>
  )
}
function Foundry({ s, z, act, go }: Panel) {
  const [line, choose] = useState(z.fabs ? 2 : (z.partners[0] ?? 0))
  const [design, pick] = useState(Math.max(0, z.designs.length - 1))
  const [n, set] = useState(1)
  const c = z.designs[design],
    own = line === 2,
    f = foundries[line]
  const open = own ? !!z.fabs : z.partners.includes(line)
  const quote = c && orderQuote(z, c, line, n)
  const best =
    c &&
    s.rivals
      .map((buyer, i) => ({ buyer: buyer.name, ...bid(s, c, i) }))
      .filter((q) => q.remaining > 0)
      .sort((a, b) => b.unit - a.unit)[0]
  const pending = z.orders.find((o) => o.line === line)
  const max = quote ? Math.max(0, Math.min(maxBatch, Math.floor(s.cash / quote.unit))) : 0
  return (
    <>
      <section>
        <h3>
          <Factory /> Production lines
        </h3>
        {foundries.map((lineSpec, i) => {
          const order = z.orders.find((o) => o.line === i)
          return (
            <button
              key={lineSpec.name}
              className="si-option"
              aria-pressed={line === i}
              onClick={() => choose(i)}
            >
              <div>
                <b>{lineSpec.name}</b>
                <small>
                  {count(lineSpec.speed * (i === 2 ? Math.max(1, z.fabs) : 1))} racks/day · {lineSpec.days}d
                  setup
                </small>
              </div>
              <span>
                {order
                  ? days(order.left)
                  : i === 2 && z.fabs
                    ? z.fabs + ' online'
                    : i === 2 && z.building
                      ? 'Building'
                      : z.partners.includes(i)
                        ? 'Ready'
                        : money(lineSpec.fee)}
              </span>
            </button>
          )
        })}
        <p>
          {own
            ? 'Own the process. Save 42% per rack with ' + money(fabOverhead) + '/mo overhead per fab.'
            : line === 1
              ? 'Pay 19% extra per rack for priority service.'
              : 'Standard batch pricing with slower delivery.'}{' '}
          {own ? '' : 'One-time contract fee.'}
        </p>
        {own && z.building > 0 ? (
          <Progress label="New fab" total={fabDays} left={z.building} />
        ) : (
          (!open || own) && (
            <button
              className="si-next"
              disabled={s.cash < f.fee || (own && (z.node < 2 || z.fabs >= 1000))}
              onClick={() => act({ type: 'partner', line })}
            >
              {own && z.node < 2
                ? 'Research 3D stack first'
                : (own ? 'Build fab · ' + days(fabDays) : 'Sign agreement') + ' · ' + money(f.fee)}
            </button>
          )
        )}
      </section>
      <section>
        <h3>
          <Boxes /> {f.name}
        </h3>
        {pending && (
          <Progress
            label={count(pending.count) + ' × ' + z.designs[pending.design].name}
            left={pending.left}
            total={pending.total}
          />
        )}
        {!c ? (
          <>
            <Project z={z} />
            <p>Finish an accelerator design before placing an order.</p>
            <button className="si-next" onClick={() => go('design')}>
              Open design lab
            </button>
          </>
        ) : (
          <>
            <Stock z={z} selected={design} onPick={pick} />
            <small>
              {count(rating(c).compute)} compute · {money(quote.unit)}/rack
            </small>
            {open && !pending ? (
              <>
                <Quantity n={n} set={set} max={max} />
                <button
                  className="si-primary"
                  disabled={!n || n > max}
                  onClick={() => act({ type: 'order', count: n, design, line })}
                >
                  Order {count(n)} · {money(quote.price)} · {days(quote.days)}
                </button>
                {!max && <small>More cash needed for one rack.</small>}
              </>
            ) : !open ? (
              <p>Open this production line to place an order.</p>
            ) : null}
            {best && (
              <p>
                {best.buyer} currently offers {money(best.unit)} each for up to {count(best.remaining)} racks.
                Bids change weekly.
              </p>
            )}
            <small>Deploy racks in Data centers or sell them in Sales.</small>
            {!!c.stock && (
              <button className="si-next" onClick={() => go('sales')}>
                See rival bids
              </button>
            )}
          </>
        )}
      </section>
    </>
  )
}
function Sales({ s, z, act, go }: Panel) {
  const [design, pick] = useState(() => {
    const stocked = z.designs.findIndex((c) => c.stock > 0)
    return stocked >= 0 ? stocked : z.designs.length - 1
  })
  const [who, choose] = useState(0)
  const [n, set] = useState(1)
  const c = z.designs[design]
  const offer = c && s.rivals.length ? bid(s, c, who) : null
  if (!c || !offer)
    return (
      <section>
        <h3>
          <Handshake /> Rival bids
        </h3>
        <p>
          Make racks first, then compare offers from other labs. Sell for cash or deploy your stock in a data
          center.
        </p>
        <button className="si-next" onClick={() => go('foundry')}>
          Open foundry
        </button>
      </section>
    )
  const max = Math.min(offer.remaining, c.stock)
  return (
    <>
      <section>
        <h3>
          <Handshake /> Rival bids <em>Refresh in {days(7 - ((s.day - 1) % 7))}</em>
        </h3>
        {s.rivals.map((r, i) => {
          const q = bid(s, c, i)
          return (
            <button
              className="si-option"
              key={r.name}
              aria-pressed={who === i}
              onClick={() => {
                choose(i)
                set(1)
              }}
            >
              <div>
                <b>{r.name}</b>
                <small>Buys up to {count(q.remaining)} racks</small>
              </div>
              <span>{money(q.unit)} each</span>
            </button>
          )
        })}
      </section>
      <section>
        <h3>
          <Boxes /> Sell to {s.rivals[who].name}
        </h3>
        <Stock
          z={z}
          selected={design}
          onPick={(id) => {
            pick(id)
            set(1)
          }}
        />
        {max > 0 ? (
          <>
            <Quantity n={n} set={set} max={max} />
            {offer.elo > 0 && (
              <p>Shipping accelerators boosts this rival by {offer.elo} Arena Elo once this week.</p>
            )}
            <button
              className="si-primary"
              disabled={!n || n > max}
              onClick={() => act({ type: 'sale', design, rival: who, count: n })}
            >
              Sell {count(n)} · {money(n * offer.unit)}
            </button>
          </>
        ) : !c.stock ? (
          <button className="si-next" onClick={() => go('foundry')}>
            Manufacture more racks
          </button>
        ) : (
          <p>This buyer filled its weekly quota.</p>
        )}
        <small>Lifetime chip sales · {money(z.receipts)}</small>
      </section>
    </>
  )
}

export default function Silicon({ s, update, initial }: Props) {
  const z = s.silicon ?? createSilicon()
  const [tab, go] = useState<Tab>(tabs.find((t) => t[0] === initial)?.[0] ?? (z.team ? 'design' : 'team'))
  const Page = { team: Lab, design: Design, foundry: Foundry, sales: Sales }[tab]
  return (
    <div className="si-panel">
      <nav>
        {tabs.map(([key, label, Icon]) => (
          <button key={key} onClick={() => go(key)} aria-pressed={tab === key}>
            <Icon />
            {label}
          </button>
        ))}
      </nav>
      <div key={tab} className="si-body">
        <Page s={s} z={z} act={(a) => update((d) => siliconAction(d, a))} go={go} />
      </div>
    </div>
  )
}
