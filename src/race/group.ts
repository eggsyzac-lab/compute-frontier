import type { GameState, Scores } from '../sim/types'
import type { Holding } from '../empire'
import { news } from '../sim/world'
import { specialties } from './state'

export type Archive = {
  index: number
  scores: Scores
  staff: number
  date: number
  build: number
  base: string
  integrated: boolean
}

export function archive(s: GameState, i: number): Archive {
  const r = s.rivals[i]
  const staff = 8 + 3 * (r.offices ?? 1) + Math.round((s.economy?.labs[i].suppliers ?? 0) * 1.5)
  return { index: i, scores: { ...r.scores }, staff, date: s.day, base: r.model, build: 0, integrated: false }
}
export function validArchive(a: Archive | undefined, s: GameState) {
  if (a === undefined) return true
  const n = (v: number, limit: number) => Number.isInteger(v) && v >= 0 && v <= limit
  return (
    !!a &&
    n(a.index, specialties.length - 1) &&
    n(a.staff, 4000) &&
    a.staff > 0 &&
    n(a.date, s.day) &&
    a.date > 0 &&
    n(a.build, s.day) &&
    typeof a.integrated === 'boolean' &&
    typeof a.base === 'string' &&
    a.base.length > 0 &&
    a.base.length <= 100 &&
    !!a.scores &&
    n(a.scores.elo, 10000) &&
    a.scores.elo > 0 &&
    (['swe', 'mmlu', 'gpqa'] as const).every(
      (k) => Number.isFinite(a.scores[k]) && a.scores[k] >= 0 && a.scores[k] <= 100,
    )
  )
}

export function cycle(a: Archive) {
  return Math.max(60, 205 - a.staff * 3)
}
export function maintainGroup(s: GameState, holdings: Holding[]) {
  for (const h of holdings) {
    const a = h.lab
    if (!a || a.integrated || s.day - a.date < cycle(a)) continue
    a.date = s.day
    a.build++
    a.scores.elo = Math.min(10000, a.scores.elo + Math.max(0, Math.ceil((1720 - a.scores.elo) * 0.065)))
    h.model = a.base.slice(0, 70) + ' Studio ' + a.build
    if (a.build <= 12) h.value = Math.min(2e12, Math.round(h.value * 1.015))
    news(s, h.name + ' released ' + h.model + ' under its own brand. See Group in AI race.', 'good')
  }
}
export function salary(a: Archive) {
  return 10000 + Math.round(a.staff * 250)
}
export function integrate(s: GameState, name: string, model: string): void | string {
  if (s.business.removed) return 'Regain your CEO seat first.'
  const h = s.empire?.holdings.find((h) => h.name === name)
  const a = h?.lab
  if (!a || !h || a.integrated) return 'Choose an independent lab.'
  if (h.model !== model) return 'The model changed. Review the new version.'
  if (s.staff.length >= 24) return 'Make room for one researcher on your specialist team first.'
  const base = h.model.slice(0, 24).trim()
  let unique = base
  const names = new Set([...s.models.map((m) => m.name.toLowerCase()), s.training?.name.toLowerCase()])
  for (let n = 2; names.has(unique.toLowerCase()); n++) unique = base.slice(0, 18) + ' · ' + n
  const size =
    a.scores.elo >= 1650 ? '5T' : a.scores.elo >= 1400 ? '1.8T' : a.scores.elo >= 1200 ? '400B' : '70B'
  s.models.push({
    id: s.nextId++,
    name: unique,
    day: s.day,
    size,
    architecture: 'MoE',
    specialty: specialties[a.index],
    mix: { web: 30, code: 40, books: 15, synthetic: 15 },
    rlhf: true,
    lr: 1,
    scores: { ...a.scores },
  })
  s.staff.push({
    id: s.nextId++,
    name: h.name.slice(0, 60) + ' · Research lead',
    role: 'research',
    trait: 'Mentor',
    skill: Math.min(98, 60 + Math.round(a.staff * 0.9)),
    salary: salary(a),
    morale: 90,
    resume: 'Led the ' + h.model + ' program at ' + h.name + '.',
  })
  a.integrated = true
  news(
    s,
    unique +
      ' joined your model library. The research lead joined Specialists. Your live service is unchanged.',
    'good',
  )
}
