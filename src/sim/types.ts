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
export type Size = '7B' | '70B' | '400B' | '1.8T'
export type Architecture = 'Dense' | 'MoE'
export type Mix = { web: number; code: number; books: number; synthetic: number }
export type Research = 'fp8' | 'int4' | 'speculative'
export type Tier = 'free' | 'pro' | 'ultra'
export interface Hardware {
  id: number
  slot: number
  kind: HardwareKind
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
export interface ModelConfig {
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
  id: number
  scores: Scores
  day: number
}
export interface Rival {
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
  utility: number
  upkeep: number
  solar: number
  cooling: number
  heat: number
  skill: Record<Role, number>
  compute: number
  throttle: number
  trainingCompute: number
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
  | { type: 'allocate'; value: number }
  | { type: 'build'; kind: HardwareKind; slot?: number }
  | { type: 'repair' | 'sell' | 'hire' | 'fire' | 'raise' | 'deploy' | 'sign' | 'cancelContract'; id: number }
  | { type: 'refresh' | 'cancelTraining' | 'rescue' }
  | { type: 'counter'; offer: 'raise' | 'bonus' | 'compute' | 'decline' }
  | { type: 'train'; config: ModelConfig }
  | { type: 'lr'; value: number }
  | { type: 'research'; tech: Research }
  | { type: 'tier'; tier: Tier; enabled: boolean }
