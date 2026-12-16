import { Playlist, type Mood } from './score'

type Track = ReturnType<Playlist['next']>
type Deck = { media: HTMLAudioElement; volume: GainNode; track?: Track; stop?: number }

// Stream a single file at steady state. A second media element is reused for
// short crossfades. Android's decoder owns the compressed buffers.
export class Player {
  private decks: Deck[] = []
  private current?: Deck
  private readonly playlist = new Playlist()
  private active = false
  private desired: Mood = 'calm'
  private switchTimer?: number
  private retry = false
  private failed = false
  constructor(
    private ctx: AudioContext,
    private output: AudioNode,
    private report: (title: string, mood: Mood, issue: string) => void,
  ) {}

  private makeDeck() {
    const media = new Audio()
    media.preload = 'none'
    const volume = this.ctx.createGain()
    volume.gain.value = 0
    this.ctx.createMediaElementSource(media).connect(volume).connect(this.output)
    const deck: Deck = { media, volume }
    media.onended = () => {
      if (this.active && this.current === deck) this.next()
    }
    media.onplaying = () => {
      if (this.active && this.current === deck && deck.track) {
        this.retry = false
        this.failed = false
        this.report(deck.track.title, deck.track.mood, '')
      }
    }
    media.onerror = () => {
      if (this.current === deck && media.error) this.unavailable()
    }
    this.decks.push(deck)
    return deck
  }

  private unavailable() {
    this.failed = true
    this.report('', this.desired, 'Track unavailable · Try Next')
  }

  private play() {
    const deck = this.current
    if (!deck || !this.active) return
    this.retry = false
    const track = deck.track
    // A browser can block playback of a restored preference until the first tap.
    void deck.media.play()?.catch((error: DOMException) => {
      if (!this.active || deck !== this.current || track !== deck.track || error.name === 'AbortError') return
      this.retry = error.name === 'NotAllowedError'
      if (this.retry) this.report('', this.desired, 'Tap to start playback')
      else this.unavailable()
    })
  }

  private silence(deck: Deck) {
    window.clearTimeout(deck.stop)
    deck.media.pause()
    const g = deck.volume.gain
    g.cancelScheduledValues(this.ctx.currentTime)
    g.value = 0
  }

  private release(deck: Deck) {
    this.silence(deck)
    if (!deck.track) return
    deck.media.removeAttribute('src')
    deck.media.load()
    deck.track = undefined
  }

  next() {
    if (!this.active) return
    window.clearTimeout(this.switchTimer)
    try {
      const old = this.current
      const deck = this.decks.find((d) => d !== old) ?? this.makeDeck()
      this.silence(deck)
      this.current = deck
      this.failed = false
      const track = this.playlist.next(this.desired)
      deck.track = track
      this.report('', this.desired, '')
      deck.media.src = './sound/' + track.slug + '.ogg'
      deck.volume.gain.setTargetAtTime(1, this.ctx.currentTime, 0.54)
      this.play()
      if (old) {
        old.volume.gain.setTargetAtTime(0, this.ctx.currentTime, 0.48)
        old.stop = window.setTimeout(() => {
          if (this.current === old) return
          this.release(old)
        }, 2800)
      }
    } catch {
      this.unavailable()
    }
  }

  setActive(play: boolean) {
    if (this.active === play) return
    this.active = play
    window.clearTimeout(this.switchTimer)
    if (!play) {
      this.decks.forEach((deck) => (deck === this.current ? this.silence(deck) : this.release(deck)))
      return
    }
    const deck = this.current
    if (!deck || deck.media.ended || this.failed || deck.track?.mood !== this.desired) this.next()
    else {
      deck.volume.gain.setTargetAtTime(1, this.ctx.currentTime, 0.16)
      this.play()
    }
  }

  gesture() {
    if (this.retry) this.play()
  }

  // Debounce short visits to the construction palette. Leave a phrase intact
  // during normal play. Crisis cues and manual track changes have priority.
  mood(mood: Mood, immediate = false) {
    if (this.desired === mood && !immediate) return
    this.desired = mood
    window.clearTimeout(this.switchTimer)
    if (!this.active || this.current?.track?.mood === mood) return
    if (immediate) this.next()
    else {
      const elapsed = this.current?.media.currentTime ?? 0
      const wait = mood === 'risk' ? 1.8 : Math.max(5, 36 - elapsed)
      this.switchTimer = window.setTimeout(() => this.next(), wait * 1000)
    }
  }
}
