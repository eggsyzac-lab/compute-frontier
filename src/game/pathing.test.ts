import { describe, it, expect } from 'vitest'
import { marketingBreaks } from './marketingRoom'
import { WalkGrid } from './pathing'
import { planFor } from './plans'
import type { Point } from './site'

describe('Floor navigation',()=>{
  it.each([2,4,7,11,24,24,24].map((bays,level)=>({level,bays})))(
    'has room for $bays installations and reachable meeting seats at site $level',({level,bays})=>{
      const plan=planFor(level,false)
      expect(plan.slots).toHaveLength(bays)
      for(const occupied of [[],plan.slots.map((_,index)=>index)]) {
        const grid=new WalkGrid(plan,occupied)
        const start=grid.walkable(plan.start)
        for(const point of [...plan.stations,...plan.meeting]){
          const dest=grid.route(start,point).at(-1)??start
          expect(dest).toEqual(grid.walkable(point))
        }
        for(const id of occupied){
          const [x,y]=plan.slots[id]
          const [a,b]=grid.route(start,[x,y]).at(-1)??start
          expect(Math.hypot(a-x,b-y),`bay ${id} should be serviceable`).toBeLessThan(1.1)
        }
      }
    }
  )

  it('keeps the executive floor navigable even when all server bays are occupied',()=>{
    const plan=planFor(6,true)
    const grid=new WalkGrid(plan,Array.from({length:24},(_,i)=>i))
    expect(plan.slots).toHaveLength(0)
    for(const point of [...plan.meeting,...plan.stations]) {
      const seat=grid.route(plan.start,point).at(-1)
      expect(seat).toEqual(grid.walkable(point))
    }
  })

  it('keeps all six marketing stations reachable from the entrance and conference table',()=>{
    const plan=planFor(0,false,true)
    expect(plan.marketing).toBe(true)
    expect(plan.stations).toHaveLength(6)
    expect(plan.slots).toHaveLength(0)
    const grid=new WalkGrid(plan,[0,1])
    for(const [index,point] of plan.stations.entries()) {
      for(const from of [plan.start,...plan.meeting,marketingBreaks[index]]){
        const dest=grid.route(from,point).at(-1)??grid.walkable(from)
        expect(dest).toEqual(grid.walkable(point))
      }
    }
  })

  it('avoids passing through a cabinet when routing around corners',()=>{
    const plan=planFor(0,false)
    const grid=new WalkGrid(plan,[0])
    const [x,y]=plan.slots[0]
    const path:Point[]=[[2.6,4.8],...grid.route([2.6,4.8],[4.6,3])]
    expect(path.length).toBeGreaterThan(2)
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1], [u,v]=path[i]
      for(let n=0;n<=20;n++) {
        expect(Math.max(Math.abs(a+(u-a)*n/20-x),Math.abs(b+(v-b)*n/20-y))).toBeGreaterThan(.5)
      }
    }
  })
})
