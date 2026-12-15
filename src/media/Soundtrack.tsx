import { useEffect, useRef, useState } from 'react'
import { Download, Share2, Play, Pause } from 'lucide-react'
import { makeSample, musicStyle } from './music'
import { nativeShare, sendFile } from './export'
import './media.css'

export function Soundtrack({ seed, prompt = '' }: { seed: number; prompt?: string }) {
  const { title, bpm } = musicStyle(prompt, seed)
  const [playing, setPlaying] = useState(false)
  const [at, seek] = useState(0)
  const [error, setError] = useState('')
  const [sample, setSample] = useState<ReturnType<typeof makeSample>>()
  const player = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const audio = player.current!
    setError('')
    seek(0)
    setSample(undefined)
    const visibility = () => {
      if (document.hidden) audio.pause()
    }
    document.addEventListener('visibilitychange', visibility)
    return () => {
      audio.pause()
      if (audio.src) URL.revokeObjectURL(audio.src)
      audio.removeAttribute('src')
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [seed, prompt])
  function prepare() {
    if (sample) return sample
    const value = makeSample(prompt, seed)
    setSample(value)
    player.current!.src = URL.createObjectURL(value.blob)
    return value
  }
  function toggle() {
    const audio = player.current!
    setError('')
    if (!audio.paused) return audio.pause()
    prepare()
    void audio.play().catch(() => setError('Playback unavailable'))
  }
  function exportMusic() {
    setError('')
    player.current?.pause()
    void sendFile(prepare().blob, 'Frontier-music.wav').catch(() =>
      setError('Export canceled or unavailable'),
    )
  }
  return (
    <div className="cf-sample">
      <div className="cf-audio-row">
        <button aria-label={playing ? 'Pause music' : 'Play music'} onClick={toggle}>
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
        <button aria-label={nativeShare ? 'Share music' : 'Download music'} onClick={exportMusic}>
          {nativeShare ? <Share2 size={17} /> : <Download size={17} />}
        </button>
      </div>
      <div>
        {title}
        <span>{bpm} BPM · 4 bars</span>
      </div>
      {error && <div role="status">{error}</div>}
      <audio
        ref={player}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => seek(event.currentTarget.currentTime)}
        onEnded={() => seek(0)}
      />
    </div>
  )
}
