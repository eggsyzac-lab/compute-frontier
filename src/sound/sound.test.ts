import { afterEach, describe, expect, it, vi } from 'vitest'
import { openSync, closeSync, readSync, statSync } from 'node:fs'
import { createGame, stats } from '../sim'
import { defaults, moods, parseMix, Playlist, score, type Mood } from './score'
import { Player } from './player'
import { scene, moodFor } from './scene'

describe('Adaptive score', () => {
  it('uses local, non-empty Opus masters and rotates cues within each playlist', () => {
    const playlist = new Playlist()
    const titles = new Set<string>()
    for (const mode of Object.keys(moods) as Mood[]) {
      const list = score[mode]
      expect(list.length).toBeGreaterThanOrEqual(3)
      for (const [slug, title] of list) {
        expect(playlist.next(mode)).toEqual({ mood: mode, slug, title })
        expect(titles.has(title)).toBe(false)
        titles.add(title)
        const file = 'public/sound/' + slug + '.ogg'
        expect(statSync(file).size).toBeGreaterThan(4096)
        const fd = openSync(file, 'r')
        const header = Buffer.alloc(4096)
        try {
          readSync(fd, header, 0, 4096, 0)
        } finally {
          closeSync(fd)
        }
        expect(header.includes('OggS')).toBe(true)
        expect(header.includes('OpusHead')).toBe(true)
        expect(header.includes(title)).toBe(true)
      }
      expect(playlist.next(mode).slug).toBe(list[0][0])
    }
    expect(titles.size).toBe(13)
  })
  it('recovers malformed settings and clamps four independent channels', () => {
    expect(parseMix(null)).toEqual(defaults)
    expect(
      parseMix({ music: NaN, ui: Infinity, environment: -2, effects: 180, preset: 'constructor' }),
    ).toEqual({ ...defaults, environment: 0, effects: 100 })
    expect(parseMix({ music: 0, ui: 46.5, preset: 'lab' })).toEqual({
      ...defaults,
      music: 0,
      ui: 47,
      preset: 'lab',
    })
  })
  it('prioritizes risk, then recent activity, then location without altering the save', () => {
    const s = { ...createGame(), training: null }
    const m = { ...stats(s), net: 0, temp: 30, throttle: 0, powerCap: 50, power: 68, uptime: 100 }
    const before = JSON.stringify(s)
    expect(moodFor(scene(s, m, 'facility'))).toBe('calm')
    expect(moodFor(scene(s, m, 'works'))).toBe('build')
    expect(moodFor(scene(s, m, 'discovery'))).toBe('lab')
    expect(moodFor(scene(s, m, 'works'), 'lab')).toBe('lab')
    expect(moodFor(scene({ ...s, cash: 5 }, { ...m, net: -100 }, 'works'), 'lab')).toBe('risk')
    expect(moodFor(scene(s, { ...m, temp: 60 }, 'discovery'))).toBe('risk')
    expect(scene(s, m, 'works').power).toBe(1)
    expect(scene(s, { ...m, powerCap: 0 }, 'works').power).toBe(0)
    expect(scene({ ...s, day: 10 }, m, 'facility').weather).toBe('storm')
    expect(JSON.stringify(s)).toEqual(before)
  })
})

class AudioStub {
  static all: AudioStub[] = []
  paused = true
  src = ''
  currentTime = 0
  onended?: () => void
  onplaying?: () => void
  constructor() {
    AudioStub.all.push(this)
  }
  play() {
    this.paused = false
    this.onplaying?.()
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
  load() {}
  removeAttribute() {
    this.src = ''
  }
}

function withPlayer() {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('Audio', AudioStub)
  AudioStub.all = []
  const ctx = {
    currentTime: 0,
    createGain: () => ({
      gain: { value: 0, setTargetAtTime: vi.fn(), cancelScheduledValues: vi.fn() },
      connect: vi.fn(),
    }),
    createMediaElementSource: () => ({ connect: () => ({ connect: vi.fn() }) }),
  } as unknown as AudioContext
  const report = vi.fn()
  return { player: new Player(ctx, {} as AudioNode, report), report }
}

describe('Streaming', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  it('loads nothing while muted and bounds active decoders over many changes', () => {
    const { player, report } = withPlayer()
    player.mood('lab')
    player.next()
    expect(AudioStub.all.length).toBe(0)
    player.setActive(true)
    expect(report).toHaveBeenLastCalledWith('Eigenspace', 'lab', '')
    AudioStub.all[0].onended?.()
    expect(report).toHaveBeenLastCalledWith('Ion Garden', 'lab', '')
    for (let i = 0; i < 100; i++) player.next()
    expect(AudioStub.all.length).toBe(2)
    vi.advanceTimersByTime(3000)
    expect(AudioStub.all.filter((m) => !m.paused)).toHaveLength(1)
    expect(AudioStub.all.filter((m) => m.src)).toHaveLength(1)
    player.setActive(false)
    vi.runAllTimers()
    expect(AudioStub.all.every((m) => m.paused)).toBe(true)
  })
  it('ignores short menu visits, switches for sustained crises and cancels background timers', () => {
    const { player, report } = withPlayer()
    player.setActive(true)
    player.mood('build')
    vi.advanceTimersByTime(4500)
    player.mood('calm')
    vi.advanceTimersByTime(40000)
    expect(report).toHaveBeenLastCalledWith('Daybreak on Pier Seven', 'calm', '')
    player.mood('risk')
    vi.advanceTimersByTime(2000)
    expect(report).toHaveBeenLastCalledWith('Fault Line', 'risk', '')
    player.mood('lab')
    player.setActive(false)
    vi.advanceTimersByTime(120000)
    expect(AudioStub.all.every((m) => m.paused)).toBe(true)
    expect(AudioStub.all.filter((m) => m.src)).toHaveLength(1)
    player.setActive(true)
    expect(report).toHaveBeenLastCalledWith('Eigenspace', 'lab', '')
  })
})
