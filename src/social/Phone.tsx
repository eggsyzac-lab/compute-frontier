import {
  createContext,
  useContext,
  useRef,
  useState,
  useLayoutEffect,
  useEffect,
  type CSSProperties,
  type ReactNode,
} from 'react'
import {
  Activity,
  ArrowLeft,
  AtSign,
  BadgeCheck,
  Bell,
  BriefcaseBusiness,
  Camera,
  Check,
  ChevronRight,
  CirclePlay,
  Clapperboard,
  Eye,
  Flame,
  Heart,
  Layers3,
  Mail,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Pause,
  PenLine,
  Play,
  Repeat2,
  Send,
  Sparkles,
  User,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import type { GameState } from '../sim/types'
import { ArtCovered, Artwork } from '../media/Artwork'
import { Avatar, Logo } from '../ui/Identity'
import { dateLabel } from '../ui/shared'
import {
  channelUnread,
  comment,
  creators,
  follow,
  interact,
  message,
  networks,
  official,
  profile,
  publish,
  readAlerts,
  readChat,
  subjects,
  totalFollowers,
  validHandle,
  type Channel,
  type Network,
  type Post,
  type Subject,
} from '.'
import './phone.css'
import { Signal, Spotlight, type SignalState } from './Signal'
import { raceFeed } from '../race/state'
import { Trail, Previous } from '../lead/Trail'

type Props = {
  state: GameState
  change: (fn: (s: GameState) => void) => void
  close: () => void
  detail?: string
  go: (key: string, detail?: string) => void
  desk?: () => void
  marketing?: () => void
}
type Filter = 'For you' | 'Following' | 'Mentions' | 'Profile' | 'Trending'
type Popup = 'account' | 'compose' | 'alerts' | 'messages' | 'chat' | 'person' | 'post' | 'media'
type Ready = {
  s: GameState
  report: (id: number) => void
  change: Props['change']
  app: Network
  c: Channel
  visit: (target: Popup, id?: number) => void
  dismiss: () => void
  back: () => void
  filter: (tab: Filter) => void
  guarded: (fn: () => void) => void
}
const PhoneContext = createContext<Ready | null>(null)
const usePhone = () => useContext(PhoneContext)!
const brand: Record<Network, [LucideIcon, string, string, string]> = {
  Pulse: [Activity, '#69d0ff', '#167ccc', 'News and updates'],
  Frame: [Camera, '#ff90bc', '#9c3ad8', 'Photo gallery'],
  Loop: [Clapperboard, '#50edd8', '#008893', 'Short videos'],
  Streamly: [CirclePlay, '#ff8e89', '#d93151', 'Video reviews'],
  Threadline: [MessagesSquare, '#ffb56d', '#e76834', 'Discussions'],
  Connect: [BriefcaseBusiness, '#9baaff', '#4655df', 'Professional network'],
}
const avatarColors = ['#7bd5fd', '#bca2ff', '#ffae81', '#89e3bf', '#f99dc3', '#8eabff']
// Formatting a full timeline should instantiate one formatter, not one per count.
const number = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format
const since = (s: GameState, day: number) => (day === s.day ? 'Today' : s.day - day + 'd')
const video = (app: Network) => app === 'Loop' || app === 'Streamly'
const visual = (app: Network) => video(app) || app === 'Frame'
const meta = (author: number) => creators[author]
const soon = 'Play another day to publish again.'
function Badge({ app }: { app: Network }) {
  const [Icon] = brand[app]
  return (
    <span className={'sn-icon sn-icon-' + app}>
      <Icon size={20} />
    </span>
  )
}

function Portrait({ author, size = 36 }: { author: number; size?: number }) {
  const { c, s } = usePhone()
  if (author === official)
    return <Logo size={size} color={s.founder.color} logo={c.account?.logo ?? s.founder.logo} />
  return (
    <Avatar size={size} avatar={author % 6} color={avatarColors[(author + Math.floor(author / 6)) % 6]} />
  )
}
function Identity({ author, day, ceo }: { author: number; day?: number; ceo?: boolean }) {
  const { s, c, visit, filter } = usePhone()
  const own = author === official
  return (
    <button className="sn-by" onClick={() => (own ? filter('Profile') : visit('person', author))}>
      {ceo ? (
        <Avatar size={36} avatar={s.founder.avatar} color={s.founder.color} />
      ) : (
        <Portrait author={author} />
      )}
      <span>
        <b>
          {ceo ? s.founder.ceo + ' · CEO' : own ? s.founder.name : meta(author)[0]}
          {(own ? ceo || c.followers >= 1000 : author % 3 === 0) && <BadgeCheck size={14} />}
        </b>
        <small>
          @{own ? c.account?.handle : meta(author)[1]}
          {day && ' · ' + since(s, day)}
        </small>
      </span>
    </button>
  )
}
function Following({ author }: { author: number }) {
  const { c, change, app, guarded } = usePhone()
  const active = c.following.includes(author)
  return (
    <button
      className="sn-follow"
      aria-pressed={active}
      onClick={() => guarded(() => change((g) => follow(g, app, author)))}
    >
      {active ? (
        <>
          <Check /> Following
        </>
      ) : (
        'Follow'
      )}
    </button>
  )
}
function Reactions({ p, detail = false }: { p: Post; detail?: boolean }) {
  const { app, guarded, change, visit } = usePhone()
  return (
    <div className="sn-react">
      <button
        aria-label="Like"
        aria-pressed={p.liked}
        onClick={() => guarded(() => change((g) => interact(g, app, p.id, 'liked')))}
      >
        <Heart fill={p.liked ? 'currentColor' : 'none'} />
        {number(p.likes + Number(p.liked))}
      </button>
      <button
        aria-label="Comments"
        onClick={() => {
          if (detail) document.getElementById('sn-reply')?.focus()
          else visit('post', p.id)
        }}
      >
        <MessageCircle />
        {p.comments.length}
      </button>
      <button
        aria-label="Repost"
        aria-pressed={p.reposted}
        onClick={() => guarded(() => change((g) => interact(g, app, p.id, 'reposted')))}
      >
        <Repeat2 />
        {number(p.shares + Number(p.reposted))}
      </button>
      <span>
        <Eye />
        {number(p.views)}
      </span>
    </div>
  )
}

function Media({ p, large = false }: { p: Post; large?: boolean }) {
  const { app, visit } = usePhone()
  const [playing, play] = useState(true)
  const clip = video(app)
  return (
    <div className={'sn-media' + (large ? ' sn-theater' : '')}>
      <button
        className="sn-image"
        aria-label={large ? 'Toggle playback' : 'Open creation'}
        disabled={large && !clip}
        onClick={() => (large ? play(!playing) : visit('media', p.id))}
      >
        <Artwork seed={p.id} prompt={p.subject!} animated={clip && playing} preview={!large} />
        {clip && (
          <span className="sn-play">
            {large && playing ? <Pause /> : <Play />}
            {large ? (playing ? 'Pause' : 'Resume') : app === 'Loop' ? 'Loop' : 'Review'}
          </span>
        )}
      </button>
      {large && <div className="sn-screen-caption">{p.text}</div>}
    </div>
  )
}

function Card({ p, detail = false }: { p: Post; detail?: boolean }) {
  const { visit, app } = usePhone()
  const own = p.author === official
  const frame = app === 'Frame' && !detail
  const clip = app === 'Loop' && !detail
  const movie = app === 'Streamly' && !detail
  const art = p.subject ? <Media p={p} /> : null
  return (
    <article
      className={
        'sn-post' +
        (detail ? ' sn-detail' : '') +
        (frame ? ' sn-frame' : '') +
        (clip ? ' sn-clip' : '') +
        (movie ? ' sn-film' : '')
      }
    >
      {(frame || clip || movie) && art}
      <div className="sn-copy">
        {app === 'Threadline' && (
          <div className="sn-topic">
            <MessagesSquare />
            t/{p.tag}
          </div>
        )}
        <div className="sn-row">
          <Identity author={p.author} day={p.day} ceo={own && p.tag === 'FounderLive'} />
          {!own && !frame && <Following author={p.author} />}
          {own && <span className="sn-company">Official</span>}
        </div>
        <button
          className="sn-caption"
          onClick={() => (detail ? document.getElementById('sn-reply')?.focus() : visit('post', p.id))}
        >
          {p.text}
          {!own && !frame && !clip && !movie && app !== 'Threadline' && <span> #{p.tag}</span>}
        </button>
        {!frame && !clip && !movie && art}
        <Reactions p={p} detail={detail} />
      </div>
    </article>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="sn-empty">
      <Layers3 />
      {children}
    </div>
  )
}

function Timeline({ selected }: { selected: Filter }) {
  const { c, visit, s, app, report } = usePhone()
  const mine = selected === 'Profile'
  const stories =
    selected === 'Trending'
      ? [...c.posts].sort((a, b) => b.likes - a.likes)
      : c.posts.filter((p) =>
          mine
            ? p.author === official || p.reposted
            : selected === 'Following'
              ? c.following.includes(p.author)
              : selected === 'Mentions'
                ? p.mentions
                : true,
        )
  return (
    <>
      {selected === 'For you' && <Spotlight s={s} app={app} open={report} />}
      {mine && c.account && (
        <article className="sn-bio">
          <div className="sn-row">
            <Identity author={official} />
            <button className="sn-secondary" onClick={() => visit('account')}>
              Edit profile
            </button>
          </div>
          <p>{c.account.bio || s.founder.mission}</p>
          <div className="sn-row">
            <b>{number(c.followers)} followers</b>
            <b>{c.following.length} following</b>
            <b>{number(c.conversions)} signups</b>
          </div>
        </article>
      )}
      <div className={'sn-feed sn-feed-' + app}>
        {stories.map((p) => (
          <Card key={p.id} p={p} />
        ))}
      </div>
      {!stories.length && (
        <Empty>
          {mine
            ? 'Posts and reposts will appear here.'
            : selected === 'Mentions'
              ? s.liveId
                ? 'Play another day for reactions to your launch.'
                : 'Launch a model to see what people make with it.'
              : 'Follow creators to build your own feed.'}
        </Empty>
      )}
    </>
  )
}

function Sidebar() {
  const { s, c, app, visit, filter } = usePhone()
  const trending = [...c.posts].sort((a, b) => b.likes - a.likes).slice(0, 3)
  return (
    <aside className="sn-right" data-nav-scroll="">
      <div className="sn-brand-box">
        <div className="sn-brand-line">
          <Portrait author={official} size={38} />
          <div>
            <b>{s.founder.name}</b>
            <small>{c.account ? '@' + c.account.handle : 'On ' + app}</small>
          </div>
        </div>
        {c.account ? (
          <>
            <button className="sn-account-line" onClick={() => filter('Profile')}>
              <span>
                <b>{number(c.followers)}</b> followers
              </span>
              <ChevronRight size={16} />
            </button>
            <button className="sn-primary" onClick={() => visit('compose')} disabled={c.lastPost === s.day}>
              <PenLine />
              {c.lastPost === s.day ? 'Posted today' : 'New post'}
            </button>
            <div className="sn-conversions">
              {c.lastPost === s.day ? soon : number(c.conversions) + ' total signups'}
            </div>
          </>
        ) : (
          <>
            <p>Post as your company and grow your audience on {app}.</p>
            <button className="sn-primary" onClick={() => visit('account')}>
              Create account
            </button>
          </>
        )}
      </div>
      <div className="sn-trending">
        <button className="sn-row" onClick={() => filter('Trending')}>
          <b>
            <Flame /> Trending
          </b>
          <ChevronRight size={16} />
        </button>
        {trending.map((p) => (
          <button className="sn-trend" key={p.id} onClick={() => visit('post', p.id)}>
            <span>{p.text}</span>
            <small>{number(p.likes)} likes</small>
          </button>
        ))}
      </div>
    </aside>
  )
}

function Account() {
  const { s, c, app, change, dismiss } = usePhone()
  const [handle, setHandle] = useState(
    c.account?.handle ||
      s.founder.name
        .replace(/[^a-z0-9_]/gi, '')
        .toLowerCase()
        .slice(0, 22),
  )
  const [bio, setBio] = useState(c.account?.bio ?? s.founder.mission.slice(0, 120))
  const [logo, setLogo] = useState(c.account?.logo ?? s.founder.logo)
  const valid = validHandle(handle) && s.network?.ceo?.handle.toLowerCase() !== handle.toLowerCase()
  return (
    <form
      className="sn-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        change((g) => profile(g, app, { handle, bio, logo }))
        dismiss()
      }}
    >
      <label>
        Username on {app}
        <span className="sn-field">
          <AtSign size={16} />
          <input
            aria-label="Username"
            maxLength={22}
            value={handle}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setHandle(e.currentTarget.value.trim().replace(/^@/, ''))}
          />
        </span>
      </label>
      {!valid && <small>Choose an available name with 2–22 letters, digits or underscores.</small>}
      <label>
        Bio
        <textarea value={bio} maxLength={120} rows={2} onChange={(e) => setBio(e.currentTarget.value)} />
      </label>
      <div>Profile picture</div>
      <div className="sn-choices">
        {[0, 1, 2, 3, 4, 5].map((no) => (
          <button
            key={no}
            type="button"
            aria-label={'Logo ' + (no + 1)}
            aria-pressed={logo === no}
            onClick={() => setLogo(no)}
          >
            <Logo size={28} color={s.founder.color} logo={no} />
          </button>
        ))}
      </div>
      <button className="sn-primary" type="submit" disabled={!valid}>
        {c.account ? 'Save profile' : 'Join ' + app}
      </button>
      <small>This is a simulated account. Posts stay in your offline save.</small>
    </form>
  )
}

function Compose() {
  const { s, c, app, change, filter } = usePhone()
  const [text, setText] = useState('')
  const [subject, setSubject] = useState<Subject | null>(visual(app) ? subjects[0] : null)
  const live = s.models.find((m) => m.id === s.liveId)
  const eligible = !!text.trim() && c.lastPost < s.day
  return (
    <form
      className="sn-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!eligible) return
        change((g) => publish(g, app, text, subject))
        filter('For you')
        document.querySelector('.sn-scroll')?.scrollTo({ top: 0 })
      }}
    >
      <div className="sn-row">
        <b>@{c.account?.handle}</b>
        <small>{text.length} / 280</small>
      </div>
      <textarea
        value={text}
        maxLength={280}
        aria-label="Post text"
        placeholder={'Share an update from ' + s.founder.name + '…'}
        rows={3}
        onChange={(e) => setText(e.currentTarget.value)}
      />
      {live && (
        <button
          type="button"
          className="sn-secondary"
          onClick={() => setText((old) => (old + ' ' + live.name).trim().slice(0, 280))}
        >
          Add {live.name}
        </button>
      )}
      <label className="sn-row">
        {video(app) ? 'Animated clip' : 'Artwork'}
        <select
          aria-label="Artwork"
          value={subject || ''}
          onChange={(e) => setSubject((e.currentTarget.value || null) as Subject | null)}
        >
          {!visual(app) && <option value="">Text only</option>}
          {subjects.map((t) => (
            <option key={t} value={t}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </option>
          ))}
        </select>
      </label>
      {subject && (
        <div className="sn-preview">
          <Artwork prompt={subject} seed={s.social.nextId} animated={video(app)} />
        </div>
      )}
      <button className="sn-primary" type="submit" disabled={!eligible}>
        <Send /> Publish to {app}
      </button>
      <small>One post per network each day. Resume the game to see reactions.</small>
    </form>
  )
}

function Alerts() {
  const { c, s, visit } = usePhone()
  return (
    <div className="sn-items">
      {c.alerts.map((a, i) => {
        const linked = c.posts.some((p) => p.id === a.postId)
        return (
          <button className="sn-row" key={i} disabled={!linked} onClick={() => visit('post', a.postId)}>
            <Bell />
            <span>
              {a.text}
              <small>{since(s, a.day)}</small>
            </span>
            {linked && <ChevronRight />}
          </button>
        )
      })}
      {!c.alerts.length && <Empty>Your activity will appear here.</Empty>}
    </div>
  )
}
function Inbox() {
  const { c, visit } = usePhone()
  const conversations = Array.from(new Set(c.messages.map((m) => m.contact)))
  return (
    <div className="sn-items">
      {conversations.map((id) => {
        const latest = c.messages.find((m) => m.contact === id)!
        const unread = c.messages.some((m) => m.contact === id && !m.read)
        return (
          <button className="sn-row" key={id} onClick={() => visit('chat', id)}>
            <Portrait author={id} />
            <span>
              {meta(id)[0]} {unread && <i />}
              <small>{latest.text}</small>
            </span>
            <ChevronRight />
          </button>
        )
      })}
      <small>Open a creator’s profile to start another conversation.</small>
    </div>
  )
}
function Reply({
  action,
  limit,
  placeholder,
}: {
  action: (text: string) => void
  limit: number
  placeholder: string
}) {
  const { c, visit } = usePhone()
  const [text, setText] = useState('')
  if (!c.account)
    return (
      <button className="sn-primary" onClick={() => visit('account')}>
        Create account to reply
      </button>
    )
  return (
    <form
      className="sn-reply"
      onSubmit={(e) => {
        e.preventDefault()
        if (!text.trim()) return
        action(text)
        setText('')
      }}
    >
      <input
        id="sn-reply"
        maxLength={limit}
        value={text}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(e) => setText(e.currentTarget.value)}
      />
      <button className="sn-primary" type="submit" aria-label="Send" disabled={!text.trim()}>
        <Send />
      </button>
    </form>
  )
}
function Chat({ author }: { author: number }) {
  const { c, s, change, app } = usePhone()
  const thread = c.messages.filter((m) => m.contact === author)
  return (
    <>
      <div className="sn-chat">
        {thread.map((m, i) => (
          <div className={m.sent ? 'sn-outgoing' : ''} key={thread.length - i}>
            {m.text}
            <small>{since(s, m.day)}</small>
          </div>
        ))}
        {!thread.length && <small>Say hello to @{meta(author)[1]}.</small>}
      </div>
      <Reply
        action={(text) => change((g) => message(g, app, author, text))}
        limit={180}
        placeholder="Write a message"
      />
    </>
  )
}
function Discussion({ p }: { p: Post }) {
  const { s, c, app, change, visit } = usePhone()
  const thread = useRef<HTMLDivElement>(null)
  return (
    <>
      <Card p={p} detail />
      <div className="sn-comments" ref={thread}>
        {p.comments.map((r, i) => (
          <div key={i}>
            <button onClick={() => r.author >= 0 && visit('person', r.author)}>
              {r.author === -2 ? (
                <Avatar avatar={s.founder.avatar} color={s.founder.color} size={28} />
              ) : (
                <Portrait author={r.author} size={28} />
              )}
            </button>
            <span>
              <b>
                @
                {r.author === -2
                  ? s.network?.ceo?.handle || s.founder.ceo
                  : r.author === official
                    ? c.account?.handle
                    : meta(r.author)[1]}
              </b>
              {r.text}
            </span>
          </div>
        ))}
      </div>
      <Reply
        action={(text) => {
          change((g) => comment(g, app, p.id, text))
          requestAnimationFrame(() => thread.current?.lastElementChild?.scrollIntoView({ block: 'center' }))
        }}
        limit={160}
        placeholder="Write a reply"
      />
    </>
  )
}
function Creator({ id }: { id: number }) {
  const { c, guarded, visit } = usePhone()
  return (
    <>
      <div className="sn-bio">
        <div className="sn-row">
          <Identity author={id} />
          <Following author={id} />
        </div>
        <p>{meta(id)[2]}</p>
        <button className="sn-primary" onClick={() => guarded(() => visit('chat', id))}>
          <Mail /> Message
        </button>
      </div>
      <div className="sn-feed">
        {c.posts
          .filter((p) => p.author === id)
          .map((p) => (
            <Card key={p.id} p={p} />
          ))}
      </div>
    </>
  )
}

type Overlay = { kind: Popup; id: number }
function Dialog({ entry, showBack }: { entry: Overlay; showBack: boolean }) {
  const { c, app, back, dismiss } = usePhone()
  const { kind, id } = entry
  const title: Record<Popup, string> = {
    account: c.account ? 'Edit profile' : 'Create account',
    compose: 'New post',
    alerts: 'Notifications',
    messages: 'Messages',
    chat: meta(id)?.[0],
    person: 'Creator profile',
    post: 'Discussion',
    media: video(app) ? 'Watch clip' : 'View artwork',
  }
  const post = c.posts.find((p) => p.id === id)
  return (
    <div
      className="sn-shade"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title[kind]}
        className={'sn-dialog sn-modal-' + kind}
      >
        <div className="sn-bar">
          {showBack && (
            <button data-phone-back="" aria-label="Back" onClick={back}>
              <ArrowLeft />
            </button>
          )}
          <h3>{title[kind]}</h3>
          <button data-phone-back={showBack ? undefined : ''} aria-label="Close dialog" onClick={dismiss}>
            <X />
          </button>
        </div>
        <div data-nav-scroll="" className="sn-inner">
          {kind === 'account' && <Account />}
          {kind === 'compose' && <Compose />}
          {kind === 'alerts' && <Alerts />}
          {kind === 'messages' && <Inbox />}
          {kind === 'chat' && <Chat author={id} />}
          {kind === 'person' && <Creator id={id} />}
          {kind === 'post' && post && <Discussion p={post} />}
          {kind === 'media' && post && <Media p={post} large />}
        </div>
      </section>
    </div>
  )
}

type Location = {
  route: SignalState
  app: Network
  selected: Filter
  stack: Overlay[]
  scroll?: number[]
  history?: Location[]
}
function initialLocation(detail: string | undefined, s: GameState): Location {
  const base: Location = { route: { screen: 'home' }, app: 'Pulse', selected: 'For you', stack: [] }
  if (!detail) return base
  if (networks.includes(detail as Network))
    return { ...base, route: { screen: 'channel' }, app: detail as Network }
  if (/^wire\/\d+$/.test(detail)) return { ...base, route: { screen: 'rivals', id: Number(detail.slice(5)) } }
  if (detail === 'inbox' || detail === 'alerts' || detail === 'rivals')
    return { ...base, route: { screen: detail } }
  if (s.rivals.some((r) => r.name === detail) || raceFeed(s).some((p) => p.name === detail))
    return { ...base, route: { screen: 'rivals', lab: detail } }
  if (detail.startsWith('phone:')) {
    try {
      const loc = JSON.parse(detail.slice(6)) as Location
      if (
        networks.includes(loc.app) &&
        Array.isArray(loc.stack) &&
        ['channel', 'home', 'inbox', 'alerts', 'rivals'].includes(loc.route.screen)
      )
        return loc
    } catch {
      /* Fall back to the phone home screen. */
    }
  }
  return base
}
export function Phone({ state: s, change, close, marketing, desk, go, detail }: Props) {
  const [start] = useState(() => initialLocation(detail, s))
  const [app, setApp] = useState<Network>(start.app)
  const [selected, setSelected] = useState<Filter>(start.selected)
  const [stack, setStack] = useState<Overlay[]>(start.stack)
  const [route, setRoute] = useState<SignalState>(start.route)
  const trail = useRef<Location[]>(start.history ?? [])
  const restore = useRef<number[]>([])
  const externalBack = useContext(Trail)
  const parentFirst = !!externalBack && !trail.current.length
  function show(next: SignalState) {
    if (route.screen !== next.screen) {
      trail.current = [
        ...trail.current.slice(-5),
        {
          route,
          app,
          selected,
          stack,
          scroll: Array.from(document.querySelectorAll('.sn [data-nav-scroll]'), (el) => el.scrollTop),
        },
      ]
    }
    setRoute(next)
    setStack([])
  }
  function previous() {
    const before = trail.current.pop()
    restore.current = before?.scroll ?? []
    setRoute(before?.route ?? { screen: 'home' })
    setSelected(before?.selected ?? 'For you')
    setApp(before?.app ?? 'Pulse')
    setStack(before?.stack ?? [])
  }
  function enter(name: Network, kind?: 'post' | 'chat' | 'alerts', id = 0) {
    show({ screen: 'channel' })
    setApp(name)
    setSelected('For you')
    if (kind === 'chat') change((g) => readChat(g, name, id))
    if (kind) setStack([{ kind, id }])
  }
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('cf:detail', {
        detail: 'phone:' + JSON.stringify({ route, app, selected, stack, history: trail.current }),
      }),
    )
  }, [route, app, selected, stack])
  useLayoutEffect(() => {
    if (restore.current.length) {
      document.querySelectorAll('.sn [data-nav-scroll]').forEach((el, i) => {
        el.scrollTop = restore.current[i] ?? 0
      })
      restore.current = []
    }
  }, [route, app, selected, stack])
  if (route.screen !== 'channel')
    return (
      <section
        aria-label="Social networks"
        className="sn"
        style={{ '--sn': '#76e5d5', '--sn-brand': '#0f7a85' } as CSSProperties}
      >
        <Signal
          s={s}
          change={change}
          close={close}
          route={route}
          show={show}
          enter={enter}
          parentFirst={parentFirst}
          badge={(name) => <Badge app={name} />}
          back={previous}
          go={go}
        />
      </section>
    )
  const current = stack[stack.length - 1]
  const c = s.social.channels[app]
  const [, accent, brandColor] = brand[app]
  function dismiss() {
    if (
      (stack[0]?.kind === 'post' || stack[0]?.kind === 'chat' || stack[0]?.kind === 'alerts') &&
      ['alerts', 'inbox'].includes(trail.current.at(-1)?.route.screen ?? '')
    )
      previous()
    else setStack([])
  }
  function back() {
    setStack((old) => old.slice(0, -1))
  }
  function filter(next: Filter) {
    setSelected(next)
    setStack([])
  }
  function visit(kind: Popup, id = 0) {
    if (kind === current?.kind && id === current.id) return
    if (kind === 'alerts') change((g) => readAlerts(g, app))
    if (kind === 'chat') change((g) => readChat(g, app, id))
    setStack((old) => [...old.slice(-5), { kind, id }])
  }
  function guarded(fn: () => void) {
    if (!c.account) visit('account')
    else fn()
  }
  const labels: Filter[] = ['For you', 'Following', 'Mentions']
  labels.push('Trending')
  if (c.account) labels.push('Profile')
  const tabs: [LucideIcon, string, Popup, boolean][] = [
    [Bell, 'Notifications', 'alerts', c.alerts.some((a) => !a.read)],
    [Mail, 'Messages', 'messages', c.messages.some((m) => !m.read)],
  ]
  return (
    <PhoneContext.Provider
      value={{
        s,
        report: (id) => show({ screen: 'rivals', id }),
        change,
        app,
        c,
        visit,
        dismiss,
        back,
        filter,
        guarded,
      }}
    >
      <section
        className="sn"
        aria-label="Social networks"
        style={{ '--sn': accent, '--sn-brand': brandColor } as CSSProperties}
      >
        <header className="sn-header">
          <div className="sn-title">
            {parentFirst ? (
              <Previous />
            ) : (
              <button
                className="sn-return"
                aria-label="Back on phone"
                data-phone-back={current ? undefined : ''}
                onClick={previous}
              >
                <ArrowLeft />
              </button>
            )}
            <Badge app={app} />
            <div>
              <h2>{app}</h2>
              <small>{brand[app][3]}</small>
            </div>
          </div>
          <div className="sn-overview">
            <span>
              <UsersRound />
              {number(totalFollowers(s.social))}
              <small>followers</small>
            </span>
            <span>
              <Sparkles />
              {s.social.reputation}
              <small>reputation</small>
            </span>
            <small>{dateLabel(s.day)}</small>
          </div>
          <div className="sn-tools">
            {desk && (
              <button className="sn-market" aria-label="Social desk" title="Social desk" onClick={desk}>
                <Layers3 />
                <span>Desk</span>
              </button>
            )}
            {marketing && (
              <button
                className="sn-market"
                aria-label="Marketing team"
                title="Marketing team"
                onClick={marketing}
              >
                <Megaphone />
                <span>Marketing</span>
                {!!s.marketing?.drafts.length && <i />}
              </button>
            )}
            {tabs.map(([Icon, label, target, unread]) => (
              <button key={label} aria-label={label} onClick={() => guarded(() => visit(target))}>
                <Icon />
                {unread && <i />}
              </button>
            ))}
            <button aria-label="Close social networks" className="sn-close" onClick={close}>
              <X />
            </button>
          </div>
        </header>
        <div className="sn-layout" inert={!!current}>
          <nav aria-label="Networks" className="sn-apps" data-nav-scroll="">
            {networks.map((name) => (
              <button
                key={name}
                aria-label={name}
                aria-pressed={name === app}
                onClick={() => {
                  setApp(name)
                  filter('For you')
                }}
              >
                <Badge app={name} />
                <span>{name}</span>
                {channelUnread(s.social.channels[name]) > 0 && <i />}
              </button>
            ))}
          </nav>
          <div className="sn-main">
            <div className="sn-tabs">
              {labels.map((tab) => (
                <button
                  key={tab}
                  aria-label={tab}
                  aria-pressed={tab === selected}
                  className={tab === 'Trending' ? 'sn-trend-tab' : ''}
                  onClick={() => filter(tab)}
                >
                  {tab === 'Profile' ? <User size={15} /> : tab === 'Trending' ? <Flame size={15} /> : null}
                  <span>{tab}</span>
                </button>
              ))}
              <button
                className="sn-mini"
                aria-label={c.account ? 'New post' : 'Create account'}
                disabled={c.lastPost === s.day}
                onClick={() => guarded(() => visit('compose'))}
              >
                {c.lastPost === s.day ? <Check /> : <PenLine />}
                <span>
                  {c.account ? (c.lastPost === s.day ? 'Posted today' : 'New post') : 'Create account'}
                </span>
              </button>
            </div>
            <div className="sn-scroll" data-nav-scroll="" key={app + selected}>
              <ArtCovered.Provider value={!!current}>
                <Timeline selected={selected} />
              </ArtCovered.Provider>
            </div>
          </div>
          <Sidebar />
        </div>
        {current && <Dialog entry={current} key={current.kind + current.id} showBack={stack.length > 1} />}
      </section>
    </PhoneContext.Provider>
  )
}
