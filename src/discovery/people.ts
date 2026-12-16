import type { GameState } from '../sim/types'
import type { Benefit } from './catalog'
import { projects } from './catalog'
import type { DiscoveryState } from './index'

// The specialist hiring market remains separate. Team payroll covers only
// additional hires. Saved team slots and incident role IDs share this order.
function role(
  name: string,
  department: string,
  focus: string,
  salary: number,
  benefit: Benefit,
  strength: number,
) {
  return { name, department, focus, salary, benefit, strength }
}
export const roles = [
  role(
    'Software engineers',
    'Engineering',
    'Reduce serving latency by optimizing application code.',
    8300,
    'inference',
    3,
  ),
  role('Hardware engineers', 'Silicon', 'Tune accelerator voltage and frequency curves.', 9100, 'power', 1.4),
  role(
    'Data center technicians',
    'Facilities',
    'Balance airflow across the equipment aisles.',
    5200,
    'cooling',
    3,
  ),
  role('AI researchers', 'Science', 'Staff new experiments and run parallel validation.', 12200, 'pace', 11),
  role(
    'Cybersecurity specialists',
    'Assurance',
    'Reduce interruption risk by testing continuity plans.',
    8800,
    'reliability',
    4.5,
  ),
  role(
    'Financial analysts',
    'Finance',
    'Negotiate better commercial terms for licensed IP.',
    7300,
    'licensing',
    9,
  ),
  role(
    'Construction crews',
    'Construction',
    'Prepare temporary sites and reduce incident response costs.',
    4300,
    'resilience',
    6,
  ),
  role('Operations managers', 'Operations', 'Reduce idle time between training jobs.', 8500, 'training', 3.5),
  role('Sales executives', 'Sales', 'Bring new customers into the sales pipeline.', 7900, 'growth', 3),
  role(
    'Executive leadership',
    'Office of the CEO',
    'Coordinate work across all nine other departments.',
    18300,
    'productivity',
    3.5,
  ),
]
export const cultures = [
  { name: 'Balanced', detail: 'Steady work, standard benefits and normal shift lengths.' },
  { name: 'Learning', detail: 'Faster development and 50% more skill per workshop. Output falls 5%.' },
  { name: 'Sprint', detail: 'Output rises 15% at the cost of higher fatigue and lower morale.' },
  { name: 'Wellbeing', detail: 'Extra leave keeps fatigue low and morale high. Payroll rises 10%.' },
]
export const shifts = ['Standard', 'Overtime', 'Recovery', 'Auto']
export interface Team {
  count: number
  skill: number
  days: number
  morale: number
  fatigue: number
  shift: number
  lead: boolean
  trained: number
}

export const teamLimit = 60
export const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n))
export function newTeam(): Team {
  return { count: 0, skill: 54, days: 0, morale: 82, fatigue: 12, shift: 0, lead: false, trained: 0 }
}
export function roster(t: Team) {
  if (t.shift !== 3) return t.shift
  if (t.fatigue > 55 || t.morale < 70) return 2
  return t.fatigue < 32 && t.morale > 83 ? 1 : 0
}
export function salary(d: DiscoveryState, i: number) {
  const t = d.teams[i]
  return Math.round(
    roles[i].salary *
      (t.count + (t.lead ? 0.75 : 0)) *
      (roster(t) === 1 ? 1.25 : 1) *
      (d.culture === 3 ? 1.1 : 1),
  )
}
export function productivity(d: DiscoveryState, t: Team) {
  const speed = [1, 0.95, 1.15, 1][d.culture] * [1, 1.25, 0.66][roster(t)]
  return (
    speed *
    (t.lead ? 1.15 : 1) *
    (0.6 + t.skill / 120) *
    (0.6 + t.morale / 200) *
    (1 - t.fatigue / 250) *
    (1 + Math.min(t.days / 1200, 0.2))
  )
}
export function contribution(d: DiscoveryState, i: number) {
  const t = d.teams[i]
  // Diminishing marginal returns avoid late-game exponential scaling.
  return roles[i].strength * Math.log2(1 + t.count) * productivity(d, t)
}
export function retention(t: Team, bonus: number) {
  const pressure =
    (Math.max(0, 75 - t.morale) * 0.55 + Math.max(0, t.fatigue - 42) * 0.35) / (1 + bonus / 100)
  return clamp(100 - pressure)
}
export function workshop(d: DiscoveryState, i: number, skillBoost: number) {
  const t = d.teams[i]
  const gain = Math.round(8 * (1 + skillBoost / 100) * (d.culture === 1 ? 1.5 : 1))
  return { cost: t.count * 1500, gain: Math.min(gain, 100 - t.skill) }
}
export function setCulture(s: GameState, value: number) {
  const d = s.discovery
  if (!d || !Number.isInteger(value) || !cultures[value]) return 'Choose a culture.'
  if (d.cultureUntil > s.day) return 'This policy lasts 30 days.'
  if (d.culture !== value) {
    d.culture = value
    d.cultureUntil = s.day + 30
  }
}

export type TeamAction = 'hire' | 'release' | 'promote' | 'train' | 'shift'
export function manageTeam(s: GameState, i: number, action: TeamAction, option = 0) {
  const d = s.discovery
  if (!d || !Number.isInteger(i) || !roles[i]) return 'Choose a department.'
  const t = d.teams[i]
  const pay = roles[i].salary
  if (action === 'hire') {
    if (t.count >= teamLimit) return 'Department at staffing limit.'
    if (s.cash < pay) return 'Insufficient cash for recruitment.'
    s.cash -= pay
    // After intake the team averages include the new member.
    const hire = newTeam()
    for (const key of ['skill', 'days', 'morale', 'fatigue'] as const)
      t[key] = (t[key] * t.count + hire[key]) / (t.count + 1)
    t.count++
    return
  }
  if (!t.count) return 'Recruit a team first.'
  if (action === 'release') {
    t.count--
    if (!t.count) d.teams[i] = newTeam()
    else t.morale = clamp(t.morale - 5)
  } else if (action === 'promote') {
    if (t.lead || t.skill < 65 || t.days < 30) return 'Requires 65 skill and 30 days of experience.'
    if (s.cash < pay * 2) return 'Insufficient cash for the appointment.'
    s.cash -= pay * 2
    t.lead = true
    t.shift = 3
  } else if (action === 'train') {
    let boost = 0
    for (const id of d.completed) {
      const project = projects[id]
      if (project.benefit === 'skill') boost += project.boost * (d.licensed.includes(id) ? 0.5 : 1)
    }
    const { cost, gain } = workshop(d, i, boost)
    if (!gain || t.trained > s.day) return 'Training unavailable today.'
    if (s.cash < cost) return 'Insufficient cash for the workshop.'
    s.cash -= cost
    t.trained = s.day + 21
    t.skill += gain
    t.morale = clamp(t.morale + 5)
    t.fatigue = clamp(t.fatigue + 8)
  } else if (action === 'shift') {
    if (!Number.isInteger(option) || !shifts[option] || (!t.lead && option === 3))
      return 'Auto shifts require a director.'
    t.shift = option
  } else return 'Choose an action.'
}

export function advanceTeam(d: DiscoveryState, t: Team) {
  if (!t.count) return
  const shift = roster(t)
  const fatigueTarget = [34, 98, 0][shift] + [0, -4, 20, -18][d.culture]
  t.fatigue = clamp(t.fatigue + (fatigueTarget - t.fatigue) * (shift === 2 ? 0.17 : 0.07))
  const goal = [85, 90, 79, 96][d.culture] + (t.lead ? 4 : 0) - Math.max(0, t.fatigue - 35) * 0.75
  t.morale = clamp(t.morale + (goal - t.morale) * 0.08)
  t.days += 1
  t.skill = clamp(t.skill + (d.culture === 1 ? 0.18 : 0.07))
}
