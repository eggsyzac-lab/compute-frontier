import { describe, it, expect } from 'vitest'
import { hitSign, wayfinding } from './wayfinding'
import { plots } from './plan'

describe('Campus wayfinding', () => {
  const cells = Array.from({ length: 56 }, (_, i) => ({
    kind: i === 17 ? 'office' : i === 19 ? 'hall' : 'grass',
  }))
  for (const [width, h] of [
    [440, 224],
    [615, 289],
    [1180, 515],
  ]) {
    it('opens the right roof on every rotation at ' + width + ' px', () => {
      const margin = Math.min(18, width * 0.024)
      const scale = Math.min((width - 2 * margin) / 1262, (h - margin) / 728) * 1.15
      for (let turn = 0; turn < 4; turn++) {
        const view = { w: 8, h: 7, cx: width / 2, cy: h / 2 + 27 * scale, turn, scale }
        const signs = wayfinding(plots(cells, 8, 7, turn), view, width, h)
        expect(signs.map(a=>a.title), "view "+turn).toEqual(['Data center','Office'])
        expect(signs.map((a) => a.id).sort(), 'rotation ' + turn).toEqual([17, 19])
        for (const sign of signs) {
          expect(hitSign(signs, sign.x, sign.y + 5)).toBe(sign.id)
          expect(hitSign(signs, sign.x, sign.anchor + 1)).toBeUndefined()
        }
      }
    })
  }
  it('keeps hall numbers tied to creation order across rotations', () => {
    const numbered = cells.map((cell, id) =>
      id === 19 || id === 46 ? { kind: 'hall', hallNumber: id === 19 ? 2 : 1 } : cell,
    )
    for (let turn = 0; turn < 4; turn++) {
      const view = { w: 8, h: 7, cx: 600, cy: 380, turn, scale: 1 }
      const signs = wayfinding(plots(numbered, 8, 7, turn), view, 1200, 760)
      expect(signs.find((s) => s.id === 19)?.title).toEqual('Data center 02')
      expect(signs.find((s) => s.id === 46)?.title).toEqual('Data center 01')
    }
  })
  it('keeps room alerts visible, skips offscreen labels and preserves locked land', () => {
    const tiles = plots(cells, 8, 7, 0)
    const view = { w: 8, h: 7, cx: 305, cy: 145, turn: 0, scale: 0.4 }
    tiles.find((t) => t.id === 17)!.cell = { kind: 'office', disabled: true }
    tiles.find((t) => t.id === 19)!.cell = { kind: 'hall', temperature: 52 }
    expect(wayfinding(tiles, view, 610, 290)).toEqual([])
    expect(wayfinding(plots(cells, 8, 7, 0), { ...view, cx: -450 }, 610, 290)).toEqual([])
    expect(hitSign([], 50, 40)).toBeUndefined()
  })
})
