import { useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowUpCircle,
  BellRing,
  BriefcaseBusiness,
  Camera,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleCheck,
  Clapperboard,
  Globe2,
  Hourglass,
  Inbox,
  Megaphone,
  MessageCircle,
  MessageSquare,
  MessagesSquare,
  MonitorPlay,
  Radio,
  Rocket,
  Send,
  Settings2,
  Sparkles,
  Star,
  TimerReset,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { creators, networks, official, totalFollowers, type Network } from '../social'
import { Avatar } from '../ui/Identity'
import { dateLabel, money } from '../ui/shared'
import {
  campaignError,
  campaignTarget,
  campaigns,
  capacity,
  channels,
  createMarketing,
  draftError,
  effectiveness,
  goals,
  jobs,
  manage,
  marketingRoles,
  maxBudget,
  modes,
  offers,
  promotedSalary,
  recruit,
  remaining,
  rivalAd,
  used,
  type Campaign,
  type Goal,
  type Job,
  type MarketingAction,
  type MarketingState,
  type Mode,
} from './index'
import './marketing.css'

type Props = {
  state: GameState
  change: (edit: (s: GameState) => void) => void
  close: () => void
  office: () => void
  social: () => void
}
const tabs = [
  ['Team', UsersRound],
  ['Strategy', Settings2],
  ['Campaigns', Rocket],
  ['Approvals', Inbox],
  ['Insights', ChartNoAxesCombined],
] as const
type Tab = (typeof tabs)[number][0]
type Section = {
  s: GameState
  m: MarketingState
  act: (action: MarketingAction) => void
  go: (tab: Tab) => void
}
const brand = ['#fe997c', '#be9cf9', '#7cd5f4', '#5ce5c0', '#ffe08c', '#fc89bc']
const platformIcons = [Radio, Camera, Clapperboard, MonitorPlay, MessageSquare, BriefcaseBusiness]
const campaignIcons = {
  teaser: Sparkles,
  countdown: Hourglass,
  beta: BellRing,
  ads: Megaphone,
  sponsor: Star,
  demo: MonitorPlay,
  world: Globe2,
}
const count = (v: number) => v.toLocaleString('en-US')
function Stat({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mk-stat">
      <small>{title}</small>
      <strong>{children}</strong>
    </div>
  )
}
function Team({ s, m, act, go }: Section) {
  const [job, setJob] = useState<Job>('social')
  const [confirm, ask] = useState(false)
  const hired = m.staff.find((p) => p.role === job)
  const person = hired ?? recruit(s, job)
  const wait = person.level * 7 - (s.day - person.joined)
  const accent = brand[jobs.indexOf(job)]
  const ratings = [
    ['Skill', person.skill],
    ['Creativity', person.creativity],
    ['Effectiveness', effectiveness(person)],
  ] as const
  return (
    <>
      <aside>
        <div className="mk-between mk-count">
          <b>Marketing team</b>
          <small>{m.staff.length} / 6</small>
        </div>
        {jobs.map((key, i) => {
          const member = m.staff.find((p) => p.role === key)
          const role = marketingRoles[key]
          return (
            <button
              key={key}
              className="mk-option"
              onClick={() => {
                setJob(key)
                ask(false)
              }}
              aria-label={role.title}
              aria-pressed={job === key}
            >
              <span className="mk-pic" style={{ backgroundColor: brand[i] + '21' }}>
                <Avatar avatar={i} size={39} color={brand[i]} />
              </span>
              <span>
                <b>{role.title}</b>
                <small>
                  {role.name}
                  {member ? ' · Lv ' + member.level : ''}
                </small>
              </span>
              {member ? <CircleCheck className="mk-green" /> : <ChevronRight />}
            </button>
          )
        })}
      </aside>
      <article key={job}>
        <div
          className="mk-profile"
          style={{ background: 'linear-gradient(110deg,' + accent + '2c,#17253c 75%)' }}
        >
          <div className="mk-portrait">
            <Avatar avatar={jobs.indexOf(job)} color={accent} size={66} />
          </div>
          <div>
            <small style={{ color: accent }}>
              {hired
                ? 'On staff · Level ' + person.level
                : 'Candidate · ' + person.years + ' years’ experience'}
            </small>
            <h2>{person.name}</h2>
            <b>{marketingRoles[job].title}</b>
          </div>
        </div>
        <div className="mk-stats">
          {ratings.map(([label, n]) => (
            <div className="mk-rating" key={label}>
              <div>
                <span>{label}</span>
                <b>{n}</b>
              </div>
              <div>
                <span style={{ width: n + '%', backgroundColor: accent }} />
              </div>
            </div>
          ))}
        </div>
        <p>{marketingRoles[job].detail}</p>
        {!hired ? (
          <>
            <button
              className="mk-primary"
              disabled={s.cash < 0}
              onClick={() => act({ type: 'hire', role: job })}
            >
              <UsersRound />
              Hire {person.name.split(' ')[0]} · {money(person.salary)}/mo
            </button>
            <small>
              {s.cash < 0
                ? 'Restore a positive cash balance to hire.'
                : 'Salary is added to payroll. No upfront fee.'}
            </small>
          </>
        ) : (
          <>
            <button className="mk-primary" onClick={() => go('Strategy')}>
              Manage socials
              <ChevronRight />
            </button>
            <div className="mk-block">
              <div className="mk-between">
                <b>{money(person.salary)}/mo</b>
                <small>Joined {dateLabel(person.joined)}</small>
              </div>
              <button
                className="mk-button"
                disabled={wait > 0 || person.level === 3}
                onClick={() => act({ type: 'promote', role: job })}
              >
                <ArrowUpCircle />
                {person.level === 3
                  ? 'Top level'
                  : wait > 0
                    ? 'Promotion in ' + wait + ' days'
                    : 'Promote · ' + money(promotedSalary(person)) + '/mo'}
              </button>
              <small>
                Promotions improve skill and creativity. Level 3 adds an extra daily post, up to six.
              </small>
            </div>
            {confirm ? (
              <div className="mk-row">
                <button className="mk-button" onClick={() => ask(false)}>
                  Keep
                </button>
                <button
                  className="mk-button mk-danger"
                  onClick={() => {
                    act({ type: 'dismiss', role: job })
                    ask(false)
                  }}
                >
                  Confirm dismissal
                </button>
              </div>
            ) : (
              <button className="mk-link" onClick={() => ask(true)}>
                Dismiss {person.name}
              </button>
            )}
          </>
        )}
      </article>
    </>
  )
}

const explanations = {
  manual: 'You decide when to post, reply and run campaigns.',
  review:
    'Your team sends drafts to Approvals. You choose what goes live. Unreviewed drafts expire after three days.',
  auto: 'Your team posts and answers mentions daily. Paid ads require permission and an ad budget.',
}
function Budget({ m, s, act }: Section) {
  const [amount, setAmount] = useState(String(m.limit))
  const valid = amount.length > 0 && Number(amount) <= maxBudget
  return (
    <div className="mk-block">
      <div className="mk-between">
        <h3>Ad budget</h3>
        <small>{money(remaining(s, m))} left</small>
      </div>
      <small>
        {money(used(s, m))} of {money(m.limit)} spent this cycle. Resets in {30 - ((s.day - 1) % 30)} days.
        Payroll and launch event costs are separate.
      </small>
      <label>30-day limit in USD</label>
      <div className="mk-row">
        <input
          aria-label="30-day ad limit"
          type="text"
          inputMode="numeric"
          value={amount}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => setAmount(e.currentTarget.value.replace(/[^0-9]/g, '').slice(0, 7))}
        />
        <button
          className="mk-button"
          disabled={!valid || Number(amount) === m.limit}
          onClick={() => act({ type: 'budget', value: Number(amount) })}
        >
          Set limit
        </button>
      </div>
      {!valid && <small className="mk-warn">Enter $0 to {money(maxBudget)}.</small>}
      <button
        className="mk-toggle mk-between"
        aria-label={m.mode === 'auto' ? 'Allow automatic ads' : 'Allow team ad proposals'}
        disabled={m.mode === 'manual' || !m.limit}
        aria-pressed={m.paid}
        onClick={() => act({ type: 'paid', allowed: !m.paid })}
      >
        {m.mode === 'auto' ? 'Allow automatic ads' : 'Allow team ad proposals'}
        <b>{m.paid ? 'On' : 'Off'}</b>
      </button>
      <small>
        {m.paid
          ? m.limit === 0
            ? 'Set a limit above $0 to fund ads.'
            : 'Your team may use the budget for launches and promotions. Switch to Manual for direct control.'
          : m.mode === 'manual'
            ? 'Choose Approval or Automatic to let your team plan paid campaigns.'
            : !m.limit
              ? 'Set a limit above $0 to enable paid promotions.'
              : 'The team only makes organic posts and replies.'}
      </small>
    </div>
  )
}
function Strategy(props: Section) {
  const { s, m, act, go } = props
  const active = channels(s, m).length
  const linked = networks.filter((k) => s.social.channels[k].account).length
  const limit = Math.min(active, capacity(m))
  return (
    <>
      <aside>
        <h3>Social management</h3>
        <div className="mk-modes">
          {(Object.keys(modes) as Mode[]).map((mode) => (
            <button
              key={mode}
              aria-pressed={m.mode === mode}
              disabled={!m.staff.length && mode !== 'manual'}
              onClick={() => act({ type: 'mode', mode })}
            >
              {modes[mode]}
            </button>
          ))}
        </div>
        {!m.staff.length ? (
          <button className="mk-primary" onClick={() => go('Team')}>
            Hire a marketer
            <ChevronRight />
          </button>
        ) : (
          <>
            <p>{explanations[m.mode]}</p>
            {m.drafts.length > 0 && <small>Changing modes clears your pending drafts.</small>}
            <label>
              Team goal
              <select
                aria-label="Team goal"
                value={m.goal}
                onChange={(e) => act({ type: 'goal', goal: e.target.value as Goal })}
              >
                {(Object.keys(goals) as Goal[]).map((goal) => (
                  <option key={goal} value={goal}>
                    {goals[goal]}
                  </option>
                ))}
              </select>
            </label>
            {m.mode !== 'manual' && (
              <button
                className="mk-primary"
                disabled={m.workDay === s.day || active === 0}
                onClick={() => {
                  act({ type: 'prepare' })
                  if (m.mode === 'review') go('Approvals')
                }}
              >
                <Send />
                {!active
                  ? 'Enable a network'
                  : m.workDay === s.day
                    ? 'Team worked today'
                    : m.mode === 'review'
                      ? 'Prepare drafts now'
                      : 'Run today’s plan'}
              </button>
            )}
            {m.mode !== 'manual' && (
              <small>Up to {limit} posts each day. Work continues when you resume the clock.</small>
            )}
          </>
        )}
        <Budget {...props} />
      </aside>
      <article>
        <div className="mk-between">
          <h3>Company accounts</h3>
          <small>{active} enabled</small>
        </div>
        {linked < 6 && (
          <button className="mk-primary" onClick={() => act({ type: 'connect' })}>
            <MessagesSquare />
            {linked ? 'Create remaining accounts' : 'Create six accounts'}
          </button>
        )}
        <p>Enable the networks your team can manage. Change account names and bios in Social.</p>
        <div className="mk-networks">
          {networks.map((app, i) => {
            const channel = s.social.channels[app]
            const Icon = platformIcons[i]
            const enabled = active > 0 && !!channel.account && m.enabled.includes(app)
            return (
              <button
                className="mk-option"
                key={app}
                aria-label={app}
                aria-pressed={enabled}
                disabled={!channel.account}
                onClick={() => act({ type: 'enable', app })}
              >
                <Icon style={{ color: brand[i] }} />
                <span>
                  <b>{app}</b>
                  <small>{channel.account ? '@' + channel.account.handle : 'No account'}</small>
                </span>
                {enabled ? <Check /> : <X />}
              </button>
            )
          })}
        </div>
        {m.drafts.length > 0 && (
          <button className="mk-button" onClick={() => go('Approvals')}>
            {m.drafts.length} waiting for approval
            <ChevronRight />
          </button>
        )}
      </article>
    </>
  )
}

function Campaigns({ s, m, act, go }: Section) {
  const [key, pick] = useState<Campaign>(s.launch && s.launch.access !== 'private' ? 'teaser' : 'ads')
  const active = channels(s, m)
  const [app, select] = useState<Network>(
    active.find((a) => s.social.channels[a].lastPost < s.day) ?? active[0] ?? 'Pulse',
  )
  const offer = campaigns[key],
    target = campaignTarget(s, key)
  const error = campaignError(s, m, key, app)
  const rival = rivalAd(s)
  const Icon = campaignIcons[key]
  return (
    <>
      <aside>
        {offers.map((k) => {
          const Glyph = campaignIcons[k],
            item = campaigns[k]
          return (
            <div key={k}>
              {(k === 'teaser' || k === 'ads') && (
                <div className="mk-count">
                  <b>{k === 'teaser' ? 'Before release' : 'Live promotion'}</b>
                </div>
              )}
              <button
                className="mk-option"
                aria-label={item.title}
                aria-pressed={k === key}
                onClick={() => pick(k)}
              >
                <span className="mk-badge">
                  <Glyph />
                </span>
                <span>
                  <b>{item.title}</b>
                  <small>
                    {money(item.price)} · {count(item.views)} base views
                  </small>
                </span>
                <ChevronRight />
              </button>
            </div>
          )
        })}
      </aside>
      <article key={key}>
        <div className="mk-between">
          <h2>
            <Icon />
            {offer.title}
          </h2>
          <strong className="mk-orange">{money(offer.price)}</strong>
        </div>
        <p>{offer.detail}</p>
        <div className="mk-brief">
          <div>
            <small>{offer.early ? 'Scheduled model' : 'Live model'}</small>
            <b>{target?.name ?? 'None'}</b>
          </div>
          <div>
            <small>Budget left</small>
            <b>{money(remaining(s, m))}</b>
          </div>
          <label>
            Network
            <select
              aria-label="Campaign network"
              value={app}
              disabled={!active.length}
              onChange={(e) => select(e.target.value as Network)}
            >
              {!active.length && <option>None</option>}
              {active.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>
        {error ? (
          <>
            <p className="mk-warn">{error}</p>
            {(!m.staff.length || !active.length || remaining(s, m) < offer.price) && (
              <button className="mk-button" onClick={() => go(m.staff.length ? 'Strategy' : 'Team')}>
                {m.staff.length ? 'Edit strategy' : 'Hire a marketer'}
                <ChevronRight />
              </button>
            )}
          </>
        ) : (
          <>
            <button className="mk-primary" onClick={() => act({ type: 'campaign', app, key })}>
              <Megaphone />
              Run now · {money(offer.price)}
            </button>
            <small>
              Publishes one sponsored post and deducts the cost immediately. One paid campaign per day.
            </small>
          </>
        )}
        {m.lastAd === s.day && (
          <div className="mk-block">
            <b className="mk-green">Campaign published</b>
            <span>{m.history[0]?.note}</span>
            <button className="mk-button" onClick={() => go('Insights')}>
              View results
              <ChevronRight />
            </button>
          </div>
        )}
        {rival && (
          <div className="mk-block">
            <b>Competing campaign</b>
            <p>
              {rival.name} is promoting {rival.model}. Expect 20% fewer paid views through{' '}
              {dateLabel(s.day + 11 - (s.day % 14))}.
            </p>
          </div>
        )}
        {m.waitlist && (
          <p>{count(m.waitlist.count)} people are on the waitlist. They can sign up when the model launches.</p>
        )}
        <small>
          Model quality, reputation, price and available inference capacity affect results. A successful
          campaign can overload your servers.
        </small>
      </article>
    </>
  )
}

function Approvals({ s, m, act, go }: Section) {
  const [id, select] = useState(0)
  const d = m.drafts.find((d) => d.id === id) ?? m.drafts[0]
  if (!d)
    return (
      <div className="mk-empty">
        <Inbox />
        <h2>All caught up</h2>
        <p>
          {m.mode === 'review'
            ? 'Drafts will arrive as game time advances. Make sure your team has a network to manage.'
            : 'Choose Approval in Strategy to review the team’s work before it goes live.'}
        </p>
        <button className="mk-primary" onClick={() => go('Strategy')}>
          Open strategy
          <ChevronRight />
        </button>
      </div>
    )
  const post = d.reply ? s.social.channels[d.network].posts.find((p) => p.id === d.reply) : null
  const error = draftError(s, m, d)
  return (
    <>
      <aside>
        <div className="mk-count">
          <b>Awaiting approval · {m.drafts.length}</b>
        </div>
        {m.drafts.map((item) => {
          const Icon = item.reply ? MessageCircle : item.campaign ? Megaphone : Send
          return (
            <button
              className="mk-option"
              key={item.id}
              aria-pressed={d.id === item.id}
              onClick={() => select(item.id)}
            >
              <span className="mk-badge">
                <Icon />
              </span>
              <span>
                <b>
                  {item.network} ·{' '}
                  {item.campaign ? campaigns[item.campaign].title : item.reply ? 'Reply' : 'Post'}
                </b>
                <small>
                  {dateLabel(item.day)}
                  {item.campaign ? ' · ' + money(campaigns[item.campaign].price) : ''}
                </small>
              </span>
              <ChevronRight />
            </button>
          )
        })}
      </aside>
      <article key={d.id}>
        <div className="mk-between">
          <h2>{d.network}</h2>
          <small>{dateLabel(d.day)}</small>
        </div>
        {post && (
          <div className="mk-block">
            <b>@{creators[post.author]?.[1]}</b>
            <p>{post.text}</p>
          </div>
        )}
        <div className="mk-block">
          <b className="mk-orange">@{s.social.channels[d.network].account?.handle}</b>
          <p>{d.text}</p>
          {!!d.subject && (
            <small>
              {d.network === 'Frame' ? 'Image' : 'Video'} · {d.subject}
            </small>
          )}
        </div>
        {error && <small className="mk-warn">{error}</small>}
        <div className="mk-row">
          <button className="mk-button" onClick={() => act({ type: 'reject', id: d.id })}>
            Dismiss
          </button>
          <button className="mk-primary" disabled={!!error} onClick={() => act({ type: 'approve', id: d.id })}>
            Approve{d.campaign ? ' · ' + money(campaigns[d.campaign].price) : d.reply ? ' reply' : ' post'}
          </button>
        </div>
      </article>
    </>
  )
}

function Trend({ values }: { values: number[] }) {
  if (values.length < 2) return <p>Resume play to start tracking daily followers.</p>
  const lo = Math.min(...values),
    hi = Math.max(...values)
  const dots = values.map((v, i) => [
    4 + (292 * i) / (values.length - 1),
    69 - (60 * (v - lo)) / Math.max(1, hi - lo),
  ])
  return (
    <svg
      className="mk-trend"
      role="img"
      aria-label="Followers over the past two weeks"
      viewBox="0 0 300 80"
      preserveAspectRatio="none"
    >
      {[10, 30, 50, 70].map((y) => (
        <path key={y} d={'M0 ' + y + 'h300'} stroke="#293c51" strokeDasharray="3 5" />
      ))}
      <polygon fill="#48dcc327" points={'4,80 ' + dots.join(' ') + ' 296,80'} />
      <polyline fill="none" points={dots.join(' ')} stroke="#53dbbf" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  )
}
function Insights({ m, s }: Section) {
  const t = m.totals
  const recent = networks.flatMap((app) => s.social.channels[app].posts.filter((p) => p.author === official))
  const views = recent.reduce((n, p) => n + p.views, 0)
  const engagement = recent.reduce((n, p) => n + p.likes + p.shares + p.comments.length, 0)
  const roi = t.spend ? Math.round(((t.mrr - t.spend) / t.spend) * 100) : null
  return (
    <>
      <aside>
        <h3>Social overview</h3>
        <div className="mk-stats">
          <Stat title="Followers">{count(totalFollowers(s.social))}</Stat>
          <Stat title="Reputation">{s.social.reputation}/100</Stat>
        </div>
        <Trend values={m.trend} />
        <div className="mk-between">
          <small>Recent views</small>
          <b>{count(views)}</b>
        </div>
        <div className="mk-between">
          <small>Engagement</small>
          <b>{views ? ((engagement / views) * 100).toFixed(1) + '%' : '—'}</b>
        </div>
        <small>
          Likes, shares and comments per view across the latest eight company posts on each network.
        </small>
        <div className="mk-between">
          <b>Team posts</b>
          <b>{count(t.posts)}</b>
        </div>
        <div className="mk-between">
          <b>Team replies</b>
          <b>{count(t.replies)}</b>
        </div>
        {networks.map((app, i) => {
          const Icon = platformIcons[i]
          const c = s.social.channels[app]
          return (
            <div className="mk-between mk-network-stats" key={app}>
              <b>
                <Icon style={{ color: brand[i] }} />
                {app}
              </b>
              <span>
                {count(c.followers)} fans<small>{count(c.conversions)} signups</small>
              </span>
            </div>
          )
        })}
      </aside>
      <article>
        <div className="mk-between">
          <h3>Paid campaigns</h3>
          <small>{t.campaigns} run</small>
        </div>
        <div className="mk-stats">
          <Stat title="Ad spend">{money(t.spend)}</Stat>
          <Stat title="New MRR">{money(t.mrr)}</Stat>
          <Stat title="Est. ROI">{roi === null ? '—' : roi + '%'}</Stat>
        </div>
        <div className="mk-stats">
          <Stat title="Views">{count(t.views)}</Stat>
          <Stat title="Engaged">{count(t.engaged)}</Stat>
          <Stat title="Followers">{count(t.followers)}</Stat>
        </div>
        <div className="mk-stats">
          <Stat title="Signups">{count(t.signups)}</Stat>
          <Stat title="Paid users">{count(t.paid)}</Stat>
          <Stat title="Per signup">{t.signups ? money(t.spend / t.signups) : '—'}</Stat>
        </div>
        <small>
          Estimated first-month return compares revenue at signup with ad spend. It excludes churn, payroll and
          service costs.
        </small>
        <div className="mk-between">
          <h3>Activity</h3>
          <TimerReset />
        </div>
        {m.history.length === 0 && <p>Hiring, promotions and ad results will appear here.</p>}
        {m.history.map((item, i) => (
          <div className="mk-activity" key={i}>
            <small>{dateLabel(item.day)}</small>
            <span>{item.note}</span>
          </div>
        ))}
      </article>
    </>
  )
}

export function Marketing({ state: s, change, close, office, social }: Props) {
  const m = s.marketing ?? createMarketing()
  const [tab, go] = useState<Tab>(() => (m.drafts.length ? 'Approvals' : m.staff.length ? 'Strategy' : 'Team'))
  const act = (action: MarketingAction) => change((state) => manage(state, action))
  const Section = { Team, Strategy, Campaigns, Approvals, Insights }[tab]
  return (
    <section className="mk" aria-label="Marketing department">
      <header>
        <button className="mk-back" onClick={close} aria-label="Close marketing">
          <ArrowLeft />
        </button>
        <h2>
          <Megaphone />
          Marketing
        </h2>
        <span className="mk-finance">
          <Wallet />
          {s.founder.difficulty === 'sandbox' ? 'Unlimited' : money(s.cash)}
        </span>
        <span className="mk-salary">
          Payroll <b>{money(m.staff.reduce((v, p) => v + p.salary, 0))}/mo</b>
        </span>
        <button onClick={office}>
          <BriefcaseBusiness />
          Office
        </button>
        <button onClick={social}>
          <MessagesSquare />
          Social
        </button>
      </header>
      <nav>
        {tabs.map(([name, Icon]) => (
          <button key={name} onClick={() => go(name)} aria-label={name} aria-pressed={name === tab}>
            <Icon />
            {name}
            {name === 'Approvals' && m.drafts.length > 0 && <b>{m.drafts.length}</b>}
          </button>
        ))}
      </nav>
      <div className={'mk-body mk-' + tab} key={tab}>
        <Section s={s} m={m} act={act} go={go} />
      </div>
    </section>
  )
}
