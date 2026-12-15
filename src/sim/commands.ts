import type { Action, GameState, ModelConfig } from './types'
import { catalog, contracts, science, sizes, technologies } from './data'
import { buildCost, counterCost, operating, repairCost, round, sellValue, stats, trainCost } from './metrics'
import { candidate, checkVictory, copy, leave, lossAt, morale, news, refresh } from './world'

function validRate(value: number) {
  return value >= 0.5 && value <= 2 ? null : 'Set learning rate between 0.5 and 2.'
}

function validateRun(s: GameState, c: ModelConfig) {
  if (s.training) return 'Finish or cancel your current training run.'
  if (!c.name.trim() || c.name.trim().length > 32) return 'Use a model name of 1–32 characters.'
  if (s.models.some((m) => m.name.toLowerCase() === c.name.trim().toLowerCase()))
    return 'Choose a new model name.'
  if (!sizes.includes(c.size)) return 'Choose a parameter size.'
  if (c.size === '1.8T' && c.architecture !== 'MoE') return '1.8T requires MoE.'
  const level = science[c.size]
  if (stats(s).skill.research < level) return 'Requires ' + level + ' research skill.'
  if ((c.size !== '7B' || c.architecture === 'MoE') && !operating(s, 'switch'))
    return 'Requires an InfiniBand switch.'
  const parts = [c.mix.books, c.mix.code, c.mix.synthetic, c.mix.web]
  if (
    parts.some((v) => v < 0 || v > 100) ||
    Math.abs(parts.reduce((a, b) => a + b, 0) - 100) > 1e-6 ||
    parts.some((v) => !Number.isFinite(v))
  )
    return 'Dataset weights must total 100%.'
  if (!stats(s).trainingCompute) return 'Allocate working GPUs to training first.'
  return validRate(c.lr)
}

function firstFree(s: GameState) {
  let slot = 0
  while (s.hardware.some((h) => h.slot === slot)) slot++
  return slot
}

// UI and reducer call the same guards, including when a day ticks between taps.
export function reason(s: GameState, a: Action): string | null {
  const funds = (cost: number) => (s.cash < cost ? 'Not enough cash.' : null)
  switch (a.type) {
    case 'allocate':
      return a.value >= 0 && a.value <= 100 ? null : 'Choose a share between 0% and 100%.'
    case 'build': {
      if (s.hardware.length >= 24) return 'All 24 bays are full. Sell equipment to make room.'
      if (
        a.slot !== undefined &&
        (!Number.isInteger(a.slot) || a.slot < 0 || a.slot >= 24 || s.hardware.some((h) => h.slot === a.slot))
      )
        return 'Choose an empty bay.'
      if ((a.kind === 'h100' || a.kind === 'b200') && !operating(s, 'switch'))
        return 'Install an InfiniBand switch first.'
      if (a.kind === 'b200' && !operating(s, 'chiller')) return 'Install a liquid chiller first.'
      return funds(buildCost(s, a.kind))
    }
    case 'sell':
    case 'repair': {
      const h = s.hardware.find((h) => h.id === a.id)
      if (!h) return 'Equipment removed.'
      if (a.type === 'sell') return null
      if (h.fault === 'fried') return 'Permanent damage. Sell and replace this unit.'
      if (h.health === 100 && !h.fault) return 'Already in perfect condition.'
      return funds(repairCost(h))
    }
    case 'hire': {
      if (s.staff.length >= 24) return 'Team limit reached (24).'
      const p = s.candidates.find((p) => p.id === a.id)
      return p ? funds(p.salary) : 'Candidate unavailable.'
    }
    case 'raise':
    case 'fire': {
      const p = s.staff.find((p) => p.id === a.id)
      if (!p) return 'No longer employed.'
      if (a.type === 'raise' && p.morale === 100) return 'Morale is already at 100%.'
      return null
    }
    case 'refresh':
      return funds(8000)
    case 'counter':
      if (!s.poach) return 'No pending offer.'
      if (a.offer === 'compute' && s.computeGrants[s.poach.id]) return 'Already has dedicated compute.'
      return a.offer === 'bonus' ? funds(counterCost(s, a.offer)) : null
    case 'train':
      return validateRun(s, a.config) ?? funds(trainCost(a.config))
    case 'lr':
      return s.training ? validRate(a.value) : 'No active training run.'
    case 'cancelTraining':
      return s.training ? null : 'No active training run.'
    case 'deploy':
      if (a.id === s.liveId) return 'Already deployed.'
      return s.models.some((m) => m.id === a.id) ? null : 'Model unavailable.'
    case 'research': {
      if (s.research.includes(a.tech)) return 'Research complete.'
      if (a.tech === 'int4' && !s.research.includes('fp8')) return 'Research FP8 first.'
      const need = { fp8: 45, int4: 95, speculative: 140 }[a.tech]
      if (stats(s).skill.cuda < need) return 'Requires ' + need + ' CUDA skill.'
      return funds(technologies[a.tech].cost)
    }
    case 'tier':
      if (!a.enabled && Object.values(s.tiers).filter(Boolean).length === 1 && s.tiers[a.tier])
        return 'Keep at least one tier active.'
      return null
    case 'sign': {
      const contract = contracts.find((c) => c.id === a.id)
      if (!contract || s.contracts.includes(a.id)) return 'Contract unavailable.'
      if (stats(s).skill.sales < contract.skill) return 'Requires ' + contract.skill + ' sales skill.'
      return null
    }
    case 'cancelContract':
      return s.contracts.includes(a.id) ? null : 'Contract inactive.'
    case 'rescue':
      if (s.cash >= 100000) return 'Only available below $100k.'
      return s.day - s.lastRescue >= 30
        ? null
        : 'Available again in ' + (s.lastRescue + 30 - s.day) + ' days.'
  }
}

export function act(current: GameState, a: Action): GameState {
  if (reason(current, a)) return current
  const s = copy(current)
  switch (a.type) {
    case 'allocate':
      s.allocation = round(a.value)
      break
    case 'build': {
      const slot = a.slot ?? firstFree(s)
      s.cash -= buildCost(s, a.kind)
      s.hardware.push({ id: s.nextId++, slot, kind: a.kind, health: 100, fault: null })
      news(s, catalog[a.kind].name + ' online in bay ' + (slot + 1) + '.', 'good')
      const m = stats(s)
      if (m.temp > 47) news(s, 'Thermal throttling! Add cooling before GPUs overheat.', 'bad')
      if (m.power > m.powerCap) news(s, 'Power demand exceeds capacity. Expand your power supply.', 'bad')
      break
    }
    case 'sell':
    case 'repair': {
      const h = s.hardware.find((h) => h.id === a.id)!
      if (a.type === 'sell') {
        s.cash += sellValue(h)
        s.hardware = s.hardware.filter((h) => h.id !== a.id)
        news(s, catalog[h.kind].name + ' removed from bay ' + (h.slot + 1) + '.')
      } else {
        s.cash -= repairCost(h)
        h.fault = null
        h.health = 100
        news(s, 'Bay ' + (h.slot + 1) + ' repaired. Full performance restored.', 'good')
      }
      break
    }
    case 'hire': {
      const i = s.candidates.findIndex((p) => p.id === a.id)
      const p = s.candidates[i]
      s.cash -= p.salary
      s.staff.push(p)
      s.candidates[i] = candidate(s, p.role)
      news(s, p.name + ' joined Frontier.', 'good')
      break
    }
    case 'fire':
    case 'raise': {
      const p = s.staff.find((p) => p.id === a.id)!
      if (a.type === 'fire') {
        leave(s, a.id)
        news(s, p.name + ' left Frontier.')
      } else {
        p.salary = round(p.salary * 1.15)
        morale(p, 20)
        news(s, p.name + ' received a 15% raise.', 'good')
      }
      break
    }
    case 'refresh':
      refresh(s)
      s.cash -= 8000
      news(s, 'New candidates are available.')
      break
    case 'counter': {
      const p = s.staff.find((p) => p.id === s.poach!.id)!
      if (a.offer === 'decline') {
        news(s, p.name + ' accepted an offer from ' + s.poach!.rival + '.', 'bad')
        leave(s, p.id)
      } else {
        if (a.offer === 'bonus') s.cash -= counterCost(s, a.offer)
        if (a.offer === 'raise') p.salary = round(p.salary * 1.25)
        if (a.offer === 'compute') s.computeGrants[p.id] = s.day + 60
        morale(p, 30)
        news(s, p.name + ' turned down ' + s.poach!.rival + ' and stayed at Frontier.', 'good')
      }
      s.poach = null
      break
    }
    case 'train':
      s.cash -= trainCost(a.config)
      s.training = {
        ...copy(a.config),
        name: a.config.name.trim(),
        spikes: 0,
        progress: 0,
        loss: [lossAt(s, 0)],
      }
      news(s, 'Training started for ' + s.training.name + ' · ' + s.training.size + '.')
      break
    case 'lr':
      s.training!.lr = a.value
      break
    case 'cancelTraining':
      news(s, s.training!.name + ' training canceled. Data costs cannot be recovered.')
      s.training = null
      break
    case 'deploy': {
      const model = s.models.find((m) => m.id === a.id)!
      s.liveId = model.id
      news(s, model.name + ' is live with ' + model.scores.elo + ' Arena Elo.', 'good')
      checkVictory(s)
      if (stats(s).uptime < 99) news(s, 'API demand exceeds capacity. Shift GPUs to inference.', 'bad')
      break
    }
    case 'research':
      s.cash -= technologies[a.tech].cost
      s.research.push(a.tech)
      news(s, technologies[a.tech].name + ' enabled for all models.', 'good')
      break
    case 'tier':
      s.tiers[a.tier] = a.enabled
      if (!a.enabled) s.users[a.tier] = 0
      news(s, a.tier.toUpperCase() + ' tier ' + (a.enabled ? 'opened.' : 'closed.'))
      break
    case 'sign':
    case 'cancelContract':
      if (a.type === 'sign') s.contracts.push(a.id)
      else s.contracts = s.contracts.filter((id) => id !== a.id)
      news(
        s,
        contracts.find((c) => c.id === a.id)!.name +
          ' contract ' +
          (a.type === 'sign' ? 'signed.' : 'ended.'),
      )
      break
    case 'rescue':
      s.cash = Math.max(0, s.cash) + 500000
      s.lastRescue = s.day
      for (const tier of ['free', 'pro', 'ultra'] as const) s.users[tier] = round(s.users[tier] * 0.8)
      news(s, 'Restructuring clears debt and raises $500k. Subscriber count falls 20%.', 'good')
      break
  }
  return s
}
