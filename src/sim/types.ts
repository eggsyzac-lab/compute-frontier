import type { MarketingState } from '../marketing'
import type { OperationsState } from '../operations'
import type { Founder } from '../expansion'
import type { BusinessState } from '../business'
import type { SocialState } from '../social'
export type { Founder } from '../expansion'

export type HardwareKind =
  | 'rig'
  | 'h100'
  | 'b200'
  | 'crac'
  | 'chiller'
  | 'switch'
  | 'transformer'
  | 'solar'
  | 'backup'
export type Role = 'research' | 'cuda' | 'tech' | 'safety' | 'sales'
export type Size = '7B' | '70B' | '400B' | '1.8T' | '5T' | '10T' | '50T' | '100T' | '250T' | '500T' | '1Q'
export type Architecture = 'Dense' | 'MoE'
export type Mix = { web: number; code: number; books: number; synthetic: number }
export type Research = 'fp8' | 'int4' | 'speculative'
export type Tier = 'free' | 'pro' | 'ultra'
export interface Hardware {
  id: number
  slot: number
  kind: HardwareKind
  starter?: boolean
  health: number
  fault: 'leak' | 'offline' | 'fried' | null
}
export interface Staff {
  id: number
  name: string
  role: Role
  skill: number
  salary: number
  trait: string
  resume: string
  morale: number
}
export interface News {
  id: number
  day: number
  title: string
  kind: 'good' | 'bad' | 'info'
}
export interface Scores {
  mmlu: number
  swe: number
  gpqa: number
  elo: number
}
export type Specialization =
  | 'Language'
  | 'Reasoning'
  | 'Coding'
  | 'Image'
  | 'Video'
  | 'Audio'
  | 'Multimodal'
  | 'Agents'
  | 'Science'
  | 'Robotics'
export interface Launch {
  id: number
  day: number
  price: number
  budget: number
  access: 'commercial' | 'open' | 'private'
  pitch: string
}
export interface LaunchSummary extends Launch {
  viewers: number
  signups: number
  sentiment: number
}
export interface ModelConfig {
  profile?: import('../research/model').Profile
  specialty?: Specialization
  family?: string
  version?: string
  name: string
  size: Size
  architecture: Architecture
  mix: Mix
  rlhf: boolean
  lr: number
}
export interface Training extends ModelConfig {
  progress: number
  loss: number[]
  spikes: number
}
export interface Model extends ModelConfig {
  release?: LaunchSummary
  feedback?: { helpful: number; flagged: number }
  ratingDay?: number
  id: number
  scores: Scores
  day: number
}
export interface Rival {
  valuation?: number
  offices?: number
  price?: number
  name: string
  model: string
  scores: Scores
}
export interface Contract {
  id: number
  name: string
  fee: number
  sla: number
  demand: number
  penalty: number
  skill: number
}
export interface GameState {
  race?: import("../race").Race
  guidance?: import("../guided/state").GuidanceState
  brand?:import('../brand').Brand
  network?:import('../network').Network
  tower?:import('../tower').Tower
  venture?:import('../venture').Venture
  institute?:import('../research').Institute
  council?:import('../council').Council

  journey?: import('../progression').Journey
  devices?: import('../devices').DevicesState
  commissions?: import('../commissions/terms').Commissions
  campaign?: import('../campaign/types').Campaign
  works?: import('../works').WorksState
  infra?: import('../infra').InfraState
  economy?: import('../economy').EconomyState
  discovery?: import('../discovery').DiscoveryState
  fleet?: import('../fleet').FleetState
  silicon?: import('../silicon').SiliconState
  products?: import('../products').ProductState
  empire?: import('../empire').EmpireState
  enterprise?: import('../enterprise').EnterpriseState
  frontier?: import('./frontier').FrontierState
  marketing?: MarketingState
  operations?: OperationsState
  founder: Founder
  social: SocialState
  business: BusinessState
  launch?: Launch
  lastLaunch?: LaunchSummary
  level?: number
  day: number
  cash: number
  allocation: number
  hardware: Hardware[]
  staff: Staff[]
  candidates: Staff[]
  training: Training | null
  models: Model[]
  liveId: number
  rivals: Rival[]
  news: News[]
  tiers: Record<Tier, boolean>
  users: Record<Tier, number>
  contracts: number[]
  research: Research[]
  poach: { id: number; rival: string; deadline: number } | null
  effects: Partial<Record<'shortage' | 'heatwave' | 'viral' | 'outage' | 'open', number>>
  won: boolean
  seed: number
  nextId: number
  computeGrants: Record<number, number>
  recentEvents?: number[]
  lastPenalty: number
  lastRefresh: number
  lastRescue: number
}
export interface Stats {
  memory: number
  requiredMemory: number
  power: number
  powerCap: number
  temp: number
  pue: number
  mrr: number
  net: number
  payroll: number
  tax: number
  utility: number
  upkeep: number
  solar: number
  cooling: number
  heat: number
  skill: Record<Role, number>
  compute: number
  throttle: number
  rawCompute: number
  reservedCompute: number
  trainingCompute: number
  inferenceCompute: number
  fleetPower: number
  fleetSites: number
  fleetRacks: number
  appUsers: number
  otherRevenue: number
  distribution:number
  expansionExpenses: number
  tokens: number
  demand: number
  uptime: number
  penalties: number
  rank: number
  live: Model
  users: number
  daysLeft: number
  revenue: Record<Tier, number>
  enterprise: number
}
export type Action =
  | { type: 'engineering'; order: import('../works/site').Order; amount: number; revision: number; day: number }
  | { type: 'rate'; id: number; helpful: boolean }
  | { type: 'rename'; id: number; name: string }
  | { type: 'launch'; plan: Launch }
  | { type: 'cancelLaunch' }
  | { type: 'allocate'; value: number }
  | { type: 'build'; kind: HardwareKind; slot?: number }
  | { type: 'repair' | 'sell' | 'hire' | 'fire' | 'raise' | 'deploy' | 'sign' | 'cancelContract'; id: number }
  | { type: 'refresh' | 'cancelTraining' | 'rescue' }
  | { type: 'counter'; offer: 'raise' | 'bonus' | 'compute' | 'decline' }
  | { type: 'train'; config: ModelConfig }
  | { type: 'lr'; value: number }
  | { type: 'research'; tech: Research }
  | { type: 'tier'; tier: Tier; enabled: boolean }
