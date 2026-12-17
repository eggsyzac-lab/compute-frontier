// All money in USD. Job terms are locked when signing. Only the stage, trust
// and order number are stored so a save file cannot introduce its own payout.
import type { GameState, Specialization } from '../sim/types'
export const clients = [
  {
    name: 'Bluewake Ferries',
    contact: 'Sola Eze',
    role: 'Harbor engineer',
    color: '#6edae4',
    briefs: [
      [
        'The night crossing',
        'The last boat leaves before our passenger count reaches the quay. Can your hall keep a live copy of the manifest?',
        'The captain cleared the last ferry without a single paper list.',
        'We went back to counting tickets by hand. We can test again after the next crossing.',
      ],
      [
        'A second pier',
        'The east pier opens this month. We need more room for the ticket gates without slowing down the old terminal.',
        'Both piers scanned the morning rush on one timetable.',
        'We kept the east gates closed through the morning rush.',
      ],
      [
        'Fog on the channel',
        'When the harbor disappears in fog, the bridge crew relies on radar replays. Give us space to keep every frame.',
        'The new replay caught a drifting buoy just before dawn.',
        'We had to wait for daylight to reopen the channel.',
      ],
    ],
  },
  {
    name: 'Hillcrest Observatory',
    contact: 'Yuna Park',
    role: 'Archive lead',
    color: '#ffc072',
    briefs: [
      [
        'Lost star charts',
        'There are forty years of handwritten observation logs in our basement. Train a model that could index them for the night crew.',
        'A student just traced a comet back to an entry from 1986.',
        'We have another season of sorting the archive by hand.',
      ],
      [
        'Signals from orbit',
        'Our small satellite sends more images than we can inspect. Help the analysts sort cloud cover from light trails.',
        'We found three meteor trails hidden in last month’s cloudy frames.',
        'We had to discard the oldest images to keep recording.',
      ],
      [
        'The eclipse window',
        'We get one shot at the eclipse. Build a model for the telescope team to test the tracking software before sunset.',
        'Every lens stayed on target through totality.',
        'We used the old tracking software and lost the final frames.',
      ],
    ],
  },
  {
    name: 'Relay Public Radio',
    contact: 'Ana Costa',
    role: 'Station director',
    color: '#a7df91',
    briefs: [
      [
        'The breakfast show',
        'Our listeners want a written digest by the time they reach work. Can your public API take the morning rush?',
        'A listener sent us a photo of today’s digest on a train in the hills.',
        'We missed the commuter edition. The evening crew will cover.',
      ],
      [
        'Election desk',
        'Twenty reporters, one crowded newsroom. We need live transcripts running until the last district calls in.',
        'Our first transcript went live before the results reached television.',
        'The producers had to transcribe the count themselves.',
      ],
      [
        'Voices after dark',
        'Our midnight call-in is going national. We promised subtitles in every town and we need the servers to back that up.',
        'A caller’s grandmother followed her first live show with subtitles.',
        'Some towns lost the subtitles during the call-in.',
      ],
    ],
  },
] as const
export type Client = 0 | 1 | 2
export type Standing = { wins: number; losses: number; trust: number; next: number }
export type Order = {
  client: Client
  stage: number
  number: number
  trust: number
  signed: number
  days: number
  baseline: number
  end: number
  status: 'live' | 'paid' | 'expired' | 'cancelled'
}
export type Commissions = { records: Standing[]; order: Order | null }
const hardware = [1, 5, 16, 32, 96, 240, 560, 1100, 2400]
const sizes = ['7B', '7B', '7B', '70B', '70B', '400B', '1.8T', '5T', '10T'] as const
const specialties: Specialization[] = ['Language', 'Image', 'Coding']
const demand = [120, 480, 1500, 6000, 38_000, 140_000, 600_000, 1_400_000, 4_000_000]
const fees = [
  [1650, 4700, 12_000, 32_000, 90_000, 220_000, 450_000, 920_000, 1_850_000],
  [2300, 62_000, 85_000, 220_000, 300_000, 670_000, 1_700_000, 7_200_000, 34_000_000],
  [2800, 5600, 13_000, 35_000, 108_000, 360_000, 1_200_000, 3_800_000, 12_000_000],
]
export function terms(o: Order) {
  const { client, stage, trust } = o
  const variant = o.number % 3
  const [title, text, success, failure] = clients[client].briefs[variant]
  const effort = 1 + Math.min(10, o.number) / 10
  const goal = [4, 2, 7][client] + Math.floor(stage / 2)
  const duration = [18, o.baseline || stage ? 365 : 40, 40][client] + stage * 3 + trust
  // The first 7B grant ends at training completion, even for a private model.
  const rate = client === 1 && o.baseline > 0 ? Math.max(1, stage) : stage
  const amount = Math.round(fees[client][rate] * (client === 1 ? 1 : effort) * (1 + trust * 0.08))
  const setup = Math.round(fees[client][rate] * 0.05)
  return {
    title,
    text,
    success,
    failure,
    goal,
    duration,
    amount,
    setup,
    due: o.signed + duration,
    cu: Math.ceil(hardware[stage] * effort),
    size: sizes[stage],
    specialty: specialties[variant],
    load: Math.round(demand[stage] * effort),
    sla: Math.min(99.9, 96 + stage * 0.6),
  }
}
// The radio station competes with regular subscribers for real inference slots.
// No incoming traffic is routed to an unpublished model.
export function radioDemand(s: GameState) {
  const o = s.commissions?.order
  return o?.client === 2 && o.status === 'live' && s.liveId ? terms(o).load : 0
}
