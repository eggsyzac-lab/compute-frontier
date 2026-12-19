import { useRef, useState, type ReactNode } from 'react'
import {
  BookOpen,
  Check,
  ChevronRight,
  Globe2,
  ImageUp,
  Layers,
  LineChart,
  MessageCircle,
  Palette,
  Pencil,
  RefreshCcw,
  Shapes,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { money } from '../ui/shared'
import { planPrices } from '../sim/metrics'
import { Seal, contrast } from './Mark'
import { IdentityProof, Storefront } from './Proof'
import {
  applyBrand,
  designError,
  desks,
  draftFor,
  forecast,
  limits,
  options,
  quoteBrand,
  tiers,
  type Draft,
} from './index'
import { importLogo } from './image'
import './studio.css'

type Props = {
  s: GameState
  m: Stats
  update: (fn: (draft: GameState) => string | void) => void
  close: () => void
  guide: (topic: string) => void
  go: (key: string, detail?: string) => void
  initial?: string
}
const tabs = [
  ['identity', 'Identity', Pencil],
  ['logo', 'Logo', Shapes],
  ['style', 'Style', Palette],
  ['teams', 'Divisions', UsersRound],
  ['merch', 'Merch', Layers],
  ['web', 'Website', Globe2],
  ['plans', 'Plans', ShieldCheck],
  ['chat', 'Assistant', MessageCircle],
  ['stats', 'Traffic', LineChart],
] as const
type Page = (typeof tabs)[number][0]
const palettes = [
  ['Tide', '#7ff2cb', '#112f3b', '#ffad63'],
  ['Carbon', '#c9d9e3', '#101625', '#6374ff'],
  ['Orchid', '#d4abfd', '#301b40', '#e9f66b'],
  ['Pulse', '#f44d26', '#171b24', '#ffc751'],
  ['Marine', '#1f64df', '#edf4fa', '#ff925f'],
  ['Grove', '#cddd6d', '#153931', '#edb685'],
]
const groupCount = (v: number) => v.toLocaleString('en-US')
const count = (v: number) => v.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const title = (a: string) => a.slice(0, 1).toUpperCase() + a.slice(1)
function Field({
  label,
  value,
  onChange,
  max,
  hint,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  max: number
  hint?: string
}) {
  const props = {
    value,
    maxLength: max,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value.replace(/[\u0000-\u001f\u007f]/g, ' ')),
    'aria-label': label,
  }
  return (
    <label className="br-field">
      <span>
        {label}
        <small>
          {value.length}/{max}
        </small>
      </span>
      {max > 54 ? <textarea {...props} rows={max > 110 ? 3 : 2} /> : <input {...props} />}
      {hint && <small>{hint}</small>}
    </label>
  )
}
function Pick<T extends string>({
  items,
  value,
  select,
  label,
}: {
  items: readonly T[]
  value: T
  select: (v: T) => void
  label: string
}) {
  return (
    <div className="br-field">
      <span>{label}</span>
      <div role="group" aria-label={label} className="br-pick">
        {items.map((item) => (
          <button key={item} aria-pressed={value === item} onClick={() => select(item)}>
            {item}
          </button>
        ))}
      </div>
    </div>
  )
}
function Traffic({ s }: { s: GameState }) {
  const b = s.brand
  const days = b?.history ?? []
  const high = Math.max(...days.map((row) => row.visits), 1)
  const latest = days.at(-1)
  return (
    <div className="br-traffic">
      <small>Published site · Last {days.length || 14} days</small>
      <h3>{groupCount(b?.visitors ?? 0)} lifetime visits</h3>
      <div className="br-graph" aria-label="Website visits by day">
        {days.length ? (
          days.map((row) => (
            <i
              title={'Day ' + row.day + ' · ' + groupCount(row.visits) + ' visits'}
              key={row.day}
              style={{ height: Math.max(2, (row.visits / high) * 100) + '%' }}
            />
          ))
        ) : (
          <p>Publish the site, close Studio and resume the clock to see traffic.</p>
        )}
      </div>
      <div className="br-labels">
        <span>Lifetime signups</span>
        <b>{groupCount(b?.subscribers ?? 0)}</b>
      </div>
      <div className="br-labels">
        <span>Recognition</span>
        <b>{b?.recognition ?? 100}%</b>
      </div>
      {latest && (
        <div className="br-labels">
          <span>Day {latest.day}</span>
          <b>
            {count(latest.visits)} visits · {count(latest.joins)} {latest.focus} joins
          </b>
        </div>
      )}
    </div>
  )
}

export default function Studio({ s, m, close, guide, update, initial }: Props) {
  const [d, change] = useState(() => draftFor(s))
  const [tab, page] = useState<Page>(() => tabs.find((t) => t[0] === initial)?.[0] ?? 'identity')
  const [review, confirm] = useState<'apply' | 'leave' | null>(null)
  const [alert, report] = useState('')
  const [busy, working] = useState(false)
  const [preview, restart] = useState(0)
  const upload = useRef<HTMLInputElement>(null)
  const q = quoteBrand(s, d)
  const published = draftFor(s)
  const dirty = JSON.stringify(d) !== JSON.stringify(published) || !s.brand
  const changeMade = JSON.stringify(d) !== JSON.stringify(published)
  const error = !d.name.trim() ? 'Enter a company name.' : designError(d)
  const aim = forecast(s, m, d, q.recognition)
  const rates = planPrices(s)
  const site = ['web', 'chat', 'plans'].includes(tab)
  function set(next: Partial<Draft>) {
    change((prev) => ({ ...prev, ...next }))
    report('')
  }
  function field(k: keyof typeof limits | 'name', label: string, hint?: string) {
    return (
      <Field
        label={label}
        max={k === 'name' ? 32 : limits[k]}
        value={d[k]}
        hint={hint}
        onChange={(v) => set({ [k]: k === 'symbol' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : v })}
      />
    )
  }
  function select(k: keyof typeof options, label: string) {
    return <Pick label={label} items={options[k]} value={d[k]} select={(v) => set({ [k]: v })} />
  }
  function save() {
    const names = (a: string[]) => a.map((v) => v.trim())
    const clean = { ...d, name: d.name.trim(), plans: names(d.plans), departments: names(d.departments) }
    // The game validates against its latest snapshot, including available cash.
    let error: string | void = undefined
    update((draft) => {
      error = applyBrand(draft, clean, q.cost)
      return error
    })
    confirm(null)
    if (error !== undefined) return report(error)
    change(clean)
    report('Brand saved')
  }
  let controls: ReactNode
  if (tab === 'identity')
    controls = (
      <>
        {field('name', 'Company name')}
        {field('symbol', 'Ticker symbol', 'Used on signs and your in-game web address.')}
        {field('slogan', 'Slogan')}
        <button className="br-next" onClick={() => page('logo')}>
          Choose a logo <ChevronRight size={16} />
        </button>
        <p>First visual design is free. Renaming a company with customers carries a relaunch fee.</p>
      </>
    )
  else if (tab === 'logo')
    controls = (
      <>
        <div className="br-marks">
          {options.mark.map((mark) => (
            <button key={mark} aria-pressed={!d.logo && d.mark === mark} onClick={() => set({ mark, logo: '' })}>
              <Seal d={{ ...d, mark, logo: '' }} size={34} />
              {mark}
            </button>
          ))}
        </div>
        <input
          type="file"
          hidden
          ref={upload}
          accept="image/png,image/jpeg,image/webp"
          aria-label="Logo file"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            working(true)
            try {
              const logo = await importLogo(f)
              set({ logo })
              report('Logo ready for review')
            } catch (e) {
              report(e instanceof Error ? e.message : 'Image could not be read')
            } finally {
              working(false)
            }
          }}
        />
        <button className="br-next" disabled={busy} onClick={() => upload.current?.click()}>
          <ImageUp size={18} />
          {busy ? 'Preparing…' : 'Import from gallery'}
        </button>
        {d.logo && (
          <button className="br-next" onClick={() => set({ logo: '' })}>
            Remove imported logo
          </button>
        )}
        <p>
          PNG, JPEG or WebP up to 6 MB. A small 64 × 64 copy stays in this save and its backups. Only use images you
          have permission to share.
        </p>
      </>
    )
  else if (tab === 'style')
    controls = (
      <>
        <div className="br-palettes">
          {palettes.map(([name, primary, secondary, accent]) => (
            <button
              key={name}
              onClick={() => set({ primary, secondary, accent })}
              aria-pressed={d.primary === primary && d.secondary === secondary && d.accent === accent}
            >
              <span>
                {[primary, secondary, accent].map((color) => (
                  <i key={color} style={{ background: color }} />
                ))}
              </span>
              {name}
            </button>
          ))}
        </div>
        {(['primary', 'secondary', 'accent'] as const).map((k) => (
          <label key={k} className="br-color">
            <input
              type="color"
              value={d[k]}
              aria-label={title(k) + ' color'}
              onChange={(e) => set({ [k]: e.target.value })}
            />
            <span>{title(k)}</span>
            <b>{d[k].toUpperCase()}</b>
          </label>
        ))}
        {contrast(d.primary, d.secondary) < 3 && (
          <p>These colors are close. We use a contrasting ink for small text.</p>
        )}
        {select('font', 'Typeface')}
      </>
    )
  else if (tab === 'teams')
    controls = (
      <>
        <p>Give each division a unique name for the company directory.</p>
        {desks.map((key, i) => (
          <Field
            key={key}
            label={key}
            value={d.departments[i]}
            max={22}
            onChange={(v) => set({ departments: d.departments.map((t, j) => (i === j ? v : t)) })}
          />
        ))}
        <button className="br-next" onClick={() => set({ departments: [...desks] })}>
          Use original names
        </button>
      </>
    )
  else if (tab === 'merch')
    controls = (
      <>
        {select('uniform', 'Staff uniform')}
        {select('packaging', 'Retail packaging')}
        <p>Your emblem and colors are printed on both. Open Style to compare palettes.</p>
        <button className="br-next" onClick={() => page('style')}>
          Edit colors
          <ChevronRight size={18} />
        </button>
      </>
    )
  else if (tab === 'web')
    controls = (
      <>
        <button className="br-next br-switch" aria-pressed={d.online} onClick={() => set({ online: !d.online })}>
          <Globe2 size={17} />
          {d.online ? 'Site online' : 'Site offline'}
          <i />
        </button>
        <p>Publishes to simulated visitors after you apply your changes. All activity stays in this game.</p>
        {select('layout', 'Page layout')}
        {field('headline', 'Headline')}
        {field('pitch', 'Description')}
        {select('journey', 'Main button opens')}
        {field('button', 'Button text')}
        <button className="br-next" onClick={() => page('plans')}>
          Configure subscriptions <ChevronRight size={16} />
        </button>
      </>
    )
  else if (tab === 'chat')
    controls = (
      <>
        {field('assistant', 'Assistant name')}
        {field('greeting', 'Welcome message')}
        {select('voice', 'Personality')}
        {select('theme', 'Appearance')}
        {select('format', 'Chat layout')}
        <p>
          Test offline with your public model or latest trained model. Test messages clear when you leave this
          preview.
        </p>
      </>
    )
  else if (tab === 'plans')
    controls = (
      <>
        {select('focus', 'Featured plan')}
        {tiers.map((t, i) => (
          <Field
            key={t}
            label={
              title(t) + ' · ' + (!s.tiers[t] ? 'Closed' : t === 'free' ? 'Ad supported' : '$' + rates[t] + '/mo')
            }
            max={16}
            value={d.plans[i]}
            onChange={(v) => set({ plans: d.plans.map((p, j) => (j === i ? v : p)) })}
          />
        ))}
        <p>
          Plan names are for your storefront. Set prices when launching a model. Open or close subscriptions in
          Finance.
        </p>
      </>
    )
  else
    controls = (
      <>
        <h3>Today’s estimate</h3>
        <div className="br-labels">
          Visitors<b>{groupCount(aim.visits)}</b>
        </div>
        <div className="br-labels">
          {title(d.focus)} signups<b>{groupCount(aim.joins)}</b>
        </div>
        <div className="br-labels">
          Conversion<b>{aim.visits ? ((100 * aim.joins) / aim.visits).toFixed(2) : 0}%</b>
        </div>
        <p>
          {!d.online
            ? 'Turn your website on to start receiving visitors.'
            : !s.liveId
              ? 'You need a live model to accept signups.'
              : !s.tiers[d.focus]
                ? 'Your featured plan is closed. Choose another plan.'
                : aim.fit
                  ? 'Your assistant’s style fits this audience.'
                  : 'Try Friendly for Free, Direct for Pro or Expert for technical models.'}
        </p>
        <p>
          Stories raise traffic, plan pages favor paid signups and chat helps free signups. Uptime, prices, reputation
          and model quality affect results. New users add inference load.
        </p>
        <button className="br-next" onClick={() => page('web')}>
          Edit storefront <ChevronRight size={16} />
        </button>
      </>
    )
  const canPay = q.cost === 0 || s.cash >= q.cost
  return (
    <section className="br" aria-label="Brand Studio">
      <div className="br-shell" inert={!!review}>
        <header>
          <button data-brand-exit aria-label="Close Brand Studio" onClick={() => (changeMade ? confirm('leave') : close())}>
            <X size={19} />
          </button>
          <h2>Brand Studio</h2>
          <small>
            {s.founder.name} · {money(s.cash)}
          </small>
          <button aria-label="Brand guide" onClick={() => guide(String([37,38,39,39,40,41,42,42,43][tabs.findIndex(t=>t[0]===tab)]))}>
            <BookOpen size={18} />
          </button>
          <button className="br-apply" disabled={busy || !dirty} onClick={() => confirm('apply')}>
            <Check size={16} />
            {!dirty ? 'Saved' : 'Review'}
            {dirty && q.cost > 0 ? ' · ' + money(q.cost) : ''}
          </button>
        </header>
        <div className="br-body">
          <nav aria-label="Brand sections">
            {tabs.map(([id, name, Icon]) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => {
                  page(id)
                  report('')
                }}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </nav>
          <div className="br-controls" key={tab}>
            <div className="br-legend">
              <h3>{tabs.find((t) => t[0] === tab)?.[1]}</h3>
              <button
                aria-label="Revert all edits"
                title="Revert all edits"
                disabled={!changeMade}
                onClick={() => {
                  change(published)
                  report('Edits reset')
                }}
              >
                <RefreshCcw size={15} />
              </button>
            </div>
            {controls}
          </div>
          <div className="br-proof">
            <div className="br-labels">
              <small>{tab === 'stats' ? 'Site analytics' : site ? 'Visitor preview' : 'Brand preview'}</small>
              {site ? (
                <button aria-label="Restart website preview" onClick={() => restart((n) => n + 1)}>
                  <RefreshCcw size={14} />
                </button>
              ) : (
                <small>{s.brand ? 'REV ' + s.brand.revision : 'DRAFT'}</small>
              )}
            </div>
            {tab === 'stats' ? (
              <Traffic s={s} />
            ) : site ? (
              <Storefront
                s={s}
                m={m}
                d={d}
                key={tab + preview}
                initial={tab === 'plans' ? 'plans' : tab === 'chat' ? 'assistant' : 'cover'}
              />
            ) : (
              <IdentityProof d={d} tab={tab} />
            )}
            <button className="br-summary" onClick={() => page(d.online ? 'stats' : 'web')}>
              {alert ||
                error ||
                (d.online
                  ? count(aim.visits) + ' visits · ' + count(aim.joins) + ' ' + d.focus + ' signups / day'
                  : 'Website offline · Open editor')}
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
      {review && (
        <div className="br-shade" role="dialog" aria-modal="true" aria-label="Review brand">
          <div className="br-confirm">
            <h3>{review === 'leave' ? 'Discard unsaved edits?' : 'Publish your changes?'}</h3>
            {review === 'apply' && (
              <>
                <div className="br-labels">
                  Relaunch fee<b>{money(q.cost)}</b>
                </div>
                <div className="br-labels">
                  Recognition<b>{q.recognition}%</b>
                </div>
                <div className="br-labels">
                  Website<b>{d.online ? 'Online' : 'Offline'}</b>
                </div>
                {q.major && (
                  <p>
                    This redesign temporarily lowers website traffic. Recognition returns by three points per day.
                    Existing subscribers stay on their plans.
                  </p>
                )}
                {error || !canPay ? (
                  <p role="alert">{error || 'Insufficient cash for this change.'}</p>
                ) : (
                  <p>Apply to {d.name}. The website and chat are local simulations.</p>
                )}
              </>
            )}
            <div className="br-choice">
              <button data-brand-edit onClick={() => confirm(null)}>Keep editing</button>
              {review === 'leave' ? (
                <button onClick={close}>Discard</button>
              ) : (
                <button className="br-apply" disabled={!!error || !canPay} onClick={save}>
                  Apply design
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
