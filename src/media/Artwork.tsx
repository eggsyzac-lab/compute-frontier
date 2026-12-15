import { useState, useRef, useEffect } from 'react'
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
  MediaRecorder.isTypeSupported('video/webm')

interface Props {
  seed: number
  animated?: boolean
  prompt?: string
  className?: string
  controls?: boolean
}

export function Artwork({ seed, prompt = '', className, animated = false, controls = false }: Props) {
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
    const el = canvas.current
    const ctx = el?.getContext('2d', { alpha: false })
    if (!el || !ctx) return
    time.current = 0
    pause(false)
    setError('')
    let prev = 0,
      frame = 0
    let releaseTimer = 0
    let visible = false
    let draw: (angle: number) => void = () => {}
    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      prev = 0
    }
    const animate = (now: number) => {
      if (!prev) prev = now
      if (now - prev >= 1000 / 25 - 1) {
        time.current = (time.current + Math.min(now - prev, 150)) % period
        draw((time.current / period) * tau)
        prev = now
      }
      frame = requestAnimationFrame(animate)
    }
    const render = () => draw((time.current / period) * tau)
    const resize = () => {
      if (!el.clientHeight || !el.clientWidth) return
      const width = Math.max(1, Math.round(el.clientWidth * Math.min(2, devicePixelRatio || 1)))
      const height = Math.max(1, Math.round(el.clientHeight * Math.min(2, devicePixelRatio || 1)))
      const detail = Math.min(1, 1250 / width, 1100 / height)
      const w = Math.round((width * detail) / 2) * 2 || 2
      const h = Math.round((height * detail) / 2) * 2 || 2
      if (w === el.width && h === el.height && el.dataset.painted === '1') return
      el.width = w
      el.height = h
      el.dataset.painted = '1'
      const bg = document.createElement('canvas')
      bg.width = w
      bg.height = h
      const surface = bg.getContext('2d', { alpha: false })!
      // Clamp extreme transitional sizes during rotation, keyboard resize, etc.
      const sceneWidth = Math.max(220, Math.min(2280, (w / h) * 540))
      surface.scale(w / sceneWidth, h / 540)
      const foreground = scenes[index](
        brush(surface),
        surface,
        sceneWidth,
        random(hash(prompt, seed)),
        prompt.toLowerCase(),
      )
      const ink = brush(ctx)
      draw = (angle) => {
        ctx.drawImage(bg, 0, 0)
        ctx.save()
        ctx.scale(w / sceneWidth, h / 540)
        foreground(ink, ctx, angle)
        ctx.restore()
      }
      render()
    }
    function refresh() {
      stop()
      clearTimeout(releaseTimer)
      if (!visible || document.hidden) {
        // Avoid retaining two full-resolution bitmaps per item when the
        // player scrolls through a long feed. Retain only the playhead.
        releaseTimer = window.setTimeout(() => {
          draw = () => {}
          if (el) {
            el.dataset.painted = ''
            el.width = 2
            el.height = 2
          }
        }, 1400)
        return
      }
      resize()
      if (playRef.current) frame = requestAnimationFrame(animate)
    }
    resume.current = refresh
    replay.current = () => {
      time.current = 0
      prev = 0
      render()
    }
    const observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting
      if (!visible) cancel.current()
      refresh()
    })
    const sizing = new ResizeObserver(() => {
      if (visible) resize()
    })
    observer.observe(el)
    sizing.observe(el)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(releaseTimer)
      observer.disconnect()
      sizing.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      stop()
      cancel.current()
      el.dataset.painted = ''
      resume.current = () => {}
    }
  }, [seed, prompt, index])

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
