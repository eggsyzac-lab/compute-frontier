import type { GameState } from '../sim/types'
import { active } from '../venture/platform'
import type { Kind } from './load'

export const finishes = ['#7699a8', '#465364', '#df9563', '#8769b2', '#468978', '#bcbac1', '#c95768']
export const fields = ['material', 'cpu', 'memory', 'disk', 'screen', 'camera', 'battery', 'charge'] as const
type Field = (typeof fields)[number]
type Catalog = Record<Field, [string, string, string, string]>
export type Parts = Record<Field, number> & { finish: string; ownOS: boolean; chip?: number }
export const osFor = (k: Kind) => (k === 'laptop' || k === 'desktop' ? 'desktop' : 'mobile')

export function standard(s: GameState): Parts {
  return {
    material: 1,
    cpu: 1,
    memory: 1,
    disk: 1,
    screen: 1,
    camera: 1,
    battery: 1,
    charge: 1,
    finish: s.brand?.primary ?? finishes[0],
    ownOS: false,
  }
}
// Each product has eight independently costed subsystems. Alternatives at index
// one match the catalog quote. The design is saved as compact option indices.
export function catalog(k: Kind): Catalog {
  const pc = osFor(k) === 'desktop',
    audio = ['speaker', 'earbuds'].includes(k)
  const base: Catalog = {
    material: ['Chassis', 'Polymer', 'Aluminum', 'Titanium'],
    cpu: ['Processor', 'Entry', 'Advanced', 'Neural Pro'],
    memory: pc ? ['Memory', '16 GB', '32 GB', '96 GB'] : ['Memory', '6 GB', '12 GB', '24 GB'],
    disk: pc ? ['Storage', '512 GB', '1 TB', '4 TB'] : ['Storage', '128 GB', '256 GB', '1 TB'],
    screen: ['Screen', '6.1″ LCD', '6.5″ OLED', '6.9″ LTPO'],
    camera: ['Camera', 'Single 12 MP', 'Dual 48 MP', 'Triple 108 MP'],
    battery: ['Battery', '3600 mAh', '4800 mAh', '6100 mAh'],
    charge: ['Charging', '20 W', '45 W', '120 W'],
  }
  if (pc)
    Object.assign(base, {
      screen: ['Panel', '14″ LCD', '16″ OLED', '17″ HDR'],
      camera: ['Webcam', '720p', '1080p', '4K'],
      battery: ['Battery', '50 Wh', '72 Wh', '99 Wh'],
      charge: ['Charging', '65 W', '100 W', '180 W'],
    })
  if (k === 'desktop')
    Object.assign(base, {
      screen: ['Cooling', 'Air', 'Liquid', 'Dual loop'],
      camera: ['Graphics', 'Integrated', 'Discrete', 'Studio'],
      battery: ['PSU', '450 W', '750 W', '1100 W'],
      charge: ['Network', '1 GbE', '2.5 GbE', '10 GbE'],
    })
  if (k === 'tablet')
    Object.assign(base, {
      screen: ['Screen', '9″ LCD', '11″ OLED', '13″ OLED'],
      battery: ['Battery', '6000 mAh', '8000 mAh', '11000 mAh'],
    })
  if (audio || k === 'watch' || k === 'glasses')
    Object.assign(base, {
      memory: ['Memory', '256 MB', '1 GB', '2 GB'],
      disk: ['Storage', '4 GB', '16 GB', '64 GB'],
      battery: ['Playback', '6 h', '10 h', '15 h'],
      charge: ['Charging', 'USB', 'Magnetic', 'Wireless'],
    })
  if (audio)
    Object.assign(base, {
      screen: ['Audio', 'Mono', 'Stereo', 'Spatial'],
      camera: ['Microphones', 'Single', 'Beam pair', 'Array'],
    })
  if (k === 'watch')
    Object.assign(base, {
      screen: ['Face', '38 mm', '42 mm', '46 mm'],
      camera: ['Sensors', 'GPS', 'Pulse + GPS', 'ECG + GPS'],
    })
  if (k === 'glasses') Object.assign(base, { screen: ['Lens', 'Clear', 'Adaptive', 'AR optics'] })
  if (k === 'robot')
    Object.assign(base, {
      screen: ['Navigation', 'IR', 'Stereo', 'LiDAR'],
      battery: ['Runtime', '1 h', '3 h', '6 h'],
      charge: ['Power', 'Cable', 'Dock', 'Wireless'],
    })
  if (k === 'tv')
    Object.assign(base, {
      screen: ['Screen', '42″ LCD', '55″ QLED', '77″ OLED'],
      camera: ['Audio', 'Stereo', '5.1', 'Spatial'],
      battery: ['Refresh', '60 Hz', '120 Hz', '144 Hz'],
      charge: ['Video', 'HD', '4K', '8K'],
    })
  if (k === 'car')
    Object.assign(base, {
      material: ['Body', 'Steel', 'Aluminum', 'Carbon'],
      screen: ['Cabin', '10″ LCD', '15″ OLED', 'Panoramic'],
      camera: ['Sensors', 'Camera', 'Radar', 'LiDAR'],
      battery: ['Capacity', '45 kWh', '76 kWh', '112 kWh'],
      charge: ['DC input', '100 kW', '180 kW', '320 kW'],
    })
  return base
}
export function validParts(s: GameState, p: Parts) {
  return (
    !!p &&
    typeof p.finish === 'string' &&
    /^#[0-9a-f]{6}$/i.test(p.finish) &&
    typeof p.ownOS === 'boolean' &&
    fields.every((k) => Number.isInteger(p[k]) && p[k] >= 0 && p[k] <= 2) &&
    (p.chip === undefined || (Number.isInteger(p.chip) && p.chip >= 0 && !!s.silicon?.designs?.[p.chip]))
  )
}
export function changed(a?: Parts, b?: Parts) {
  if (!a || !b) return !!a !== !!b
  return a.finish !== b.finish || a.chip !== b.chip || a.ownOS !== b.ownOS || fields.some((k) => a[k] !== b[k])
}
export function engineering(s: GameState, k: Kind, p?: Parts) {
  if (!p) return { cost: 1, appeal: 1, extra: 0, quality: 72 }
  const weights = [5, 11, 5, 6, 10, 6, 6, 3]
  const spend = fields.reduce((sum, key, i) => sum + (p[key] - 1) * weights[i], 0)
  const mismatch = Math.max(0, Math.max(p.screen, p.cpu) - p.memory) + Math.max(0, p.cpu - p.battery)
  const chip = p.chip === undefined ? undefined : s.silicon?.designs?.[p.chip]
  const own = p.ownOS && active(s, osFor(k))
  const tech = chip ? 3 + chip.node + Math.floor(chip.cores / 40) : 0
  const quality = Math.min(100, Math.round(72 + spend * 0.49 - mismatch * 5 + tech + (own ? 4 : 0)))
  const premium = spend >= 0 ? spend * 0.008 : spend * 0.009
  const appeal = 1 + premium - mismatch * 0.055 + tech / 100 + (own ? 0.08 : p.ownOS ? -0.12 : 0)
  return {
    cost: (1 + spend / 100) * (chip ? 0.95 : 1) * (p.ownOS ? 0.96 : 1),
    appeal,
    quality,
    extra: Math.max(0, Math.ceil(spend / 18)),
  }
}
export function reaction(s: GameState, k: Kind, p: Parts, priceRatio: number) {
  const stats = engineering(s, k, p)
  if (p.ownOS && !active(s, osFor(k))) return 'The app updates stopped. Is this still supported?'
  if (priceRatio > stats.appeal * 1.24) return 'I like the idea but a rival offers more for this price.'
  if (p.memory < Math.max(p.cpu, p.screen)) return 'The flagship features need more memory.'
  if (p.cpu > p.battery && k !== 'desktop' && k !== 'tv') return 'I would trade speed for a longer battery life.'
  if (p.chip !== undefined) return 'Their own silicon makes this model stand out.'
  if (stats.quality >= 88) return 'The premium finish and performance sold me.'
  if (priceRatio < stats.appeal * 0.87) return 'Getting these specs at that price is a steal.'
  return 'A good everyday choice. How well does the assistant work?'
}
