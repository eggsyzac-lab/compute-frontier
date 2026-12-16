import type { GameState, Stats } from '../sim/types'
import type { Mood } from './score'

export type Weather = 'clear' | 'storm' | 'rain' | 'fog'
export type Focus = 'rack' | 'plant' | 'crew' | 'tool' | 'vehicle'
export type Scene = {
  day: number
  label: string
  weather: Weather
  exterior: boolean
  power: number
  cooling: number
  operating: boolean
  people: boolean
  building: boolean
  construction: number
  risk: boolean
  research: boolean
  alarm: boolean
  discoveries: number
  contracts: number
  staff: number
}

const ratio = (n: number, max: number) => (max > 0 ? Math.min(1, Math.max(0, n / max)) : 0)

export function scene(s: GameState, m: Stats, context: string): Scene {
  const exterior = context === 'works'
  const power = ratio(m.power, m.powerCap)
  const cooling = ratio(m.temp - 19, 34)
  const alarm =
    m.throttle >= 25 ||
    m.temp > 51 ||
    Boolean(s.effects.outage) ||
    Boolean(s.works?.crisis) ||
    Boolean(s.discovery?.crisis)
  const building = !!s.works?.sites.some((e) => e.built === s.day)
  const research =
    !!s.training || !!s.discovery?.project || ['discovery', 'models', 'silicon'].includes(context)
  const operations = s.hardware.length > 0 || m.fleetRacks > 0 || m.power > 0
  return {
    day: s.day,
    label: s.founder.name,
    weather: !s.effects.heatwave && s.day % 13 >= 10 ? 'storm' : 'clear',
    exterior,
    power,
    cooling,
    operating: operations,
    people: s.staff.length > 0,
    building,
    construction: s.hardware.length + (s.works?.sites.reduce((n, e) => n + e.edits, 0) ?? 0),
    risk: alarm || s.cash < 0 || (m.net < 0 && s.cash < -0.55 * m.net) || (m.uptime < 72 && m.penalties > 0),
    research,
    alarm,
    discoveries: s.research.length + (s.discovery?.completed.length ?? 0),
    contracts: s.contracts.length + (s.enterprise?.wins ?? 0) + (s.infra?.jobs.length ?? 0),
    staff: s.staff.length,
  }
}

export function moodFor(view?: Scene, hold?: Mood): Mood {
  if (view?.risk) return 'risk'
  if (hold) return hold
  if (view?.exterior || view?.building) return 'build'
  return view?.research ? 'lab' : 'calm'
}
