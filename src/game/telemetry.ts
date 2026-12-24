import type Phaser from 'phaser'
import type { Stats } from '../sim/types'
import type { Prop } from './plans'

type Graphics = Phaser.GameObjects.Graphics
type Instrument = 'globe' | 'load' | 'monitor'
export type Readout = { ink: Graphics; mode: Instrument }

// The same prop-local coordinates as drawProp(). They sort with the furniture
// so that the founder can pass between a screen and the viewer.
export function instrument(prop: Prop, headquarters: boolean): Instrument | undefined {
  if (prop.kind === 'desk' || prop.kind === 'executive') return 'monitor'
  if (headquarters && prop.kind === 'table' && prop.w > 2) return 'globe'
  if (headquarters && prop.kind === 'board' && !prop.flip) return 'load'
}

export function utilization(m: Pick<Stats, 'power' | 'powerCap' | 'temp'>, progress: number) {
  const unit = (n: number) => Math.max(0, Math.min(1, n))
  return [unit(m.power / Math.max(0.001, m.powerCap)), unit(m.temp / 80), unit(progress / 100)]
}

const cities = [
  [-23, -13],
  [-7, 2],
  [18, -13],
  [16, 17],
]

export function updateReadouts(layers: Readout[], t: number, metrics: Stats, progress: number) {
  for (const { ink, mode } of layers) {
    ink.clear()
    if (mode === 'globe') {
      // Follow the quadratic paths etched into the table projection. Only a
      // few pixels move, so we never re-upload the full conference texture.
      for (const [i, [x, y]] of cities.entries()) {
        const f = (t * 0.49 + i * 0.28) % 1
        const u = (1 - f) ** 2
        const a = -5 * u + x * (1 - u)
        const b = -80 - 14 * u - 68 * f * (1 - f) + y * f * f
        ink.fillStyle(0x5beaff, 0.38).fillCircle(a, b, 5)
        ink.fillStyle(0xffffff, 0.99).fillCircle(a, b, 2.2)
      }
      const radius = 30 + (t % 1.5) * 5
      ink.lineStyle(1.5, 0x83f8ff, 0.75 - (t % 1.5) / 2).strokeEllipse(0, -33, radius, radius * 0.42)
      continue
    }
    if (mode === 'load') {
      const bars = utilization(metrics, progress)
      for (const [row, value] of bars.entries()) {
        const alarm = row === 0 ? value >= 0.95 : row === 1 && metrics.temp >= 49
        const color = alarm ? 0xff9065 : [0x7ee6d0, 0x7fc9ff, 0xf5c47d][row]
        for (let i = 0; i < 10; i++) {
          const x = -10 + 4.9 * i,
            y = -69 + x / 2 + row * 14
          ink.lineStyle(3.4, color, value * 10 > i ? 1 : 0.18).lineBetween(x, y, x, y + 7)
        }
      }
      continue
    }
    // Scan cursor on the left LCD and a real training completion bar on
    // the opposite display. Coordinates are projected onto the glass.
    const u = -19 + ((t * 11) % 24)
    ink.lineStyle(1.5, 0xa6f8ff, 0.79).lineBetween(u, u / 2 - 64, u, u / 2 - 51)
    if (progress > 0) {
      const x = 22 + 0.23 * progress
      ink.lineStyle(1.8, 0x83ffcf, 1).lineBetween(22, -40, x, x / 2 - 51)
    }
  }
}
