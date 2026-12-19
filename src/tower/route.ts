// Integer room coordinates, including furniture footprints. Visitors can only
// walk on floor tiles. A tap on a desk brings the CEO to the nearest aisle.
export const size=9
export function path(from:number,to:number,blocked:Set<number>){
  const queue=[from],parent=new Map([[from,-1]])
  let best=from
  const distance=(i:number)=>Math.abs(i%size-to%size)+Math.abs(Math.floor(i/size)-Math.floor(to/size))
  for(let p=0;p<queue.length;p++){
    const i=queue[p]
    if(distance(i)<distance(best))best=i
    if(i===to)break
    for(const n of [i-1,i+1,i-size,i+size]){
      if(n<0||n>=size*size||blocked.has(n)||parent.has(n))continue
      if(Math.abs(i%size-n%size)>1)continue
      queue.push(n);parent.set(n,i)
    }
  }
  const steps:number[]=[]
  for(let i=best;i!==from;i=parent.get(i)!)steps.push(i)
  return steps.reverse()
}

export type Prop='plant'|'desk'|'lamp'|'sofa'|'server'|'bench'|'pod'|'shelf'|'table'|'camera'|'guard'
export type Fixture={kind:Prop;x:number;y:number;width:number;depth:number}
export function furnish(floor:number,layout:number){
  const list:Fixture[]=[],blocked=new Set<number>()
  function add(kind:Prop,x:number,y:number,width=1,depth=1){
    list.push({kind,x,y,width,depth})
    for(let i=x;i<x+width;i++)for(let j=y;j<y+depth;j++)blocked.add(i+size*j)
  }
  add('plant',0,0)
  add('plant',8,0)
  add('plant',0,8)
  const lab=[4,5,6].includes(floor)
  add(floor===2?'camera':lab?'server':floor===0?'guard':'shelf',0,5)
  add(floor===2?'lamp':lab?'server':'shelf',0,6)
  add(floor===0?'guard':floor===5?'pod':floor===6?'bench':'lamp',7,7)
  if(!floor){
    add('table',3,2,3)
    add('sofa',6,4,2)
    add('plant',6,2)
    add('lamp',2,4)
    if(layout===1)add('sofa',2,6,2)
    if(layout===2)add('shelf',0,7)
  }else if(layout===1||floor===9&&layout===0){
    add('table',2,3,5,2)
    add('desk',2,1,2)
    add('sofa',1,6,2)
    add('plant',8,3)
  }else {
    for(const x of [2,5])for(const y of [2,5]){
      add(floor===6&&x===5?'bench':floor===5&&x===5?'pod':floor===2&&y===2?'camera':floor===8&&x===5?'sofa':'desk',x,y,2)
    }
    if(layout===2)for(const y of [1,4])add('shelf',4,y)
    else add('lamp',8,4)
  }
  return {list:list.sort((a,b)=>a.x+a.y-b.x-b.y),blocked}
}
