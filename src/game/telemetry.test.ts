import { describe, expect, it } from 'vitest'
import { planFor } from './plans'
import { instrument, utilization } from './telemetry'

describe('Projected office instruments', () => {
  it('maps the three rows to power draw, heat and training, including empty and overloaded facilities', () => {
    expect(utilization({ power: 0, powerCap: 0, temp: 0 }, 0)).toEqual([0, 0, 0])
    expect(utilization({ power: 2, powerCap: 4, temp: 20 }, 75)).toEqual([0.5, 0.25, 0.75])
    expect(utilization({ power: 8, powerCap: 4, temp: 91 }, 101)).toEqual([1, 1, 1])
  })

  it('keeps the projector and dashboard on their dedicated headquarters furniture', () => {
    const panels = (level: number, hq: boolean) => {
      const plan = planFor(level, hq)
      return plan.props.map((prop) => instrument(prop, plan.hq)).filter(Boolean)
    }
    expect(panels(4, true)).toEqual(['globe', 'monitor', 'load'])
    expect(panels(5, false)).toEqual(['monitor', 'monitor'])
    expect(panels(0, false)).toEqual(['monitor'])
  })
})
