import type { GameState, Model, Specialization } from '../sim/types'
import { parameters, workloads } from '../sim/data'

type Spec = {
  label: string
  match: Specialization[]
  description: string
  cost: number
  price: number
  setup: number
  load: number
  throughput: number
  reach: number
  days: number
}
export const specs: Record<Kind, Spec> = {
  phone: {
    label: 'Smartphone',
    match: ['Language', 'Image', 'Multimodal'],
    description: 'Translate calls and caption photos.',
    cost: 315,
    price: 549,
    setup: 1200000,
    load: 0.048,
    throughput: 20000,
    reach: 1,
    days: 8,
  },
  laptop: {
    label: 'Laptop',
    match: ['Coding', 'Reasoning', 'Agents'],
    description: 'Review code and manage projects.',
    cost: 725,
    price: 1199,
    setup: 2100000,
    load: 0.12,
    throughput: 8500,
    reach: 0.47,
    days: 12,
  },
  speaker: {
    label: 'Smart speaker',
    match: ['Audio', 'Language'],
    description: 'Voice commands and household routines.',
    cost: 48,
    price: 99,
    setup: 165000,
    load: 0.019,
    throughput: 40000,
    reach: 1.36,
    days: 4,
  },
  glasses: {
    label: 'AI glasses',
    match: ['Image', 'Video', 'Multimodal'],
    description: 'Read signs and describe street scenes.',
    cost: 196,
    price: 389,
    setup: 760000,
    load: 0.087,
    throughput: 11000,
    reach: 0.64,
    days: 10,
  },
}
export const kinds = ['phone', 'laptop', 'speaker', 'glasses'] as const
export type Kind = (typeof kinds)[number]
export type Draft = { kind: Kind; name: string; model: number; local: boolean; price: number }
export type Line = Draft & {
  firstDay: number
  stock: number
  sold: number
  today: number
  paused: boolean
  cost: number
  receipts: number
  order: null | { units: number; due: number }
  // Daily activations in a fixed 360-day window. Repricing or suspending sales
  // cannot erase the compute owed to existing buyers.
  active: number
  activations: number[]
}
export type DevicesState = { lines: Line[] }
export function lineFor(s: GameState, k: Kind) {
  return s.devices?.lines.find((x) => x.kind === k)
}
export function weight(model: Model) {
  return (
    Math.pow(parameters[model.size] / 7, 0.48) *
    (model.architecture === 'MoE' ? 0.64 : 1) *
    workloads[model.specialty ?? 'Language'].demand
  )
}
// Express cloud requests in tokens of the live model. Changing the subscription
// model shouldn't also change how expensive a given device is to serve.
export function cloudLoad(s: GameState, d: Draft, units: number) {
  if (!units || d.local) return 0
  const live = s.models.find((x) => x.id === s.liveId)
  const m = s.models.find((x) => x.id === d.model)
  return live && m ? Math.ceil((units * specs[d.kind].load * weight(m)) / weight(live)) : 0
}
export function deviceDemand(s: GameState) {
  return s.devices?.lines.reduce((sum, l) => sum + cloudLoad(s, l, l.active), 0) ?? 0
}
