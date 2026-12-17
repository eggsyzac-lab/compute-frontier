import { describe, expect, it } from 'vitest'
import { constructionTarget, yard } from './route'
import { analyze, build, estateOf, starterAt, sockets, CH, CW } from '../works'
import { startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { fileReport, sign } from '../commissions'
import { tick, stats } from '../sim'
import { exportSave, parseSave } from '../saves'

const create = () => startCompany({ ...legacyFounder, legacy: false, difficulty: 'founder', country: 'ng' })
describe('Campus navigation and starter orders', () => {
  it('opens the same room or plot at the destination and drops stale coordinates', () => {
    const s = create()
    expect(constructionTarget(s, yard(0, null, 0))).toEqual({ site: 0, hall: null, path: [0] })
    expect(constructionTarget(s, yard(0, starterAt))).toEqual({ site: 0, hall: starterAt, path: [] })
    expect(constructionTarget(s, yard(0, null, CW * CH)).path).toEqual([])
    expect(constructionTarget(s, yard(99, 42, 3))).toEqual({ site: 0, hall: starterAt, path: [] })
    expect(constructionTarget(s, 'hall')).toEqual(constructionTarget(s, 'site:0'))
  })
  it('can deliver a ferry commission from a $2,500 start using the suggested bay and no lab rigs', () => {
    let s = create()
    expect(s.cash).toBe(2500)
    expect(sign(s, 0)).toBeUndefined()
    const before = s.cash
    const target = constructionTarget(s, 'rack')
    expect(target.path).toHaveLength(1)
    expect(sockets).not.toContain(target.path[0])
    expect(s.cash).toBe(before)
    const result = build(s, {
      kind: 'rack',
      sku: 'finch-1',
      indices: target.path,
      room: target.hall,
      site: target.site,
      dir: 0,
    })
    expect(typeof result).toBe('object')
    expect(stats(s).fleetPower).toBeGreaterThan(0)
    expect(s.cash).toBeLessThan(before)
    expect(s.cash).toBeGreaterThan(0)
    expect(constructionTarget(s, 'rack').path).not.toEqual(target.path)
    expect(analyze(s, estateOf(s, 0)).cells[starterAt].hallNumber).toBe(1)
    for (let i = 0; i < 4; i++) s = tick(s)
    expect(s.commissions?.order?.status).toBe('paid')
    expect(s.hardware).toHaveLength(0)
    const loaded = parseSave(exportSave({ state: s, audio: false, speed: 0 }))!.state
    fileReport(loaded)
    expect(loaded.cash).toBe(s.cash)
    expect(loaded.commissions?.records[0].trust).toBe(1)
  })
})
