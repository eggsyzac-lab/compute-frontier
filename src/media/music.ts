import { hash, random, sin, tau } from './studio'

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
const sampleRate = 22050

export function musicStyle(prompt: string, seed: number) {
  const style = /ambient|soft|slow|calm|chill|piano|sleep/i.test(prompt)
    ? 0
    : /lo[ -]?fi|jazz|groove|hiphop|hip hop/i.test(prompt)
      ? 1
      : /dance|house|disco|rock|fast|techno/i.test(prompt)
        ? 2
        : (seed >>> 0) % 3
  return { title: ['Cloud keys', 'Lo-fi swing', 'Neon house'][style], bpm: [78, 96, 124][style], style }
}

// Render a four-bar original phrase once on demand. PCM has no external
// codec dependency, so playback and exporting work on an offline device.
export function makeSample(prompt: string, seed: number) {
  const { bpm, style } = musicStyle(prompt, seed)
  const rng = random(hash(prompt, seed))
  const beat = 60 / bpm
  const length = 16 * beat + 0.44
  const pcm = new Float32Array(Math.ceil(length * sampleRate))
  const dark = /sad|dark|night|myster/i.test(prompt) || rng() < 0.28
  const scale = dark ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]
  const degree = (i: number) => scale[i % 7] + 12 * Math.floor(i / 7)
  const key = 47 + Math.floor(8 * rng())
  const roots = dark ? [0, 5, 2, 6] : [0, 4, 5, 3]
  function mix(start: number, duration: number, voice: (t: number) => number) {
    const first = Math.floor(start * sampleRate)
    const end = Math.min(first + duration * sampleRate, pcm.length)
    for (let i = first; i < end; i++) pcm[i] += voice((i - first) / sampleRate)
  }
  for (const [bar, root] of roots.entries()) {
    const start = bar * 4 * beat
    for (const step of [0, 2, 4, 6]) {
      const f = tau * hz(key + degree(root + step))
      mix(start + step * 0.007, beat * 4.2, (t) => {
        const env = Math.min(1, t * 7) * Math.min(1, (beat * 4.2 - t) * 6) * Math.exp(-t * 0.5)
        return (sin(t * f) + 0.75 * sin(t * f * 1.004)) * 0.048 * env
      })
    }
    for (let n = 0; n < 8; n++) {
      const onset = start + (n / 2 + (n % 2 && style === 1 ? 0.085 : 0)) * beat
      if (n % 2 === 0) {
        const bass = tau * hz(key - 12 + degree(root))
        mix(onset, beat, (t) => 0.16 * sin(bass * t) * Math.min(1, t * 190) * Math.exp(-t * 7))
      }
      if (style > 0) {
        const amount = n % 2 === 1 ? 0.055 : 0.027
        mix(onset, 0.12, (t) => (rng() - 0.5) * amount * Math.exp(-t * 32))
        if (n % 2 === 0 && (style === 2 || n % 4 === 0)) {
          mix(
            onset,
            0.36,
            (t) => 0.36 * sin(tau * (50 * t + 2 * (1 - Math.exp(-60 * t)))) * Math.exp(-t * 14),
          )
        }
        if (n % 4 === 2)
          mix(onset, 0.24, (t) => ((rng() - 0.5) * 0.17 + 0.043 * sin(t * 1280)) * Math.exp(-t * 18))
      }
      if (n % 4 === 0 || rng() < 0.52) {
        const choice = n === 0 ? 0 : [0, 2, 3, 4, 6][Math.floor(rng() * 5)]
        const f = tau * hz(key + 12 + degree(root + choice))
        const duration = beat * (style === 0 ? 2.2 : 0.87)
        mix(onset, duration, (t) => {
          const env =
            Math.min(1, t * 85) * Math.min(1, (duration - t) * 16) * Math.exp(-t * (style === 0 ? 2.35 : 5))
          return 0.12 * (sin(t * f) + 0.18 * sin(t * f * 2) + 0.1 * sin(t * f * 3)) * env
        })
      }
    }
  }
  // Mono, signed 16-bit little-endian RIFF.
  const wav = new ArrayBuffer(44 + 2 * pcm.length)
  const view = new DataView(wav)
  const put = (at: number, word: string) => {
    for (let i = 0; i < word.length; i++) view.setUint8(at + i, word.charCodeAt(i))
  }
  const int = (at: number, value: number) => view.setUint32(at, value, true)
  const short = (at: number, value: number) => view.setInt16(at, value, true)
  put(0, 'RIFF')
  int(4, wav.byteLength - 8)
  put(8, 'WAVEfmt ')
  int(16, 16)
  short(20, 1)
  short(22, 1)
  int(24, sampleRate)
  int(28, sampleRate * 2)
  short(32, 2)
  short(34, 16)
  put(36, 'data')
  int(40, 2 * pcm.length)
  const bars = new Array<number>(40).fill(0)
  for (let i = 0; i < pcm.length; i++) {
    const j = Math.floor((i * 40) / pcm.length)
    const v = Math.tanh(pcm[i] * 2) * Math.min(1, (pcm.length - i) / (0.24 * sampleRate))
    short(44 + i * 2, Math.round(v * 32760))
    bars[j] = Math.max(bars[j], Math.abs(v))
  }
  return { blob: new Blob([wav], { type: 'audio/wav' }), bars, length }
}
