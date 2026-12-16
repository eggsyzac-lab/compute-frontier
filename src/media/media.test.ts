import { describe, expect, it } from 'vitest'
import { mediaBudget, mediaSize } from './budget'
import { safeGraphics } from '../graphics'
import { hash, names, random, sceneIndex } from './studio'
import { makeSample, musicStyle } from './music'

describe('Offline creative media', () => {
  it('routes the seven social creation subjects to separate illustrations', () => {
    const subjects = ['city', 'mountains', 'beach', 'space', 'fox', 'garden', 'robot']
    expect(subjects.map((x) => sceneIndex(x, 19))).toEqual(names.map((_, i) => i))
    expect(sceneIndex('Draw a panda', 44)).toBe(4)
    expect(sceneIndex('an orbital station', 1)).toBe(3)
    expect(sceneIndex('DANCING KOI', 2)).toBe(5)
  })
  it('keeps a post reproducible across sessions without storing rendered frames', () => {
    const palette = (seed: number) => {
      const rng = random(hash('garden', seed))
      return Array.from({ length: 6 }, rng)
    }
    expect(palette(88)).toEqual(palette(88))
    expect(palette(88)).not.toEqual(palette(89))
  })
  it('renders four bars of audible mono PCM with a valid WAV header and a deterministic melody', async () => {
    const { blob, bars, length } = makeSample('Dance', 11)
    expect(length).toBeCloseTo((16 * 60) / musicStyle('Dance', 11).bpm + 0.44)
    const view = new DataView(await blob.arrayBuffer())
    expect(view.getUint32(0)).toBe(0x52494646)
    expect(view.getUint32(8)).toBe(0x57415645)
    expect(view.getUint32(4, true)).toBe(view.byteLength - 8)
    expect(view.getUint32(40, true)).toBe(view.byteLength - 44)
    expect(view.getUint32(24, true)).toBe(22050)
    expect(view.getUint16(22, true)).toBe(1)
    expect(view.getUint16(34, true)).toBe(16)
    expect(bars.every((n) => n >= 0 && n <= 1)).toBe(true)
    expect(Math.max(...bars)).toBeGreaterThan(0.3)
    expect(bars).toEqual(makeSample('Dance', 11).bars)
    expect(bars).not.toEqual(makeSample('Dance', 13).bars)
  }, 20000)
})

describe('Preview resource limits', () => {
  it('keeps low-end and battery-powered feeds still until tapped', () => {
    for (const g of [{ ...safeGraphics, battery: false }, { ...safeGraphics, quality: 'ultra' as const }]) {
      const thumb = mediaBudget(g, true)
      const player = mediaBudget(g, false)
      expect(thumb.fps).toBe(0)
      expect(player.fps).toBeGreaterThan(0)
      expect(mediaSize(900, 600, 4, thumb)).toEqual([408, 272])
    }
  })
  it('bounds high-DPI canvases and keeps dimensions encoder-safe', () => {
    const full = mediaBudget({ ...safeGraphics, battery: false, quality: 'ultra' }, false)
    const [w, h] = mediaSize(2533, 1089, 3, full)
    expect(w).toBe(1250)
    expect(h % 2).toBe(0)
    expect(mediaSize(65, 33, 3, full)).toEqual([130, 66])
  })
})
