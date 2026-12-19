// These values belong to the fictional economy. All operating figures are monthly.
import type { GameState } from '../sim/types'
import type { Blueprint } from '../silicon'
export const programs = {
  mobile: [
    'Mobile OS',
    'System for phones, tablets and wearables. Replaces licensed firmware.',
    14e6,
    25,
    4,
    0.1,
    0.0016,
  ],
  desktop: [
    'Desktop OS',
    'Integrates desktops and laptops. Unlocks a second app marketplace audience.',
    27e6,
    35,
    7,
    0.065,
    0.0018,
  ],
  store: [
    'App store',
    'Distribute applications to users of your own operating systems.',
    9e6,
    14,
    3,
    0.48,
    0.002,
  ],
  search: [
    'Search engine',
    'Answer private queries using your live model. Extra reach with your browser.',
    11e6,
    14,
    3,
    0.09,
    0.028,
  ],
  browser: [
    'AI browser',
    'Connects web search and AI summaries. Improves discovery of your services.',
    2.8e6,
    8,
    2,
    0.08,
    0.008,
  ],
  mail: ['Email', 'Offer smart filters, shared inboxes and a custom address.', 1.8e6, 7, 3, 0.06, 0.003],
  drive: ['Cloud storage', 'Automatic backups for customers and cross-device sync.', 7e6, 10, 6, 0.08, 0.004],
  streaming: [
    'Streaming',
    'Deliver licensed films and music. TVs and speakers drive subscriptions.',
    26e6,
    18,
    12,
    0.032,
    0.015,
  ],
  wallet: [
    'Digital wallet',
    'Charge for premium payments and purchases across your ecosystem.',
    14e6,
    20,
    2,
    0.05,
    0.002,
  ],
  dev: [
    'Developer platform',
    'Provide cloud coding, deployment and developer tools.',
    19e6,
    17,
    22,
    0.012,
    0.034,
  ],
  suite: [
    'Enterprise suite',
    'Bundle documents, meetings and collaboration with mail and storage.',
    24e6,
    22,
    16,
    0.018,
    0.014,
  ],
} as const
export type AppKey = keyof typeof programs
export const appKeys = Object.keys(programs) as AppKey[]
export type Service = {
  key: AppKey
  name: string
  due: number
  price: number
  users: number
  change: number
  paused: boolean
}
export type Plant = 'assembly' | 'retail'
export type Venture = {
  chip?: Blueprint
  services: Service[]
  assembly: number
  retail: number
  construction?: { kind: Plant; due: number }
}
export const service = (s: GameState, key: AppKey) => s.venture?.services.find((x) => x.key === key)
export const active = (s: GameState, key: AppKey) => {
  const x = service(s, key)
  return !!x && x.due <= s.day && !x.paused
}
export function ventureLedger(s: GameState) {
  const v = s.venture
  let income = 0,
    expenses = 0,
    load = 0
  if (v) {
    expenses = v.assembly * 185000 + v.retail * 86000
    for (const x of v.services) {
      if (x.due > s.day || x.paused) continue
      const spec = programs[x.key]
      income += x.price * x.users
      expenses += Math.ceil(spec[2] * 0.012 + x.users * spec[4] * (x.key === 'streaming' ? 0.53 : 0.24))
      load += Math.ceil(spec[6] * x.users)
    }
  }
  return { income, expenses, load }
}
