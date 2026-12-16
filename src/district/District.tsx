import { useLayoutEffect, useRef, useState } from 'react'
import { Focus, Minus, Plus, RotateCcw, RotateCw, Sun, SunMoon } from 'lucide-react'
import { Stage } from './stage'
import type { DistrictProps } from './types'
import './district.css'
export type { Cell, DistrictProps } from './types'

export default function District(props: DistrictProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const [turn, setTurn] = useState(0)
  const [daylight, setDaylight] = useState(false)
  useLayoutEffect(() => {
    if (!canvas.current) return
    const instance = new Stage(canvas.current, props)
    stage.current = instance
    return () => {
      stage.current = null
      instance.destroy()
    }
  }, [])
  useLayoutEffect(() => {
    stage.current?.refresh(props)
  })
  const rotate = (delta: number) => {
    stage.current?.rotate(delta)
    setTurn((t) => (t + delta) & 3)
  }
  const title = daylight ? 'Resume day and night cycle' : 'Keep daylight on'
  return (
    <div className="dt-stage">
      <canvas
        ref={canvas}
        aria-label={props.campus ? 'Campus construction map' : 'Equipment placement map'}
      />
      <div className="dt-rotate">
        <button
          type="button"
          aria-label="Rotate view left"
          title="Rotate view left"
          onClick={() => rotate(-1)}
        >
          <RotateCcw />
        </button>
        <span aria-label={'View ' + (turn + 1) + ' of 4'}>{['N', 'W', 'S', 'E'][turn]}</span>
        <button
          type="button"
          aria-label="Rotate view right"
          title="Rotate view right"
          onClick={() => rotate(1)}
        >
          <RotateCw />
        </button>
      </div>
      <div className="dt-camera">
        <button
          type="button"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => stage.current?.zoom(1 / 1.35)}
        >
          <Minus />
        </button>
        <button type="button" aria-label="Fit site" title="Fit site" onClick={() => stage.current?.fit()}>
          <Focus />
        </button>
        <button type="button" aria-label="Zoom in" title="Zoom in" onClick={() => stage.current?.zoom(1.35)}>
          <Plus />
        </button>
        <button
          type="button"
          aria-label={title}
          aria-pressed={daylight}
          title={title}
          onClick={() => {
            if (stage.current) stage.current.daylight = !daylight
            setDaylight(!daylight)
          }}
        >
          {daylight ? <Sun /> : <SunMoon />}
        </button>
      </div>
    </div>
  )
}
