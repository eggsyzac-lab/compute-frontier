// Glass Relay, stereo masters produced with scripts/music/render.py.
export const moods = { calm: 'Drift', build: 'Construction', lab: 'Discovery', risk: 'Pressure' }
export type Mood = keyof typeof moods
export type Preset = Mood | 'auto'
export const score: Record<Mood, string[][]> = {
  calm: [
    ['daybreak', 'Daybreak on Pier Seven'],
    ['strata', 'Strata'],
    ['cafeteria', 'Cafeteria at 03:10'],
    ['interchange', 'The Interchange'],
  ],
  build: [
    ['cast', 'Die Cast'],
    ['switchyard', 'Switchyard'],
    ['press', 'Steel and Steam'],
  ],
  lab: [
    ['tensor', 'Eigenspace'],
    ['ion', 'Ion Garden'],
    ['observatory', 'The Observatory'],
  ],
  risk: [
    ['faultline', 'Fault Line'],
    ['deficit', 'Negative Space'],
    ['outage', 'Under Voltage'],
  ],
}

export const buses = { music: 'Music', environment: 'Environment', effects: 'Effects', ui: 'Interface' }
export type Bus = keyof typeof buses
export type Mix = Record<Bus, number> & { preset: Preset }
export const mixerKey = 'cf.advanced.mixer'
export const defaults: Mix = { music: 62, environment: 57, effects: 75, ui: 70, preset: 'auto' }
export function parseMix(value: unknown): Mix {
  const mix = { ...defaults }
  if (value && typeof value === 'object') {
    const input = value as Partial<Mix>
    const mode = input.preset
    if (typeof mode === 'string' && (mode === 'auto' || Object.hasOwn(moods, mode))) mix.preset = mode
    for (const key of Object.keys(buses) as Bus[]) {
      const v = input[key]
      if (typeof v === 'number' && Number.isFinite(v)) mix[key] = Math.min(100, Math.max(0, Math.round(v)))
    }
  }
  return mix
}
export function loadMix() {
  try {
    return parseMix(JSON.parse(localStorage.getItem(mixerKey) ?? 'null'))
  } catch {
    return { ...defaults }
  }
}

export type Status = { enabled: boolean; mix: Mix; title: string; mood: Mood; issue: string }

// Select a new piece without touching the simulation's random number stream.
export class Playlist {
  private sequence = { calm: 0, build: 0, lab: 0, risk: 0 }
  next(mood: Mood) {
    const list = score[mood]
    const [slug, title] = list[this.sequence[mood]++ % list.length]
    return { slug, title, mood }
  }
}
