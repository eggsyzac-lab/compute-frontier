import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Ctx } from './brush'
import { Facades, status } from './exterior'

function canvasFixture() {
  // Capture real paint calls without allocating browser GPU surfaces in Node.
  const noop = () => {}
  const gradient = () => ({ addColorStop: noop })
  const images: HTMLCanvasElement[] = []
  const strokes: string[] = []
  const ctx = {
    scale: noop,
    translate: noop,
    transform: noop,
    rotate: noop,
    save: noop,
    restore: noop,
    fillRect: noop,
    fill: noop,
    beginPath: noop,
    ellipse: noop,
    lineTo: noop,
    moveTo: noop,
    closePath: noop,
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    drawImage: (sheet: HTMLCanvasElement) => images.push(sheet),
    stroke: () => strokes.push(String(ctx.strokeStyle)),
  } as unknown as Ctx
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  return { ctx, images, strokes }
}

afterEach(() => vi.unstubAllGlobals())

describe('Campus facade rendering', () => {
  it('shares only matching structure, tier and rotation and ignores real-time changes in utilization', () => {
    const cache = new Facades()
    const { ctx, images } = canvasFixture()
    cache.paint(ctx, { kind: 'warehouse' }, 0, false)
    cache.paint(ctx, { kind: 'rack' }, 0, false)
    expect(images).toHaveLength(0)
    for (let turn = 0; turn < 4; turn++) {
      for (const cell of [
        { kind: 'office' },
        { kind: 'hall' },
        { kind: 'hall', grade: 2 },
        { kind: 'hall', grade: 3 },
      ]) {
        cache.paint(ctx, cell, turn, false)
        cache.paint(ctx, { ...cell, usage: 92, temperature: 59 }, turn, false)
        expect(images.at(-2)).toBe(images.at(-1))
      }
    }
    expect(new Set(images).size).toBe(16)
    cache.release()
    expect(images.every((sheet) => sheet.width === 1)).toBe(true)
    cache.paint(ctx, { kind: 'office' }, 0, false)
    expect(images.at(-1)).not.toBe(images[0])
  })

  it('uses a quarter of the normal pixel count on low quality', () => {
    const { ctx, images } = canvasFixture()
    for (const low of [false, true]) new Facades().paint(ctx, { kind: 'hall' }, 0, low)
    const pixels = images.map((s) => s.width * s.height)
    expect(pixels[1] * 4).toBe(pixels[0])
  })

  it('shows live idle, running, hot and outage indicators separately from the cached facade', () => {
    const { ctx, strokes } = canvasFixture()
    const hall = { kind: 'hall', usage: 0 }
    for (const cell of [
      hall,
      { ...hall, usage: 80 },
      { ...hall, temperature: 55 },
      { ...hall, disabled: true },
    ])
      status(ctx, cell, 0, 0.1, true, false)
    expect(strokes).toEqual(['#80aec5', '#50facc', '#ffac46', '#f95353'])
  })
})
