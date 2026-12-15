import type { GameState, HardwareKind, Hardware, ModelConfig, Rival, Role, Stats, Staff } from './types'
import { catalog, contracts, licenses, parameters, prices, trainingWork } from './data'

export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))
export const round = (v: number, precision = 0) => {
  const k = 10 ** precision
  return Math.round(v * k) / k
}
export const liveModel = (s: GameState) => s.models.find((m) => m.id === s.liveId)!
export const operating = (s: GameState, kind: HardwareKind) =>
  s.hardware.filter((h) => h.kind === kind && !h.fault).length

export function buildCost(s: GameState, kind: HardwareKind) {
  const shortage = catalog[kind].compute > 0 && s.effects.shortage
  return round(catalog[kind].cost * (shortage ? 1.35 : 1))
}

export function repairCost(h: Hardware) {
  if (h.fault === 'fried') return catalog[h.kind].cost
  const base = h.fault ? 0.13 : 0
  return Math.ceil(catalog[h.kind].cost * (base + (100 - h.health) * 0.003))
}

export function sellValue(h: Hardware) {
  return h.fault === 'fried' ? 0 : round((catalog[h.kind].cost * (h.fault ? 0.3 : 0.65) * h.health) / 100)
}

export function counterCost(s: GameState, offer: 'bonus' | 'raise' | 'decline' | 'compute') {
  const p = s.staff.find((person) => person.id === s.poach?.id)
  return !p || offer !== 'bonus' ? 0 : 2 * p.salary
}

export function trainCost(config: ModelConfig) {
  const { mix, size, architecture, rlhf } = config
  return round(
    licenses[size] *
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
  for (const role of Object.keys(levels) as Role[]) levels[role] = round(levels[role])
  return levels
}

export function leaderboard(s: GameState): Rival[] {
  const live = liveModel(s)
  return [...s.rivals, { name: 'Frontier', model: live.name, scores: live.scores }].sort(
    (a, b) => b.scores.elo - a.scores.elo,
  )
}

export function memoryNeed(s: GameState, config: ModelConfig) {
  const precision = s.research.includes('int4') ? 0.5 : s.research.includes('fp8') ? 1 : 2
  return Math.ceil(parameters[config.size] * precision * (1 + 0.35 / (1 + skills(s).cuda / 80)))
}

function daysFor(s: GameState, config: ModelConfig, compute: number, progress = 0) {
  if (!compute) return Infinity
  const open = s.effects.open ? 0.78 : 1
  const architecture = config.architecture === 'MoE' ? 0.78 : 1
  const post = config.rlhf ? 1.15 : 1
  const rate = 0.35 + config.lr * 0.65
  return (trainingWork[config.size] * architecture * post * open * (1 - progress / 100)) / (compute * rate)
}

export function trainDays(s: GameState, config: ModelConfig) {
  const projected = s.training ? s : { ...s, training: { ...config, loss: [], progress: 0, spikes: 0 } }
  return Math.ceil(daysFor(projected, config, stats(projected).trainingCompute))
}
export function dailyProgress(s: GameState, m: Stats) {
  return s.training ? 100 / daysFor(s, s.training, m.trainingCompute) : 0
}

export function stats(s: GameState): Stats {
  const live = liveModel(s)
  const skill = skills(s)
  const clients = contracts.filter((c) => s.contracts.includes(c.id))
  const demand = Math.ceil(
    clients.reduce((sum, c) => sum + c.demand, 0) +
      s.users.free * 0.041 +
      s.users.pro * 0.18 +
      s.users.ultra * 1.02,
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
    upkeep = 0,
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
      heat += item.power * active * (item.compute ? 1 - 0.65 * standby : 1)
      gpu += item.compute * reliability * active * (h.kind !== 'rig' && !network ? 0.4 : 1)
      memory += item.memory
    }
    if (h.kind === 'backup') backup += item.capacity
    if (h.kind === 'solar') solar += item.capacity
    if (h.kind === 'transformer') grid += item.capacity
    upkeep += item.cost * 0.009
  }
  if (s.effects.outage) grid *= 0.32
  const powerCap = grid + solar + backup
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
  const utility = round(720 * (gridDraw * 105 + fuel * 340))

  const grants = Math.min(0.5, Object.keys(s.computeGrants).length * 0.05)
  const compute = gpu * efficiency * (1 + Math.min(network, 3) * 0.08) * (1 - grants)
  const trainingCompute = ((compute * s.allocation) / 100) * (1 + Math.min(skill.research / 400, 1.5))
  const requiredMemory = memoryNeed(s, live)
  const precisionGain = (s.research.includes('fp8') ? 1.4 : 1) * (s.research.includes('int4') ? 1.5 : 1)
  const decoder = s.research.includes('speculative') ? 1.8 : 1
  const scale = Math.pow(parameters[live.size] / 7, 0.48) * (live.architecture === 'MoE' ? 0.64 : 1)
  const tokens = Math.floor(
    (128 *
      compute *
      (1 - s.allocation / 100) *
      (1 + skill.cuda / 210) *
      precisionGain *
      decoder *
      Math.min(1, memory / requiredMemory)) /
      scale,
  )
  const uptime = demand ? Math.min(100, (100 * tokens) / demand) : 100
  const penalties = clients.reduce((sum, c) => sum + (uptime < c.sla ? c.penalty : 0), 0)
  const enterprise = clients.reduce((sum, c) => sum + c.fee, 0)
  const revenue = {
    free: round((prices.free * s.users.free * uptime) / 100),
    pro: prices.pro * s.users.pro,
    ultra: prices.ultra * s.users.ultra,
  }
  const payroll = s.staff.reduce((sum, p) => sum + p.salary, 0)
  const mrr = revenue.free + revenue.pro + revenue.ultra + enterprise
  const net = round(mrr - payroll - utility - penalties - upkeep)
  return {
    power: round(power, 3),
    powerCap: round(powerCap, 3),
    temp,
    pue: round(pue, 2),
    mrr,
    net,
    payroll,
    utility,
    upkeep: round(upkeep),
    solar: round(solar, 2),
    cooling: round(cooling, 3),
    heat: round(heat, 3),
    skill,
    compute: round(compute, 2),
    throttle: round(100 * (1 - efficiency), 1),
    trainingCompute: round(trainingCompute, 2),
    tokens,
    demand,
    uptime: Math.floor(uptime * 1000) / 1000,
    penalties,
    live,
    users,
    rank: leaderboard(s).findIndex((row) => row.name === 'Frontier') + 1,
    daysLeft: s.training ? Math.ceil(daysFor(s, s.training, trainingCompute, s.training.progress)) : 0,
    revenue,
    enterprise,
    memory,
    requiredMemory,
  }
}
