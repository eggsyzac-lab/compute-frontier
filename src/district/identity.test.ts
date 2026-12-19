import { describe, it, expect } from 'vitest'
import { createGame } from '../sim/world'
import { catalog, productById } from '../infra/catalog'
import { classes, linkedBanks, ownerOf, priceClass, rackOf } from './identity'
import { height, light, metric } from './models'
import { openSite } from '../fleet'
import { analyze, build, estateOf, starterAt, W } from '../works'

describe('Hall cabinet identity and electricity diagnostics', () => {
  it('maps all eligible factory products to distinct, stable case families', () => {
    const stock = catalog.filter((p) => p.compute > 0).map(rackOf)
    expect(stock.every((r) => r.code !== 'PC' && r.face && r.paint)).toBe(true)
    expect(new Set(stock.map((r) => r.tier)).size).toBe(classes.length)
    expect([9999, 10000, 60000, 500000, 5000000].map(priceClass)).toEqual([0, 1, 2, 3, 4])
    expect(new Set(stock.map((rack) => height({ kind: 'rack', rack }))).size).toBe(classes.length)
    for (const rack of stock) {
      expect(light({ kind: 'rack', rack, disabled: true })).toBe('#fc5262')
      expect(light({ kind: 'rack', rack, usage: 35 })).toBe('#27deff')
    }
  })
  it('distributes mixed fleet lots without billing them as extra local equipment', () => {
    const s = createGame()
    s.cash = 1e11
    openSite(s, 'us', 3)
    const site = s.fleet!.sites[0]
    site.lots = [
      { id: 'b200', count: 9 },
      { id: 'ultra', count: 18 },
    ]
    const before = JSON.stringify(s)
    const banks = linkedBanks(s, site.id, 9)
    expect(banks.length).toBe(9)
    for (const b of banks) expect(b).toMatchObject({ maker: 'NVIDIA', tier: 4, count: 2, mixed: 1 })
    const a = analyze(s, estateOf(s, site.id))
    expect(a.rooms[0].cells.filter((c) => c.rack).every((c) => c.quantity === 3)).toBe(true)
    expect(a.compute).toBe(0)
    expect(a.expenses).toBe(0)
    expect(JSON.stringify(s)).toBe(before)
  })
  it('distinguishes blackout, disconnected cable, overload and recovery without selling', () => {
    const s = createGame()
    s.cash = 1e7
    const i = W + 4
    expect(
      typeof build(s, { kind: 'rack', sku: 'vista-1', site: 0, room: starterAt, indices: [i], dir: 0 }),
    ).toBe('object')
    const inspect = () => analyze(s, estateOf(s, 0)).rooms[0].cells[i]
    const up = inspect()
    expect(up.rack).toEqual(rackOf(productById.get('vista-1')!))
    expect(up.owner?.symbol).toBe(ownerOf(s).symbol)
    expect(up.disabled).toBe(false)
    expect(metric({ ...up, supplyMW: 0.0001 }, 'power')?.label).toBe('>100%')
    s.effects.outage = s.day + 4
    const down = inspect()
    expect(down.issue).toContain('Grid outage')
    expect(down.disabled).toBe(true)
    expect(metric(down, 'power')?.label).toBe('OFF')
    expect(metric(down, 'network')?.label).toBe('OFF')
    delete s.effects.outage
    expect(inspect()).toEqual(up)
    build(s, { kind: 'strip', site: 0, room: starterAt, indices: [i], dir: 0 })
    expect(inspect().issue).toContain('Route a power cable')
  })
})
