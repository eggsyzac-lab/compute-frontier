import type { Bus, Mix } from './score'
import type { Focus, Weather, Scene } from './scene'

type Channel = Exclude<Bus, 'music'>
const gainFor: Record<Bus, number> = { environment: 1, effects: 1, ui: 1, music: 0.54 }
const soften = (p: AudioParam, value: number, now: number, time = 0.05) => {
  p.cancelScheduledValues(now)
  p.setTargetAtTime(value, now, time)
}

function gain(ctx: AudioContext, out: AudioNode, initial = 1) {
  const node = ctx.createGain()
  node.gain.value = initial
  node.connect(out)
  return node
}

export class Engine {
  readonly master: GainNode
  readonly buses: Record<Bus, GainNode>
  readonly music: GainNode
  private readonly noise: AudioBuffer
  private readonly plant: GainNode
  private readonly rain: GainNode
  private readonly vent: BiquadFilterNode
  private readonly pump: OscillatorNode
  private readonly airflow: GainNode
  private readonly voices = new Map<AudioScheduledSourceNode, AudioNode[]>()
  private weather: Weather = 'clear'
  private vehicleAt = -60
  private thunderAt = -60
  private activityAt = -10
  private focusAt = -1

  constructor(readonly ctx: AudioContext) {
    this.master = gain(ctx, ctx.destination, 0)
    this.buses = {
      music: gain(ctx, this.master),
      environment: gain(ctx, this.master),
      effects: gain(ctx, this.master),
      ui: gain(ctx, this.master),
    }
    this.music = gain(ctx, this.buses.music)
    this.plant = gain(ctx, this.buses.environment, 0.6)
    this.airflow = gain(ctx, this.plant, 0.069)
    this.rain = gain(ctx, this.buses.environment, 0)
    // One 3s mono noise table is reused by the continuous beds and every one-shot.
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1

    const motor = (hz: number, level: number) => {
      const source = ctx.createOscillator()
      source.frequency.value = hz
      source.connect(gain(ctx, this.plant, level))
      source.start()
      return source
    }
    motor(60, 0.033)
    motor(120, 0.021)
    motor(180, 0.008)
    this.pump = motor(121.3, 0.011)
    const layer = (hz: number, q: number, node: AudioNode, offset: number, rate: number) => {
      const source = ctx.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      source.playbackRate.value = rate
      const band = ctx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = hz
      band.Q.value = q
      source.connect(band).connect(node)
      source.start(0, offset)
      return band
    }
    this.vent = layer(450, 0.91, this.airflow, 0.5, 1)
    // Slow blade-speed drift and two differently pitched diffuse rain layers.
    const drift = ctx.createOscillator()
    drift.frequency.value = 0.091
    const depth = ctx.createGain()
    depth.gain.value = 50
    drift.connect(depth).connect(this.vent.frequency)
    drift.start()
    layer(1600, 0.6, this.rain, 1.43, 0.79)
    layer(326, 0.8, this.rain, 0.32, 0.48)
  }

  volume(mix: Mix) {
    for (const bus of Object.keys(this.buses) as Bus[]) {
      soften(this.buses[bus].gain, gainFor[bus] * (mix[bus] / 100) ** 1.55, this.ctx.currentTime, 0.022)
    }
  }

  mute(muted: boolean) {
    soften(this.master.gain, muted ? 0 : 0.96, this.ctx.currentTime, muted ? 0.005 : 0.034)
    if (muted) {
      for (const source of this.voices.keys()) {
        try {
          source.stop()
        } catch {
          /* Already stopped. */
        }
        this.remove(source)
      }
      soften(this.music.gain, 1, this.ctx.currentTime, 0.01)
    }
  }

  duck(multiplier = 0.52, hold = 0.35) {
    const p = this.music.gain
    const now = this.ctx.currentTime
    soften(p, multiplier, now, 0.045)
    p.setTargetAtTime(1, now + hold, 0.32)
  }

  private remove(source: AudioScheduledSourceNode) {
    source.onended = null
    for (const node of this.voices.get(source) ?? []) node.disconnect()
    this.voices.delete(source)
  }

  // One shared envelope/pan path for tonal events and band-limited noise.
  private voice(
    bus: Channel,
    hz: number,
    end: number,
    seconds: number,
    level: number,
    pan: number,
    delay: number,
    wave: OscillatorType | 'noise',
    attack = 0.004,
    toPan = pan,
    q = 0.8,
  ) {
    const now = this.ctx.currentTime
    if (this.ctx.state !== 'running' || this.voices.size >= 28 || this.buses[bus].gain.value < 0.0005) return
    const start = now + delay
    const stop = start + seconds
    const nodes: AudioNode[] = []
    let source: OscillatorNode | AudioBufferSourceNode
    let freq: AudioParam
    if (wave === 'noise') {
      source = this.ctx.createBufferSource()
      source.buffer = this.noise
      source.loop = true
      const filter = this.ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = q
      source.connect(filter)
      freq = filter.frequency
      nodes.push(source, filter)
    } else {
      source = this.ctx.createOscillator()
      source.type = wave
      freq = source.frequency
      nodes.push(source)
    }
    freq.setValueAtTime(hz, start)
    freq.exponentialRampToValueAtTime(end, stop)
    const env = this.ctx.createGain()
    const a = env.gain
    a.setValueAtTime(0, start)
    a.linearRampToValueAtTime(level, start + attack)
    a.exponentialRampToValueAtTime(0.00001, stop)
    nodes[nodes.length - 1].connect(env)
    nodes.push(env)
    if ((pan || toPan) && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner()
      p.pan.setValueAtTime(pan, start)
      p.pan.linearRampToValueAtTime(toPan, stop)
      env.connect(p)
      nodes.push(p)
    }
    nodes[nodes.length - 1].connect(this.buses[bus])
    this.voices.set(source, nodes)
    source.onended = () => this.remove(source)
    if ('buffer' in source) source.start(start, Math.random() * 2)
    else source.start(start)
    source.stop(stop)
  }

  private storm() {
    const t = this.ctx.currentTime
    if (this.weather !== 'storm' || t < this.thunderAt + 14) return
    this.thunderAt = t
    const pan = (Math.random() - 0.5) * 1.45
    this.voice('environment', 1220, 100, 0.8, 0.09, pan, 0, 'noise')
    this.voice('environment', 170, 74, 3, 0.44, pan, 0.04, 'noise', 0.16, -pan)
    this.voice('environment', 96, 42, 4, 0.45, pan, 0.33, 'noise', 0.47, -pan)
    this.voice('environment', 182, 97, 2.2, 0.18, -pan, 0.76, 'noise', 0.26)
  }

  private activity() {
    const pan = Math.random() * 1.5 - 0.75
    // Two pairs of footfalls followed by a tablet tap.
    for (const i of [0, 1, 2, 3]) {
      const offset = pan - 0.1 + i * 0.08
      this.voice('environment', i % 2 ? 160 : 202, 88, 0.25, 0.105, offset, i * 0.39, 'noise', 0.01)
      this.voice('environment', 1220, 613, 0.15, 0.024, offset, i * 0.39 + 0.023, 'noise', 0.02)
    }
    this.voice('environment', 730, 1030, 0.135, 0.01, pan, 1.81, 'sine')
  }

  private vehicle(pan: number) {
    const from = pan > 0 ? -0.92 : 0.92
    this.voice('environment', 115, 81, 3.7, 0.033, from, 0, 'triangle', 1.3, pan)
    this.voice('environment', 242, 182, 3.2, 0.016, from, 0, 'sine', 1.18, pan)
    this.voice('environment', 993, 410, 4, 0.065, from, 0, 'noise', 1.15, pan)
    this.voice('environment', 2230, 620, 1, 0.055, pan, 1.73, 'noise', 0.13)
    this.voice('environment', 170, 71, 0.42, 0.14, pan, 2.16, 'noise')
  }

  apply(scene: Scene | undefined, sky: Weather) {
    const t = this.ctx.currentTime
    const pressure = scene?.power ?? 0
    const cooling = scene?.cooling ?? 0
    soften(this.plant.gain, scene?.operating ? (scene.exterior ? 0.28 : 0.74) : 0.13, t, 0.43)
    soften(this.pump.frequency, 121.3 + pressure * 46, t, 0.39)
    soften(this.airflow.gain, 0.065 + cooling * 0.134, t, 0.52)
    soften(this.vent.frequency, 397 + cooling * 570, t, 0.61)
    if (this.weather !== sky) {
      this.weather = sky
      soften(
        this.rain.gain,
        sky === 'storm' ? 0.048 : sky === 'rain' ? 0.025 : sky === 'fog' ? 0.006 : 0,
        t,
        0.83,
      )
      if (sky === 'storm') this.storm()
    }
    if (!scene || this.ctx.state !== 'running') return
    if (scene.people && t > this.activityAt + 17) {
      this.activityAt = t + Math.random() * 16
      this.activity()
    }
    if (scene.exterior && t > this.vehicleAt + 28) {
      this.vehicleAt = t + Math.random() * 18
      this.vehicle(0.9)
    }
    if (sky === 'storm' && t > this.thunderAt + 18) this.storm()
  }

  focus(kind: Focus, pan: number) {
    if (this.ctx.currentTime < this.focusAt + 0.11) return
    this.focusAt = this.ctx.currentTime
    const p = Math.min(1, Math.max(-1, pan || 0))
    switch (kind) {
      case 'vehicle':
        this.vehicle(p)
        break
      case 'plant':
        this.voice('effects', 84, 208, 1.02, 0.05, p, 0, 'triangle', 0.17)
        this.voice('effects', 340, 1120, 1.21, 0.123, p, 0.01, 'noise', 0.18)
        break
      case 'crew':
        this.voice('effects', 2800, 1700, 0.18, 0.034, p, 0, 'noise')
        this.voice('effects', 646, 808, 0.18, 0.043, p, 0.057, 'sine')
        this.voice('effects', 808, 808, 0.24, 0.048, p, 0.19, 'sine')
        break
      case 'rack':
        this.voice('effects', 1320, 326, 0.21, 0.097, p, 0, 'noise', 0.002)
        this.voice('effects', 470, 680, 0.19, 0.043, p, 0.02, 'triangle')
        this.voice('effects', 940, 940, 0.24, 0.03, p, 0.097, 'sine')
        break
      case 'tool':
        this.voice('effects', 500, 821, 0.79, 0.028, p, 0, 'triangle', 0.16)
        for (const d of [0, 0.119, 0.234, 0.349, 0.464]) {
          this.voice('effects', 1887, 900, 0.16, 0.087, p, d, 'noise', 0.002)
          this.voice('effects', 211, 82, 0.18, 0.069, p, d, 'sine')
        }
        this.voice('effects', 584, 584, 0.49, 0.024, p, 0.57, 'sine')
        break
    }
  }

  click() {
    this.voice('ui', 1280, 510, 0.066, 0.064, 0, 0, 'triangle')
    this.voice('ui', 1420, 130, 0.058, 0.037, 0, 0, 'noise')
  }

  signal(kind: 'contract' | 'breakthrough' | 'alarm' | 'event' | 'milestone') {
    const notes = {
      contract: [587.33, 880, 1174.66],
      breakthrough: [440, 554.37, 659.25, 830.61, 1108.73, 1318.51],
      alarm: [554, 466, 554],
      event: [880, 659.25],
      milestone: [392, 493.88, 587.33, 783.99, 987.77],
    }[kind]
    const success = kind === 'milestone' || kind === 'breakthrough'
    const length = success ? 0.86 : 0.36
    if (this.buses.effects.gain.value > 0.005) this.duck(0.52, success ? 0.79 : 0.3)
    notes.forEach((hz, i) => {
      const start = i * (success ? 0.109 : 0.147)
      this.voice('effects', hz, hz, length, success ? 0.078 : 0.085, 0, start, 'triangle')
      if (success)
        this.voice('effects', hz * 2, hz * 2, 0.39, 0.026, i % 2 === 0 ? -0.23 : 0.23, start, 'sine')
    })
  }
}
