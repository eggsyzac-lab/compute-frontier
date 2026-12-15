import { describe, expect, it, vi, afterEach } from 'vitest'
import { createGame, tick, act } from './sim'
import { exportSave, loadSave, parseSave, saveGame, type Save } from './saves'

const native = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }))
vi.mock('@capacitor/preferences', () => ({ Preferences: native }))

const game = (): Save => ({ state: createGame(), speed: 1, audio: false })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('Offline save snapshots', () => {
  it('round-trips an active campaign and continues with the same outcomes', () => {
    const save = game()
    save.state = tick(act(save.state, {type:'build',kind:'chiller',slot:19}), 302)
    const restored = parseSave(exportSave(save))!
    expect(restored).toEqual(save)
    expect(tick(restored.state, 90)).toEqual(tick(save.state, 90))
  })
  it('rejects preexisting bays, broken references and incompatible save versions', () => {
    const s = game()
    expect(parseSave('{')).toBeNull()
    expect(parseSave(exportSave(s).replace('"version":1', '"version":4'))).toBeNull()
    s.state.hardware[1].slot = 0
    expect(parseSave(exportSave(s))).toBeNull()
    s.state.hardware[1].slot = 1
    s.state.liveId = 10000
    expect(parseSave(exportSave(s))).toBeNull()
  })
  it('recovers the native copy if the local copy is corrupt', async () => {
    const s = game()
    vi.stubGlobal('localStorage', { getItem: () => '{' })
    native.get.mockResolvedValueOnce({value:exportSave(s)})
    expect(await loadSave()).toEqual(s)
  })
  it('captures synchronously and serializes rapid preference writes in order', async () => {
    const local = { setItem: vi.fn() }
    vi.stubGlobal('localStorage', local)
    const s = game()
    const first = saveGame(s)
    s.state = tick(s.state)
    const second = saveGame(s)
    expect(local.setItem).toHaveBeenCalledTimes(2)
    expect(await Promise.all([first,second])).toEqual([true,true])
    const days = native.set.mock.calls.map(([item])=>parseSave(item.value)?.state.day)
    expect(days).toEqual([1,2])
  })
  it('reports an unavailable save when neither storage backend works', async () => {
    vi.stubGlobal('localStorage', {setItem:()=>{throw new Error('quota')}})
    native.set.mockRejectedValueOnce(new Error('unavailable'))
    expect(await saveGame(game())).toBe(false)
  })
})
