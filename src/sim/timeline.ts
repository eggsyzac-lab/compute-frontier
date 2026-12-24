import {retained} from '../council/effects'
import { monthly, safetyNet } from "../guided/state"
import { runCabinet } from "../guided/executives"
import { design, transfer } from '../research/model'
import {dailyBrand} from '../brand'
import {dailyNetwork} from '../network'
import {dailyInstitute} from '../research'
import {dailyCouncil} from '../council'
import {dailyVenture} from '../venture'
import {dailyTower} from '../tower'
import {dailyDevices} from '../devices'
import {rememberPeak} from '../progression'
import {dailyCommissions} from '../commissions'
import {dailyCampaign} from '../campaign'
import {dailyWorks} from '../works'
import {dailyDiscovery,discoveryEffects} from '../discovery'
import {dailyEconomy} from '../economy'
import {dailyInfra} from '../infra'
import { dailyFleet } from '../fleet'
import { dailySilicon } from '../silicon'
import { dailyProducts } from '../products'
import { dailyEnterprise } from '../enterprise'
import { dailyEmpire } from '../empire'
import { dailyFrontier } from './frontier'
import type { GameState, Scores, Staff, Stats, Training } from './types'
import { active, solvency } from '../race'
import { catalog, sizes, workloads, rivals, challengers } from './data'
import { dailySocial } from '../social'
import { dailyMarketing } from '../marketing'
import { dailyOperations } from '../operations'
import { dailyBusiness, businessEffects } from '../business'
import { clamp, dailyProgress, round, stats, planPrices, rescueOffer } from './metrics'
import {
  checkVictory,
  forkSimulation,
  launchDay,
  leave,
  lossAt,
  morale,
  news,
  pick,
  protectSandbox,
  random,
  refresh,
  signups,
} from './world'

function benchmark(run: Training, m: Stats, s: GameState): Scores {
  const profile = design(run)
  const focus = run.specialty ? workloads[run.specialty] : null
  // Positive examples and flagged mistakes are useful to future family iterations.
  const family = run.family?.trim().toLowerCase()
  const reviews = family
    ? s.models.reduce((sum, model) => {
        if (family !== (model.family || model.name).trim().toLowerCase() || !model.feedback) return sum
        return sum + model.feedback.helpful + model.feedback.flagged
      }, 0)
    : 0
  const iteration = Math.min(5, Math.log2(1 + reviews))
  const tier = sizes.indexOf(run.size)
  const { books, code, synthetic, web } = run.mix
  // Diverse high-quality corpora perform best. Above 40% synthetic, correlated
  // errors propagate and each new generation loses more of the long tail.
  const collapse = Math.max(0, synthetic - 40) * 0.47
  const proprietary=(s.campaign?.stage??0)>=6?Math.min(2,(s.silicon?.designs.length??0)*.25):0
  const expertise = Math.min(6, m.skill.research / 65)+proprietary
  const diversity = Math.min(1, web / 15, code / 15, books / 10) * 2.5
  const quality =
    transfer(s,run) + iteration + expertise + diversity + (run.rlhf ? 2 : 0) - collapse - Math.min(12, run.spikes * 1.5)
  const ceiling = Math.min(98 + Math.max(0,tier-7)*.5, [65, 76, 84, 90, 93, 95, 97, 98, 98.5, 99, 99.5][tier] + expertise * 1.5)
  const mmlu = round(
    clamp(
      [56, 67, 74, 80, 82, 84, 86, 88, 89, 90, 91][tier] + profile.reasoning +
        (focus?.general ?? 0) +
        quality +
        Math.min(7, books * 0.2) +
        Math.min(3, web * 0.08),
      5,
      ceiling,
    ),
    1,
  )
  const swe = round(
    clamp(
      [15, 30, 47, 58, 64, 69, 74, 80, 82, 84, 86][tier] + profile.coding + (focus?.coding ?? 0) + quality + Math.min(18, code * 0.32),
      1,
      ceiling - 6,
    ),
    1,
  )
  const gpqa = round(
    clamp(
      [22, 37, 51, 64, 69, 74, 79, 84, 86, 88, 90][tier] + profile.science +
        (focus?.science ?? 0) +
        quality +
        Math.min(15, code * 0.22) +
        Math.min(5, books * 0.2),
      1,
      ceiling - 4,
    ),
    1,
  )
  const elo = round(
    649 + profile.elo + Math.max(0, tier-3) * 25 + 4 * mmlu + 3 * swe + 3 * gpqa + (run.rlhf ? 20 : 0) + (run.architecture === 'MoE' ? 6 : 0),
  )
  return { mmlu, swe, gpqa, elo }
}

function train(s: GameState, m: Stats) {
  const run = s.training
  if (!run || m.trainingCompute <= 0) return
  const sprint = active(s, 'sprint')
  const overdrive = sprint && random(s) < 0.04
  const spike = overdrive || (run.lr > 1.2 && random(s) < (run.lr - 1.2) * 0.42)
  if (spike) {
    run.progress = Math.max(0, run.progress - 5 - random(s) * 6)
    run.spikes++
    news(
      s,
      overdrive
        ? 'Acceleration caused a loss spike on ' + run.name + '. The last checkpoint was restored.'
        : 'Loss spike on ' + run.name + '! Checkpoint restored. Lower the learning rate to 1.2× or less.',
      'bad',
    )
  } else {
    run.progress = Math.min(100, run.progress + dailyProgress(s, m)*(sprint?1.35:1))
  }
  run.loss.push(
    round(
      lossAt(s, run.progress) +
        (spike ? 1.55 : 0) +
        Math.max(0, run.mix.synthetic - 40) * run.progress * 0.0002,
      3,
    ),
  )
  if (run.loss.length > 180) run.loss.shift()
  if (run.progress >= 100) {
    const { name, size, mix, architecture, rlhf, lr, specialty, family, version } = run
    const scores = benchmark(run, m, s)
    s.models.push({
      name,
      size,
      mix,
      architecture,
      rlhf,
      lr,
      ...(specialty && { specialty }),
      ...(family && { family }),
      ...(version && { version }),
      ...(run.profile && { profile:{...run.profile} }),
      scores,
      id: s.nextId++,
      day: s.day,
    })
    s.training = null
    if (mix.synthetic > 40)
      news(s, 'Model collapse detected. Synthetic data diluted benchmark quality.', 'bad')
    news(s, name + ' training complete · ' + scores.elo + ' Arena Elo. Plan a launch in Models.', 'good')
  }
}

function maintain(s: GameState, m: Stats) {
  const reliability=discoveryEffects(s).reliability
  const tech = m.skill.tech + ((s.campaign?.stage??0)>=1?12:0)
  const heat = Math.max(0, m.temp - 45)
  // Electrical and leak faults persist for several days as a crew repairs them.
  const damaged = s.hardware.filter((h) => h.fault && h.fault !== 'fried')
  const healthy = s.hardware.filter((h) => !h.fault)
  if (tech > 0) {
    for (const h of damaged.slice(0, Math.ceil(tech / 160))) {
      h.health = Math.min(100, h.health + Math.max(1, tech * 0.14))
      if (h.health >= 100) {
        h.fault = null
        news(s, 'Technicians restored bay ' + (h.slot + 1) + '.', 'good')
      }
    }
    if (!damaged.length) {
      const degraded = healthy.filter((h) => h.health < 89).sort((a, b) => a.health - b.health)
      if (degraded.length) degraded[0].health = Math.min(100, degraded[0].health + tech * 0.03)
    }
  }

  let fried = false
  for (const h of healthy) {
    const rack = catalog[h.kind].compute > 0
    const wear = (rack ? 0.135 : 0.066) / (1 + tech / 125) + (rack ? heat * 0.079 : 0)
    h.health = Math.max(0, round(h.health - wear/reliability, 2))
    if (
      !fried &&
      rack &&
      m.temp > 68 &&
      ((h.health < 18 && m.temp >= 90) || random(s) < ((m.temp - 68) * 0.0008) / reliability / (1 + tech / 180))
    ) {
      fried = true
      h.health = 0
      h.fault = 'fried'
      news(
        s,
        'Heat permanently destroyed GPU nodes in bay ' +
          (h.slot + 1) +
          '. Sell the rack and upgrade cooling.',
        'bad',
      )
    } else if (h.starter && !s.liveId && h.health > 80) continue
    else if (h.health < 18 || random(s) < (0.0009 + (100 - h.health) * 0.000055) / reliability / (1 + tech / 75)) {
      h.fault = catalog[h.kind].cooling ? 'leak' : 'offline'
      h.health = Math.max(0, Math.min(45, h.health - 20))
      news(
        s,
        (h.fault === 'leak' ? 'Coolant leak' : 'Hardware failure') +
          ' in bay ' +
          (h.slot + 1) +
          '. Repair now or assign technicians.',
        'bad',
      )
    }
  }
}

function subscriptions(s: GameState, m: Stats) {
  if (!s.liveId) return
  const users = s.users
  const quality = clamp((m.live.scores.elo - 940) / 410, 0, 1.4)
  const served = m.tokens ? m.uptime / 100 : 0
  const viral = (s.effects.viral ? 2.3 : 1)*(1+.15*retained(s,8))
  const openness = m.live.release?.access === 'open'
  const headroom=s.campaign?clamp(1-m.users/8e9,0,1):1
  const adoption = headroom * workloads[m.live.specialty ?? 'Language'].reach * (openness ? 1.3 : 1)
  const trust = 0.7 + s.social.reputation * 0.006
  const competition = s.rivals.reduce((n, r) => n + (r.price ?? 20), 0) / s.rivals.length
  const affordability = clamp((competition / planPrices(s).pro) ** 0.85, 0.15, 2) * (openness ? 0.6 : 1)
  const market =
    (210 + 340 * quality) * viral * (m.rank === 1 ? 1.6 : 1) * adoption * businessEffects(s).growth * trust
  const reach = 1 + Math.min(0.7, m.skill.sales / 300)
  const retention = 1 / Math.min(3, 1 + m.skill.sales / 190)
  const churn = (1 - served) * 0.11
  const paidChurn = churn + Math.max(0, 1 - affordability) * 0.004
  // Ad-supported users feed paid plans, paid plans feed the high-usage tier.
  const toPro = s.tiers.pro ? users.free * (0.00095 + 0.0008 * quality) * served * affordability : 0
  const toUltra = s.tiers.ultra ? users.pro * (0.00047 + 0.00055 * quality) * served * affordability : 0
  const update = (active: boolean, current: number, delta: number) =>
    active ? Math.max(0, round(current + delta)) : 0
  users.free = update(
    s.tiers.free,
    users.free,
    market * served + users.free * ((0.004 + 0.003 * quality) * served * headroom - 0.0035 * retention - churn) - toPro,
  )
  users.pro = update(
    s.tiers.pro,
    users.pro,
    market * 0.071 * served * reach * affordability +
      toPro -
      toUltra -
      users.pro * (0.0032 * retention + paidChurn),
  )
  users.ultra = update(
    s.tiers.ultra,
    users.ultra,
    market * 0.0038 * served * reach * affordability +
      toUltra -
      users.ultra * (0.004 * retention + paidChurn),
  )
}

function staff(s: GameState, m: Stats) {
  if (s.poach && s.poach.deadline <= s.day) {
    const p = s.staff.find((p) => p.id === s.poach!.id)
    if (p) {
      news(s, p.name + ' joined ' + s.poach.rival + ' after their offer expired.', 'bad')
      leave(s, p.id)
    }
    s.poach = null
  }
  if (s.day - s.lastRefresh >= 30) refresh(s)
  if (s.day % 30 === 0) {
    const mentors = Math.min(3, s.staff.filter((p) => p.trait === 'Mentor').length)
    for (const p of s.staff) {
      morale(
        p,
        mentors * 4 +
          (m.net < 0 ? -9 : 2) +
          (p.trait === 'Ambitious' ? -6 : 0) +
          (s.computeGrants[p.id] ? 4 : 0),
      )
    }
  }
  if (!s.poach && s.staff.length && s.day % 41 === 30) {
    const rival = pick(s, s.rivals)
    const priority = (p: Staff) => p.skill * (1.35 - p.morale / 240) * (p.trait === 'Loyal' ? 0.55 : 1)
    const target = [...s.staff].sort((a, b) => priority(b) - priority(a))[0]
    s.poach = { id: target.id, rival: rival.name, deadline: s.day + 10 }
    news(s, rival.name + ' wants to hire ' + target.name + '. Counter in Specialists within 10 days.', 'bad')
  }
}

function industry(s: GameState, m: Stats) {
  const level = m.skill.safety
  const risk = businessEffects(s).regulation / (1 + level / 74)
  // Early companies face a share of monthly exposure, not an enterprise-sized fine.
  const fine = (amount: number) =>
    s.founder.legacy ? amount : round(Math.min(amount, Math.max(0, s.cash) * 0.18, m.users * 2.5))
  const rival = pick(s, s.rivals)
  const recent = Array.isArray(s.recentEvents) ? s.recentEvents.slice(0, 3) : []
  const event = pick(
    s,
    (s.liveId ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [0, 1, 2, 7, 8]).filter((i) => !recent.includes(i)),
  )
  s.recentEvents = [event, ...recent.slice(0, 2)]
  switch (event) {
    case 0:
      s.effects.shortage = s.day + 12
      news(s, 'GPU supply shortage raises rack prices by 35% for 12 days.', 'bad')
      break
    case 1:
      s.effects.heatwave = s.day + 7
      news(s, 'Heatwave adds 11°C for a week. Watch cooling capacity.', 'bad')
      break
    case 2:
      s.effects.open = s.day + 14
      news(s, 'Open-source breakthrough cuts training work by 22% for two weeks.', 'good')
      break
    case 3:
      signups(s, 0.16)
      s.effects.viral = s.day + 8
      news(s, m.live.name + ' goes viral. Check API capacity after a 16% traffic spike.', 'good')
      break
    case 4:
      if (random(s) < risk * (m.live.mix.web / 80)) {
        const amount = fine(80000)
        s.cash -= amount
        news(
          s,
          'Copyright lawsuit over web data costs $' +
            amount.toLocaleString('en-US') +
            '. License more books or hire alignment staff.',
          'bad',
        )
      } else news(s, 'Training data clears a copyright investigation.', 'good')
      break
    case 5:
      if (level >= 45 + m.compute / 22 || random(s) > Math.min(0.92, (0.44 + m.compute / 3000) * risk)) {
        news(s, s.founder.name + ' passes a regulatory compute audit.', 'good')
      } else {
        const amount = fine(60000)
        s.cash -= amount
        news(
          s,
          'Compute audit failed. A $' +
            amount.toLocaleString('en-US') +
            ' fine was issued. Increase alignment staffing.',
          'bad',
        )
      }
      break
    case 6:
      if (random(s) < risk * (m.live.rlhf ? 0.3 : 0.85)) {
        for (const tier of ['free', 'pro', 'ultra'] as const) s.users[tier] = round(s.users[tier] * 0.89)
        news(s, 'Hallucination scandal costs 11% of users. Add RLHF and safety reviews.', 'bad')
      } else news(s, 'Safety systems contain a public jailbreak attempt.', 'good')
      break
    case 7:
      s.effects.outage = s.day + 4
      news(s, 'Grid disruption cuts utility power by 68% for four days. Backup generators can help.', 'bad')
      break
    case 8:
      if (s.hardware.some((h) => h.kind === 'crac' || h.kind === 'chiller')) {
        const units = s.hardware.filter((h) => catalog[h.kind].cooling && !h.fault)
        if (units.length && random(s) > Math.min(0.85, m.skill.tech / 350)) {
          const h = pick(s, units)
          h.fault = 'leak'
          h.health = 40
          news(s, 'Coolant leak in bay ' + (h.slot + 1) + '! Repair now or wait for your technicians.', 'bad')
          break
        }
      }
      news(s, rival.name + ' announces a new liquid-cooling partnership.')
  }
}

function rivalStrategy(s: GameState) {
  const r = pick(s, s.rivals)
  const capital = r.valuation ?? 20_000_000
  const price = r.price ?? 20
  const offices = r.offices ?? 1
  const changes = pick(s, ['fund', 'expand', 'acquire', 'prices', 'scandal', 'conference'] as const)
  if (capital < 4_000_000) {
    // The brand can survive receivership, but the former lab loses its lead.
    r.valuation = 8_000_000
    r.offices = 1
    r.price = 12
    r.scores.elo = Math.max(920, r.scores.elo - 75)
    news(s, r.name + ' files for bankruptcy. New owners relaunch ' + r.model + ' at $12 per month.')
  } else if (changes === 'fund') {
    r.valuation = Math.min(1_000_000_000_000, capital + 12_000_000)
    news(s, r.name + ' secures $12M to develop the next version of ' + r.model + '.')
  } else if (changes === 'expand') {
    r.offices = Math.min(1000, offices + 1)
    r.valuation = Math.max(0, capital - 4_000_000)
    news(s, r.name + ' opens site ' + r.offices + ' and starts hiring engineers.')
  } else if (changes === 'acquire') {
    const target = pick(s, [
      'a synthetic media team',
      'a cloud platform',
      'a chip design studio',
      'a speech startup',
    ])
    r.valuation = Math.max(0, capital - 6_000_000)
    r.scores.elo = Math.min(1460, r.scores.elo + 8)
    news(s, r.name + ' acquires ' + target + ' and gains 8 Elo.')
  } else if (changes === 'prices') {
    r.price = price <= 10 ? 20 : price - 5
    news(
      s,
      r.name + ' changes Pro pricing to $' + r.price + '/mo. Compare your plans before the next launch.',
    )
  } else if (changes === 'scandal') {
    r.valuation = round(capital * 0.53)
    r.scores.elo = Math.max(920, r.scores.elo - 18)
    if (s.liveId) signups(s, 0.03)
    news(
      s,
      r.name +
        ' loses 18 Elo in an evaluation scandal.' +
        (s.liveId ? ' Customers are trying ' + s.founder.name + '.' : ''),
    )
  } else {
    r.scores.gpqa = Math.min(95, r.scores.gpqa + 1)
    news(s, r.name + ' presents research at the AI conference. ' + r.model + ' gains a point on GPQA.')
  }
  if (s.liveId) checkVictory(s)
}

function advanceDay(s: GameState) {
  const m = stats(s)
  const grace=(s.campaign?.importedUntil??0)>s.day
  const before=grace?{...s.users}:null
  s.day++
  s.cash = round(s.cash + m.net / 30, 2)
  const { threshold } = rescueOffer(s)
  if (s.cash < threshold && s.cash - m.net / 30 >= threshold)
    news(s, 'Low cash reserves. Emergency financing is available in Finance.', 'bad')
  if (m.penalties > 0 && !s.lastPenalty)
    news(s, 'Enterprise SLA breached! Daily penalties apply until uptime recovers.', 'bad')
  if (!m.penalties && s.lastPenalty) news(s, 'Enterprise penalties have stopped.', 'good')
  s.lastPenalty = m.penalties

  train(s, m)
  subscriptions(s, m)
  if(!grace)maintain(s, m)
  staff(s, m)
  for (const key of Object.keys(s.effects) as (keyof GameState['effects'])[]) {
    if (s.effects[key]! <= s.day) delete s.effects[key]
  }
  for (const id of Object.keys(s.computeGrants)) {
    if (s.computeGrants[+id] <= s.day) delete s.computeGrants[+id]
  }
  if (!s.economy && s.day % 24 === 15) {
    const r = pick(s, s.rivals)
    const points = 2 + Math.floor(random(s) * 9)
    const key = pick(s, ['swe', 'mmlu', 'gpqa'] as const)
    r.scores[key] = Math.min(95, r.scores[key] + 1)
    r.scores.elo = Math.min(1460, r.scores.elo + points)
    if (!s.founder.legacy) {
      const prefix = [...rivals, ...challengers].find((other) => other.name === r.name)?.model
      if (prefix) r.model = prefix + ' ' + (2 + Math.floor(s.day / 24))
      r.valuation = Math.min(1_000_000_000_000, (r.valuation ?? 0) + points * 300_000)
    }
    news(s, r.name + ' updates ' + r.model + ', posting ' + r.scores.elo + ' Arena Elo.')
  }
  if (!s.economy && !s.founder.legacy && s.day % 12 === 6) rivalStrategy(s)
  if (!grace && s.day % 10 === 8) industry(s, stats(s))
  launchDay(s)
  dailyBusiness(s)
  dailySocial(s)
  // Resolve yesterday's engagement before today's campaigns and reports.
  dailyMarketing(s)
  dailyOperations(s)
  dailyFleet(s,m)
  dailySilicon(s,m)
  dailyProducts(s,m)
  if(s.devices) dailyDevices(s,m)
  if(!grace)dailyEnterprise(s,m)
  dailyEmpire(s,m)
  if(s.institute) dailyInstitute(s,m)
  dailyFrontier(s,m)
  if(s.brand) dailyBrand(s,m)
  if(s.network) dailyNetwork(s,m)
  if(s.venture) dailyVenture(s,m)
  if(s.tower) dailyTower(s,m)
  if(s.campaign){
    dailyInfra(s,m)
    dailyWorks(s,m)
    dailyEconomy(s,m)
    dailyDiscovery(s,m)
    dailyCommissions(s,m)
    dailyCampaign(s,m)
  }
  // Limit net acquisition across all three plans, including instant launch
  // and social spikes. Imported audiences above the limit may still migrate
  // between tiers. Never reduce a protected tier to enforce this cap.
  const tiers=['free','pro','ultra'] as const
  if(before)for(const k of tiers)s.users[k]=Math.max(before[k],s.users[k])
  const total=tiers.reduce((n,k)=>n+s.users[k],0)
  const ceiling=Math.max(8e9,m.users)
  if(s.campaign&&total>ceiling){
    const protectedCount=before?m.users:0
    const factor=(ceiling-protectedCount)/(total-protectedCount)
    for(const k of tiers){
      const floor=before?.[k]??0
      s.users[k]=floor+Math.floor((s.users[k]-floor)*factor)
    }
  }else if(!s.campaign)for(const k of tiers){
    const excess=s.users[k]-8e9
    if(excess>0)s.users[k]-=Math.ceil(excess*.25)
  }
  rememberPeak(s,news,m.users)
  if(s.campaign||s.council) dailyCouncil(s,m)
  if(s.guidance){
    runCabinet(s)
    safetyNet(s)
    const g=s.guidance
    if(s.day>g.start && (s.day-g.start)%30===0){
      g.reports.unshift(monthly(s,stats(s)))
      g.reports.length=Math.min(12,g.reports.length)
    }
  }
  protectSandbox(s)
  solvency(s)
}

export function tick(current: GameState, days = 1): GameState {
  if (!Number.isSafeInteger(days) || days <= 0) return current
  const s = forkSimulation(current)
  for (let i = 0; i < days; i++) advanceDay(s)
  return s
}
