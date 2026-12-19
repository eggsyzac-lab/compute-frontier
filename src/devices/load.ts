import type { Parts } from './parts'
import { ventureLedger } from '../venture/platform'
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
  tablet: {
    label: 'Tablet',
    match: ['Image', 'Multimodal'],
    description: 'Sketch, annotate and take smart notes.',
    cost: 260,
    price: 479,
    setup: 980000,
    load: 0.06,
    throughput: 19000,
    reach: 0.72,
    days: 8,
  },
  desktop: {
    label: 'Desktop',
    match: ['Coding', 'Video', 'Science'],
    description: 'Render films and run simulations.',
    cost: 980,
    price: 1699,
    setup: 1800000,
    load: 0.15,
    throughput: 9000,
    reach: 0.32,
    days: 10,
  },
  watch: {
    label: 'Smartwatch',
    match: ['Audio', 'Language'],
    description: 'Coach workouts and schedule reminders.',
    cost: 132,
    price: 239,
    setup: 430000,
    load: 0.018,
    throughput: 35000,
    reach: 0.94,
    days: 5,
  },
  earbuds: {
    label: 'Earbuds',
    match: ['Audio', 'Multimodal'],
    description: 'Translate conversations on the move.',
    cost: 45,
    price: 89,
    setup: 230000,
    load: 0.014,
    throughput: 46000,
    reach: 1.45,
    days: 4,
  },
  tv: {
    label: 'Television',
    match: ['Video', 'Audio'],
    description: 'Caption shows and suggest films.',
    cost: 450,
    price: 749,
    setup: 1600000,
    load: 0.066,
    throughput: 13000,
    reach: 0.42,
    days: 9,
  },
  robot: {
    label: 'Home robot',
    match: ['Robotics', 'Agents'],
    description: 'Navigate rooms and sort laundry.',
    cost: 1450,
    price: 2499,
    setup: 4000000,
    load: 0.18,
    throughput: 8500,
    reach: 0.16,
    days: 12,
  },
  car: {
    label: 'Electric car',
    match: ['Robotics', 'Multimodal'],
    description: 'Plan charging stops and guide parking.',
    cost: 21300,
    price: 34999,
    setup: 180000000,
    load: 0.087,
    throughput: 7000,
    reach: 0.035,
    days: 12,
  },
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
export const kinds = [
  'phone',
  'laptop',
  'speaker',
  'glasses',
  'tablet',
  'desktop',
  'watch',
  'earbuds',
  'tv',
  'robot',
  'car',
] as const
export type Kind = (typeof kinds)[number]
export type Draft = { kind: Kind; name: string; model: number; local: boolean; price: number; parts?: Parts }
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
  return ventureLedger(s).load + (s.devices?.lines.reduce((sum, l) => sum + cloudLoad(s, l, l.active), 0) ?? 0)
}
