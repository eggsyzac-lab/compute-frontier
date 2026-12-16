import type { Plan, Barrier } from './plans'
import type { Point } from './site'

// Five walk cells to a tile leaves room for two people in a service aisle.
// Cache the collision mask per installation. At most 2,700 nodes on a full site.
const scale = 5
export class WalkGrid {
  private blocked: Uint8Array
  private visit: Int16Array
  private queue: Int16Array
  private steps: number[]
  private width: number
  private height: number
  constructor(plan:Plan, occupied:number[]) {
    this.width=Math.ceil(plan.w*scale)
    this.height=Math.ceil(plan.h*scale)
    this.blocked=new Uint8Array(this.width*this.height)
    // Staff request routes repeatedly. Reuse the search space for the life of this room.
    this.visit=new Int16Array(this.blocked.length)
    this.queue=new Int16Array(this.blocked.length)
    const w=this.width
    this.steps=[-1,1,-w,w,-w-1,w+1,-w+1,w-1]
    const obstacles=plan.barriers.slice()
    if(!plan.hq)for(const bay of occupied){
      const [x,y]=plan.slots[bay]
      obstacles.push([x-.49,y-.5,x+.49,y+.5])
    }
    const hit = (x:number,y:number,[a,b,u,v]:Barrier) => x>=a-.12&&x<=u+.12&&y>=b-.12&&y<=v+.12
    for(let i=0;i<this.blocked.length;i++) {
      const [x,y]=this.point(i)
      if(x<.28||y<.28||x>plan.w-.28||y>plan.h-.28||obstacles.some(box=>hit(x,y,box)))this.blocked[i]=1
    }
  }
  private point(index:number):Point { return [(index%this.width)/scale,Math.floor(index/this.width)/scale] }
  private nearest([x,y]:Point, others:Point[]=[]):number {
    if(!others.length){
      const col=Math.round(x*scale),row=Math.round(y*scale)
      const index=row*this.width+col
      if(col>=0&&col<this.width&&this.blocked[index]===0)return index
    }
    let best=-1,d=Infinity
    for(let i=0;i<this.blocked.length;i++) {
      if(this.blocked[i])continue
      const dist=(i%this.width-x*scale)**2+(Math.floor(i/this.width)-y*scale)**2
      if(dist>=d)continue
      if(others.length&&others.some(([a,b])=>(i%this.width-a*scale)**2+(Math.floor(i/this.width)-b*scale)**2<.7*scale**2))continue
      best=i;d=dist
    }
    return best===-1&&others.length?this.nearest([x,y]):best
  }
  walkable(p:Point,others:Point[]=[]):Point { return this.point(this.nearest(p,others)) }
  route(from:Point,to:Point):Point[]{
    const start=this.nearest(from)
    if(start<0)return []
    const goal=this.nearest(to)
    const {width:w,visit,queue,steps}=this
    const limit=this.blocked.length
    visit.fill(-1)
    let head=0,tail=1,best=start,d=Infinity
    queue[head]=start
    visit[start]=start
    while(head<tail){
      const i=queue[head++]
      const dist=(i%w-to[0]*scale)**2+(Math.floor(i/w)-to[1]*scale)**2
      if(dist<d){best=i;d=dist}
      if(i===goal){best=i;break}
      for(const dir of steps){
        const j=i+dir
        if(j<0||j>=limit||this.blocked[j]||visit[j]>=0)continue
        // A diagonal cannot squeeze through the corner of a cabinet.
        if(Math.abs(dir)>1&&Math.abs(dir)!==w){
          const across=dir>0?i+w:i-w
          if(this.blocked[across]||this.blocked[i+j-across])continue
        }
        visit[j]=i;queue[tail++]=j
      }
    }
    const path:Point[]=[]
    let previous=0
    while(best!==start) {
      const step=best-visit[best]
      if(previous!==step)path.unshift(this.point(best))
      previous=step; best=visit[best]
    }
    return path
  }
}
