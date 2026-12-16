// One shared, lazily unlocked context for both the facility and the HUD.
function serverRoom(ctx: AudioContext, output: AudioNode) {
  const room = ctx.createGain()
  room.gain.value = 0.85
  room.connect(output)

  // Overlapping mains harmonics with a slow beat from the second fan motor.
  for (const [hz, level] of [[60, 0.024], [120, 0.014], [121.3, 0.006], [180, 0.004]]) {
    const motor = ctx.createOscillator()
    const volume = ctx.createGain()
    motor.frequency.value = hz
    volume.gain.value = level
    motor.connect(volume).connect(room)
    motor.start()
  }

  // A filtered, looping noise source avoids generating samples on the UI thread.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const fan = ctx.createBufferSource()
  fan.buffer = noise
  fan.loop = true
  const vent = ctx.createBiquadFilter()
  vent.type = 'bandpass'
  vent.frequency.value = 570
  vent.Q.value = 0.85
  const airflow = ctx.createGain()
  airflow.gain.value = 0.069
  fan.connect(vent).connect(airflow).connect(room)
  fan.start()

  const drift = ctx.createOscillator()
  drift.frequency.value = 0.092
  const sweep = ctx.createGain()
  sweep.gain.value = 75
  drift.connect(sweep).connect(vent.frequency)
  drift.start()
}

class Sound {
  private ctx?: AudioContext
  private master?: GainNode
  private enabled = false
  private hidden = false
  private voices = new Map<OscillatorNode, GainNode>()
  private suspendTimer?: number

  enable(value: boolean) {
    this.enabled = value
    this.sync()
  }

  setHidden(value: boolean) {
    if (value === this.hidden) return
    this.hidden = value
    this.sync()
  }

  // A saved audio preference may be restored before the first user gesture.
  private unlock = () => {
    if (this.enabled && !this.hidden && this.ctx?.state !== 'running') this.sync()
  }

  private sync() {
    if (typeof window === 'undefined' || !window.AudioContext) return
    window.clearTimeout(this.suspendTimer)
    if (!this.enabled || this.hidden) {
      window.removeEventListener('pointerdown', this.unlock, true)
      window.removeEventListener('pointerup', this.unlock, true)
      window.removeEventListener('keydown', this.unlock, true)
      const ctx = this.ctx
      if (!ctx || !this.master) return
      const gain = this.master.gain
      gain.cancelScheduledValues(ctx.currentTime)
      gain.setTargetAtTime(0, ctx.currentTime, 0.006)
      this.clearVoices()
      const suspend = () => { void ctx.suspend().catch(() => {}) }
      if (this.hidden) suspend()
      else this.suspendTimer = window.setTimeout(suspend, 45)
      return
    }
    window.addEventListener('pointerdown', this.unlock, true)
    window.addEventListener('pointerup', this.unlock, true)
    window.addEventListener('keydown', this.unlock, true)
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.clearVoices()
        const ctx = new AudioContext({ latencyHint: 'interactive' })
        const master = ctx.createGain()
        master.gain.value = 0
        master.connect(ctx.destination)
        try { serverRoom(ctx, master) }
        catch {
          void ctx.close().catch(() => {})
          return
        }
        this.master = master
        this.ctx = ctx
      }
      const ctx = this.ctx
      this.master!.gain.cancelScheduledValues(ctx.currentTime)
      this.master!.gain.setTargetAtTime(1, ctx.currentTime, 0.035)
      // A later gesture can retry if the browser's autoplay policy blocks this.
      void ctx.resume().catch(() => {})
    } catch {
      // Device audio can be unavailable. Gameplay and saves remain usable.
    }
  }

  private clearVoices() {
    // Suspending a context can delay onended indefinitely on Android.
    for (const [voice, envelope] of this.voices) {
      voice.onended = null
      try { voice.stop() } catch { /* Already stopped or interrupted. */ }
      voice.disconnect()
      envelope.disconnect()
    }
    this.voices.clear()
  }

  private tone(hz: number, delay: number, duration: number, peak: number,
               wave: OscillatorType = 'sine', endHz = hz) {
    const ctx = this.ctx
    if (!this.enabled || this.hidden || ctx?.state !== 'running' || !this.master) return
    if (this.voices.size >= 24) return
    const start = ctx.currentTime + delay
    const voice = ctx.createOscillator()
    const envelope = ctx.createGain()
    voice.type = wave
    voice.frequency.setValueAtTime(hz, start)
    voice.frequency.exponentialRampToValueAtTime(endHz, start + duration)
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(peak, start + 0.004)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    voice.connect(envelope).connect(this.master)
    this.voices.set(voice, envelope)
    voice.onended = () => {
      voice.disconnect()
      envelope.disconnect()
      this.voices.delete(voice)
    }
    voice.start(start)
    voice.stop(start + duration)
  }

  click() {
    this.tone(920, 0, 0.065, 0.045, 'triangle', 360)
  }

  alert() {
    this.tone(880, 0, 0.24, 0.075, 'triangle')
    this.tone(659.25, 0.14, 0.36, 0.08, 'triangle')
  }

  milestone() {
    for (const [i, hz] of [392, 493.88, 587.33, 783.99, 987.77].entries()) {
      this.tone(hz, i * 0.105, 0.72, 0.066, 'triangle')
      this.tone(hz * 2, i * 0.105, 0.36, 0.018)
    }
  }
}

export const sound = new Sound()
