import type { GameState } from '../sim/types'
import type { Product } from '../infra/catalog'
import { catalog } from '../sim/data'
import { racks } from '../fleet'
import { rating } from '../silicon'

export type Owner = { symbol: string; primary: string; accent: string; secondary: string; logo: string }
export function ownerOf(s: GameState): Owner {
  return (
    s.brand ?? {
      symbol:
        s.founder.name
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 4) || 'LAB',
      primary: s.founder.color,
      accent: '#ffb970',
      secondary: '#152d37',
      logo: '',
    }
  )
}

// List value, independent of daily shortages, discounts and previously paid prices.
export const classes = [
  'Open frame',
  'Air tower',
  'Blade stack',
  'Liquid loop',
  'Twin pod',
  'Cryostat',
] as const
export function priceClass(cost: number) {
  return cost < 1e4 ? 0 : cost < 6e4 ? 1 : cost < 5e5 ? 2 : cost < 5e6 ? 3 : 4
}
export const makers: Record<string, [string, string, string]> = {
  Cairn: ['CAIRN', '#60d9ed', 'CN'],
  'Nord Circuit': ['NORD', '#fab348', 'NC'],
  Kite: ['KITE', '#ff785d', 'KT'],
  'Mero Labs': ['MERO', '#47e8a5', 'ML'],
  Arcadia: ['ARCADIA', '#f2d863', 'AR'],
  Umbra: ['UMBRA', '#bc9aff', 'UM'],
  Nimble: ['NIMBLE', '#77acff', 'NB'],
  Qyre: ['QYRE', '#ffd077', 'QY'],
  NVIDIA: ['NVIDIA', '#b4e653', 'NV'],
  Independent: ['RIG', '#ebbd7f', 'PC'],
}
export type Rack = {
  maker: string
  model: string
  price: number
  tier: number
  face: string
  paint: string
  code: string
  mixed?: number
  count?: number
  custom?: boolean
}
function factory(maker: string, model: string, price: number, tier = priceClass(price)): Rack {
  const [face, paint, code] = makers[maker] ?? makers.Independent
  return { maker, model, price, tier, face, paint, code }
}
export function rackOf(p: Product): Rack {
  return factory(
    p.brand,
    p.name.slice(p.brand.length + 1),
    p.cost,
    p.kind === 'quantum' ? 5 : priceClass(p.cost),
  )
}

// Match the hall's round-robin socket allocation without expanding a 20,000-rack site.
// Show the most numerous model in each bank and flag the remaining models on inspection.
export function linkedBanks(s: GameState, id: number, width: number) {
  const banks: Rack[] = []
  const lots =
    id === 0
      ? s.hardware
          .filter((h) => ['rig', 'h100', 'b200'].includes(h.kind))
          .map((h) => ({ id: h.kind, count: 1 }))
      : (s.fleet?.sites.find((site) => site.id === id)?.lots ?? [])
  let offset = 0
  const tally = new Map<string, number[]>()
  for (const lot of lots) {
    let amounts = tally.get(lot.id)
    if (!amounts) {
      amounts = Array(width).fill(0) as number[]
      tally.set(lot.id, amounts)
    }
    for (let n = 0; n < width; n++) amounts[(offset + n) % width] += Math.ceil((lot.count - n) / width)
    offset += lot.count
  }
  for (const [sku, counts] of tally) {
    const chip = sku.startsWith('silicon-') ? s.silicon?.designs[Number(sku.slice(8)) - 1] : undefined
    let rack: Rack
    if (chip) {
      const owner = ownerOf(s)
      rack = {
        ...factory(owner.symbol, chip.name, rating(chip).base),
        custom: true,
        face: owner.symbol,
        code: owner.symbol.slice(0, 2),
        paint: chip.color ?? owner.primary,
      }
    } else {
      const unit = sku === 'rig' || sku === 'h100' ? catalog[sku] : racks.find((x) => x.id === sku)
      if (!unit) continue
      rack = factory(sku === 'rig' ? 'Independent' : 'NVIDIA', unit.name, unit.cost)
    }
    counts.forEach((count, i) => {
      if (!count) return
      const prev = banks[i]
      if (!prev || (prev.count ?? 0) < count)
        banks[i] = { ...rack, count, mixed: prev ? (prev.mixed ?? 0) + 1 : 0 }
      else prev.mixed = (prev.mixed ?? 0) + 1
    })
  }
  return banks
}
