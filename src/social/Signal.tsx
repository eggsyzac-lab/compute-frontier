import { useState, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Check,
  ChevronRight,
  Eye,
  Hash,
  Heart,
  Layers3,
  Mail,
  Megaphone,
  MessageCircle,
  Mic2,
  Radio,
  Repeat2,
  Send,
  Swords,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { dateLabel, money } from '../ui/shared'
import Mark from '../brand/Mark'
import { Previous } from '../lead/Trail'
import { Avatar } from '../ui/Identity'
import { raceFeed } from '../race/state'
import {
  account,
  ballotError,
  ballotPrice,
  identity,
  posted,
  quoteLab,
  quoteSource,
  reactToLab,
  readBulletin,
  seenBulletins,
  startBallot,
  watchLab,
  type Persona,
  type Service,
} from '../network'
import { labels, review, serviceFeed, type Bulletin } from '../network/wire'
import { channelUnread, creators, networks, readAlerts, totalFollowers, validHandle, type Network } from '.'
import './signal.css'

export type Screen = 'home' | 'alerts' | 'inbox' | 'rivals' | 'channel'
export type Scope = 'All' | 'Releases' | 'Following' | 'Reposts'
export type SignalState = {
  screen: Screen
  lab?: string
  id?: number
  scope?: Scope
}
type Props = {
  s: GameState
  change: (edit: (g: GameState) => void) => void
  close: () => void
  badge: (app: Network) => ReactNode
  go: (page: string, detail?: string) => void
  route: SignalState
  show: (route: SignalState) => void
  enter: (app: Network, popup?: 'post' | 'chat' | 'alerts', id?: number) => void
  parentFirst: boolean
  back: () => void
}
const number = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format
const tags: Scope[] = ['All', 'Releases', 'Following', 'Reposts']
const headlines: Record<Screen, string> = {
  home: 'Social',
  rivals: 'Lab wire',
  alerts: 'Notifications',
  inbox: 'Messages',
  channel: 'Feed',
}
const stamp = (s: GameState, day: number) => (s.day === day ? 'Today' : s.day - day + 'd ago')
const brief = (p: Bulletin) =>
  p.kind === 'release' ? p.model + ' has launched' : p.kind === 'teaser' ? 'Coming soon · ' + p.model : p.text
const rowLabel = (p: Bulletin) => p.name + ' · ' + brief(p)
const pollSummary = (s: GameState) => {
  const p = s.network?.wire?.poll
  return p
    ? p.votes !== undefined
      ? p.votes + ' / 1,000 votes'
      : 'Closes in ' + (p.day + 3 - s.day) + 'd'
    : ''
}
export function Signal(props: Props) {
  const {
    s,
    close,
    back,
    route: { screen },
    parentFirst,
  } = props
  return (
    <div className={'sig sig-' + screen}>
      <header>
        {screen === 'home' ? (
          <>
            <Previous />
            <Mark s={s} size={31} />
          </>
        ) : parentFirst ? (
          <Previous />
        ) : (
          <button data-phone-back="" aria-label="Back on phone" onClick={back}>
            <ArrowLeft />
          </button>
        )}
        <div>
          <h2>{headlines[screen]}</h2>
          {screen === 'home' ? <small>{s.founder.name}</small> : <small>Offline simulation</small>}
        </div>
        <span className="sig-fill" />
        {screen === 'home' && (
          <div className="sig-followers">
            <UsersRound />
            {number(totalFollowers(s.social) + (s.network?.members ?? 0))} followers
          </div>
        )}
        {screen === 'rivals' && <div className="sig-followers">Simulated posts and scores</div>}
        <span>{dateLabel(s.day)}</span>
        <button
          aria-label="Phone guide"
          onClick={() => props.go('academy', screen === 'rivals' ? '102' : '101')}
        >
          <BookOpen />
        </button>
        <button aria-label="Close social networks" onClick={close}>
          <X />
        </button>
      </header>
      {screen === 'home' ? (
        <Home {...props} />
      ) : screen === 'rivals' ? (
        <Wire {...props} />
      ) : (
        <Activity {...props} />
      )}
    </div>
  )
}

const palette = ['#7eebd0', '#ffcb87', '#a5c6ff', '#cfadff', '#ffad93', '#7cdef5']
function LabLogo({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .map((t) => t[0])
    .join('')
    .slice(0, 2)
  const hue = palette[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % palette.length]
  return (
    <span className="sig-logo" style={{ '--lab': hue } as CSSProperties} aria-hidden="true">
      {initials.length > 1 ? initials : name.slice(0, 2)}
    </span>
  )
}
const newAlerts = (s: GameState, p: Bulletin) =>
  p.id > (s.network?.wire?.seen ?? 0) &&
  s.network?.wire?.following.includes(p.name) &&
  !s.network?.wire?.opened?.includes(p.id)
function Home({ s, go, show, enter, badge }: Props) {
  const posts = raceFeed(s)
  const unread =
    networks.reduce((n, a) => n + s.social.channels[a].alerts.filter((p) => !p.read).length, 0) +
    posts.filter((p) => newAlerts(s, p)).length
  const messages = networks.reduce(
    (n, a) => n + s.social.channels[a].messages.filter((p) => !p.read).length,
    0,
  )
  const poll = s.network?.wire?.poll
  const appIcon = (Icon: LucideIcon, name: string, style: string, action: () => void, unread = 0) => (
    <button onClick={action} aria-label={name}>
      <span className={'sn-icon sig-icon-' + style}>
        <Icon />
        {unread > 0 && <em>{unread > 99 ? '99+' : unread}</em>}
      </span>
      {name}
    </button>
  )
  return (
    <div className="sig-home-body" data-nav-scroll="">
      <section className="sig-grid" aria-label="Phone apps">
        {networks.map((app) => {
          const count = channelUnread(s.social.channels[app])
          return (
            <button aria-label={app} key={app} onClick={() => enter(app)}>
              <span>
                {badge(app)}
                {!!count && <em>{count}</em>}
              </span>
              {app}
            </button>
          )
        })}
        {appIcon(Hash, 'Relay', 'relay', () => go('network', 'Relay'))}
        {appIcon(Radio, 'Lab wire', 'wire', () => show({ screen: 'rivals' }))}
        {appIcon(Mail, 'Messages', 'mail', () => show({ screen: 'inbox' }), messages)}
        {appIcon(Bell, 'Notifications', 'notify', () => show({ screen: 'alerts' }), unread)}
        {appIcon(Layers3, 'Social desk', 'desk', () => go('network'))}
        {appIcon(Megaphone, 'Marketing', 'market', () => go('marketing'), s.marketing?.drafts.length)}
      </section>
      <aside className="sig-widget">
        <button className="sig-widget-title" onClick={() => show({ screen: 'rivals' })}>
          <Radio /> Rival updates <span className="sig-fill" />
          <ChevronRight />
        </button>
        <div className="sig-highlights" data-nav-scroll="">
          {poll && (
            <button onClick={() => show({ screen: 'rivals', lab: poll.lab })}>
              <Swords />
              <div>
                <b>Community poll · {poll.lab}</b>
                <small>{pollSummary(s)}</small>
              </div>
            </button>
          )}
          {posts.slice(0, 5).map((p) => (
            <button key={p.id} onClick={() => show({ screen: 'rivals', id: p.id })}>
              <LabLogo name={p.name} />
              <div>
                <b>
                  {p.name} <time>{stamp(s, p.day)}</time>
                </b>
                <small>{brief(p)}</small>
              </div>
            </button>
          ))}
          {!posts.length && <p>Updates arrive as rivals launch, reprice or expand.</p>}
        </div>
        <div className="sig-links">
          <button onClick={() => go('personal')}>
            <Avatar size={23} avatar={s.founder.avatar} color={s.founder.color} />
            CEO
          </button>
          <button onClick={() => go('conference')}>
            <Mic2 />
            Conference
          </button>
        </div>
      </aside>
    </div>
  )
}

function Activity({ s, show, change, route, enter, badge }: Props) {
  const chats = route.screen === 'inbox'
  const posts = raceFeed(s)
  const watched = posts.filter((p) => s.network?.wire?.following.includes(p.name))
  const list: Array<{
    day: number
    unread: boolean
    title: string
    summary: string
    icon: ReactNode
    open: () => void
  }> = []
  if (!chats)
    for (const p of watched)
      list.push({
        day: p.day,
        unread: !!newAlerts(s, p),
        title: p.name,
        summary: brief(p),
        icon: <LabLogo name={p.name} />,
        open: () => {
          if (newAlerts(s, p)) change((g) => readBulletin(g, p.id))
          show({ screen: 'rivals', id: p.id })
        },
      })
  for (const app of networks) {
    const c = s.social.channels[app]
    if (chats) {
      for (const id of new Set(c.messages.map((m) => m.contact))) {
        const thread = c.messages.filter((m) => m.contact === id)
        list.push({
          day: thread[0].day,
          unread: thread.some((m) => !m.read),
          title: creators[id][0] + ' · ' + app,
          summary: thread[0].text,
          icon: badge(app),
          open: () => enter(app, 'chat', id),
        })
      }
    } else {
      for (const a of c.alerts) {
        const linked = c.posts.some((p) => p.id === a.postId)
        list.push({
          day: a.day,
          unread: !a.read,
          title: app,
          summary: a.text,
          icon: badge(app),
          open: () => {
            change((g) => {
              const item = g.social.channels[app].alerts.find(
                (f) => f.day === a.day && f.text === a.text && f.postId === a.postId,
              )
              if (item) item.read = true
            })
            if (linked) enter(app, 'post', a.postId)
            else enter(app, 'alerts')
          },
        })
      }
    }
  }
  const unread = list.filter((d) => d.unread).length
  const markAll = () =>
    change((g) => {
      if (!chats) seenBulletins(g, posts[0]?.id ?? 0)
      for (const app of networks) {
        if (chats)
          g.social.channels[app].messages.forEach((m) => {
            m.read = true
          })
        else readAlerts(g, app)
      }
    })
  return (
    <section className="sig-activity" data-nav-scroll="">
      <div className="sig-row">
        <b>{unread} unread</b>
        <button className="sn-secondary" disabled={!unread} onClick={markAll}>
          <Check />
          Mark all read
        </button>
      </div>
      {list
        .sort((a, b) => b.day - a.day)
        .map((p, i) => (
          <button className="sig-row" key={i} onClick={p.open}>
            {p.icon}
            <span className="sig-fill">
              <b>
                {p.title} {p.unread && <i />}
              </b>
              <small>{p.summary}</small>
            </span>
            <small>{stamp(s, p.day)}</small>
            <ChevronRight />
          </button>
        ))}
      {!list.length && (
        <div className="sn-empty">
          <Mail />{' '}
          {chats
            ? 'Join a channel and message a creator to start a conversation.'
            : 'Follow labs for their announcements or join an app for updates.'}
          <button
            className="sn-secondary"
            onClick={() => (chats ? enter('Pulse') : show({ screen: 'rivals' }))}
          >
            {chats ? 'Open Pulse' : 'Browse labs'}
          </button>
        </div>
      )}
    </section>
  )
}

export function Spotlight({ s, app, open }: { s: GameState; app: Service; open: (id: number) => void }) {
  const posts = raceFeed(s)
  const p = serviceFeed(posts, app)[0] ?? posts[0]
  if (!p) return null
  return (
    <button className="sig-spotlight" onClick={() => open(p.id)}>
      <LabLogo name={p.name} />
      <div>
        <small>Lab wire · {labels[p.kind]} · Simulation</small>
        <b>{rowLabel(p)}</b>
      </div>
      <ChevronRight />
    </button>
  )
}

function Wire({ s, route, change, show, go }: Props) {
  const { lab, id, scope = 'All' } = route
  const w = s.network?.wire
  const posts = raceFeed(s)
  const items = posts.filter(
    (p) =>
      (!lab || p.name === lab) &&
      (scope === 'All' ||
        (scope === 'Releases' && ['release', 'patch', 'teaser'].includes(p.kind)) ||
        (scope === 'Following' && w?.following.includes(p.name)) ||
        (scope === 'Reposts' && w?.reactions.find((x) => x.id === p.id)?.boost)),
  )
  const p = items.find((row) => row.id === id) ?? items[0]
  const pane = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const list = pane.current
    const current = list?.querySelector<HTMLElement>('button[aria-pressed=true]')
    if (list && current) {
      const top = current.offsetTop - list.offsetTop
      if (top < list.scrollTop) list.scrollTop = top
      if (top + current.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = top + current.offsetHeight - list.clientHeight
      if (list.scrollWidth > list.clientWidth) list.scrollLeft = current.offsetLeft - list.offsetLeft
    }
  }, [p?.id, scope, lab])
  const names = Array.from(
    new Set([
      ...s.rivals.map((r) => r.name),
      ...posts.map((r) => r.name),
      ...(w?.following ?? []),
      ...(lab ? [lab] : []),
    ]),
  ).sort()
  const poll = w?.poll
  const branch = (detail: Partial<SignalState>) => show({ screen: 'rivals', ...detail })
  return (
    <div className="sig-journal">
      <aside>
        <div className="sig-switch">
          <select
            aria-label="Lab timeline"
            value={lab ?? ''}
            onChange={(e) => branch({ lab: e.target.value || undefined })}
          >
            <option value="">All labs</option>
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <select
            aria-label="Filter updates"
            value={scope}
            onChange={(e) => branch({ lab, scope: e.target.value as Scope })}
          >
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div ref={pane} className="sig-updates" data-nav-scroll="" key={scope + lab}>
          {items.map((row) => (
            <button key={row.id} aria-pressed={row === p} onClick={() => branch({ scope, lab, id: row.id })}>
              <LabLogo name={row.name} />
              <div className="sig-fill">
                <b>{row.name}</b>
                <small>
                  {labels[row.kind]} · {stamp(s, row.day)}
                </small>
                <span>{brief(row)}</span>
              </div>
            </button>
          ))}
          {!items.length && (
            <p className="sn-empty">
              {scope === 'Following'
                ? 'Follow a lab to see its updates here.'
                : scope === 'Reposts'
                  ? 'Repost an update to add it here.'
                  : 'No recent updates here.'}
              <button className="sn-secondary" onClick={() => branch({})}>
                See all updates
              </button>
            </p>
          )}
        </div>
      </aside>
      <article data-nav-scroll="" key={p?.id ?? lab}>
        {poll && (
          <div className="sig-ballot-result">
            <Swords />
            <span className="sig-fill">
              {poll.model} vs {poll.rival}
              <small>
                {pollSummary(s)}
                {poll.votes !== undefined &&
                  (poll.votes > 500
                    ? ' · Won · +2 trust'
                    : poll.votes === 500
                      ? ' · Draw'
                      : ' · Lost · −2 trust')}
              </small>
            </span>
            <button onClick={() => go('network', 'Insights')}>
              Results <ArrowUpRight />
            </button>
          </div>
        )}
        {p ? (
          <Story s={s} p={p} change={change} go={go} show={show} />
        ) : lab ? (
          <div className="sn-empty">
            <b>{lab}</b>
            <Watch s={s} change={change} name={lab} />
            <button className="sn-secondary" onClick={() => go('race', lab)}>
              Compare models
            </button>
          </div>
        ) : (
          <div className="sn-empty">
            <Radio />
            See launch announcements, follow competitors and test your model with a community poll.
          </div>
        )}
      </article>
    </div>
  )
}

function Watch({ s, change, name }: Pick<Props, 's' | 'change'> & { name: string }) {
  const following = s.network?.wire?.following.includes(name)
  return (
    <button className="sn-follow" aria-pressed={!!following} onClick={() => change((d) => watchLab(d, name))}>
      {following ? <Check /> : <Bell />}
      {following ? 'Following' : 'Follow'}
    </button>
  )
}

function Story({ s, p, change, go, show }: Pick<Props, 's' | 'change' | 'go' | 'show'> & { p: Bulletin }) {
  const [action, act] = useState<'reply' | 'quote' | 'poll' | undefined>()
  const [status, notify] = useState('')
  const [publication, postedAs] = useState<Persona>()
  const form = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (action || status) form.current?.scrollIntoView({ block: 'nearest' })
  }, [action, status])
  const reactions = s.network?.wire?.reactions.find((r) => r.id === p.id)
  const report = review(s, p)
  const live = s.models.find((m) => m.id === s.liveId)
  const lab = s.rivals.find((r) => r.name === p.name)
  const requirePulse = !s.social.channels.Pulse.account
  const explain = ballotError(s, p.name)
  const available = lab && live && s.liveId
  const toggle = (which: typeof action) => {
    act(action === which ? undefined : which)
    notify('')
    postedAs(undefined)
  }
  const handle = p.name.replace(/[^a-z\d]/gi, '').toLowerCase()
  const showElo = p.kind !== 'teaser' && p.kind !== 'delay'
  return (
    <>
      <div className="sig-row sig-author">
        <button className="sig-fill" onClick={() => show({ screen: 'rivals', lab: p.name })}>
          <LabLogo name={p.name} />
          <div>
            <b>
              {p.name} <BadgeCheck />
            </b>
            <small>
              @{handle} · {dateLabel(p.day)}
            </small>
          </div>
        </button>
        <Watch s={s} change={change} name={p.name} />
      </div>
      <p className="sig-body">{p.text}</p>
      <div className="sig-spec">
        <span>
          <small>{labels[p.kind]}</small>
          <b>{p.model}</b>
        </span>
        {showElo ? (
          <>
            <span>
              <small>Arena</small>
              <b>{p.elo}</b>
            </span>
            <span>
              <small>Monthly</small>
              <b>{money(p.price)}</b>
            </span>
          </>
        ) : p.due ? (
          <span>
            <small>Expected</small>
            <b>{dateLabel(p.due)}</b>
          </span>
        ) : null}
        {lab && (
          <button onClick={() => go('race', p.name)}>
            Compare <ArrowUpRight />
          </button>
        )}
      </div>
      <div className="sn-react">
        <button
          aria-label="Like announcement"
          aria-pressed={!!reactions?.heart}
          onClick={() => change((g) => reactToLab(g, p.id, 'heart'))}
        >
          <Heart fill={reactions?.heart ? 'currentColor' : 'none'} />
          {number(report.likes + Number(!!reactions?.heart))}
        </button>
        <button aria-label="Reply" aria-pressed={action === 'reply'} onClick={() => toggle('reply')}>
          <MessageCircle />
          Reply
        </button>
        <button
          aria-label="Repost announcement"
          aria-pressed={!!reactions?.boost}
          onClick={() => change((g) => reactToLab(g, p.id, 'boost'))}
        >
          <Repeat2 />
          {number(report.shares + Number(!!reactions?.boost))}
        </button>
        <span>
          <Eye />
          {number(report.views)}
        </span>
      </div>
      <div className="sig-row sig-tools">
        <button onClick={() => toggle('quote')} aria-pressed={action === 'quote'}>
          <Send />
          Quote on Pulse
        </button>
        <button onClick={() => toggle('poll')} aria-pressed={action === 'poll'}>
          <Swords />
          Blind poll
        </button>
      </div>
      <div ref={form}>
        {action === 'poll' ? (
          <div className="sig-respond">
            <b>{available ? live.name + ' vs ' + lab.model : 'Community poll'}</b>
            <p>
              Test today’s models with 1,000 voters. Arena scores, monthly prices and three days of uptime
              influence the vote. Win two trust points and new signups or risk losing two trust points. One
              poll per 14 days.
            </p>
            {explain ? (
              <small>{explain}</small>
            ) : (
              <button
                className="sn-primary"
                onClick={() => {
                  change((g) => startBallot(g, p.name))
                  act(undefined)
                  notify('Poll open. Resume for three days to get the results.')
                }}
              >
                Open poll · {money(ballotPrice)}
              </button>
            )}
            {requirePulse && !!s.liveId && <Join s={s} who="company" change={change} />}
          </div>
        ) : action ? (
          <Response
            key={action}
            s={s}
            p={p}
            quote={action === 'quote'}
            change={change}
            finish={(message, who) => {
              act(undefined)
              notify(message)
              postedAs(who)
            }}
          />
        ) : null}
        {status && (
          <div className="sig-status sig-row" role="status">
            {status}
            {publication && (
              <button
                className="sn-secondary"
                onClick={() => go('network', 'desk/Pulse/' + publication + '/Showcase/0/1')}
              >
                View quote <ArrowUpRight />
              </button>
            )}
          </div>
        )}
      </div>
      {reactions?.comments.map((r, i) => (
        <div className="sig-review" key={i}>
          <b>@{identity(s, 'Pulse', r.who)?.handle}</b> {r.text}
        </div>
      ))}
      <div className="sig-review">
        <b>
          {creators[report.author][0]} <span>· {creators[report.author][2]}</span>
        </b>
        {report.text}
      </div>
      <small>Posts, reviews, votes and scores are fictional events in your game.</small>
    </>
  )
}

function Response({
  s,
  p,
  quote,
  change,
  finish,
}: Pick<Props, 's' | 'change'> & {
  p: Bulletin
  quote: boolean
  finish: (s: string, who?: Persona) => void
}) {
  const [who, set] = useState<Persona>(s.network?.ceo && !s.social.channels.Pulse.account ? 'ceo' : 'company')
  const [text, edit] = useState('')
  const person = identity(s, 'Pulse', who)
  const taken = quote && posted(s, 'Pulse', who)
  const limit = quote ? 279 - quoteSource(p).length : 160
  return (
    <div className="sig-respond">
      <div className="sig-row">
        <b>
          {quote ? 'Quote' : 'Reply'} as {person ? '@' + person.handle : ''}
        </b>
        <select aria-label="Respond as" value={who} onChange={(e) => set(e.target.value as Persona)}>
          <option value="company">Company</option>
          <option value="ceo">CEO</option>
        </select>
      </div>
      {person ? (
        <>
          {quote && <small style={{ whiteSpace: 'pre-line' }}>{quoteSource(p)}</small>}
          {taken ? (
            <small>Already posted as this account today. Pick your other profile or resume for a day.</small>
          ) : (
            <>
              <textarea
                aria-label="Response text"
                rows={2}
                maxLength={limit}
                value={text}
                onChange={(e) => edit(e.target.value)}
                placeholder={'What do you think of ' + p.model + '?'}
              />
              <button
                className="sn-primary"
                disabled={!text.trim()}
                onClick={() => {
                  change((g) => {
                    if (quote) quoteLab(g, p, who, text)
                    else reactToLab(g, p.id, 'reply', who, text)
                  })
                  finish(quote ? 'Published on Pulse.' : 'Reply added.', quote ? who : undefined)
                }}
              >
                <Send />
                {quote ? 'Publish on Pulse' : 'Send reply'}
              </button>
            </>
          )}
        </>
      ) : (
        <Join key={who} s={s} who={who} change={change} />
      )}
    </div>
  )
}
function Join({ s, who, change }: Pick<Props, 's' | 'change'> & { who: Persona }) {
  const [handle, name] = useState('')
  const another =
    who === 'ceo'
      ? networks.some((app) => identity(s, app, 'company')?.handle.toLowerCase() === handle.toLowerCase())
      : s.network?.ceo?.handle.toLowerCase() === handle.toLowerCase()
  return (
    <>
      <small>Join Pulse in your game with a unique handle. Use 2–22 letters, numbers or underscores.</small>
      <input
        className="sn-field"
        value={handle}
        maxLength={22}
        aria-label="Pulse handle"
        placeholder="Choose handle"
        onChange={(e) => name(e.target.value.trim().replace(/^@/, ''))}
      />
      {!!handle && (!validHandle(handle) || another) && <small>Choose another handle.</small>}
      <button
        className="sn-primary"
        disabled={!validHandle(handle) || another}
        onClick={() => change((g) => account(g, 'Pulse', who, handle, ''))}
      >
        Create {who === 'ceo' ? 'CEO' : 'company'} profile
      </button>
    </>
  )
}
