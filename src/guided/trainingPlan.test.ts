import { describe, expect, it } from 'vitest'
import { sign, fileReport } from '../commissions'
import { engineeringPlan } from './engineer'
import { startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { act, createGame, reason, specialties, stats, tick, trainCost, trainDays, type GameState } from '../sim'
import { briefWarning, forecast, parseBudget, starterOption, planRun, project, suggestName } from './trainingPlan'

const fresh = () => startCompany({ ...legacyFounder, difficulty: 'founder', name: 'Koru Labs' })
const ready = () => act(fresh(), { type: 'build', kind: 'rig' })
const ongoing = () => act(createGame(), { type: 'cancelTraining' })
const quote = (s: GameState) => planRun(s, stats(s), 'Language', 'Balanced')

describe('Quick create', () => {
  it('reports missing GPUs, paused split, training in progress, and cash shortages', () => {
    expect(quote(fresh()).error).toMatch(/GPU/)
    expect(quote({ ...ready(), allocation: 0 }).error).toMatch(/GPU/)
    expect(quote(createGame()).error).toMatch(/current training/)
    expect(quote({ ...ready(), cash: 1 }).error).toMatch(/need/)
  })
  it('uses legal, distinct plans in each specialty on the lowest starting budget', () => {
    const s = ready()
    const m = stats(s)
    for (const specialty of specialties) {
      const plans = (['Lean','Balanced','Ambitious'] as const).map(budget => planRun(s, m, specialty, budget))
      expect(plans[0].fee).toBeLessThan(plans[1].fee)
      expect(plans[1].fee).toBeLessThan(plans[2].fee)
      for (const { config, fee, days, error } of plans) {
        expect(error).toBeNull()
        expect(config.specialty).toBe(specialty)
        expect(config.size).toBe('7B')
        expect(config.lr).toBeLessThanOrEqual(1.2)
        expect(reason(s, { type:'train', config })).toBeNull()
        expect(fee).toBe(trainCost(config,s))
        expect(days).toBe(trainDays(s,config))
        expect(days).toBeLessThan(14)
      }
    }
  })
  it('honors exact ceilings and never fixes invalid budgets by silently charging more', () => {
    const s = ready()
    const m = stats(s)
    for (const value of ['-500', '1.55','9e5','0x500']) expect(parseBudget(value)).toBeNaN()
    expect(parseBudget(' 509 ')).toBe(509)
    const min = planRun(s, m, 'Coding', 'Lean').fee
    for (const amount of [Infinity, NaN, -2, 1.5, 0, min-1]) {
      expect(planRun(s, m, 'Coding', 'Custom', amount).error).toMatch(/budget/)
    }
    const plan = planRun(s, m, 'Coding', 'Custom', min)
    expect(plan.error).toBeNull()
    expect(plan.fee).toBe(min)
    expect(plan.config.profile?.voice).toBe('Concise')
    expect(planRun(s,m,'Coding','Custom',min+10).fee).toBeLessThanOrEqual(min+10)
  })
  it('names models uniquely, honors the player’s split, and finishes a real discounted run', () => {
    const s = ready()
    const before = structuredClone(s)
    const {config,days,fee} = quote(s)
    expect(config.name).toBe('Koru Labs 1')
    const draft = project(s, [{type:'train',config}])!
    expect(s).toEqual(before)
    expect(draft.cash).toBeCloseTo(s.cash-fee)
    expect(draft.allocation).toBe(s.allocation)
    const b = tick(draft, days+2)
    expect(b.training).toBeNull()
    expect(b.models[0]).toMatchObject(config)
    expect(suggestName(b)).toBe('Koru Labs 2')
    b.models[0].name = 'KORU LABS 2'
    expect(suggestName(b)).toBe('Koru Labs 3')
  })
  it('can fulfill Hillcrest after the cheapest Bluewake rack with a quoted starter upgrade', () => {
    const s = fresh()
    expect(sign(s,0)).toBeUndefined()
    const rack = engineeringPlan(s,true,0,900)
    const b = tick(project(s,rack.actions)!,4)
    expect(b.commissions?.order?.status).toBe('paid')
    fileReport(b)
    expect(sign(b,1)).toBeUndefined()
    const delayed = quote(b)
    expect(briefWarning(b,delayed)).toMatch(/deadline/)
    const rig = starterOption(b, stats(b))!
    expect(rig.fee).toBe(1200)
    expect(starterOption(rig.after,stats(rig.after))).toBeNull()
    const plan = quote(rig.after)
    expect(briefWarning(b,plan)).toBeUndefined()
    const wrong = planRun(rig.after,stats(rig.after),'Image','Lean')
    expect(briefWarning(b,wrong)).toMatch(/qualify/)
    const hired = project(b,[rig.action,{type:'train',config:plan.config}])!
    expect(hired.cash).toBeCloseTo(b.cash-rig.fee-plan.fee)
    expect(tick(hired,plan.days+3).commissions?.order?.status).toBe('paid')
  })
  it('requires real size gates, research, networking and cash for later runs', () => {
    const s = ongoing()
    s.cash = 1e9
    const choose = () => planRun(s, stats(s), 'Science','Custom', s.cash)
    expect(choose().config.size).toBe('7B')
    s.staff.filter(p => p.role === 'research').forEach(p => p.skill = 100)
    const larger = choose()
    expect(larger.config.size).toBe('70B')
    expect(larger.config.architecture).toBe('MoE')
    expect(reason(s, { type:'train', config:larger.config })).toBeNull()
    s.hardware = s.hardware.filter(h => h.kind !== 'switch')
    expect(choose().config.size).toBe('7B')
  })
  it('previews the same allocation and price as auto split without mutating it', () => {
    const s = ready()
    s.frontier = { auto: true, stage: 1, remaining: 0 }
    s.allocation = 0
    const plan = quote(s)
    const paid = act(s,{type:'train',config:plan.config})
    expect(paid.allocation).toBe(100)
    expect(plan.days).toBe(stats(paid).daysLeft)
    expect(paid.cash).toBe(s.cash-plan.fee)
    expect(s.allocation).toBe(0)
  })
})

describe('Purchase forecast', () => {
  it('quotes all or nothing without spending cash or advancing randomness', () => {
    const s = fresh()
    const before = structuredClone(s)
    const build = {type:'build', kind:'rig'} as const
    expect(project(s,[build,build])).toBeNull()
    const after = project(s,[build])!
    expect(after).toEqual(act(s,build))
    const f = forecast(s,stats(s),after)
    expect(f.outlay).toBe(1200)
    expect(f.net).toBe(stats(after).net)
    expect(f.cash30).toBeCloseTo(f.cash + f.net,0)
    expect(f.delta).toBe(f.net-stats(s).net)
    expect(s).toEqual(before)
  })
  it('uses the training net only until expected completion and includes no launch income', () => {
    const s = ready()
    const {config, days} = quote(s)
    const after = act(s,{type:'train',config})
    const f = forecast(s,stats(s),after)
    expect(f.days).toBe(days)
    expect(f.net).toBeLessThan(f.before)
    expect(f.cash30).toBeCloseTo(f.cash + f.net * days/30 + f.before * (30-days)/30,0)
    expect(f.cash30).toBeLessThan(f.cash)
  })
  it('warns when the current pace will empty the bank', () => {
    const s = {...fresh(), cash:1201}
    const after = act(s, {type:'build',kind:'rig'})
    expect(forecast(s,stats(s),after).shortage).toBe(true)
  })
})
