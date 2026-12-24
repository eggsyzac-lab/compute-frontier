import { describe, it, expect } from 'vitest'
import { createGame, foundCompany, validCareer } from '../sim/world'
import { legacyFounder } from '../expansion'
import { stats } from '../sim/metrics'
import { tick } from '../sim/timeline'
import { upgradeSave } from '../campaign'
import { parseSave, exportSave } from '../saves'
import { manage } from '../empire'
import { countries } from '../business'
import { market } from '../empire/market'
import { customers } from '../enterprise/catalog'
import {
  dailyEconomy,
  newEconomy,
  initializeEconomy,
  validEconomy,
  rivalBid,
  bidPressure,
  switchCustomer,
} from '.'
import {
  regionalQuote,
  credit,
  economicAssets,
  equipmentPrice,
  economyEffects,
  localLand,
  order,
  settle,
  tradeQuote,
} from './finance'
import { regions } from './profiles'
import { capacity } from './rivals'

function advanced() {
  const s = createGame()
  initializeEconomy(s)
  return s
}

describe('Advanced market', () => {
  it('leaves Classic saves and random sequence intact until activation', () => {
    const s = foundCompany(legacyFounder)
    const copy = structuredClone(s)
    newEconomy(s)
    dailyEconomy(s, stats(s))
    expect(s).toEqual(copy)
    expect(market(s).active).toBe(false)
    expect(equipmentPrice(s)).toBe(1)
    expect(localLand(s, 'us')).toBe(1)
    expect(economyEffects(s)).toEqual({ growth: 1, power: 1, income: 0, expenses: 0 })
    expect(rivalBid(s, 'apple', 1)).toBeUndefined()
    expect(bidPressure(s, 'Meridian AI')).toBe(0)
    initializeEconomy(s)
    const snapshot = structuredClone(s)
    initializeEconomy(s)
    expect(s).toEqual(snapshot)
    expect(s.rivals.slice(0, 7)).toEqual(copy.rivals)
    expect(s.rivals).toHaveLength(12)
    expect(validEconomy(s.economy, s)).toBe(true)
  })
  it('persists market randomness across save and reload', () => {
    const s = advanced(),
      m = stats(s)
    for (let j = 0; j < 110; j++) {
      s.day++
      dailyEconomy(s, m)
    }
    const copy = JSON.parse(JSON.stringify(s))
    for (let j = 0; j < 80; j++)
      for (const state of [s, copy]) {
        state.day++
        dailyEconomy(state, m)
      }
    expect(copy).toEqual(s)
    expect(s.economy!.seed).not.toEqual(s.seed)
    expect(validEconomy(s.economy, s)).toBe(true)
    expect(validCareer(s)).toBe(true)
    const e = structuredClone(s.economy!)
    e.labs[0].history = [Infinity]
    expect(validEconomy(e, s)).toBe(false)
    expect(validEconomy({ ...s.economy, districts: { us: null } }, s)).toBe(false)
    expect(validEconomy({ ...s.economy, loan: { principal: -2000 } }, s)).toBe(false)
  })
  it('starts every loan with consent and amortizes principal outside profit exactly once', () => {
    const s = advanced(),
      m = stats(s)
    const cash = s.cash
    const q = credit(s, m, 50000, 180)
    const a = { kind: 'borrow' as const, amount: 50000, term: 180, apr: q.apr }
    expect(order(s, { ...a, amount: -25000 }, m)).toBeTruthy()
    expect(order(s, { ...a, amount: q.limit + 25000 }, m)).toBeTruthy()
    expect(order(s, { ...a, apr: q.apr - 1 }, m)).toBeTruthy()
    expect(s.cash).toBe(cash)
    expect(order(s, a, m)).toBeUndefined()
    expect(order(s, a, m)).toBeTruthy()
    expect(s.cash + economicAssets(s)).toBe(cash - q.fee)
    expect(economyEffects(s).expenses).toBe(Math.ceil((a.amount * q.apr) / 1200))
    for (let day = 0; day < 180; day++) {
      s.day++
      settle(s)
      expect(validEconomy(s.economy, s)).toBe(true)
      expect(s.cash + economicAssets(s)).toBe(cash - q.fee)
    }
    expect(s.economy!.loan).toBeNull()
    expect(economyEffects(s).expenses).toBe(0)
    expect(s.cash).toBe(cash - q.fee)
  })
  it('prices local distribution and long-distance transit across all markets', () => {
    const s = advanced()
    expect(new Set(regions.map((p) => p.id))).toEqual(new Set(countries.map((c) => c.id)))
    for (const p of regions) expect(regionalQuote(s, p.id).cost).toBeGreaterThan(0)
    const id = 'ng'
    expect(order(s, { kind: 'open', id })).toBeTruthy()
    s.business.offices.push(id)
    expect(order(s, { kind: 'open', id })).toBeUndefined()
    expect(order(s, { kind: 'open', id })).toBeTruthy()
    const q = regionalQuote(s, id)
    expect(economyEffects(s).income).toBe(0)
    s.day += q.delay
    expect(economyEffects(s).income).toBe(q.potential)
    expect(order(s, { kind: 'link', id, hub: 'ca' })).toBeTruthy()
    expect(order(s, { kind: 'link', id, hub: 'us' })).toBeUndefined()
    expect(economyEffects(s).income).toBeGreaterThan(q.potential)
    expect(validEconomy(s.economy, s)).toBe(true)
    s.business.offices = []
    expect(economyEffects(s).income).toBe(0)
    expect(order(s, { kind: 'close', id })).toBeUndefined()
    expect(s.cash).toBeLessThan(1250000)
  })
  it('charges a round trip spread and settles takeovers only once', () => {
    const s = advanced(),
      m = stats(s),
      cash = s.cash,
      l = s.economy!.labs[1]
    const buy = { kind: 'trade' as const, index: 1, units: 1, name: l.name }
    expect(order(s, { ...buy, units: -1 })).toBeTruthy()
    expect(order(s, { ...buy, units: 26 })).toBeTruthy()
    expect(order(s, buy)).toBeUndefined()
    expect(order(s, { ...buy, units: -1 })).toBeUndefined()
    expect(s.cash).toBeLessThan(cash)
    expect(l.basis).toBe(0)
    order(s, buy)
    s.rivals[1].name = 'New entrant'
    expect(order(s, buy)).toBeTruthy()
    const value = s.cash + tradeQuote(l).bid
    s.day++
    dailyEconomy(s, m)
    s.day++
    dailyEconomy(s, m)
    expect(s.economy!.labs[1].units).toBe(0)
    expect(s.cash).toBe(value)
  })
  it('enforces dilution, negotiated partnership expiry and approval limits', () => {
    const s = advanced()
    expect(order(s, { kind: 'issue' })).toBeTruthy()
    s.business.listingDay = 1
    expect(order(s, { kind: 'issue' })).toBeUndefined()
    expect(order(s, { kind: 'issue' })).toBeTruthy()
    expect(s.business.equity).toBe(95)
    const a = { kind: 'partner' as const, index: 1, name: s.rivals[1].name }
    expect(order(s, a)).toBeUndefined()
    expect(order(s, a)).toBeTruthy()
    expect(equipmentPrice(s)).toBeLessThan(1)
    s.day += 90
    settle(s)
    expect(equipmentPrice(s)).toBe(1)
    expect(s.economy!.partner).toBeNull()
  })
  it('assigns exclusive contracts and competes for overpriced renewals', () => {
    const s = advanced()
    const d = { client: customers[0].id, price: 100, stage: 1, service: 1, misses: 0 }
    const expected = rivalBid(s, d.client, d.stage)
    expect(switchCustomer(s, d, false)).toBeUndefined()
    expect(switchCustomer(s, { ...d, price: 125, service: 0 }, false)).toBe(expected!.name)
    expect(switchCustomer(s, d, true)).toBeTruthy()
    expect(s.economy!.labs.filter((l) => l.accounts.includes(d.client))).toHaveLength(1)
    s.economy!.competition = 0
    expect(switchCustomer(s, d, true)).toBeUndefined()
  })

  it('round-trips a takeover between payment and settlement in an actual campaign', () => {
    const s = upgradeSave(createGame())
    s.cash = 1e9
    const name = s.rivals[0].name
    expect(order(s, { kind: 'trade', index: 0, name, units: 5 })).toBeUndefined()
    expect(order(s, { kind: 'partner', index: 0, name })).toBeUndefined()
    expect(order(s, { kind: 'open', id: s.founder.country })).toBeUndefined()
    expect(manage(s, { type: 'acquire', target: name, max: s.cash })).toBeUndefined()
    const save = parseSave(exportSave({ state: s, audio: false, speed: 0 }))
    expect(save).toBeTruthy()
    const after = tick(save!.state, 1)
    expect(after.economy!.labs[0].units).toBe(0)
    expect(after.economy!.partner).toBeNull()
    expect(after.economy!.labs[0].name).toBe(after.rivals[0].name)
    expect(after.economy!.labs[0].name).not.toBe(name)
    expect(parseSave(exportSave({ state: after, audio: false, speed: 0 }))).toBeTruthy()
    const invalid = structuredClone(after)
    invalid.economy!.labs[0].name = 'Unrelated entity'
    expect(parseSave(exportSave({ state: invalid, audio: false, speed: 0 }))).toBeNull()
  })
  it('reloads an active market every year for 30 years through the full simulation', () => {
    let s = upgradeSave(createGame())
    // Deliberately undersized starter infrastructure exercises subscriber churn.
    s.users = { free: 17_000_000, pro: 980000, ultra: 20000 }
    s.cash = 1e9
    s.business.offices = ['ng', 'gb', 'ca', 'au', 'za']
    for (const id of s.business.offices) {
      expect(order(s, { kind: 'open', id })).toBeUndefined()
      expect(order(s, { kind: 'link', id, hub: 'us' })).toBeUndefined()
    }
    for (const [index, rival] of s.rivals.entries()) {
      expect(order(s, { kind: 'trade', index, name: rival.name, units: 25 })).toBeUndefined()
    }
    const q = credit(s, stats(s), 5e6, 360)
    expect(order(s, { kind: 'borrow', amount: 5e6, term: 360, apr: q.apr }, stats(s))).toBeUndefined()
    for (let year = 1; year <= 30; year++) {
      s = tick(s, 360)
      const save = parseSave(exportSave({ state: s, audio: false, speed: 0 }))
      expect(save, 'Annual snapshot ' + year).toBeTruthy()
      s = save!.state
      expect(s.economy!.loan).toBeNull()
      expect(s.economy!.branches).toHaveLength(5)
      expect(s.economy!.labs).toHaveLength(26)
      expect(s.economy!.labs.every((l,i) => l.units === (i<12?25:0))).toBe(true)
      expect(JSON.stringify(s.economy).length).toBeLessThan(30000)
      expect(Number.isFinite(s.cash)).toBe(true)
    }
  }, 30000)

  it('runs 30 years of autonomous decisions with bounded prices, positions and history', () => {
    const s = advanced(),
      e = s.economy!,
      m = stats(s)
    const seen = new Set<number>()
    let min = Infinity,
      max = 0,
      shortages = 0
    for (let j = 0; j < 360 * 30; j++) {
      s.day++
      dailyEconomy(s, m)
      min = Math.min(min, e.index)
      max = Math.max(max, e.index)
      seen.add(e.cycle)
      if (e.shortage) shortages++
      if (j % 90 === 0) {
        expect(validEconomy(e, s)).toBe(true)
        expect(validCareer(s)).toBe(true)
      }
    }
    expect(seen.size).toBe(4)
    expect(shortages).toBeGreaterThan(0)
    expect(e.loan).toBeNull()
    expect(e.tape).toHaveLength(16)
    expect(e.labs.every((l, i) => l.cash > 0 && l.progress <= 1 && l.subscribers <= capacity(l, i))).toBe(
      true,
    )
    expect(
      e.labs.every(
        (l) => l.suppliers > 0 && l.generation >= 3 && l.sites.length > 1 && l.history.length === 30,
      ),
    ).toBe(true)
    expect(max).toBeLessThan(1.55)
    expect(min).toBeGreaterThan(0.8)
    console.info(
      '30-year market sample',
      JSON.stringify({
        min,
        max,
        shortages,
        labs: e.labs.map((l) => [
          l.name,
          l.sites.length,
          l.subscribers,
          l.generation,
          Math.round(l.cash),
          l.price,
          l.profit,
        ]),
      }),
    )
  }, 30000)
})
