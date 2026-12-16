import type { Graphics } from '../graphics'

// A playing clip uses a background and a display surface. Bound both even
// when the WebView reports a very high native devicePixelRatio.
export function mediaBudget(settings: Graphics, preview: boolean) {
  const quality = settings.battery ? 'low' : settings.quality
  const maxSide = { low: 544, medium: 800, high: 1024, ultra: 1250 }[quality]
  const cap = preview ? Math.round(maxSide * 0.75) : maxSide
  const fps = settings.battery ? 12 : quality === 'low' ? 15 : settings.fps === 30 ? 20 : 24
  return {
    cap,
    fps: preview ? (quality === 'low' ? 0 : Math.min(fps, 15)) : fps,
    pixelRatio: quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2,
  }
}

export function mediaSize(
  width: number, height: number, dpr: number, budget: ReturnType<typeof mediaBudget>,
) {
  const scale = Math.min(dpr || 1, budget.pixelRatio, budget.cap / Math.max(width, height))
  // Even dimensions avoid an extra conversion in Android's WebM encoder.
  const even = (size: number) => Math.max(2, 2 * Math.round(size * scale / 2))
  return [even(width), even(height)] as const
}
