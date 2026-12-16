import { describe, expect, it } from 'vitest'
import { act, createGame, stats, tick } from '../sim'
import { counterCost, repairCost } from '../sim/metrics'
import { exportSave, parseSave } from '../saves'
import {
  approve,
  assess,
  assign,
  begin,
  createOperations,
  dailyOperations,
  keyFor,
  mode,
  promote,
  promotion,
  snooze,
  validOperations,
} from './index'

describe('Department delegation', () => {
  it('does not spend without explicit delegation and pauses when a lead leaves', () => {
    const s = createGame()
    const p = s.staff[0]
    const op = begin(s)
    op.role = 'sales'
    mode(s, 'hr', 'auto')
    expect(op.plans.hr.mode).toBe('manual')
    assign(s, 'hr', p.id)
    // One assignment per specialist.
    assign(s, 'infrastructure', p.id)
    expect(op.plans.infrastructure.lead).toBe(0)
    dailyOperations(s)
    expect(s.cash).toBe(1250000)
    mode(s, 'hr', 'auto')
    const after = tick(act(s, { type: 'fire', id: p.id }))
    expect(after.operations?.plans.hr).toMatchObject({ mode: 'manual', lead: 0 })
    expect(after.staff.some((p) => p.role === 'sales')).toBe(false)
    expect(after.operations?.history).toHaveLength(0)
  })
  it('rechecks approvals, protects cash and will not execute twice', () => {
    const s = createGame(),
      o = begin(s)
    assign(s, 'hr', s.staff[0].id)
    mode(s, 'hr', 'review')
    o.role = 'sales'
    const task = assess(s, 'hr').item!
    dailyOperations(s)
    const cost = task.amount
    expect(s.staff).toHaveLength(4)
    const key = keyFor(task)
    o.reserve = s.cash - 2 * cost + 1
    approve(s, 'hr', key)
    expect(s.staff).toHaveLength(4)
    o.reserve = 0
    snooze(s, 'hr')
    approve(s, 'hr', key)
    expect(s.staff).toHaveLength(4)
    mode(s, 'hr', 'review')
    o.role = 'safety'
    approve(s, 'hr', key)
    expect(s.staff).toHaveLength(4)
    o.role = 'sales'
    o.target = 2
    const start = s.cash
    approve(s, 'hr', key)
    approve(s, 'hr', key)
    expect(s.staff).toHaveLength(5)
    expect(s.cash).toEqual(start - cost)
    expect(o.history).toHaveLength(1)
  })
  it('counters a poaching attempt only with an affordable bonus', () => {
    const s = createGame(),
      o = begin(s)
    const p = s.staff[1]
    assign(s, 'hr', s.staff[0].id)
    mode(s, 'hr', 'auto')
    s.poach = { id: p.id, deadline: 14, rival: s.rivals[0].name }
    const price = counterCost(s, 'bonus')
    o.plans.hr.budget = price - 1
    dailyOperations(s)
    expect(s.poach).toBeTruthy()
    s.day++
    o.plans.hr.budget = price
    dailyOperations(s)
    expect(s.poach).toBeNull()
    expect(s.cash).toBe(1250000 - price)
    expect(o.plans.hr.spent).toBe(price)
  })
  it('balances compute, requires opt-in and enough SLA risk capacity to sign a deal', () => {
    const start = createGame()
    const s = act(start, { type: 'hire', id: start.candidates.find((p) => p.role === 'sales')!.id })
    const o = begin(s)
    assign(s, 'finance', s.staff.at(-1)!.id)
    mode(s, 'finance', 'auto')
    s.allocation = 99
    dailyOperations(s)
    expect(s.allocation).toBeLessThan(99)
    expect(s.allocation).toBeGreaterThanOrEqual(5)
    s.allocation = 25
    s.day++
    dailyOperations(s)
    expect(s.contracts).toEqual([])
    s.day++
    o.sales = true
    dailyOperations(s)
    expect(s.contracts).toEqual([])
    s.day++
    o.plans.finance.budget = 48000
    dailyOperations(s)
    expect(s.contracts).toEqual([1])
    expect(o.plans.finance.spent).toBe(48000)
    expect(stats(s).uptime).toBe(100)
  })
  it('stabilizes research, then buys approved technologies within the 30-day limit', () => {
    const start = createGame()
    const s = act(start, { type: 'hire', id: start.candidates.find((p) => p.role === 'cuda')!.id })
    const o = begin(s)
    assign(s, 'research', s.staff[2].id)
    const budget = s.cash
    mode(s, 'research', 'auto')
    s.training!.lr = 1.8
    s.staff.at(-1)!.skill = 100
    s.staff.at(-1)!.morale = 100
    dailyOperations(s)
    expect(s.training!.lr).toBe(1.2)
    s.day++
    o.plans.research.budget = 200000
    dailyOperations(s)
    expect(s.research).toEqual(['fp8'])
    s.day = 30
    dailyOperations(s)
    expect(s.research).toEqual(['fp8'])
    s.day++
    dailyOperations(s)
    expect(s.research).toEqual(['fp8', 'int4'])
    expect(o.plans.research.spent).toBe(165000)
    expect(s.cash).toBe(budget - 260000)
  })
  it('repairs leaks first, skips destroyed equipment, and avoids unsafe GPU restarts', () => {
    const s = createGame(),
      o = begin(s)
    assign(s, 'infrastructure', s.staff[0].id)
    mode(s, 'infrastructure', 'auto')
    o.plans.infrastructure.budget = 100000
    const leak = s.hardware[8]
    leak.fault = 'leak'
    leak.health = 50
    const fee = repairCost(leak)
    s.hardware[0].fault = 'fried'
    s.hardware[1].fault = 'offline'
    dailyOperations(s)
    expect(leak.health).toBe(100)
    expect(s.hardware[0].fault).toBe('fried')
    expect(s.cash).toBe(1250000 - fee)
    s.day++
    s.hardware = s.hardware.slice(0, 8)
    dailyOperations(s)
    expect(s.hardware[1].fault).toBe('offline')
    expect(s.cash).toBe(1250000 - fee)
  })
  it('promotes only on confirmation, updates payroll and caps at Principal', () => {
    const s = createGame(),
      p = s.staff[0]
    const before = stats(s).payroll,
      old = p.salary,
      next = promotion(s, p)
    promote(s, p.id, 0)
    promote(s, p.id, 0)
    expect(stats(s).payroll).toBe(before + next.salary - old)
    expect(s.cash).toBe(1250000 - next.bonus)
    expect(p.skill).toBe(76)
    promote(s, p.id, 1)
    promote(s, p.id, 2)
    expect(p.skill).toBe(84)
    expect(s.operations?.history).toHaveLength(2)
  })
  it('bounds report and decision history, preserves old saves and reloads a running department', () => {
    const s = createGame()
    expect(s.operations).toBeUndefined()
    const backup = exportSave({ state: s, speed: 0, audio: false })
    const restored = parseSave(backup)!.state
    assign(restored, 'hr', restored.staff[0].id)
    mode(restored, 'hr', 'auto')
    const end = tick(restored, 140)
    expect(end.operations?.reports).toHaveLength(8)
    expect(end.operations?.reports[0].day).toBe(140)
    expect(validOperations(end.operations)).toBe(true)
    expect(parseSave(exportSave({ state: end, speed: 5, audio: false }))!.state).toEqual(end)
    expect(validOperations({ ...createOperations(), reserve: -1 })).toBe(false)
    expect(validOperations({ ...createOperations(), ranks: { 9: 3 } })).toBe(false)
    expect(validOperations({ ...createOperations(), reports: [null] })).toBe(false)
  })
})
