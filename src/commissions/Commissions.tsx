import { useState, type CSSProperties } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock3, X } from 'lucide-react'
import { stats } from '../sim/metrics'
import type { GameState } from '../sim/types'
import { countryById } from '../business'
import { dateLabel } from '../ui/shared'
import { sign, withdraw, fileReport, inspect, offer, record } from '.'
import { clients, terms, type Client, type Order } from './terms'
import { Illustration, Mark } from './Illustration'
import './commissions.css'

type Props = {
  s: GameState
  update: (fn: (draft: GameState) => string | void) => void
  visit: (where: 'engineer' | 'quick' | 'build' | 'models' | 'works' | 'infra' | 'discovery') => void
  close: () => void
}
const money = (v: number) => '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 })
function instructions(o: Order) {
  const t = terms(o)
  if (o.client === 0)
    return (
      'Add a rack in Data center and keep at least ' +
      (o.baseline + 1) +
      ' hall rack' +
      (o.baseline ? 's' : '') +
      ' delivering ' +
      (t.cu * 0.9).toFixed(1) +
      ' CU in total. ' +
      (t.cu === 1
        ? 'One Finch I on a striped service row is enough.'
        : 'Use powered rows with fiber and cooling.')
    )
  if (o.client === 1)
    return (
      'Finish a new ' +
      t.specialty +
      ' model of ' +
      t.size +
      ' or larger after signing. Allow time for review. A private model qualifies.'
    )
  return (
    'Launch a public model and sustain ' +
    t.sla +
    '% uptime with ' +
    t.load.toLocaleString('en-US') +
    ' extra tokens/s of demand. Increase inference to cover the broadcast.'
  )
}
const actions = { build: 'Lab equipment', works: 'Data center', models: 'Models' }
export default function Commissions({ s, update, visit, close }: Props) {
  const job = s.commissions?.order
  const [selected, select] = useState<Client>(
    () =>
      job?.client ??
      (Math.max(
        0,
        clients.findIndex((_, i) => record(s, i as Client).next <= s.day),
      ) as Client),
  )
  const [confirm, ask] = useState(false)
  const id = selected
  const firm = clients[id],
    r = record(s, id),
    mine = job?.client === id
  const o = mine ? job : offer(s, id)
  const active = mine && o.status === 'live'
  const settled = mine && !active
  const paid = o.status === 'paid',
    cancelled = o.status === 'cancelled'
  const t = terms(o)
  const check = active ? inspect(s, o, stats(s)) : null
  const conflict = job && !mine
  const wait = r.next - s.day
  const canPay = s.cash >= t.setup
  const title = settled
    ? paid
      ? 'Paid in full'
      : cancelled
        ? 'Withdrawn'
        : 'Deadline missed'
    : active
      ? 'In progress'
      : 'Client brief'
  return (
    <div className="cm-desk" style={{ '--cm-accent': firm.color } as CSSProperties}>
      <div className="cm-top">
        <button type="button" aria-label="Close commissions" onClick={close}>
          <ArrowLeft />
        </button>
        <h1>Commissions</h1>
        <span>{countryById(s.founder.country).city}</span>
        <time>{dateLabel(s.day)}</time>
        <b>{money(s.cash)}</b>
      </div>
      <div className="cm-body">
        <aside className="cm-clients">
          <h2>
            Clients <span>03</span>
          </h2>
          {clients.map((x, i) => {
            const client = i as Client,
              chosen = job?.client === i
            const standing = record(s, client)
            const off = chosen ? job : offer(s, client)
            const hold = standing.next - s.day
            return (
              <button
                key={i}
                aria-pressed={selected === i}
                onClick={() => {
                  select(client)
                  ask(false)
                }}
                style={{ '--cm-ink': x.color } as CSSProperties}
              >
                <Mark id={client} />
                <span>
                  <b>{x.name}</b>
                  <small>
                    {chosen
                      ? job.status === 'live'
                        ? job.days + '/' + terms(job).goal + ' days • ' + (terms(job).due - s.day) + 'd left'
                        : 'New reply'
                      : hold > 0
                        ? 'Returns in ' + hold + 'd'
                        : terms(off).title}
                  </small>
                </span>
              </button>
            )
          })}
          <p>
            One brief at a time. Complete a job for an extra 8% fee and one more day on the next brief from
            that client, up to five times.
          </p>
        </aside>
        <section className="cm-brief" key={id + title} aria-label={firm.name}>
          <article>
            <div className="cm-mast">
              <Illustration id={id} />
              <div>
                <small>
                  {title} &nbsp; / &nbsp; {String(o.number + 1).padStart(2, '0')}
                </small>
                <h2>{t.title}</h2>
                <p>
                  {firm.contact} · {firm.role}
                </p>
              </div>
            </div>
            <div className="cm-copy">
              <p>
                “
                {settled
                  ? paid
                    ? t.success
                    : cancelled
                      ? 'We’ll let the team know. Get back to us when you have space in your schedule.'
                      : t.failure
                  : t.text}
                ”
              </p>
              {!settled && (
                <section>
                  <h3>
                    {active ? 'Progress' : 'Delivery'}{' '}
                    <span>
                      {active ? o.days + ' / ' : ''}
                      {t.goal} qualifying days · {active ? t.due - s.day + 'd left' : t.duration + 'd window'}
                    </span>
                  </h3>
                  {check && (
                    <>
                      <div className="cm-meter">
                        {Array.from({ length: t.goal }, (_, i) => (
                          <i key={i} data-filled={i < o.days} />
                        ))}
                      </div>
                      <b className="cm-check" data-ok={check.ok}>
                        {check.ok ? <Check /> : <Clock3 />}
                        {check.detail}
                      </b>
                    </>
                  )}
                  <p>{instructions(o)}</p>
                </section>
              )}
              <dl>
                <div>
                  <dt>{settled ? 'Received' : 'Pays'}</dt>
                  <dd>{money(settled && !paid ? 0 : t.amount)}</dd>
                </div>
                <div>
                  <dt>Setup cost</dt>
                  <dd>{money(t.setup)}</dd>
                </div>
                <div>
                  <dt>Trust</dt>
                  <dd>{r.trust} / 5</dd>
                </div>
                <div>
                  <dt>{settled ? 'Closed' : 'Due'}</dt>
                  <dd>{dateLabel(settled ? o.end : t.due)}</dd>
                </div>
              </dl>
              <p className="cm-fine">
                {settled
                  ? 'This client returns ' +
                    (wait > 0 ? 'in ' + wait + ' days.' : 'today.') +
                    ' File this report to take another brief.'
                  : 'Setup is nonrefundable. Missing the deadline or withdrawing costs one trust point. Qualifying days can be spread across the window.'}
              </p>
            </div>
          </article>
          <div className="cm-actions">
            {conflict ? (
              <button className="cm-cta" onClick={() => select(job.client)}>
                View {job.status === 'live' ? 'active brief' : 'reply'}
                <ArrowRight />
              </button>
            ) : settled ? (
              <button className="cm-cta" onClick={() => update(fileReport)}>
                File report <Check />
              </button>
            ) : check ? (
              confirm ? (
                <>
                  <button onClick={() => ask(false)}>Keep job</button>
                  <button
                    className="cm-cta"
                    onClick={() => {
                      ask(false)
                      update(withdraw)
                    }}
                  >
                    Confirm withdrawal
                    <X />
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => ask(true)}>Withdraw</button>
                  <button className="cm-cta" onClick={() => check.ok?close():visit(s.guidance?.compact&&id===0?'engineer':s.guidance?.compact&&id===1&&!s.training?'quick':check.next)}>
                    {check.ok?'Back to campus':s.guidance?.compact&&id===0?'Smart build':s.guidance?.compact&&id===1&&!s.training?'Quick create':actions[check.next]}
                    <ArrowRight />
                  </button>
                </>
              )
            ) : (
              <button
                className="cm-cta"
                disabled={wait > 0 || !canPay}
                onClick={() => update((draft) => sign(draft, id))}
              >
                {wait > 0
                  ? 'Available in ' + wait + 'd'
                  : !canPay
                    ? 'Need ' + money(t.setup) + ' to start'
                    : 'Accept • Pay ' + money(t.setup)}
                {canPay && wait <= 0 && <ArrowRight />}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
