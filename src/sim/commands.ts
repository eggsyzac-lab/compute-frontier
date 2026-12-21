import { runDesignError } from '../research'
import { build, quote } from '../works/orders'
import { estateOf } from '../works/site'
import { balance } from './frontier'
import { rememberPeak } from '../progression'
import type { Action, GameState, ModelConfig } from './types'
import { catalog, contracts, science, sizes, parameters, technologies, specialties } from './data'
import {
  bayLimit,
  projectedRun,
  buildingStarter,
  buildCost,
  counterCost,
  operating,
  repairCost,
  rescueOffer,
  round,
  sellValue,
  stats,
  trainCost,
} from './metrics'
import {
  candidate,
  checkVictory,
  copy,
  forkSimulation,
  launchError,
  launchModel,
  leave,
  lossAt,
  morale,
  news,
  protectSandbox,
  refresh,
  upgradeSite,
} from './world'

function validRate(value: number) {
  return value >= 0.5 && value <= 2 ? null : 'Set learning rate between 0.5 and 2.'
}

function validateRun(s: GameState, c: ModelConfig) {
  if (s.training) return 'Finish or cancel your current training run.'
  if (!c.name.trim() || c.name.trim().length > 32) return 'Use a model name of 1–32 characters.'
  if (s.models.some((m) => m.name.toLowerCase() === c.name.trim().toLowerCase()))
    return 'Choose a new model name.'
  if (c.specialty !== undefined && !specialties.includes(c.specialty)) return 'Choose a specialization.'
  if ((c.family?.length ?? 0) > 24 || (c.version?.length ?? 0) > 12)
    return 'Use up to 24 family and 12 version characters.'
  if (c.architecture !== 'Dense' && c.architecture !== 'MoE') return 'Choose an architecture.'
  if (!sizes.includes(c.size)) return 'Choose a parameter size.'
  const issue=runDesignError(s,c)
  if(issue)return issue
  if (parameters[c.size]>=1800 && c.architecture !== 'MoE') return c.size+' requires MoE.'
  if (c.size==='100T' && (s.frontier?.stage??0)<3) return 'Complete safety trials in Global → AGI research.'
  const level = science[c.size]
  const metrics = stats(s.frontier?.auto ? projectedRun(s,c) : s)
  if (parameters[c.size]>=5000 && metrics.memory<parameters[c.size])
    return 'Requires '+parameters[c.size].toLocaleString('en-US')+' GB memory. Expand in Global.'
  if (metrics.skill.research < level) return 'Requires ' + level + ' research skill.'
  if ((c.size !== '7B' || c.architecture === 'MoE') && !operating(s, 'switch') && !metrics.fleetRacks)
    return 'Requires an InfiniBand switch.'
  const parts = [c.mix.books, c.mix.code, c.mix.synthetic, c.mix.web]
  if (
    parts.some((v) => v < 0 || v > 100) ||
    Math.abs(parts.reduce((a, b) => a + b, 0) - 100) > 1e-6 ||
    parts.some((v) => !Number.isFinite(v))
  )
    return 'Dataset weights must total 100%.'
  if (!metrics.trainingCompute && s.frontier?.auto) return 'Auto split needs more spare capacity. Add GPUs or set training manually.'
  if (!metrics.trainingCompute) return 'Allocate working GPUs to training first.'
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
    case 'engineering': {
      // An engineering quote can only add utilities, install equipment or service it.
      // Never accept property purchases, demolition, blueprints or a stale order.
      const o = a.order
      if (o.pattern !== undefined || !['rack','repair','cable','fiber','pipe','power','switch','air',
        'liquid','immersion','generator','substation','road'].includes(o.kind)) return 'Use the construction editor for this order.'
      if (s.day !== a.day || estateOf(s, o.site).edits !== a.revision) return 'This site changed. Review the new quote.'
      const q = quote(s, o)
      if (typeof q === 'string') return q
      if (q.amount <= 0 || a.amount !== q.amount) return 'The cost changed. Review the new quote.'
      return funds(q.amount)
    }
    case 'rename': {
      const name = a.name.trim()
      if (!s.models.some((m) => m.id === a.id)) return 'Model unavailable.'
      if (!name || name.length > 32) return 'Use a model name of 1–32 characters.'
      if (
        name.toLowerCase() === s.training?.name.toLowerCase() ||
        s.models.some((m) => m.id !== a.id && m.name.toLowerCase() === name.toLowerCase())
      )
        return 'Choose a unique model name.'
      return null
    }
    case 'rate': {
      const model = s.models.find((m) => m.id === a.id)
      if (!model) return 'Model unavailable.'
      return model.ratingDay === s.day ? 'You can rate this model again tomorrow.' : null
    }
    case 'launch':
      return launchError(s, a.plan)
    case 'cancelLaunch':
      return s.launch ? null : 'No scheduled launch.'
    case 'allocate':
      return a.value >= 0 && a.value <= 100 ? null : 'Choose a share between 0% and 100%.'
    case 'build': {
      if (s.hardware.length >= 24) return 'All 24 bays are full. Sell equipment to make room.'
      if (
        a.slot !== undefined &&
        (!Number.isInteger(a.slot) ||
          a.slot < 0 ||
          a.slot >= bayLimit(s) ||
          s.hardware.some((h) => h.slot === a.slot))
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
      return validateRun(s, a.config) ?? funds(trainCost(a.config, s))
    case 'lr':
      return s.training ? validRate(a.value) : 'No active training run.'
    case 'cancelTraining':
      return s.training ? null : 'No active training run.'
    case 'deploy':
      if (!s.founder.legacy) return 'Choose a release plan in Models.'
      if (s.launch) return 'Cancel your scheduled launch first.'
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
      if (!s.liveId) return 'Launch a model before signing API contracts.'
      const contract = contracts.find((c) => c.id === a.id)
      if (!contract || s.contracts.includes(a.id)) return 'Contract unavailable.'
      if (stats(s).skill.sales < contract.skill) return 'Requires ' + contract.skill + ' sales skill.'
      return null
    }
    case 'cancelContract':
      return s.contracts.includes(a.id) ? null : 'Contract inactive.'
    case 'rescue':
      if(s.campaign?.mode==='challenge'&&s.campaign.result==='active')return 'Restructuring grants are disabled during timed challenges.'
      if (s.cash >= rescueOffer(s).threshold) return 'Only available when cash runs low.'
      return s.day - s.lastRescue >= 30
        ? null
        : 'Available again in ' + (s.lastRescue + 30 - s.day) + ' days.'
  }
}

export function act(current: GameState, a: Action): GameState {
  if (reason(current, a)) return current
  // Sliders can send an action on every touch move. Only one field changes,
  // so keep the rest of the previous snapshot read-only.
  const s = a.type === 'allocate'
    ? { ...current }
    : a.type === 'lr' && current.training
      ? { ...current, training: { ...current.training } }
      : forkSimulation(current)
  execute(s, a)
  return s
}

// Used by departments operating on an already isolated daily snapshot.
// Keep a single validation path, even if the same day contains several actions.
export function applyAction(s: GameState, a: Action): string | null {
  const error = reason(s, a)
  if (error) return error
  execute(s, a)
  return null
}

function execute(s: GameState, a: Action) {
  // These actions remove subscribers immediately, before the daily settlement.
  if (a.type === 'tier' || a.type === 'rescue') rememberPeak(s, news)
  switch (a.type) {
    case 'engineering':
      build(s, a.order)
      break
    case 'rename': {
      const m = s.models.find((m) => m.id === a.id)!
      const previous = m.name
      m.name = a.name.trim()
      news(s, previous + ' is now called ' + m.name + '.')
      break
    }
    case 'rate': {
      const m = s.models.find((m) => m.id === a.id)!
      m.feedback ??= { helpful: 0, flagged: 0 }
      m.feedback[a.helpful ? 'helpful' : 'flagged']++
      m.ratingDay = s.day
      break
    }
    case 'launch': {
      const plan = copy(a.plan)
      s.cash -= plan.budget
      if (plan.day === s.day) launchModel(s, plan)
      else {
        s.launch = plan
        const model = s.models.find((m) => m.id === plan.id)!
        news(
          s,
          model.name +
            ' ' +
            (plan.access === 'private' ? 'internal demo' : 'launch') +
            ' scheduled in ' +
            (plan.day - s.day) +
            ' days.',
        )
      }
      break
    }
    case 'cancelLaunch': {
      s.cash += round(s.launch!.budget * 0.75)
      delete s.launch
      news(s, 'Launch canceled. 75% of the campaign budget was refunded.')
      break
    }
    case 'allocate':
      if (s.frontier?.auto) s.frontier = {...s.frontier, auto:false}
      s.allocation = round(a.value)
      break
    case 'build': {
      const slot = a.slot ?? firstFree(s)
      s.cash -= buildCost(s, a.kind)
      const grant = a.kind === 'rig' && buildingStarter(s) ? { starter: true } : {}
      s.hardware.push({ id: s.nextId++, slot, kind: a.kind, health: 100, fault: null, ...grant })
      upgradeSite(s)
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
      upgradeSite(s)
      news(s, p.name + ' joined ' + s.founder.name + '.', 'good')
      break
    }
    case 'fire':
    case 'raise': {
      const p = s.staff.find((p) => p.id === a.id)!
      if (a.type === 'fire') {
        leave(s, a.id)
        news(s, p.name + ' left ' + s.founder.name + '.')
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
        news(s, p.name + ' turned down ' + s.poach!.rival + ' and stayed at ' + s.founder.name + '.', 'good')
      }
      s.poach = null
      break
    }
    case 'train':
      s.cash -= trainCost(a.config, s)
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
      s.cash = Math.max(0, s.cash) + rescueOffer(s).amount
      s.lastRescue = s.day
      for (const tier of ['free', 'pro', 'ultra'] as const) s.users[tier] = round(s.users[tier] * 0.8)
      news(s, 'Restructuring approved. Debt is cleared and 20% of users leave.', 'good')
      break
  }
  if (a.type === 'launch' || a.type === 'deploy') rememberPeak(s, news)
  if (a.type==='train' || a.type==='cancelTraining') balance(s)
  protectSandbox(s)
}
