import { createContext, useContext, useState, useRef, useEffect } from 'react'
import { readGraphics } from '../graphics'
import { mediaBudget, mediaSize } from './budget'
import { Download, Share2, Pause, Play, RotateCcw } from 'lucide-react'
import { brush, random, hash, sceneIndex, names, tau } from './studio'
import { city, mountains, beach } from './landscapes'
import { robot, garden, fox, space } from './characters'
import { nativeShare, sendFile } from './export'
import './media.css'

const scenes = [city, mountains, beach, space, fox, garden, robot]
const period = 8000
const canRecord =
  typeof MediaRecorder !== 'undefined' &&
  typeof HTMLCanvasElement.prototype.captureStream === 'function' &&
  typeof MediaRecorder.isTypeSupported === 'function' &&
  MediaRecorder.isTypeSupported('video/webm')

// IntersectionObserver alone cannot tell whether a modal hides its target.
export const ArtCovered = createContext(false)

interface Props {
  seed: number
  animated?: boolean
  prompt?: string
  className?: string
  controls?: boolean
  preview?: boolean
}

export function Artwork({ seed, prompt = '', className, animated = false, controls = false, preview = false }: Props) {
  const covered = useContext(ArtCovered)
  const canvas = useRef<HTMLCanvasElement>(null)
  const time = useRef(0)
  const replay = useRef<() => void>(() => {})
  const [paused, pause] = useState(false)
  const [recording, record] = useState(false)
  const [error, setError] = useState('')
  const cancel = useRef<() => void>(() => {})
  const play = (animated && !paused) || recording
  const playRef = useRef(play)
  const resume = useRef<() => void>(() => {})
  const index = sceneIndex(prompt, seed)
  useEffect(() => {
    playRef.current = play
    resume.current()
  }, [play])
  useEffect(() => {
    time.current = 0
    pause(false)
    setError('')
  }, [seed, prompt])

  useEffect(() => {
    const el = canvas.current
    if (!el || covered) return
    const budget = mediaBudget(readGraphics(), preview)
    const moving = animated && budget.fps > 0
    const interval = 1000 / (budget.fps || 1)
    let prev = 0, frame = 0
    let visible = false, disposed = false
    let background: HTMLCanvasElement | undefined
    let draw: ((angle: number) => void) | undefined

    function stop() {
      cancelAnimationFrame(frame)
      frame = prev = 0
    }
    function release() {
      draw = undefined
      if (background) background.width = background.height = 2
      background = undefined
      if (el?.dataset.painted) {
        delete el.dataset.painted
        el.width = el.height = 2
      }
    }
    function paint() {
      if (!el || !el.clientHeight || !el.clientWidth) return
      const [w, h] = mediaSize(el.clientWidth, el.clientHeight, devicePixelRatio, budget)
      if (w === el.width && h === el.height && el.dataset.painted) return
      release()
      el.width = w
      el.height = h
      el.dataset.painted = '1'
      const ctx = el.getContext('2d', { alpha: false })
      if (!ctx) throw new Error('Canvas unavailable')

      // A still needs only one canvas. Allocate the extra buffer exclusively
      // for animated scenes and shrink it immediately on scroll or unmount.
      let surface = ctx
      if (moving) {
        background = document.createElement('canvas')
        background.width = w
        background.height = h
        const bg = background.getContext('2d', { alpha: false })
        if (!bg) throw new Error('Canvas unavailable')
        surface = bg
      }
      const sceneWidth = Math.max(220, Math.min(2280, (w / h) * 540))
      surface.save()
      surface.scale(w / sceneWidth, h / 540)
      const foreground = scenes[index](
        brush(surface), surface, sceneWidth, random(hash(prompt, seed)), prompt.toLowerCase(),
      )
      surface.restore()
      const ink = brush(ctx)
      const render = (angle: number) => {
        if (background) ctx.drawImage(background, 0, 0)
        ctx.save()
        ctx.scale(w / sceneWidth, h / 540)
        foreground(ink, ctx, angle)
        ctx.restore()
      }
      if (moving) draw = render
      render((time.current / period) * tau)
    }
    function unavailable() {
      stop()
      cancel.current()
      release()
      setError('Preview unavailable. Try a lower graphics setting.')
    }
    function animate(now: number) {
      if (!visible || document.hidden || disposed) return
      if (!prev) prev = now
      if (now - prev >= interval - 1) {
        time.current = (time.current + Math.min(now - prev, 150)) % period
        try { draw?.((time.current / period) * tau) } catch { unavailable(); return }
        prev = now
      }
      frame = requestAnimationFrame(animate)
    }
    function refresh() {
      stop()
      if (disposed) return
      if (!visible || document.hidden) {
        cancel.current()
        release()
        return
      }
      // Coalesce layout changes and avoid starting work for cards already
      // scrolled away before this frame (especially during a fast fling).
      frame = requestAnimationFrame(() => {
        if (disposed || !visible || document.hidden) return
        try { paint() } catch { unavailable(); return }
        if (draw && playRef.current) frame = requestAnimationFrame(animate)
      })
    }
    resume.current = refresh
    replay.current = () => {
      time.current = prev = 0
      draw?.(0)
    }
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1]
      visible = entry.isIntersecting && entry.intersectionRatio > 0
      refresh()
    }, { threshold: [0, 0.001] })
    const sizing = new ResizeObserver(() => {
      if (visible && !document.hidden) refresh()
    })
    observer.observe(el)
    sizing.observe(el)
    el.addEventListener('contextlost', unavailable)
    el.addEventListener('contextrestored', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      disposed = true
      observer.disconnect()
      sizing.disconnect()
      el.removeEventListener('contextlost', unavailable)
      el.removeEventListener('contextrestored', refresh)
      document.removeEventListener('visibilitychange', refresh)
      stop()
      cancel.current()
      release()
      resume.current = replay.current = () => {}
    }
  }, [seed, prompt, index, animated, preview, covered])

  async function exportMedia() {
    const el = canvas.current
    if (!el || recording || !el.dataset.painted) return
    setError('')
    try {
      if (!animated || !canRecord) {
        const image = await new Promise<Blob>((resolve, reject) => {
          el.toBlob((file) => (file ? resolve(file) : reject(new Error('Empty image'))), 'image/png')
        })
        await sendFile(image, 'Frontier-art.png')
        return
      }
      const stream = el.captureStream(24)
      let recorder: MediaRecorder
      try {
        recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 2_000_000 })
      } catch (e) {
        stream.getTracks().forEach((track) => track.stop())
        throw e
      }
      const parts: Blob[] = []
      let canceled = false
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      const done = new Promise<void>((resolve, reject) => {
        recorder.onstop = () => resolve()
        recorder.onerror = () => reject(new Error('Video unavailable'))
      })
      const stop = () => {
        if (recorder.state !== 'inactive') recorder.stop()
      }
      cancel.current = () => {
        canceled = true
        stop()
      }
      const onHidden = () => {
        if (document.hidden) cancel.current()
      }
      document.addEventListener('visibilitychange', onHidden)
      replay.current()
      const timer = window.setTimeout(stop, period)
      try {
        recorder.start()
        record(true)
        await done
      } finally {
        clearTimeout(timer)
        cancel.current = () => {}
        document.removeEventListener('visibilitychange', onHidden)
        stream.getTracks().forEach((track) => track.stop())
        record(false)
      }
      if (!canceled) {
        if (!parts.length) throw new Error('Video unavailable')
        await sendFile(new Blob(parts, { type: 'video/webm' }), 'Frontier-clip.webm')
      }
    } catch {
      setError('Export canceled or unavailable')
    }
  }
  const picture = (
    <canvas
      ref={canvas}
      width={2} height={2}
      className={controls ? undefined : className}
      style={{ display: 'block', width: '100%', height: '100%' }}
      role="img"
      aria-label={names[index] + (animated ? ' · animated scene' : ' · illustration')}
    />
  )
  if (!controls) return picture
  const action =
    (nativeShare ? 'Share ' : 'Download ') + (animated && canRecord ? '8 second clip' : 'image')
  const Icon = nativeShare ? Share2 : Download
  return (
    <div className={'cf-artwork ' + (className ?? '')}>
      {picture}
      <div className="cf-media-tools">
        {recording ? (
          <button onClick={() => cancel.current()}>Stop export</button>
        ) : (
          <>
            {animated && (
              <>
                <button aria-label={paused ? 'Play clip' : 'Pause clip'} onClick={() => pause(!paused)}>
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>
                <button
                  aria-label="Replay clip"
                  onClick={() => {
                    replay.current()
                    pause(false)
                  }}
                >
                  <RotateCcw size={16} />
                </button>
              </>
            )}
            <button title={action} aria-label={action} onClick={() => void exportMedia()}>
              <Icon size={16} />
              {animated && !canRecord ? 'Still' : ''}
            </button>
          </>
        )}
      </div>
      {error && (
        <span className="cf-art-error" role="status">
          {error}
        </span>
      )}
    </div>
  )
}
