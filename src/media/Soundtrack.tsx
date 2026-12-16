import { useContext, useEffect, useRef, useState } from 'react'
import { Download, Share2, Play, Pause } from 'lucide-react'
import { makeSample, musicStyle } from './music'
import { ArtCovered } from './Artwork'
import { nativeShare, sendFile } from './export'
import './media.css'

type Sample = ReturnType<typeof makeSample>

export function Soundtrack({ seed, prompt = '' }: { seed: number; prompt?: string }) {
  const { title, bpm } = musicStyle(prompt, seed)
  const [playing, setPlaying] = useState(false)
  const [at, seek] = useState(0)
  const [error, setError] = useState('')
  const [sample, setSample] = useState<Sample>()
  const [busy, setBusy] = useState(false)
  const player = useRef<HTMLAudioElement>(null)
  const worker = useRef<Worker | null>(null)
  const covered = useContext(ArtCovered)
  useEffect(() => {
    const audio = player.current!
    function release() {
      worker.current?.terminate()
      worker.current = null
      audio.pause()
      if (audio.src) {
        URL.revokeObjectURL(audio.src)
        audio.removeAttribute('src')
        audio.load()
      }
    }
    function reset() {
      release()
      setError('')
      setPlaying(false)
      seek(0)
      setSample(undefined)
      setBusy(false)
    }
    reset()
    if (covered) return
    const visibility = () => {
      if (document.hidden) reset()
    }
    const observer = new IntersectionObserver((entries) => {
      if (!entries[entries.length - 1].isIntersecting) reset()
    })
    observer.observe(audio.parentElement!)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', visibility)
      release()
    }
  }, [seed, prompt, covered])

  function prepare(use: (sample: Sample) => void) {
    if (covered || worker.current) return
    setError('')
    if (sample) return use(sample)
    function ready(value: Sample) {
      worker.current?.terminate()
      worker.current = null
      setBusy(false)
      setSample(value)
      use(value)
    }
    function fallback() {
      // Older WebViews may deny module workers or lack support for them.
      try { ready(makeSample(prompt, seed)) }
      catch {
        worker.current?.terminate()
        worker.current = null
        setBusy(false)
        setError('Music unavailable on this device.')
      }
    }
    try {
      const job = new Worker(new URL('./music.worker.ts', import.meta.url), { type: 'module' })
      worker.current = job
      setBusy(true)
      job.onmessage = (event: MessageEvent<Sample>) => {
        if (worker.current === job) ready(event.data)
      }
      job.onerror = (event) => {
        event.preventDefault()
        if (worker.current === job) fallback()
      }
      job.postMessage({ prompt, seed })
    } catch { fallback() }
  }
  function toggle() {
    const audio = player.current!
    if (!audio.paused) return audio.pause()
    prepare(value => {
      if (!audio.src) audio.src = URL.createObjectURL(value.blob)
      void audio.play().catch(() => {
        if (audio.src) setError('Tap Play to try again.')
      })
    })
  }
  function exportMusic() {
    player.current?.pause()
    prepare(value => {
      void sendFile(value.blob, 'Frontier-music.wav').catch(() =>
        setError('Export canceled or unavailable'),
      )
    })
  }
  return (
    <div className="cf-sample">
      <div className="cf-audio-row">
        <button disabled={busy} aria-label={playing ? 'Pause music' : 'Play music'} onClick={toggle}>
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <div className="cf-audio-bars" aria-hidden="true">
          {Array.from({ length: 40 }, (_, i) => {
            const volume = sample
              ? sample.bars[i]
              : 0.24 + 0.22 * Math.cos(i + seed) ** 2 + 0.26 * Math.sin(seed + i * 0.5) ** 2
            return (
              <i
                key={i}
                style={{ height: 12 + volume * 88 + '%' }}
                className={sample && i / 40 < at / sample.length ? 'active' : undefined}
              />
            )
          })}
        </div>
        <button disabled={busy} aria-label={nativeShare ? 'Share music' : 'Download music'} onClick={exportMusic}>
          {nativeShare ? <Share2 size={17} /> : <Download size={17} />}
        </button>
      </div>
      <div>
        {title}
        <span>{busy ? 'Preparing music…' : bpm + ' BPM · 4 bars'}</span>
      </div>
      {error && <div role="status">{error}</div>}
      <audio
        ref={player}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => seek(event.currentTarget.currentTime || 0)}
        onEnded={() => seek(0)}
      />
    </div>
  )
}
