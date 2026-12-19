import type { Point, View } from './plan'

// Optional player layer. The renderer owns time and projection, while the
// walking scene owns pathfinding and the founder sprite.
export type Walker = {
  frame: (view: View, time: number) => Point
  floor: (ctx: CanvasRenderingContext2D, view: View, time: number) => void
  draw: (ctx: CanvasRenderingContext2D, view: View, time: number) => void
  marker: (ctx: CanvasRenderingContext2D, view: View, time: number) => void
  follow: boolean
}
export type Cell = {
  rack?: import('./identity').Rack
  owner?: import('./identity').Owner
  supplyMW?: number
  demandMW?: number
  bandwidth?: number
  kind: string
  grade?: number
  quantity?: number
  hallNumber?: number
  reserved?: boolean
  orientation?: number
  disabled?: boolean
  health?: number
  temperature?: number
  power?: number
  network?: number
  usage?: number
  cooling?: number
  airflow?: number
  cable?: boolean
  pipe?: boolean
  fiber?: boolean
}
export type CameraMemory = {
  turn: number
  scale: number
  dx: number
  dy: number
  daylight: boolean
  time: number
}
export type DistrictProps = {
  walker?: Walker
  camera?: { current?: CameraMemory }
  cells: Cell[]
  width: number
  height: number
  selected: number | null
  path?: number[]
  preview: string | null
  previewRack?: Cell['rack']
  owner?: Cell['owner']
  orientation: number
  overlay: string
  onPick: (index: number) => void
  onPath?: (indices: number[]) => void
  onSelect?: (index: number) => void
  day: number
  campus: boolean
  overview?: boolean
  clients?: number
  suspended?: boolean
  city?: string
  country?: string
  level?: number
  style?: string
  active?: boolean
  weather?: string
  blocked?: boolean
}
