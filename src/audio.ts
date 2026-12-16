import type { GameState, Stats } from './sim/types'
import { Engine } from './sound/engine'
import { Player } from './sound/player'
import { loadMix, mixerKey, parseMix, type Mix, type Mood, type Status } from './sound/score'
import { moodFor, scene, type Weather, type Focus, type Scene } from './sound/scene'

class Sound {
  private engine?: Engine
  private player?: Player
  private hidden = false
  private state: Status = { enabled: false, mix: loadMix(), title: '', mood: 'calm', issue: '' }
  private sky: Weather = 'clear'
  private listeners = new Set<() => void>()
  private last?: Scene
  private suspendTimer?: number
  private holdTimer?: number
  private hold?: Mood
  private alertAt = -60
  private workAt = -60

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
  status = () => this.state

  private report = (title: string, mood: Mood, issue: string) => {
    this.update({ title, mood, issue })
  }

  private update(value: Partial<Status>) {
    this.state = { ...this.state, ...value }
    this.listeners.forEach((l) => l())
  }

  configure(change: Partial<Mix>) {
    const mix = parseMix({ ...this.state.mix, ...change })
    try {
      localStorage.setItem(mixerKey, JSON.stringify(mix))
    } catch {
      /* Private browsing. */
    }
    this.update({ mix })
    this.engine?.volume(mix)
    this.arrange(change.preset !== undefined)
    this.player?.setActive(this.audible && mix.music > 0)
  }

  next = () => this.player?.next()

  enable(value: boolean) {
    this.update({ enabled: value })
    this.sync()
  }

  setHidden(value: boolean) {
    if (value === this.hidden) return
    this.hidden = value
    this.sync()
  }

  private get audible() {
    return this.state.enabled && !this.hidden
  }
  private get fx() {
    return this.audible ? this.engine : undefined
  }

  // Some WebViews restore the preference before audio is allowed to play.
  private unlock = () => {
    if (!this.audible) return
    if (this.engine?.ctx.state !== 'running') this.sync()
    this.player?.gesture()
  }

  private sync() {
    if (typeof window === 'undefined' || !window.AudioContext) return
    window.clearTimeout(this.suspendTimer)
    for (const event of ['pointerdown', 'pointerup', 'keydown']) {
      if (this.audible) window.addEventListener(event, this.unlock, true)
      else window.removeEventListener(event, this.unlock, true)
    }
    if (!this.audible) {
      this.player?.setActive(false)
      this.engine?.mute(true)
      const ctx = this.engine?.ctx
      if (!ctx) return
      const suspend = () => {
        void ctx.suspend().catch(() => {})
      }
      if (this.hidden) suspend()
      else this.suspendTimer = window.setTimeout(suspend, 45)
      return
    }
    try {
      if (!this.engine || this.engine.ctx.state === 'closed') {
        this.player?.setActive(false)
        const ctx = new AudioContext({ latencyHint: 'interactive' })
        try {
          this.engine = new Engine(ctx)
        } catch {
          void ctx.close().catch(() => {})
          return
        }
        this.player = new Player(ctx, this.engine.music, this.report)
        this.alertAt = this.workAt = -60
      }
      void this.engine.ctx.resume().catch(() => {})
      this.engine.volume(this.state.mix)
      this.engine.mute(false)
      this.ambience()
      this.arrange()
      this.player?.setActive(this.state.mix.music > 0)
    } catch {
      /* Audio hardware unavailable. Gameplay and saves remain usable. */
    }
  }

  private ambience() {
    this.fx?.apply(this.last, this.last?.exterior ? this.sky : (this.last?.weather ?? 'clear'))
  }

  private arrange(immediate = false) {
    const choice = this.state.mix.preset
    this.player?.mood(choice === 'auto' ? moodFor(this.last, this.hold) : choice, immediate)
  }

  // Real time prevents acceleration at 5× and keeps the score stable across rapid gestures.
  private accent(mood: Mood) {
    this.hold = mood
    window.clearTimeout(this.holdTimer)
    this.holdTimer = window.setTimeout(() => {
      this.hold = undefined
      this.arrange()
    }, 52000)
  }

  observe(s: GameState, m: Stats, context: string) {
    const before = this.last
    const current = (this.last = scene(s, m, context))
    const engine = this.fx
    if (!engine) return
    const t = engine.ctx.currentTime
    this.ambience()
    if (
      before &&
      current.label === before.label &&
      current.day >= before.day &&
      current.day <= before.day + 1
    ) {
      if (current.discoveries > before.discoveries) {
        this.accent('lab')
        engine.signal('breakthrough')
      } else if (!before.alarm && current.alarm && this.canAlert()) {
        engine.signal('alarm')
      } else if (current.contracts > before.contracts) {
        engine.signal('contract')
      } else if (current.construction > before.construction && t > this.workAt + 1.9) {
        this.workAt = t
        this.accent('build')
        engine.focus('tool', 0.32)
      } else if (current.staff > before.staff) {
        engine.focus('crew', -0.36)
      }
    }
    this.arrange()
  }

  // Use when returning to the title screen so the last company's storm or alarm clears.
  home() {
    this.last = undefined
    this.sky = 'clear'
    this.hold = undefined
    if (typeof window !== 'undefined') window.clearTimeout(this.holdTimer)
    this.ambience()
    this.arrange()
  }

  weather(value: Weather) {
    if (this.sky === value) return
    this.sky = value
    this.ambience()
  }

  focus(kind: Focus, pan = 0) {
    this.fx?.focus(kind, pan)
  }

  click() {
    this.fx?.click()
  }

  private canAlert() {
    const t = this.fx?.ctx.currentTime
    if (t === undefined || t < this.alertAt + 3) return false
    this.alertAt = t
    return true
  }

  alert() {
    if (this.canAlert()) this.fx?.signal('event')
  }

  milestone() {
    if (!this.fx) return
    this.accent('lab')
    this.arrange()
    this.fx.signal('milestone')
  }
}

export const sound = new Sound()
