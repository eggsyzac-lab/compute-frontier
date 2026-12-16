import type { GameState } from '../sim/types'
import { workloads, type Work } from './catalog'

// Resource figures describe one lane. Scaling up a project adds more parallel lanes.
// Live reservations have to run every hour. Batch projects can wait for low tariffs.
function brief(
  customer: string[],
  task: string,
  cu: number,
  ram: number,
  bw: number,
  gbps: number,
  storage: number,
  hours: number,
  days: number,
  sla: number,
  rate: number,
  live = false,
) {
  return { customer, task, cu, ram, bw, gbps, storage, hours, days, sla, rate, live }
}
export const briefs: Record<Work, ReturnType<typeof brief>> = {
  training: brief(
    ['Larch AI', 'Archway Models', 'Sumi Instruments'],
    'Fine-tune a multilingual assistant',
    18,
    144,
    370,
    18,
    6,
    72,
    6,
    88,
    1.21,
  ),
  inference: brief(
    ['Sail Labs', 'Plenum Mobile', 'Arrow Retail'],
    'Serve a regional voice assistant',
    2,
    24,
    65,
    2,
    1,
    96,
    4,
    97,
    1.61,
    true,
  ),
  cloud: brief(
    ['Orca Hosting', 'Finchbox', 'Nacre Cloud'],
    'Provision elastic virtual machines',
    1,
    12,
    28,
    1,
    1,
    72,
    3,
    95,
    1.38,
    true,
  ),
  science: brief(
    ['Dunstan University', 'Aster Spaceworks', 'Kileo Observatory'],
    'Model stellar evolution',
    8,
    96,
    175,
    5,
    8,
    96,
    9,
    81,
    1.04,
  ),
  hosting: brief(
    ['Mailwave', 'Cielo Systems', 'Kestrel Office'],
    'Keep an enterprise mailbox cluster online',
    3,
    128,
    96,
    10,
    12,
    120,
    5,
    99,
    2.15,
    true,
  ),
  finance: brief(
    ['Coral Bank', 'Briar Mutual', 'Bayview Capital'],
    'Price a portfolio of bonds',
    3,
    72,
    112,
    7,
    2,
    18,
    2,
    96,
    2.3,
  ),
  medicine: brief(
    ['Lagos Care Institute', 'Silverway Health', 'Hale University'],
    'Reconstruct diagnostic image sets',
    6,
    72,
    235,
    7,
    7,
    48,
    5,
    93,
    1.77,
  ),
  robotics: brief(
    ['Chisel Dynamics', 'Vernal Automation', 'Hansa Motors'],
    'Train a warehouse robot in simulation',
    14,
    138,
    355,
    24,
    5,
    60,
    6,
    90,
    1.24,
  ),
  rendering: brief(
    ['Open Frame Studio', 'Wildshore Pictures', 'Bramble Games'],
    'Render a film sequence',
    2,
    24,
    90,
    2,
    2,
    32,
    4,
    78,
    1.5,
  ),
  government: brief(
    ['Civic Research Council', 'Coastal Water Office', 'Transit Systems Board'],
    'Run a public transit study',
    4,
    64,
    120,
    16,
    12,
    48,
    6,
    94,
    1.53,
  ),
  weather: brief(
    ['Coastwatch', 'North Sky Service', 'Aerion Satellites'],
    'Deliver a storm forecast',
    12,
    168,
    390,
    25,
    10,
    18,
    1,
    96,
    2.1,
  ),
  data: brief(
    ['Logriver Analytics', 'Verdit Data', 'Pole Star Survey'],
    'Index a geospatial archive',
    1,
    16,
    29,
    2,
    1,
    16,
    3,
    82,
    1.33,
  ),
}
export const tasks = Object.keys(workloads) as Work[]
export const tiers = [1, 10, 100, 1000, 10_000, 100_000] as const
export const priorities = ['Background', 'Normal', 'Urgent'] as const
export type Priority = 0 | 1 | 2
export type Offer = {
  kind: Work
  customer: string
  tier: number
  lanes: number
  day: number
  expires: number
  due: number
  hours: number
  fee: number
  penalty: number
  sla: number
  quote: number
  limit: number
  rival: string
  green: boolean
}
export type Job = Offer & {
  id: number
  priority: Priority
  offPeak: boolean
  pinned: boolean
  progress: number
  served: number
  eligible: number
  delay: number
  cost: number
  cleanHours: number
  bottleneck: string
}
export type Receipt = {
  day: number
  kind: Work
  customer: string
  paid: number
  cost: number
  compliance: number
  result: 'Delivered' | 'Late' | 'SLA credit' | 'Withdrawn' | 'Outbid'
}
export const int = (x: number, low = 0, high = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(x) && x >= low && x <= high
export const inRange = (x: number, low = 0, high = 1e18) => Number.isFinite(x) && x >= low && x <= high
export function offer(s: GameState, kind: Work, tier: number, quote = 100): Offer {
  const profile = briefs[kind]
  const round = Math.floor((s.day - 1) / 4)
  const idx = tasks.indexOf(kind)
  const seed = (round * 13 + idx * 7 + s.founder.country.charCodeAt(0)) % 83
  const customer = profile.customer[(idx + round) % profile.customer.length]
  const green = seed % 4 === 2 && kind !== 'cloud' && kind !== 'data'
  const lanes = tiers[tier]
  const e = s.economy
  const demand =
    (1 + (0.05 * Math.sin(seed) + 0.005 * (seed % 13)) + (s.effects.viral ? 0.12 : 0)) *
    (e ? e.index * (1 + e.demand) : 1)
  // Economies of scale reduce unit prices. Higher volumes never create a resale arbitrage.
  const value =
    profile.cu * profile.hours * lanes * profile.rate * demand * (green ? 1.18 : 1) * (1 - 0.065 * tier)
  const rival = e?.competition === 0 ? undefined : s.rivals[seed % s.rivals.length]
  const trust = s.infra?.trust ?? 50
  const limit = Math.max(
    82,
    Math.min(
      119,
      101 +
        (seed % 13) -
        6 -
        (e ? Math.round((e.competition - 1) * 6) : 0) +
        Math.floor((trust - 50) / 5) +
        Math.min(4, Math.floor(((rival?.price ?? 20) - 20) / 3)),
    ),
  )
  const fee = Math.max(1, Math.round((value * quote) / 100))
  return {
    kind,
    tier,
    customer,
    lanes,
    day: s.day,
    expires: (round + 1) * 4,
    due: s.day + profile.days,
    hours: profile.hours,
    fee,
    penalty: Math.ceil(fee * (profile.live ? 0.4 : 0.25)),
    sla: profile.sla,
    quote,
    limit,
    rival: rival?.name ?? 'Clearing market',
    green,
  }
}
export function validJob(j: Job, day: number): boolean {
  if (
    !j ||
    !tasks.includes(j.kind) ||
    !int(j.id, 1) ||
    !int(j.day, 1, day) ||
    !int(j.tier, 0, tiers.length - 1) ||
    j.lanes !== tiers[j.tier] ||
    !int(j.quote, 80, 120) ||
    typeof j.green !== 'boolean' ||
    !int(j.limit, 82, 119) ||
    !int(j.priority, 0, 2) ||
    typeof j.pinned !== 'boolean' ||
    typeof j.offPeak !== 'boolean' ||
    !int(j.fee, 1, 1e9) ||
    !int(j.penalty, 1, j.fee) ||
    !int(j.expires, j.day, j.day + 3) ||
    !int(j.eligible, 0, 500) ||
    !inRange(j.served, 0, j.eligible + 0.0001) ||
    !inRange(j.cost) ||
    !inRange(j.cleanHours, 0, j.progress + 0.001) ||
    !int(j.delay, 0, j.eligible) ||
    typeof j.rival !== 'string' ||
    j.rival.length > 128 ||
    typeof j.bottleneck !== 'string' ||
    j.bottleneck.length > 64
  )
    return false
  const p = briefs[j.kind]
  return (
    p.customer.includes(j.customer) &&
    p.sla === j.sla &&
    p.hours === j.hours &&
    j.due === j.day + p.days &&
    j.due > day &&
    inRange(j.progress, 0, j.hours) &&
    (!p.live || !j.offPeak)
  )
}
export function compliance(j: Job) {
  return j.eligible ? Math.min(100, (100 * j.served) / j.eligible) : 0
}
