import type { GameState } from '../sim/types'
import { countryById } from '../business'
import { productById } from '../infra/catalog'

import { W, H, CW } from './geometry'
export * from './geometry'
export type Link = 'cable' | 'fiber' | 'pipe'
export const bits = { cable: 1, fiber: 2, pipe: 4 }
export const lines = Object.keys(bits) as Link[]
export const names = {
  rack: 'Server rack',
  air: 'Air handler',
  liquid: 'Liquid chiller',
  immersion: 'Immersion bath',
  power: 'Power panel',
  switch: 'Network switch',
  battery: 'UPS',
  lab: 'Science bench',
  corridor: 'Service aisle',
  gate: 'Access door',
  cable: 'Power cable',
  fiber: 'Fiber trunk',
  pipe: 'Coolant pipe',
  wire: 'All services',
  strip: 'Strip services',
  grass: 'Open land',
  locked: 'Land parcel',
  floor: 'Empty bay',
  hall: 'Compute hall',
  office: 'Operations HQ',
  road: 'Service road',
  substation: 'Substation',
  tower: 'Cooling tower',
  generator: 'Generator',
  solar: 'Solar array',
  turbine: 'Wind turbine',
  research: 'Research center',
  checkpoint: 'Security post',
  warehouse: 'Parts depot',
  inspect: 'Inspect',
  move: 'Relocate',
  erase: 'Dismantle',
  repair: 'Repair',
  upgrade: 'Retrofit',
  land: 'Purchase land',
}
export type Kind = keyof typeof names
export const outdoor = [
  'hall',
  'road',
  'tower',
  'substation',
  'solar',
  'turbine',
  'research',
  'generator',
  'warehouse',
  'checkpoint',
] as const
export const indoor = [
  'rack',
  'air',
  'liquid',
  'immersion',
  'lab',
  'power',
  'switch',
  'battery',
  'corridor',
] as const
export const price: Partial<Record<Kind, number>> = {
  hall: 70000,
  road: 1200,
  substation: 290000,
  tower: 220000,
  generator: 112000,
  solar: 170000,
  turbine: 850000,
  research: 310000,
  warehouse: 42000,
  checkpoint: 8100,
  air: 4800,
  liquid: 72000,
  immersion: 120000,
  power: 21800,
  switch: 15300,
  battery: 32000,
  lab: 32000,
  corridor: 80,
  cable: 29,
  fiber: 19,
  pipe: 58,
}
export const brief: Partial<Record<Kind, string>> = {
  gate: 'Technicians enter here. Maintain a clear path to every rack.',
  air: 'Direct the cold aisle with the rotate button. Cooling fades over five bays.',
  liquid: 'Delivers cooling up to 1.8 MW through connected coolant pipes.',
  immersion: 'Cools adjacent equipment. Required for experimental quantum racks.',
  power: 'Supplies up to 1.8 MW through connected power cables.',
  switch: 'Routes up to 4,800 Gbps over connected fiber trunks.',
  battery: 'Adds 0.8 MW of backup on its cable circuit during a grid failure.',
  lab: 'Adds one research station with power, fiber and staff access.',
  corridor: 'Reserves a clear service lane. Speeds repairs to adjacent racks.',
  cable: 'Drag a path between the panel and the equipment. Routes can cross underneath racks.',
  fiber: 'Drag from a switch to your equipment to carry network traffic.',
  pipe: 'Drag from a chiller to supply liquid cooling, even under racks.',
  wire: 'Drag a shared trench with power, fiber and coolant. Only missing lines are billed.',
  strip: 'Remove every line under the selected bays. Equipment stays in place.',
  hall: 'Includes a door, switch, power, liquid cooling and three prewired rows.',
  office: 'The dispatch hub. Connect buildings with service roads to improve delivery times.',
  road: 'Drag a road from HQ or an existing road to buildings. Connected halls run at full efficiency.',
  substation: 'Adds 6 MW to the campus supply. Grid outages affect this supply.',
  tower: 'Lowers hall inlet temperatures by up to 4°C. Consumes water and power.',
  generator: 'Provides 2 MW of fuel backup during outages.',
  solar: 'Offsets up to 0.23 MW of grid power in clear weather.',
  turbine: 'Local renewable power. Output rises with wind and stops in storms.',
  research: 'Adds two laboratory stations on a road, one if isolated.',
  checkpoint: 'Security staff reduce wear across all connected halls.',
  warehouse: 'Stocked parts reduce repair bills and provide preventive servicing.',
  move: 'Choose an installed unit, then select a free bay. Underfloor routes stay in place.',
  erase: 'Remove a unit for partial salvage. Dismantle equipment before removing a hall.',
  land: 'Select an unowned parcel next to your campus. Land always requires your approval.',
  upgrade: 'Upgrade an installed unit to increase output, up to tier III.',
  repair: 'Restore damaged equipment. Repair crews need an open path.',
}
export type Tile = {
  i: number
  kind: Kind
  dir: number
  grade: number
  paid: number
  health: number
  sku?: string
  base?: boolean
}
export type Room = { at: number; cells: Tile[]; lines: number[] }
export type Estate = { id: number; edits: number; built: number; land: number[]; map: Tile[]; rooms: Room[] }
export type Pattern = { name: string; cells: Tile[]; lines: number[] }
export type Order = {
  site: number
  room: number | null
  kind: Kind
  indices: number[]
  dir: number
  sku?: string
  from?: number
  pattern?: number
}
export type Proposal = { order: Order; amount: number; why: string }
export type WorksState = {
  sites: Estate[]
  manager: {
    mode: 'auto' | 'manual' | 'review'
    budget: number
    reserve: number
    period: number
    spent: number
    snooze: number
    enabled: boolean
    lastRun: number
  }
  proposal: Proposal | null
  crisis: string | null
  lastCrisis: number
  history: { day: number; text: string }[]
  patterns: Pattern[]
}
export function newWorks(s: GameState): WorksState {
  const cap = s.fleet?.capex ?? 0
  const cash = Math.max(0, Math.min(1e13, s.cash))
  return {
    sites: [],
    manager: {
      mode: 'auto',
      budget: cap || Math.floor(cash * 0.08),
      reserve: Math.max(s.fleet?.reserve ?? 0, Math.floor(cash * 0.4)),
      period: Math.floor((s.day - 1) / 30),
      spent: s.fleet?.spent ?? 0,
      snooze: 0,
      enabled: !cap,
      lastRun: -1,
    },
    proposal: null,
    crisis: null,
    lastCrisis: -30,
    history: [],
    patterns: [],
  }
}
export const getWorks = (s: GameState) => s.works ?? newWorks(s)
export function siteExists(s: GameState, id: number) {
  return id === 0 || !!s.fleet?.sites.some((site) => site.id === id)
}
export const locationOf = (s: GameState, id: number) =>
  countryById(s.fleet?.sites.find((site) => site.id === id)?.country ?? s.founder.country)
export const siteName = (s: GameState, id: number) =>
  s.fleet?.sites.find((x) => x.id === id)?.name ?? s.founder.name + ' HQ'
export function weather(s: GameState, country: string): 'rain' | 'storm' | 'clear' | 'fog' {
  const roll = (s.day * 7 + country.charCodeAt(0) * 3 + country.charCodeAt(1)) % 37
  return s.effects.heatwave
    ? 'clear'
    : s.effects.outage || roll === 0
      ? 'storm'
      : roll < 6
        ? 'rain'
        : roll < 9
          ? 'fog'
          : 'clear'
}
export function tile(i: number, kind: Kind, base = false): Tile {
  return { i, kind, base, grade: 1, health: 100, paid: 0, dir: 0 }
}
export const starterAt = CW * 2 + 3
export function makeRoom(at: number): Room {
  const lines = Array(W * H).fill(0)
  for (const y of [1, 4, 7]) for (let x = 0; x < W; x++) lines[y * W + x] = 7
  for (let y = 1; y <= 7; y++) lines[y * W] = 7
  return {
    at,
    cells: [
      tile(9 * W + 5, 'gate', true),
      tile(W, 'power', true),
      tile(W * 4, 'switch', true),
      tile(W * 7, 'liquid', true),
    ],
    lines,
  }
}
// The built-in suite is free. Imported facilities are reconstructed on demand
// from their live rack inventory, preserving a compact save at hyperscale.
export function campus(id: number): Estate {
  const land = Array.from({ length: 30 }, (_, i) => 1 + (i % 6) + CW * (1 + Math.floor(i / 6)))
  const map = [
    tile(starterAt, 'hall', true),
    tile(2 * CW + 1, 'office', true),
    ...Array.from({ length: 6 }, (_, i) => tile(3 * CW + i + 1, 'road', true)),
  ]
  return { id, edits: 0, built: 0, land, map, rooms: [makeRoom(starterAt)] }
}
export const estateOf = (s: GameState, id: number) => s.works?.sites.find((x) => x.id === id) ?? campus(id)
export const sockets = [W + 1, 4 * W + 1, 7 * W + 1, W + 2, 4 * W + 2, 7 * W + 2, W + 3, 4 * W + 3, 7 * W + 3]
export function attached(s: GameState, id: number) {
  return id === 0
    ? s.hardware.filter((h) => ['rig', 'h100', 'b200'].includes(h.kind)).length
    : (s.fleet?.sites.find((t) => t.id === id)?.lots.reduce((sum, l) => sum + l.count, 0) ?? 0)
}
export function linkedCount(s: GameState, id: number, at: number, i: number) {
  if (at !== starterAt) return 0
  const bank = sockets.indexOf(i)
  if (bank < 0) return 0
  const n = attached(s, id)
  return Math.max(0, Math.ceil((n - bank) / sockets.length))
}
export function linkedTiles(s: GameState, id: number, room: Room) {
  if (room.at !== starterAt) return []
  const n = attached(s, id)
  return sockets.slice(0, Math.min(n, sockets.length)).map((i) => tile(i, 'rack', true))
}
export const title = (x: Tile) =>
  x.sku ? (productById.get(x.sku)?.name ?? 'Unknown hardware') : names[x.kind]
export const impact = (x: Tile) => 1 + (x.grade - 1) * 0.4
export const pct = (v: number) => Math.max(0, Math.min(100, Math.round(v * 100)))
