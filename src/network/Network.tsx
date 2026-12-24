import { useState, useEffect, type CSSProperties } from 'react'
import {
  Activity,
  BookOpen,
  BriefcaseBusiness,
  Camera,
  CirclePlay,
  Clapperboard,
  Eye,
  Hash,
  Heart,
  MessageCircle,
  MessagesSquare,
  Pencil,
  Repeat2,
  Smartphone,
  UserRound,
  X,
} from 'lucide-react'
import type { GameState, Stats } from '../sim/types'
import { creators, subjects, type Subject, type Post, validHandle } from '../social'
import { Avatar } from '../ui/Identity'
import Mark from '../brand/Mark'
import { dateLabel, money } from '../ui/shared'
import { Artwork } from '../media/Artwork'
import {
  account,
  platforms,
  formats,
  rooms,
  identity,
  followers,
  feed,
  flagged,
  reply,
  toggle,
  write,
  posted,
  deals,
  partner,
  ceo,
  type Persona,
  type Service,
  type Room,
} from './index'
import Conference from './Conference'
import { Previous } from '../lead/Trail'
import { Spotlight } from '../social/Signal'
import './network.css'
export type Props = {
  s: GameState
  m: Stats
  update: (fn: (draft: GameState) => string | void) => void
  close: () => void
  guide: (topic: string) => void
  go: (key: string, detail?: string) => void
  initial?: string
}
const numbers = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
export const compact = (n: number) => numbers.format(n)
const icons = [Activity, Camera, Clapperboard, CirclePlay, MessagesSquare, BriefcaseBusiness, Hash]
const colors = ['#7bcdff', '#ff9dbc', '#56e1ce', '#ff9e85', '#ffcb7a', '#92bbff', '#baabff']
const tabs = ['Feed', 'Creators', 'Insights', 'Conference']
const needsReply = (p: Post) => p.critical && !p.comments.some((c) => c.author < 0)
export default function Network(props: Props) {
  const { s, m, initial, update, guide, go, close } = props
  const [initialKey, service, persona, space, page, filterKey] = (initial ?? '').split('/')
  const prior = initialKey === 'desk'
  const [tab, setTab] = useState(
    prior ? Number(page) : initial === 'Insights' ? 2 : initial === 'conference' ? 3 : 0,
  )
  const [who, setWho] = useState<Persona>(initial === 'personal' || persona === 'ceo' ? 'ceo' : 'company')
  const [a, setA] = useState<Service>(
    platforms.find((name) => name === (prior ? service : initial)) ?? 'Pulse',
  )
  const [room, setRoom] = useState<Room>(rooms.find((name) => name === space) ?? 'Showcase')
  const [filter, setFilter] = useState(prior ? Number(filterKey) : 0)
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('cf:detail', { detail: ['desk', a, who, room, tab, filter].join('/') }),
    )
  }, [a, who, room, tab, filter])
  const [modal, setModal] = useState<'profile' | 'compose' | 'thread' | 'deal' | null>(null)
  const [handle, setHandle] = useState(''),
    [bio, setBio] = useState('')
  const [caption, setCaption] = useState(''),
    [answer, setAnswer] = useState('')
  const [subject, setSubject] = useState<Subject | null>(null)
  const [id, setId] = useState(0)
  const [deal, setDeal] = useState<ReturnType<typeof deals>[number]>()
  const personal = who === 'ceo',
    name = personal ? s.founder.ceo : s.founder.name
  const me = identity(s, a, who),
    n = s.network,
    index = platforms.indexOf(a),
    clip = a === 'Streamly' || a === 'Loop',
    mandatory = clip || a === 'Frame'
  const items = feed(s, a, room),
    userId = personal ? ceo : -1
  const posts = items.filter((p) =>
    filter === 1 ? p.author === userId : filter === 2 ? needsReply(p) : true,
  )
  const selected = items.find((p) => p.id === id)
  const ready = !!s.marketing?.staff.some((p) => ['community', 'pr', 'cmo'].includes(p.role))
  const counts = platforms.map((app) => followers(s, app, who))
  const available = n?.lastDeal ? Math.max(0, n.lastDeal + 7 - s.day) : 0
  const signed = !!me
  function profile() {
    setHandle(
      me?.handle ?? (name.replace(/[^a-z0-9_]/gi, '').slice(0, 18) || 'studio') + (personal ? 'CEO' : ''),
    )
    setBio(
      me?.bio ?? (personal ? 'CEO of ' + s.founder.name : s.brand?.slogan || s.founder.mission).slice(0, 120),
    )
    setModal('profile')
  }
  function choose(app: Service) {
    setA(app)
    setFilter(0)
    setRoom('Showcase')
  }
  function portrait(author: number, size = 32) {
    return author === -1 ? (
      <Mark s={s} size={size} />
    ) : (
      <Avatar
        avatar={author === ceo ? s.founder.avatar : author % 6}
        size={size}
        color={author === ceo ? s.founder.color : colors[author % 7]}
      />
    )
  }
  const authorName = (i: number) => (i === ceo ? s.founder.ceo : i === -1 ? s.founder.name : creators[i][0])
  const tag = (i: number) =>
    i === ceo ? n?.ceo?.handle : i === -1 ? identity(s, a, 'company')?.handle : creators[i][1]
  function submit(fn: (d: GameState) => void | string) {
    update(fn)
    setModal(null)
  }
  function card(p: Post, expanded = false) {
    const liked = flagged(s, p, who),
      boost = flagged(s, p, who, false)
    const react = (like: boolean) => (signed ? update((d) => toggle(d, a, who, p.id, like)) : profile())
    const open = () => {
      setId(p.id)
      setAnswer('')
      setModal('thread')
    }
    return (
      <article key={p.id} className="nw-card">
        <div className="nw-row">
          {portrait(p.author)}
          <div className="nw-grow">
            <b>{authorName(p.author)}</b>
            <small>
              @{tag(p.author)} · {dateLabel(p.day)}
            </small>
          </div>
          <small className={needsReply(p) ? 'nw-warn' : 'nw-tint'}>
            {needsReply(p) ? 'Needs reply' : p.tag}
          </small>
        </div>
        <p>{p.text}</p>
        {p.subject && (
          <button aria-label="View artwork" className="nw-art" onClick={open}>
            <Artwork seed={p.id} prompt={p.subject} animated={expanded && clip} preview={!expanded} />
            {clip && !expanded && <CirclePlay size={36} />}
          </button>
        )}
        {!expanded && (
          <div className="nw-row nw-actions">
            <button aria-label="Like" aria-pressed={liked} onClick={() => react(true)}>
              <Heart fill={liked ? 'currentColor' : 'none'} />
              {compact(p.likes + Number(p.liked) + Number(n?.reactions.includes(p.id) ?? false))}
            </button>
            <button onClick={open} aria-label="Replies">
              <MessageCircle />
              {p.comments.length || 'Reply'}
            </button>
            <button aria-label="Repost" aria-pressed={boost} onClick={() => react(false)}>
              <Repeat2 />
              {compact(p.shares + Number(p.reposted) + Number(n?.boosts.includes(p.id) ?? false))}
            </button>
            <small>
              <Eye />
              {compact(p.views)}
            </small>
          </div>
        )}
        {expanded &&
          p.comments.map((c, i) => (
            <div className="nw-reply" key={i}>
              {portrait(c.author, 26)}
              <div>
                <b>@{tag(c.author)}</b>
                <div>{c.text}</div>
              </div>
            </div>
          ))}
      </article>
    )
  }
  const handleOk =
    validHandle(handle) &&
    !(personal
      ? platforms.some((app) => identity(s, app, 'company')?.handle.toLowerCase() === handle.toLowerCase())
      : n?.ceo?.handle.toLowerCase() === handle.toLowerCase())
  return (
    <div className="nw" style={{ '--ink': colors[index] } as CSSProperties}>
      <header className="nw-row">
        <Previous />
        <span className="nw-word">
          <Mark s={s} size={30} />
          Social desk
        </span>
        {tabs.map((t, i) => (
          <button key={t} aria-pressed={tab === i} onClick={() => setTab(i)}>
            {t}
          </button>
        ))}
        <div className="nw-grow" />
        {tab !== 3 && (
          <select
            aria-label="Posting as"
            value={who}
            onChange={(e) => {
              setWho(e.target.value as Persona)
              setFilter(0)
            }}
          >
            <option value="company">Company</option>
            <option value="ceo">CEO</option>
          </select>
        )}
        <button
          title="Guide"
          aria-label="Guide"
          onClick={() => guide(tab === 3 ? '48' : tab === 1 ? '47' : '44')}
        >
          <BookOpen />
        </button>
        <button aria-label="Close social desk" onClick={close}>
          <X />
        </button>
      </header>
      {tab === 3 ? (
        <Conference {...props} />
      ) : (
        <div className="nw-shell">
          <aside data-nav-scroll="">
            <small>{personal ? 'CEO' : 'Company'} channels</small>
            {platforms.map((app, i) => {
              const Icon = icons[i]
              return (
                <button key={app} aria-pressed={app === a} onClick={() => choose(app)}>
                  <Icon style={{ color: colors[i] }} />
                  <div>
                    {app}
                    <small>{formats[i]}</small>
                  </div>
                </button>
              )
            })}
            <button onClick={() => go('social')}>
              <Smartphone />
              Phone home
            </button>
          </aside>
          <section className="nw-page" data-nav-scroll="" key={a + tab + who}>
            <div className="nw-row nw-bar">
              {portrait(userId)}
              <div className="nw-grow">
                <b>{me ? '@' + me.handle : name}</b>
                <small>
                  {a} ·{' '}
                  {signed
                    ? compact(counts[index]) + ' followers'
                    : personal
                      ? 'One profile across all apps'
                      : 'No company profile yet'}
                </small>
              </div>
              <button className={signed ? '' : 'nw-primary'} onClick={profile}>
                <UserRound />
                {signed ? 'Edit profile' : 'Create profile'}
              </button>
              {tab === 0 && signed && (
                <button
                  className="nw-primary"
                  disabled={posted(s, a, who)}
                  onClick={() => {
                    setCaption('')
                    setSubject(mandatory ? subjects[0] : null)
                    setModal('compose')
                  }}
                >
                  <Pencil />
                  {posted(s, a, who) ? 'Posted today' : 'New post'}
                </button>
              )}
            </div>
            {tab === 0 && (
              <>
                {a === 'Relay' && (
                  <div className="nw-row nw-group">
                    {rooms.map((r) => (
                      <button key={r} aria-pressed={room === r} onClick={() => setRoom(r)}>
                        # {r}
                      </button>
                    ))}
                  </div>
                )}
                <div className="nw-row nw-group">
                  {['Latest', 'My posts', 'Needs reply · ' + items.filter(needsReply).length].map((f, i) => (
                    <button key={i} aria-pressed={filter === i} onClick={() => setFilter(i)}>
                      {f}
                    </button>
                  ))}
                </div>
                {filter === 0 && <Spotlight s={s} app={a} open={(id) => go('social', 'wire/' + id)} />}
                {!posts.length && (
                  <div className="nw-card">
                    {filter === 2
                      ? 'No unanswered complaints here.'
                      : filter === 1
                        ? 'Your posts on this channel appear here.'
                        : a === 'Relay'
                          ? !n?.relay
                            ? 'Create a company profile on Relay to open a community. Developers join every two game days.'
                            : 'Start a conversation here. Developers post every two game days.'
                          : 'Resume time to see new posts.'}
                  </div>
                )}
                {posts.map((p) => card(p))}
              </>
            )}
            {tab === 1 && (
              <>
                <h2>Creator partnerships</h2>
                <p>
                  Commission one sponsored post every seven days. Actual reach depends on trust, your team and
                  the audience response.
                </p>
                <small className="nw-warn">
                  {personal
                    ? 'Switch to Company to sponsor a creator.'
                    : !me
                      ? 'Create a company profile first.'
                      : !s.liveId
                        ? 'Launch a model to sponsor creators.'
                        : available
                          ? 'Next deal in ' + available + ' days.'
                          : ''}
                </small>
                {deals(s, a).map((d) => (
                  <div className="nw-card nw-row" key={d.id}>
                    {portrait(d.id, 42)}
                    <div className="nw-grow">
                      <b>{d.name}</b>
                      <small>{creators[d.id][2]}</small>
                      <p>
                        {compact(d.reach)} potential views · {d.subject}
                      </p>
                    </div>
                    <button
                      className="nw-primary"
                      disabled={!!available || !me || personal || !s.liveId || s.cash < d.price}
                      onClick={() => {
                        setDeal(d)
                        setModal('deal')
                      }}
                    >
                      {money(d.price)}
                    </button>
                  </div>
                ))}
                <small>Available cash {money(s.cash)} · Offers refresh weekly.</small>
              </>
            )}
            {tab === 2 && (
              <>
                <h2>
                  {name} · {compact(counts.reduce((a, b) => a + b, 0))} followers
                </h2>
                <p>
                  Company trust {Math.round(s.social.reputation)}/100 · {m.uptime.toFixed(1)}% service uptime
                </p>
                <div className="nw-card">
                  {counts.map((c, i) => (
                    <div className="nw-row nw-meter" key={i}>
                      <b>{platforms[i]}</b>
                      <div className="nw-grow">
                        <i
                          style={{
                            backgroundColor: colors[i],
                            width: (100 * c) / Math.max(1, ...counts) + '%',
                          }}
                        />
                      </div>
                      {compact(c)}
                    </div>
                  ))}
                </div>
                <div className="nw-card">
                  <b>Community management</b>
                  <p>
                    {!n?.relay
                      ? 'Create your company profile on Relay to delegate support.'
                      : !ready
                        ? 'Hire a community manager, PR specialist or CMO to answer Relay questions.'
                        : 'Your team can answer one Relay support or beta post each day. No paid promotions are automatic here.'}
                  </p>
                  <div className="nw-row">
                    <button
                      disabled={!n?.relay || !ready}
                      aria-pressed={!!n?.delegated && ready}
                      onClick={() =>
                        update((d) => {
                          if (d.network) d.network.delegated = !d.network.delegated
                        })
                      }
                    >
                      Auto replies · {n?.delegated && ready ? 'On' : 'Off'}
                    </button>
                    <button onClick={() => go('marketing')}>Marketing team</button>
                  </div>
                </div>
                <h2>Campaign results</h2>
                <p>
                  Recent CEO and Relay posts, paid partnerships and conferences. See Marketing for scheduled
                  company campaigns.
                </p>
                {n?.history.map((h, i) => (
                  <div key={i} className="nw-card">
                    <small>
                      {dateLabel(h.day)} · {money(h.cost)}
                    </small>
                    <b>{h.note}</b>
                    <p>
                      {compact(h.views)} views · {compact(h.leads)} new users
                    </p>
                  </div>
                ))}
              </>
            )}
          </section>
          <aside data-nav-scroll="" className="nw-details">
            <b>{name}</b>
            <p>{me?.bio || s.brand?.slogan || s.founder.mission}</p>
            <small>Company trust</small>
            <h2>{Math.round(s.social.reputation)}/100</h2>
            <p>Reply to complaints to regain trust. Fix service problems to stop new ones.</p>
            <button onClick={() => go('marketing')}>Marketing team</button>
            <button onClick={() => go('social')}>
              <Smartphone />
              Phone & inbox
            </button>
            <small>Offline simulation</small>
          </aside>
        </div>
      )}
      {modal && (
        <div className="nw-shade">
          <section role="dialog" aria-label={modal} className="nw-dialog">
            <div className="nw-row">
              <b className="nw-grow">
                {a} · {personal ? 'CEO' : 'Company'} ·{' '}
                {modal === 'thread'
                  ? 'Discussion'
                  : modal === 'deal'
                    ? 'Sponsorship'
                    : modal === 'compose'
                      ? 'New post'
                      : 'Profile'}
              </b>
              <button onClick={() => setModal(null)} aria-label="Dismiss">
                <X />
              </button>
            </div>
            {modal === 'profile' && (
              <>
                <h2>{name}</h2>
                <p>
                  {personal
                    ? 'One CEO handle across all seven channels. Your followers grow separately on each.'
                    : 'This public profile belongs to your company on ' + a + '.'}{' '}
                  All activity stays inside the game.
                </p>
                <label>
                  Handle
                  <input
                    maxLength={22}
                    value={handle}
                    onChange={(e) => setHandle(e.target.value.replace(/^@/, ''))}
                  />
                </label>
                {!handleOk && (
                  <small className="nw-warn">
                    Choose a unique handle of 2–22 letters, numbers or underscores.
                  </small>
                )}
                <label>
                  Bio
                  <textarea maxLength={120} value={bio} onChange={(e) => setBio(e.target.value)} />
                </label>
                <button
                  className="nw-primary"
                  disabled={!handleOk}
                  onClick={() => submit((d) => account(d, a, who, handle, bio))}
                >
                  Save profile
                </button>
              </>
            )}
            {modal === 'compose' && (
              <>
                <p>
                  @{me?.handle} · {a === 'Relay' ? '# ' + room : formats[index]} · Once per game day
                </p>
                <label>
                  Message · {caption.length}/280
                  <textarea
                    maxLength={280}
                    rows={3}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                  />
                </label>
                <label>
                  {clip ? 'Clip' : 'Artwork'}
                  <select
                    value={subject ?? ''}
                    onChange={(e) => setSubject((e.target.value || null) as Subject | null)}
                  >
                    {!mandatory && <option value="">Text only</option>}
                    {subjects.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                {subject && (
                  <div className="nw-art">
                    <Artwork seed={s.social.nextId} prompt={subject} animated={clip} preview />
                  </div>
                )}
                <button
                  className="nw-primary"
                  disabled={!caption.trim()}
                  onClick={() => {
                    setFilter(0)
                    submit((d) => write(d, a, who, caption, subject, room))
                  }}
                >
                  Publish on {a}
                </button>
              </>
            )}
            {modal === 'thread' && selected && (
              <>
                {card(selected, true)}
                {me ? (
                  <div className="nw-row">
                    <input
                      placeholder={'Reply as @' + me.handle}
                      maxLength={160}
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                    />
                    <button
                      className="nw-primary"
                      disabled={!answer.trim()}
                      onClick={() => {
                        update((d) => reply(d, a, who, id, answer))
                        setAnswer('')
                      }}
                    >
                      Reply
                    </button>
                  </div>
                ) : (
                  <button onClick={profile}>Create profile to reply</button>
                )}
              </>
            )}
            {modal === 'deal' && deal && (
              <>
                <h2>
                  {deal.name} × {s.founder.name}
                </h2>
                <p>
                  Promote {s.models.find((m) => m.id === s.liveId)?.name} on {a} with a paid post. This uses
                  your sponsorship slot for seven days.
                </p>
                <button
                  className="nw-primary"
                  onClick={() => {
                    submit((d) => partner(d, a, deal.id, deal.price))
                    setTab(0)
                    setRoom('Showcase')
                    setFilter(0)
                  }}
                >
                  Pay {money(deal.price)}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
