export type Cell = {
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
export type CameraMemory = { turn:number; scale:number; dx:number; dy:number; daylight:boolean; time:number }
export type DistrictProps = {
  camera?: { current?: CameraMemory }
  cells: Cell[]
  width: number
  height: number
  selected: number | null
  path?: number[]
  preview: string | null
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
