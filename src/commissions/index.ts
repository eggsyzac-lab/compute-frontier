import { news } from '../sim/world'
import type { Stats, GameState } from '../sim/types'
import { parameters } from '../sim/data'
import { worksEffects } from '../works/grid'
import { clients, terms, type Order, type Commissions, type Client, type Standing } from './terms'

const standing = (): Standing => ({ wins: 0, losses: 0, trust: 0, next: 0 })
export const record = (s: GameState, client: Client) => s.commissions?.records[client] ?? standing()

export function offer(s: GameState, client: Client): Order {
  const r = record(s, client)
  return {
    client,
    stage: s.campaign?.stage ?? 0,
    number: r.wins,
    trust: r.trust,
    signed: s.day,
    baseline: client === 0 ? worksEffects(s).racks : client === 1 ? s.models.length : 0,
    days: 0,
    status: 'live',
    end: 0,
  }
}

export function sign(s: GameState, client: Client) {
  if (!s.campaign || !Number.isInteger(client) || !clients[client]) return 'Select an available client.'
  if (s.commissions?.order) return 'Finish the open commission and file its report first.'
  if (record(s, client).next > s.day) return 'This client is preparing the next brief.'
  const o = offer(s, client)
  const { setup, title } = terms(o)
  if (s.cash < setup) return 'Insufficient funds for setup.'
  s.cash -= setup
  const board = (s.commissions ??= { records: clients.map(standing), order: null })
  board.order = o
  news(s, clients[client].name + ' commissioned ' + title + '.')
}

export function inspect(s: GameState, o: Order, m: Stats) {
  const t = terms(o)
  if (o.client === 0) {
    const { racks, compute } = worksEffects(s)
    const live = Math.floor(compute * 10) / 10
    const fresh = racks > o.baseline
    return {
      ok: fresh && compute >= t.cu * 0.9,
      detail:
        racks +
        ' / ' +
        (o.baseline + 1) +
        ' hall racks  ·  ' +
        live +
        ' / ' +
        (t.cu * 0.9).toFixed(1) +
        ' CU',
      next: 'works' as const,
    }
  }
  if (o.client === 1) {
    const match = s.models
      .slice(o.baseline)
      .find(
        (model) =>
          model.day > o.signed &&
          (model.specialty ?? 'Language') === t.specialty &&
          parameters[model.size] >= parameters[t.size],
      )
    return {
      ok: !!match,
      detail: match
        ? match.name + ' in review'
        : s.training
          ? s.training.name +
            ' · ' +
            (s.training.specialty ?? 'Language') +
            ' · ' +
            s.training.size +
            ' · ' +
            Math.floor(s.training.progress) +
            '%'
          : m.trainingCompute > 0
            ? 'Ready to train'
            : 'No training capacity',
      next: m.rawCompute || match ? ('models' as const) : ('build' as const),
    }
  }
  return {
    ok: !!m.live.id && m.uptime >= t.sla,
    detail: m.live.id
      ? m.tokens.toLocaleString('en-US') +
        ' / ' +
        m.demand.toLocaleString('en-US') +
        ' tokens/s · ' +
        Math.floor(m.uptime * 10) / 10 +
        '% uptime'
      : 'No public model',
    next: m.rawCompute ? ('models' as const) : ('build' as const),
  }
}

function settle(s: GameState, o: Order, status: 'paid' | 'expired' | 'cancelled') {
  const t = terms(o)
  const r = record(s, o.client)
  const won = status === 'paid'
  o.status = status
  o.end = s.day
  if (won) {
    s.cash += t.amount
    r.wins++
  } else r.losses++
  r.trust = Math.max(0, Math.min(5, r.trust + (won ? 1 : -1)))
  r.next = s.day + (won ? 7 : 4)
  const outcome = won
    ? 'paid $' + t.amount.toLocaleString('en-US')
    : status === 'expired'
      ? 'deadline missed'
      : 'withdrawn'
  news(s, clients[o.client].name + ' · ' + t.title + ' · ' + outcome + '.', won ? 'good' : 'bad')
}

export function dailyCommissions(s: GameState, m: Stats) {
  const o = s.commissions?.order
  if (!o || o.status !== 'live' || s.day <= o.signed) return
  const t = terms(o)
  if (s.day <= t.due && inspect(s, o, m).ok) o.days++
  if (o.days === t.goal) settle(s, o, 'paid')
  else if (s.day >= t.due) settle(s, o, 'expired')
}

export function withdraw(s: GameState) {
  const o = s.commissions?.order
  if (!o || o.status !== 'live') return 'No active commission.'
  settle(s, o, 'cancelled')
}
export function fileReport(s: GameState) {
  const board = s.commissions
  if (!board?.order || board.order.status === 'live') return 'No report to file.'
  board.order = null
}

export function commissionSummary(s: GameState) {
  const order = s.commissions?.order
  const offers = clients.filter((_, i) => record(s, i as Client).next <= s.day).length
  if (!order) {
    const next = Math.min(...(s.commissions?.records.map((r) => r.next) ?? [s.day]))
    return {
      active: false,
      pending: false,
      offers,
      title: 'Commissions',
      client: '',
      subtitle: offers
        ? offers + (offers === 1 ? ' client brief' : ' client briefs')
        : 'New briefs in ' + (next - s.day) + 'd',
      goal: 0,
      progress: 0,
      left: 0,
    }
  }
  const t = terms(order)
  const active = order.status === 'live'
  const left = active ? t.due - s.day : 0
  return {
    active,
    pending: !active,
    offers: 0,
    title: t.title,
    client: clients[order.client].name,
    goal: t.goal,
    progress: order.days,
    left,
    subtitle: active
      ? order.days + '/' + t.goal + ' days · ' + left + 'd left'
      : order.status === 'paid'
        ? 'Paid · Read reply'
        : order.status === 'expired'
          ? 'Missed · Read reply'
          : 'Withdrawn · File report',
  }
}

const count = (x: number, cap = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(x) && x >= 0 && x <= cap
export function validCommissions(board: Commissions, s: GameState) {
  if (
    !s.campaign ||
    !board ||
    !Array.isArray(board.records) ||
    board.records.length !== clients.length ||
    board.records.some(
      (r) =>
        !r ||
        !count(r.trust, 5) ||
        !count(r.next, s.day + 7) ||
        !count(r.wins, s.day) ||
        !count(r.losses, s.day) ||
        r.trust > r.wins,
    )
  )
    return false
  const o = board.order
  if (o === null) return true
  if (
    !o ||
    !count(o.client, 2) ||
    !count(o.stage, s.campaign.stage) ||
    !count(o.trust, 5) ||
    !count(o.signed, s.day) ||
    o.signed < s.campaign.start ||
    !count(o.number, s.day) ||
    !count(o.days, s.day - o.signed) ||
    !count(o.baseline) ||
    !count(o.end, s.day)
  )
    return false
  if ((o.client === 1 && o.baseline > s.models.length) || (o.client === 2 && o.baseline)) return false
  const r = board.records[o.client]
  const t = terms(o)
  if (o.status === 'live')
    return (
      r.trust === o.trust &&
      r.wins === o.number &&
      r.next <= o.signed &&
      !o.end &&
      o.days < t.goal &&
      s.day < t.due
    )
  if (!['paid', 'expired', 'cancelled'].includes(o.status) || o.end < o.signed + o.days || o.end > t.due)
    return false
  return o.status === 'paid'
    ? r.wins === o.number + 1 &&
        r.trust === Math.min(5, o.trust + 1) &&
        o.days === t.goal &&
        r.next === o.end + 7
    : r.wins === o.number &&
        !!r.losses &&
        r.trust === Math.max(0, o.trust - 1) &&
        o.days < t.goal &&
        r.next === o.end + 4 &&
        (o.status === 'cancelled' || o.end === t.due)
}
