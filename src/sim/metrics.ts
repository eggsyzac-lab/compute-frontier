import { reserveMW, councilEffects } from '../council/effects'
import { design } from '../research/model'
import { facultyCost, instituteSkill, campusUpkeep } from '../research'
import {deviceDemand} from '../devices/load'
import {radioDemand} from '../commissions/terms'
import {worksEffects} from '../works'
import {discoveryEffects} from '../discovery'
import {infraEffects} from '../infra'
import {economyEffects} from '../economy/finance'
import { fleetEffects } from '../fleet'
import { productEffects } from '../products'
import { siliconEffects } from '../silicon'
import { empireEffects } from '../empire'
import { enterpriseEffects } from '../enterprise'
import type {
  GameState,
  HardwareKind,
  Hardware,
  ModelConfig,
  Rival,
  Role,
  Stats,
  Staff,
  Model,
} from './types'
import { catalog, contracts, licenses, parameters, prices, trainingWork, workloads } from './data'
import { siteLevel } from '../expansion'
import { businessEffects } from '../business'

export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const round = (v: number, precision = 0) => {
  const k = 10 ** precision
  return Math.round(v * k) / k
}
// View-only placeholder. It is never registered as a model or ranked.
const unpublished: Model = {
  id: 0,
  name: 'No public model',
  day: 0,
  size: '7B',
  architecture: 'Dense',
  mix: { web: 0, code: 0, books: 0, synthetic: 0 },
  rlhf: false,
  lr: 1,
  scores: { mmlu: 0, gpqa: 0, swe: 0, elo: 0 },
}
export const liveModel = (s: GameState) => s.models.find((m) => m.id === s.liveId) ?? unpublished
export function bayLimit(s: GameState) {
  return [2, 4, 7, 11, 24, 24, 24][siteLevel(s)] ?? 24
}
export function planPrices(s: GameState, model = liveModel(s)) {
  const pro = model.release?.price ?? prices.pro
  return { free: prices.free, pro, ultra: pro * 10 }
}
export function rescueOffer(s: GameState) {
  if (s.founder.legacy || s.users.free + s.users.pro + s.users.ultra >= 10000)
    return { threshold: 100000, amount: 500000 }
  if (!s.liveId) return { threshold: 1200, amount: 2500 }
  return { threshold: 5000, amount: 15000 }
}
export const buildingStarter = (s: GameState) =>
  !s.founder.legacy && !s.hardware.some((h) => catalog[h.kind].compute)

export const operating = (s: GameState, kind: HardwareKind) =>
  s.hardware.filter((h) => h.kind === kind && !h.fault).length

export function buildCost(s: GameState, kind: HardwareKind) {
  if (kind === 'rig' && buildingStarter(s)) return 1200
  const shortage = catalog[kind].compute > 0 && s.effects.shortage
  return round(catalog[kind].cost * (shortage ? 1.35 : 1))
}

const purchaseValue = (h: Hardware) => (h.starter ? 1200 : catalog[h.kind].cost)

export function repairCost(h: Hardware) {
  if (h.fault === 'fried') return purchaseValue(h)
  const base = h.fault ? 0.13 : 0
  return Math.ceil(purchaseValue(h) * (base + (100 - h.health) * 0.003))
}

export function sellValue(h: Hardware) {
  return h.fault === 'fried' ? 0 : round((purchaseValue(h) * (h.fault ? 0.3 : 0.65) * h.health) / 100)
}

export function counterCost(s: GameState, offer: 'bonus' | 'raise' | 'decline' | 'compute') {
  const p = s.staff.find((person) => person.id === s.poach?.id)
  return !p || offer !== 'bonus' ? 0 : 2 * p.salary
}

export function trainCost(config: ModelConfig, s?: GameState) {
  const { mix, size, architecture, rlhf } = config
  return round(
    design(config).cost * (s && !s.models.length && size === '7B' ? 145 : licenses[size]) *
      (0.55 +
        mix.web * 0.001 +
        mix.synthetic * 0.002 +
        mix.code * 0.01 +
        mix.books * 0.016 +
        (rlhf ? 0.34 : 0) +
        (architecture === 'MoE' ? 0.12 : 0)),
  )
}

export const effectiveness = (p: Staff) =>
  p.skill * (0.5 + p.morale / 200) * (p.trait === 'Focused' ? 1.1 : p.trait === 'Ambitious' ? 1.18 : 1)

function skills(s: GameState) {
  const levels: Record<Role, number> = { research: 0, tech: 0, safety: 0, sales: 0, cuda: 0 }
  for (const p of s.staff) levels[p.role] += effectiveness(p)
  for (const role of Object.keys(levels) as Role[]) levels[role] = round(levels[role] + instituteSkill(s,role))
  return levels
}

export function leaderboard(s: GameState): Rival[] {
  const live = liveModel(s)
  const rows = [...s.rivals]
  if (live.id) rows.push({ name: s.founder.name, model: live.name, scores: live.scores })
  return rows.sort((a, b) => b.scores.elo - a.scores.elo)
}

export function memoryNeed(s: GameState, config: ModelConfig, cuda = skills(s).cuda) {
  const precision = s.research.includes('int4') ? 0.5 : s.research.includes('fp8') ? 1 : 2
  return Math.ceil(parameters[config.size] * design(config).ram * precision * (1 + 0.35 / (1 + cuda / 80)))
}

function daysFor(s: GameState, config: ModelConfig, compute: number, progress = 0) {
  if (!compute) return Infinity
  const open = s.effects.open ? 0.78 : 1
  const architecture = config.architecture === 'MoE' ? 0.78 : 1
  const post = config.rlhf ? 1.15 : 1
  const rate = 0.35 + config.lr * 0.65
  // First 7B starts with a public base checkpoint. Later runs train from scratch.
  const work = !s.models.length && config.size === '7B' ? 46 : trainingWork[config.size]
  return (work * design(config).duration * architecture * post * open * (1 - progress / 100)) / (compute * rate)
}

// A sprint can outlast one run, but never accelerates work past its last day.
// Leave the base calculation intact for dailyProgress and apply speed once.
function estimateDays(s: GameState, config: ModelConfig, compute: number, progress = 0) {
  const regular = daysFor(s, config, compute, progress)
  const response = s.race?.response
  if (response?.type !== 'sprint' || response.until <= s.day) return Math.ceil(regular)
  const accelerated = Math.min(response.until - s.day, regular / 1.35)
  return Math.ceil(regular - accelerated * 0.35)
}

// Use full- and zero-training capacity to account for dedicated servers
// when allocating the shared pool. The model is linear between these endpoints.
export function autoAllocation(s: GameState) {
  if (!s.training) return 0
  const max = stats({ ...s, allocation: 0 })
  const target = Math.ceil(max.demand * 1.1)
  if (!target) return 100
  if (max.tokens <= target) return 0
  const dedicated = stats({ ...s, allocation: 100 }).tokens
  return dedicated >= target ? 100 : Math.floor(((max.tokens - target) * 100) / (max.tokens - dedicated))
}

export function projectedRun(s: GameState, config: ModelConfig): GameState {
  if (s.training) return s
  const projected = { ...s, training: { ...config, loss: [], progress: 0, spikes: 0 } }
  if (s.frontier?.auto) projected.allocation = autoAllocation(projected)
  return projected
}
export function trainDays(s: GameState, config: ModelConfig) {
  const projected = projectedRun(s, config)
  return estimateDays(projected, config, stats(projected).trainingCompute)
}
export function dailyProgress(s: GameState, m: Stats) {
  return s.training ? 100 / daysFor(s, s.training, m.trainingCompute) : 0
}

export function stats(s: GameState): Stats {
  const live = liveModel(s)
  const skill = skills(s)
  const company=s.campaign?.stage??0
  if(company>=5){skill.research+=25;skill.safety+=15}
  const economy = businessEffects(s)
  const pricing = planPrices(s, live)
  const fleet = fleetEffects(s)
  const district=worksEffects(s)
  const council=councilEffects(s)
  const research=discoveryEffects(s)
  const infra=infraEffects(s)
  const market=economyEffects(s)
  const borrowed=(s.fleet?.lease??0)+(s.fleet?.burst??0)
  fleet.compute*=district.efficiency
  fleet.inference=borrowed+(fleet.inference-borrowed)*district.efficiency
  fleet.training*=district.efficiency
  const products = productEffects(s)
  const silicon = siliconEffects(s)
  const empire = empireEffects(s)
  const stage = s.frontier?.stage ?? 0
  const clients = contracts.filter((c) => live.id && s.contracts.includes(c.id))
  const demand = Math.ceil(
    radioDemand(s) + deviceDemand(s) +
    clients.reduce((sum, c) => sum + c.demand, 0) +
      s.users.free * 0.041 +
      s.users.pro * 0.18 +
      s.users.ultra * 1.02 +
      enterpriseEffects(s, 100).demand +
      products.demand -
      products.freeSavings,
  )
  const users = s.users.free + s.users.pro + s.users.ultra

  // Unused training capacity draws only standby power. Cooling is continuous,
  // so leaving a cluster idle increases PUE while lowering heat and utility costs.
  const standby = s.training ? 0 : s.allocation / 100
  let gpu = 0,
    heat = 0,
    cooling = 0,
    hvac = 0,
    solar = 0,
    backup = 0,
    grid = 0.15,
    upkeep = economy.overhead,
    memory = 0
  const chiller = operating(s, 'chiller') > 0
  const network = operating(s, 'switch')
  for (const h of s.hardware) {
    const item = catalog[h.kind]
    if (h.fault) continue
    const reliability = 0.5 + h.health / 200
    if (item.cooling > 0) {
      cooling += item.cooling * reliability
      hvac += item.power
    } else {
      const active = h.kind === 'b200' && !chiller ? 0.35 : 1
      heat += (h.starter ? 0.003 : item.power) * active * (item.compute ? 1 - 0.65 * standby : 1)
      gpu += item.compute * reliability * active * (h.kind !== 'rig' && !network ? 0.4 : 1)
      memory += item.memory
    }
    if (h.kind === 'backup') backup += item.capacity
    if (h.kind === 'solar') solar += item.capacity
    if (h.kind === 'transformer') grid += item.capacity
    upkeep += purchaseValue(h) * 0.009
  }
  if (s.effects.outage) grid *= company>=3?.58:.32
  const powerCap = grid + solar + backup + (s.effects.outage ? reserveMW(s) : 0)
  cooling*=research.cooling
  heat*=research.power
  const ratio = heat / Math.max(0.035, cooling)
  const temp = round(
    Math.min(110, 18 + 14 * Math.min(1, ratio) + Math.max(0, ratio - 1) * 48 + (s.effects.heatwave ? 11 : 0)),
    1,
  )
  const power = heat * 1.04 + hvac * Math.max(0.6, 1 - skill.tech / 800) * (s.effects.heatwave ? 1.25 : 1)
  const thermalLimit = clamp(1 - (temp - 47) / 47, 0.08, 1)
  const loadLimit = Math.min(1, powerCap / Math.max(0.001, power))
  const efficiency = thermalLimit * loadLimit
  const consumption = power * loadLimit
  const pue = heat ? power / heat : 1
  const gridDraw = Math.min(Math.max(0, consumption - solar), grid)
  const fuel = Math.max(0, consumption - solar - grid)
  const utility = round(720 * (gridDraw * 105 * economy.power * (company>=4&&gridDraw>.1?.9:1) + fuel * 340))

  const grants = Math.min(0.5, Object.keys(s.computeGrants).length * 0.05)
  const pool =
    (gpu * efficiency * (1 + Math.min(network, 3) * 0.08) + economy.compute + fleet.compute + district.compute + council.compute) * (1 - grants)
  const reservedCompute=clamp(infra.reserved,0,pool)
  const shared=pool-reservedCompute
  const compute = shared + (fleet.inference + fleet.training) * (1 - grants)
  const inferenceCompute = shared * (1 - (!s.training&&company>=2 ? 0 : s.allocation / 100)) + fleet.inference * (1 - grants)
  const trainingCompute = research.training * (s.institute?.remaining ? 0.9 : 1) * (company===8&&s.training&&parameters[s.training.size]>=100000?1.3:1) *
    ((shared * s.allocation) / 100 + fleet.training * (1 - grants)) *
    (1 + Math.min(skill.research / 400, 1.5)) *
    (stage === 4 ? 1.25 : 1 + stage * 0.05)
  memory += fleet.memory + district.memory + council.memory
  if (economy.compute) memory += Math.round(economy.compute * 4)
  const requiredMemory = live.id ? memoryNeed(s, live, skill.cuda) : 0
  const precisionGain = (s.research.includes('fp8') ? 1.4 : 1) * (s.research.includes('int4') ? 1.5 : 1)
  const decoder = s.research.includes('speculative') ? 1.8 : 1
  const scale =
    design(live).load * Math.pow(parameters[live.size] / 7, 0.48) *
    (live.architecture === 'MoE' ? 0.64 : 1) *
    workloads[live.specialty ?? 'Language'].demand
  const tokens = !live.id
    ? 0
    : Math.floor(
        (128 *
          inferenceCompute * research.inference *
          (stage === 4 ? 1.1 : 1) *
          (1 + skill.cuda / 210) *
          precisionGain *
          decoder *
          Math.min(1, memory / requiredMemory)) /
          scale,
      )
  const uptime = demand ? Math.min(100, (100 * tokens) / demand) : 100
  const deals = enterpriseEffects(s, uptime)
  const penalties = (s.campaign?.importedUntil??0)>s.day?0:deals.penalties + clients.reduce((sum, c) => sum + (uptime < c.sla ? c.penalty : 0), 0)
  const enterprise = deals.income + clients.reduce((sum, c) => sum + c.fee, 0)
  const revenue = {
    free: round((pricing.free * s.users.free * uptime) / 100),
    pro: pricing.pro * s.users.pro,
    ultra: pricing.ultra * s.users.ultra,
  }
  const marketingPayroll = s.marketing?.staff.reduce((sum, member) => sum + member.salary, 0) ?? 0
  const payroll = s.staff.reduce((sum, p) => sum + p.salary, s.business.salary + marketingPayroll + (s.institute?facultyCost(s.institute):0))
  const otherRevenue = market.income + council.income + research.income + infra.income + district.income + fleet.income + products.income + silicon.income + empire.income
  // Consumer distribution and account servicing above the small-lab allowance.
  const distribution=s.campaign&&s.day>=s.campaign.importedUntil&&users>1e6?
    round((1-1e6/users)*(.045*users+.12*(revenue.pro+revenue.ultra))):0
  const expansionExpenses =
    market.expenses + council.expenses + (s.institute?.campuses??0)*campusUpkeep + research.expenses + infra.expenses + district.expenses + fleet.expenses + products.expenses + silicon.expenses + empire.expenses + deals.expenses
  const mrr = revenue.free + revenue.pro + revenue.ultra + enterprise + otherRevenue
  const profit = mrr - distribution - payroll - utility - penalties - round(upkeep) - expansionExpenses
  const tax = round((Math.max(0, profit) * economy.tax) / 100)
  const net = round(profit - tax)
  return {
    power: round(power, 3),
    powerCap: round(powerCap, 3),
    temp,
    pue: round(pue, 2),
    mrr,
    net,
    payroll,
    tax,
    utility,
    upkeep: round(upkeep),
    solar: round(solar, 2),
    cooling: round(cooling, 3),
    heat: round(heat, 3),
    skill,
    compute: round(compute, 2),
    rawCompute:compute+reservedCompute,
    reservedCompute,
    throttle: round(100 * (1 - efficiency), 1),
    inferenceCompute,
    fleetPower: round(fleet.mw+district.mw, 6),
    fleetSites: fleet.sites,
    fleetRacks: fleet.racks+district.racks,
    appUsers: products.users,
    otherRevenue,
    expansionExpenses,distribution,
    trainingCompute: round(trainingCompute, 2),
    tokens,
    demand,
    uptime: Math.floor(uptime * 1000) / 1000,
    penalties,
    live,
    users,
    // The public table puts rivals first on ties. Avoid sorting a new
    // leaderboard on every stats call, including every drag of a slider.
    rank: live.id ? s.rivals.reduce((rank, r) => rank + Number(r.scores.elo >= live.scores.elo), 1) : 0,
    daysLeft: s.training ? estimateDays(s, s.training, trainingCompute, s.training.progress) : 0,
    revenue,
    enterprise,
    memory,
    requiredMemory,
  }
}
