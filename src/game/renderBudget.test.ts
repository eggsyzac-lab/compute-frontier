import { describe,it,expect } from 'vitest'
import { renderBudget, pixelRatio } from './renderBudget'

describe('Android renderer budget',()=>{
  it('enforces the selected image quality and FPS separately',()=>{
    const low=renderBudget({quality:'low',fps:60})
    const high=renderBudget({quality:'high',fps:30})
    expect(low.fps).toBe(60)
    expect(high.fps).toBe(30)
    expect(low.art).toBeLessThan(high.art)
    expect(low.particles).toBe(0)
    expect(pixelRatio(high,800,390,1)).toBe(1)
    expect(pixelRatio(high,800,390,3)).toBeGreaterThan(1)
  })
  it('keeps the pixel count bounded even on dense tablets',()=>{
    for(const quality of ['low','medium','high','ultra'] as const) {
      const budget=renderBudget({quality})
      const ratio=pixelRatio(budget,2520,1580,4)
      expect(Math.floor(2520*ratio)*Math.floor(1580*ratio)).toBeLessThanOrEqual(budget.pixels)
    }
  })
  it('caps graphics and frame rate during battery saving and crash recovery',()=>{
    for(const mode of [{battery:true},{forceCanvas:true}]){
      const budget=renderBudget({quality:'ultra',fps:60,...mode})
      expect(budget.fps).toBe(30)
      expect(budget.quality).toBe('low')
      expect(pixelRatio(budget,844,390,3)).toBe(1)
    }
  })
})
