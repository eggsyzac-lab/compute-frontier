import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleUserRound,
  Globe2,
  Handshake,
  Landmark,
  MapPin,
  Presentation,
  Server,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { roleNames } from '../sim/data'
import { stats } from '../sim/metrics'
import type { GameState } from '../sim/types'
import { copy } from '../sim/world'
import { Avatar, Logo } from '../ui/Identity'
import { dateLabel, money } from '../ui/shared'
import { Atlas, PriceLine, PropertyArt, Skyline } from './Scenes'
import {
  CEO_REVENUE_PERCENT,
  MAX_CEO_SALARY,
  businessEffects,
  countries,
  countryById,
  decide,
  invitation,
  lifestyle,
  listing,
  netWorth,
  offer,
  rentIncome,
  rounds,
  salaryLimit,
  sharePrice,
  sitePrice,
  siteRent,
  valuation,
  ventures,
  type Decision,
} from '.'
import './office.css'

type Page = 'ceo' | 'world' | 'investors' | 'meetings'
interface Props {
  state: GameState
  change: (fn: (s: GameState) => void) => void
  close: () => void
  page: Page
}
interface Request {
  action: Decision
  summary: string
  confirm?: string
}
const context = createContext<{ s: GameState; request: (q: Request) => void } | null>(null)
const useCompany = () => useContext(context)!
const tabs = [
  ['ceo', 'Founder', CircleUserRound],
  ['meetings', 'Meetings', Users],
  ['investors', 'Investors', TrendingUp],
  ['world', 'World', Globe2],
] as const

function Tabs({ items, active, onPick }: { items: string[]; active: number; onPick: (i: number) => void }) {
  return (
    <div className="bo-tabs">
      {items.map((n, i) => (
        <button
          key={n}
          aria-pressed={active === i}
          onClick={(e) => {
            onPick(i)
            e.currentTarget.parentElement?.parentElement?.scrollTo(0, 0)
          }}
        >
          {n}
        </button>
      ))}
    </div>
  )
}

function Action({
  action,
  summary,
  confirm,
  css = '',
  disabled = false,
  children,
}: { css?: string; disabled?: boolean; children: ReactNode } & Request) {
  const { request } = useCompany()
  return (
    <button
      disabled={disabled}
      className={'bo-action ' + css}
      onClick={() => request({ action, summary, confirm })}
    >
      {children}
    </button>
  )
}
function Readout({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="bo-metrics">
      {items.map(([label, content]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{content}</strong>
        </div>
      ))}
    </div>
  )
}

function Compound({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bo-rows">
      <small>{title}</small>
      {children}
    </div>
  )
}

const dollars = (n: number) => '$' + n.toLocaleString('en-US')

function SalaryEditor() {
  const { s } = useCompany()
  const limit = salaryLimit(s)
  const current = s.business.salary
  const [draft, setDraft] = useState(String(current))
  const amount = /^\$?(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(draft.trim())
    ? Number(draft.replace(/[$,]/g, ''))
    : NaN
  const locked = limit === 0 && current === 0
  const valid = Number.isSafeInteger(amount) && amount <= limit
  const presets = [0, 5000, 50000, 1000000].filter((p) => p < limit)
  return (
    <>
      <div className="bo-row">
        <b>Current CEO salary</b>
        <strong>{dollars(current)}/mo</strong>
      </div>
      {s.business.removed ? <p>The board suspended your salary.</p> : (
        <>
          <p id="bo-pay-rule">
            {limit === MAX_CEO_SALARY
              ? <>Your revenue qualifies you for the full <b>{dollars(MAX_CEO_SALARY)}</b> monthly limit.</>
              : <>
                  {locked ? 'Earn recurring revenue to unlock a salary.' : <>Your current limit is <b>{dollars(limit)}</b>.</>}{' '}
                  Set up to {CEO_REVENUE_PERCENT}% of monthly recurring revenue, capped at {dollars(MAX_CEO_SALARY)}.
                </>}
          </p>
          {!locked && (
            <>
              <div className="bo-pay">
                <label>
                  <span>$</span>
                  <input
                    aria-label="Monthly CEO salary"
                    aria-describedby="bo-pay-rule bo-pay-impact"
                    aria-invalid={!valid}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={draft}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => setDraft(e.currentTarget.value)}
                  />
                  <span>/ mo</span>
                </label>
                <Action
                  action={{ type: 'salary', amount }}
                  summary="Salary updated"
                  disabled={!valid || amount === current}
                >
                  Set salary
                </Action>
              </div>
              {limit > 0 && (
                <>
                  <input
                    type="range"
                    aria-label="Adjust CEO salary"
                    min={0}
                    max={limit}
                    value={valid ? amount : Math.min(current, limit)}
                    onChange={(e) => setDraft(e.currentTarget.value)}
                  />
                  <div className="bo-pay-presets">
                    {[...presets, limit].map((n) => (
                      <button
                        key={n}
                        aria-pressed={amount === n}
                        onClick={() => setDraft(String(n))}
                      >
                        {n === limit ? 'Max' : money(n)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <p id="bo-pay-impact" className={valid ? '' : 'bo-alert'} role="status">
                {!valid
                  ? <>Enter a whole dollar amount between $0 and {dollars(limit)}.</>
                  : amount === 0
                    ? 'A $0 salary stops future payments from your company.'
                    : <>Company payroll pays you {dollars(amount)} in daily installments over 30 days.</>}
              </p>
            </>
          )}
        </>
      )}
    </>
  )
}

function Founder() {
  const { s } = useCompany()
  const b = s.business,
    f = s.founder
  const [tab, setTab] = useState(0)
  const chosen = [b.home, b.car].map((id) => lifestyle.find((a) => a.id === id))
  const inventory = lifestyle.filter((a) => a.category === ['', 'Home', 'Car', 'Property'][tab])
  return (
    <>
      <div className="bo-left">
        <div className="bo-banner">
          <Skyline light={!!b.home} />
          <div className="bo-person">
            <div className="bo-face">
              <Avatar avatar={f.avatar} color={f.color} size={66} />
            </div>
            <div>
              <h2>{f.ceo}</h2>
              <p>
                {b.removed ? 'Founder' : 'Founder & CEO'} · {f.name}
              </p>
            </div>
          </div>
        </div>
        <Readout
          items={[
            ['Personal cash', money(b.wallet)],
            ['Net worth', money(netWorth(s))],
            ['Ownership', b.equity + '%'],
          ]}
        />
        <Compound title="Lifestyle">
          {chosen.map((a, i) => (
            <button key={i} className="bo-item" onClick={() => setTab(i + 1)}>
              {a ? (
                <PropertyArt item={a} />
              ) : (
                <span className="bo-symbol">{i ? <MapPin /> : <Building2 />}</span>
              )}
              <span>
                <small>{i ? 'Daily commute' : 'Residence'}</small>
                <b>{a?.name ?? (i ? 'Public transit' : 'Rented room')}</b>
              </span>
              <ChevronRight />
            </button>
          ))}
        </Compound>
        <p>
          Net worth includes company shares and property. Pay for personal purchases with salary, rent or
          proceeds from share sales.
        </p>
      </div>
      <div className="bo-right">
        <Tabs items={['Income', 'Homes', 'Cars', 'Property']} active={tab} onPick={setTab} />
        <div className="bo-scroll" key={tab}>
          {tab === 0 ? (
            <>
              <div className="bo-block">
                <h3>
                  <Wallet />
                  Monthly income
                </h3>
                <Readout
                  items={[
                    ['Salary', money(b.salary)],
                    ['Rent', money(rentIncome(b))],
                    ['Total', money(b.salary + rentIncome(b))],
                  ]}
                />
                <div className="bo-rule" />
                <SalaryEditor key={b.salary} />
              </div>
              <div className="bo-block">
                <h3>
                  <Briefcase />
                  Portfolio
                </h3>
                {!b.assets.length ? (
                  <p>
                    You own no assets yet. Your first home becomes your residence. Additional homes and
                    commercial properties earn rent.
                  </p>
                ) : (
                  lifestyle
                    .filter((a) => b.assets.includes(a.id))
                    .map((a) => (
                      <div className="bo-row" key={a.id}>
                        <span>{a.name}</span>
                        <b>{money(a.price)}</b>
                      </div>
                    ))
                )}
              </div>
            </>
          ) : (
            inventory.map((a) => {
              const owned = b.assets.includes(a.id)
              const active = chosen.includes(a)
              return (
                <div key={a.id} className="bo-block">
                  <div className="bo-item">
                    <PropertyArt item={a} />
                    <span>
                      <h3>{a.name}</h3>
                      <strong>{money(a.price)}</strong>
                    </span>
                  </div>
                  <p>
                    {a.detail}
                    {a.rent > 0
                      ? ' Rent ' + money(a.rent) + '/mo' + (a.category === 'Home' ? ' when vacant.' : '.')
                      : ''}
                  </p>
                  {owned ? (
                    <div className="bo-actions">
                      {a.category !== 'Property' && (
                        <Action
                          disabled={active}
                          summary={a.name + ' selected'}
                          action={{ type: 'lifestyle', mode: 'use', id: a.id }}
                        >
                          {active ? 'In use' : a.category === 'Home' ? 'Move in' : 'Drive'}
                        </Action>
                      )}
                      <Action
                        css="secondary"
                        summary={a.name + ' sold'}
                        action={{ type: 'lifestyle', mode: 'sell', id: a.id }}
                        confirm={'Sell ' + a.name + ' for ' + money(a.price * 0.8) + '?'}
                      >
                        Sell · {money(a.price * 0.8)}
                      </Action>
                    </div>
                  ) : (
                    <Action
                      disabled={b.wallet < a.price}
                      action={{ type: 'lifestyle', mode: 'buy', id: a.id }}
                      summary={a.name + ' purchased'}
                      confirm={
                        'Spend ' +
                        money(a.price) +
                        ' of your personal cash on ' +
                        a.name +
                        '? Resale returns 80%.'
                      }
                    >
                      {b.wallet < a.price
                        ? 'Need ' + money(a.price - b.wallet) + ' more'
                        : 'Buy for ' + money(a.price)}
                    </Action>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </>
  )
}

function World() {
  const { s } = useCompany()
  const b = s.business
  const [id, setId] = useState(s.founder.country)
  const c = countryById(id)
  const i = countries.indexOf(c)
  const active = businessEffects(s)
  const cities = new Set([s.founder.country, ...b.offices, ...b.centers]).size
  return (
    <>
      <div className="bo-left bo-globe">
        <h3>
          <Globe2 />
          Global network{' '}
          <span>
            {cities} / {countries.length} markets
          </span>
        </h3>
        <Atlas s={s} selected={id} choose={setId} />
        <div className="bo-key">
          <span>HQ</span>
          <span>Active</span>
          <span>Selected</span>
        </div>
        <Readout
          items={[
            ['Offices', b.offices.length],
            ['Data centers', b.centers.length],
            ['Cost / mo', money(active.overhead)],
          ]}
        />
        <p>
          Tap a city to review local conditions. Your network pays {active.tax}% profit tax at{' '}
          {active.regulation.toFixed(2)}× regulatory exposure.
        </p>
      </div>
      <div className="bo-right">
        <div className="bo-select">
          <button
            aria-label="Previous country"
            onClick={() => setId(countries[(i + countries.length - 1) % countries.length].id)}
          >
            <ChevronLeft />
          </button>
          <select aria-label="Choose country" value={id} onChange={(e) => setId(e.currentTarget.value)}>
            {countries.map((a) => (
              <option key={a.id} value={a.id}>
                {a.city} · {a.name}
              </option>
            ))}
          </select>
          <button aria-label="Next country" onClick={() => setId(countries[(i + 1) % countries.length].id)}>
            <ChevronRight />
          </button>
        </div>
        <div className="bo-scroll" key={id}>
          <div className="bo-block">
            <h3>
              <MapPin />
              {c.name}
              {id === s.founder.country && <em>HQ</em>}
            </h3>
            <Readout
              items={[
                ['Power', c.power + '×'],
                ['Pay', c.salary + '×'],
                ['Tax', c.tax + '%'],
                ['Rules', c.regulation + '×'],
              ]}
            />
            <p>
              Simulated rates. Each site influences global tax and regulatory exposure. HQ has triple weight.
            </p>
          </div>
          {(['office', 'center'] as const).map((kind) => {
            const active = (kind === 'office' ? b.offices : b.centers).includes(c.id)
            const price = sitePrice(c, kind)
            const charge = active ? Math.round(price * 0.45) : price
            const title = kind === 'office' ? 'Regional office' : 'Data center'
            const cost = siteRent(c, kind)
            return (
              <div className="bo-block" key={kind}>
                <h3>
                  {kind === 'office' ? <Building2 /> : <Server />}
                  {title}
                  {active && <em>Active</em>}
                </h3>
                <p>
                  {kind === 'office'
                    ? '+8% organic growth. Affects future salary offers.'
                    : s.empire?.team.includes('CTO')
                      ? '+245 compute units and 980 GB of remote VRAM with a CTO. Power and cooling included.'
                      : '+140 compute units and 560 GB of remote VRAM. Power and cooling included.'}
                </p>
                <div className="bo-row">
                  <span>Operating costs</span>
                  <b>{money(cost)} / mo</b>
                </div>
                <Action
                  css={active ? 'secondary' : ''}
                  action={{ type: 'site', kind, exit: active, country: c.id }}
                  summary={title + (active ? ' closed' : ' opened')}
                  disabled={!active && s.cash < price}
                  confirm={
                    active
                      ? 'Close this site in ' +
                        c.city +
                        '? Recover ' +
                        money(charge) +
                        ' and lose its benefits.'
                      : 'Invest ' +
                        money(charge) +
                        ' of company cash in ' +
                        c.city +
                        '? This adds ' +
                        money(cost) +
                        ' to monthly expenses.'
                  }
                >
                  {active
                    ? 'Close · +' + money(charge)
                    : s.cash < price
                      ? 'Need ' + money(price - s.cash) + ' more'
                      : 'Open · ' + money(price)}
                </Action>
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

function Investors() {
  const { s } = useCompany()
  const b = s.business
  const [tab, setTab] = useState(b.removed ? 1 : 0)
  const [kind, setKind] = useState<'lean' | 'standard' | 'boost'>('standard')
  const o = offer(s, kind)
  const deal = listing(s)
  const m = stats(s)
  const quoted = !!b.listingDay
  const share = sharePrice(s)
  const market = share * 1e6
  return (
    <>
      <div className="bo-left">
        <div className="bo-invest">
          <div className="bo-item">
            <Logo logo={s.founder.logo} color={s.founder.color} size={44} />
            <div>
              <h3>{s.founder.name}</h3>
              <small>{quoted ? 'Public company' : 'Private company'}</small>
            </div>
          </div>
          <div>
            <small>{quoted ? 'Market cap' : 'Estimated valuation'}</small>
            <h2>{money(quoted ? market : valuation(s))}</h2>
          </div>
          {quoted && (
            <div>
              <PriceLine history={b.priceHistory} />
              <div className="bo-row">
                <span>Last {b.priceHistory.length} days</span>
                <b>${share.toFixed(2)} per share</b>
              </div>
            </div>
          )}
          <div className="bo-meter">
            <i style={{ width: b.equity + '%' }} />
          </div>
          <div className="bo-row">
            <strong>You · {b.equity}%</strong>
            <span>Investors · {Number((100 - b.equity).toFixed(2))}%</span>
          </div>
        </div>
        <Readout
          items={[
            ['Revenue / mo', money(m.mrr)],
            ['Net / mo', money(m.net)],
            ['Raised', money(b.funding.reduce((a, n) => a + n, 0))],
          ]}
        />
        {b.removed && (
          <button className="bo-warning" onClick={() => setTab(1)}>
            An interim CEO is in charge. Review the board vote.
          </button>
        )}
        <p>
          {b.memo || 'Founders may grow independently or sell part of their ownership to fund expansion.'}
        </p>
      </div>
      <div className="bo-right">
        <Tabs items={['Funding', 'Board', 'Stock', 'Buyouts']} active={tab} onPick={setTab} />
        <div className="bo-scroll" key={tab}>
          {tab === 0 && (
            <>
              {o ? (
                <div className="bo-block">
                  <h3>
                    <Landmark />
                    {o.name} offer <em>{o.fund}</em>
                  </h3>
                  <Readout
                    items={[
                      ['Investment', money(o.cash)],
                      ['New stake', o.stake + '%'],
                      ['You retain', o.equity + '%'],
                    ]}
                  />
                  <p>
                    Negotiate the amount and how much ownership to exchange. You can leave any offer open.
                  </p>
                  <div className="bo-actions">
                    {(['lean', 'standard', 'boost'] as const).map((key, i) => (
                      <button
                        key={key}
                        className={'bo-action ' + (key === kind ? '' : 'secondary')}
                        aria-pressed={key === kind}
                        onClick={() => setKind(key)}
                      >
                        {['Lean', 'Standard', 'Boost'][i]}
                      </button>
                    ))}
                  </div>
                  {o.error && <p className="bo-alert">{o.error}</p>}
                  <Action
                    action={{ type: 'round', terms: kind }}
                    disabled={!!o.error}
                    summary={o.name + ' round closed'}
                    confirm={
                      'Accept ' +
                      money(o.cash) +
                      ' for ' +
                      o.stake +
                      '% of your company? Your share becomes ' +
                      o.equity +
                      '%. A board reviews performance every 30 days.'
                    }
                  >
                    Accept offer
                  </Action>
                </div>
              ) : (
                <div className="bo-block">
                  <h3>
                    <CircleCheck />
                    Private fundraising complete
                  </h3>
                  <p>{quoted ? 'Your company is listed.' : 'Open Stock to take the company public.'}</p>
                </div>
              )}
              <Compound title="Capital history">
                {rounds.map((r, i) => (
                  <div className="bo-row" key={r.name}>
                    <b>{r.name}</b>
                    <span>
                      {b.funding[i]
                        ? money(b.funding[i])
                        : quoted
                          ? 'Closed'
                          : i === b.funding.length
                            ? 'Next round'
                            : 'Locked'}
                    </span>
                  </div>
                ))}
              </Compound>
            </>
          )}
          {tab === 1 && (
            <div className="bo-block">
              <h3>
                <Users />
                Board confidence <strong>{b.confidence}%</strong>
              </h3>
              <div className="bo-meter">
                <i style={{ width: b.confidence + '%' }} />
              </div>
              {!b.reviewDay ? (
                <p>Accept a funding offer to form a board.</p>
              ) : (
                <>
                  <div className="bo-row">
                    <span>Next review</span>
                    <b>{dateLabel(b.reviewDay)}</b>
                  </div>
                  <div className="bo-row">
                    <span>Revenue target</span>
                    <b>{money(b.target)}/mo</b>
                  </div>
                  <div className="bo-row">
                    <span>Net income</span>
                    <b>{m.net >= 0 ? 'On track' : 'In the red'}</b>
                  </div>
                  <p>
                    Meet the monthly revenue target and break even to win board support. Give a keynote in
                    Meetings to gain another 10 points.
                  </p>
                </>
              )}
              <p>
                Below 30% confidence, a board can remove you if you own under half the company or go public.
                This freezes salary, funding, IPOs and acquisitions.
              </p>
              {b.removed && (
                <Action disabled={b.confidence < 45} action={{ type: 'reinstate' }} summary="Board vote won">
                  {b.confidence < 45 ? 'Reach 45% confidence' : 'Call reinstatement vote'}
                </Action>
              )}
            </div>
          )}
          {tab === 2 && (
            <div className="bo-block">
              <h3>
                <TrendingUp />
                {quoted ? 'Share trading' : 'Initial public offering'}
              </h3>
              {quoted ? (
                <>
                  <Readout
                    items={[
                      ['Last price', '$' + share.toFixed(2)],
                      ['Personal cash', money(b.wallet)],
                    ]}
                  />
                  <p>
                    Each order trades 10,000 shares, or 1% of the company. Orders include a 1% fee and settle
                    in personal cash. Keep 5–95% ownership.
                  </p>
                  <Action
                    action={{ type: 'trade', buy: true }}
                    disabled={b.wallet < Math.round(share * 10100) || b.equity > 94}
                    summary="Shares purchased"
                    confirm={'Buy 1% for ' + money(share * 10100) + '?'}
                  >
                    Buy 1% · {money(share * 10100)}
                  </Action>
                  <Action
                    css="secondary"
                    action={{ type: 'trade', buy: false }}
                    disabled={b.equity < 6}
                    summary="Shares sold"
                    confirm={'Sell 1% for ' + money(share * 9900) + '?'}
                  >
                    Sell 1% · {money(share * 9900)}
                  </Action>
                </>
              ) : (
                <>
                  <p>
                    List after Series A with $200K in monthly revenue and at least 60% board confidence.
                    Public investors take 20%, closing private fundraising.
                  </p>
                  <Readout
                    items={[
                      ['Capital raised', money(deal.cash)],
                      ['You retain', deal.equity + '%'],
                    ]}
                  />
                  {deal.error && <p className="bo-alert">{deal.error}</p>}
                  <Action
                    action={{ type: 'ipo' }}
                    summary="Shares listed"
                    disabled={!!deal.error}
                    confirm={
                      'Issue shares for ' +
                      money(deal.cash) +
                      '? Your ownership falls to ' +
                      deal.equity +
                      '% and private fundraising ends.'
                    }
                  >
                    Go public
                  </Action>
                </>
              )}
            </div>
          )}
          {tab === 3 &&
            ventures.map((v) => {
              const owned = b.acquired.includes(v.name)
              return (
                <div className="bo-block" key={v.name}>
                  <h3>
                    <Building2 />
                    {v.name}
                    {owned && <em>Acquired</em>}
                  </h3>
                  <p>
                    {v.product} · {v.detail}
                  </p>
                  {!owned && (
                    <Action
                      disabled={s.cash < v.cost || b.removed}
                      action={{ type: 'deal', name: v.name }}
                      summary={v.name + ' acquired'}
                      confirm={'Buy ' + v.name + ' for ' + money(v.cost) + ' from company cash?'}
                    >
                      {b.removed ? 'Board approval needed' : 'Acquire · ' + money(v.cost)}
                    </Action>
                  )}
                </div>
              )
            })}
        </div>
      </div>
    </>
  )
}

function Meetings() {
  const { s } = useCompany()
  const b = s.business,
    event = invitation(s)
  const [person, setPerson] = useState(s.staff[0]?.id)
  const p = s.staff.find((a) => a.id === person)
  const ready = s.day >= b.nextMeeting
  return (
    <>
      <div className="bo-left">
        <div className="bo-banner">
          <Skyline light={!!(Math.floor(s.day / 20) % 2)} />
          <div className="bo-person">
            <div>
              <small>Industry invitation</small>
              <h2>{event.name}</h2>
            </div>
          </div>
        </div>
        <p>{event.description} Choose one opportunity every 20 days.</p>
        {event.used ? (
          <div className="bo-block">
            <h3>
              <CircleCheck />
              Attended
            </h3>
            {b.publicityUntil > s.day && <p>Growth boosted until {dateLabel(b.publicityUntil)}.</p>}
            {b.focusUntil > s.day && <p>Compute credits active until {dateLabel(b.focusUntil)}.</p>}
            <p>Next invitation on {dateLabel(event.expires + 1)}.</p>
          </div>
        ) : (
          <>
            <Action
              css="secondary"
              action={{ type: 'attend', goal: 'credits' }}
              summary="Appearance fee collected"
            >
              Join panel · +$1,500
            </Action>
            <Action
              css="secondary"
              action={{ type: 'attend', goal: 'reach' }}
              summary="Board confidence +10 · 14 days of growth"
            >
              Keynote · +24% growth & +10 confidence
            </Action>
            <Action
              css="secondary"
              disabled={!s.hardware.length}
              action={{ type: 'attend', goal: 'compute' }}
              summary="12 extra compute units for 10 days"
            >
              {s.hardware.length
                ? 'Meet partner · +12 CU for 10 days'
                : 'Install equipment for compute credits'}
            </Action>
            <p>Invitation expires {dateLabel(event.expires)}.</p>
          </>
        )}
      </div>
      <div className="bo-right">
        <div className="bo-scroll">
          <h3>
            <Handshake />
            Employee one-to-one
          </h3>
          {!p ? (
            <div className="bo-block">
              <h3>
                <Users />
                First hire
              </h3>
              <p>
                Recruit a specialist from Staff to start coaching sessions, hear feedback and counter rival
                offers.
              </p>
            </div>
          ) : (
            <>
              <div className="bo-select">
                <select
                  aria-label="Choose employee"
                  value={person}
                  onChange={(e) => setPerson(Number(e.currentTarget.value))}
                >
                  {s.staff.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} · {roleNames[a.role]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="bo-block">
                <div className="bo-item">
                  <span className="bo-face">
                    <Avatar avatar={p.id % 6} color={s.founder.color} size={54} />
                  </span>
                  <div>
                    <h3>{p.name}</h3>
                    <p>
                      {roleNames[p.role]} · {p.trait}
                    </p>
                  </div>
                </div>
                <Readout
                  items={[
                    ['Skill', p.skill],
                    ['Morale', Math.round(p.morale) + '%'],
                    ['Salary', money(p.salary)],
                  ]}
                />
                <p>
                  {s.poach?.id === p.id
                    ? '“I am considering an outside offer. A bonus would persuade me to stay.”'
                    : p.morale < 65
                      ? '“I could use some time to discuss the workload.”'
                      : p.skill < 100
                        ? '“I want to develop my skills. Can we review my last project?”'
                        : '“I’d love to tell you about our latest work.”'}
                </p>
                {ready ? (
                  <>
                    <Action
                      action={{ type: 'meet', id: p.id, style: 'coach' }}
                      summary="Coaching session started"
                      disabled={p.skill === 100}
                    >
                      Coach · +3 skill, +3 morale
                    </Action>
                    <Action
                      css="secondary"
                      action={{ type: 'meet', id: p.id, style: 'listen' }}
                      summary="Feedback session started"
                    >
                      Listen · +12 morale
                    </Action>
                    <Action
                      css="secondary"
                      action={{ type: 'meet', id: p.id, style: 'reward' }}
                      summary="Retention bonus paid"
                      disabled={s.cash < Math.ceil(p.salary * 0.2)}
                      confirm={
                        'Pay ' +
                        p.name +
                        ' a bonus from company cash? This adds 25 morale and ends any pending offer.'
                      }
                    >
                      Bonus · {money(Math.ceil(p.salary * 0.2))}
                    </Action>
                    <small>One session every five days</small>
                  </>
                ) : (
                  <p>Next session available {dateLabel(b.nextMeeting)}.</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}

export function Office({ state: s, change, close, page }: Props) {
  const [current, setCurrent] = useState(page)
  const [review, setReview] = useState<Request | null>(null)
  const [note, setNote] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const Panel = { ceo: Founder, meetings: Meetings, investors: Investors, world: World }[current]
  function run(q: Request) {
    setReview(null)
    const error = decide(copy(s), q.action)
    if (!error)
      change((draft) => {
        decide(draft, q.action)
      })
    setNote(error || q.summary)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNote(''), 2200)
  }
  return (
    <div className={'bo-office bo-page-' + current}>
      <div className="bo-top">
        <button className="bo-exit" aria-label="Back to facility" onClick={close}>
          <ArrowLeft />
        </button>
        <div className="bo-nav">
          {tabs.map(([k, title, Icon]) => (
            <button
              key={k}
              aria-pressed={current === k}
              onClick={() => {
                setCurrent(k)
                setNote('')
              }}
            >
              <Icon />
              {title}
            </button>
          ))}
        </div>
        <div className="bo-date">
          <CalendarDays />
          {dateLabel(s.day)}
        </div>
        <div className="bo-cash">
          <Banknote />
          <div>
            <small>Company</small>
            <strong>{money(s.cash)}</strong>
          </div>
        </div>
      </div>
      <context.Provider value={{ s, request: (q) => (q.confirm ? setReview(q) : run(q)) }}>
        <section className="bo-content" key={current}>
          <Panel />
        </section>
      </context.Provider>
      {review && (
        <div className="bo-shade">
          <div role="dialog" aria-modal="true" aria-label="Confirm transaction" className="bo-dialog">
            <h3>
              <Presentation />
              Review decision{' '}
              <button aria-label="Cancel decision" onClick={() => setReview(null)}>
                <X />
              </button>
            </h3>
            <p>{review.confirm}</p>
            <div className="bo-actions">
              <button className="bo-action secondary" onClick={() => setReview(null)}>
                Cancel
              </button>
              <button className="bo-action" onClick={() => run(review)}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
      {note && (
        <div className="bo-toast" role="status">
          {note}
        </div>
      )}
    </div>
  )
}
