import { marketingPlan } from './marketingRoom'
import { slots, type Point, W, H } from './site'

type PropName = 'desk' | 'executive' | 'plant' | 'palm' | 'bed' | 'lounge' | 'table' | 'coffee'
  | 'broadcast' | 'editor' | 'camera' | 'ring' | 'stats'
  | 'bench' | 'books' | 'locker' | 'boxes' | 'tools' | 'fan' | 'security' | 'lamp' | 'seat' | 'board' | 'server'
export type Prop = {
  kind: PropName; x: number; y: number; w: number; h: number; flip: boolean; raised: number
}
export type Barrier = [number,number,number,number]
export type Plan = {
  level: number; hq: boolean; industrial: boolean; marketing?:boolean
  w: number; h: number; slots: Point[]; props: Prop[]; barriers: Barrier[]
  start: Point; meeting: [Point,Point]; stations: Point[]
}

function row(x:number, y:number, count:number):Point[] {
  return Array.from({length:count}, (_,i)=> [x + i*1.02,y])
}

export function planFor(level: number, hq: boolean, marketing=false):Plan {
  if(marketing)return marketingPlan(level)
  const props:Prop[] = [], barriers:Barrier[] = [], stations:Point[] = []
  function place(kind:PropName,x:number,y:number,w:number,h:number,flip=false,raised=0) {
    props.push({kind,x,y,w,h,flip,raised})
    barriers.push([x-w/2,y-h/2,x+w/2,y+h/2])
  }
  function fern(x:number,y:number,large=false,raised=0){
    place(large?'palm':'plant',x,y,.4,.4,false,raised)
  }
  function desk(x:number,y:number,ceo=false,raised=0) {
    place(ceo?'executive':'desk',x,y,1.74,.88,false,raised)
    place('seat',x,y+.87,.48,.48,false,raised)
    stations.push([x+.46,y+.8])
  }
  function boardroom(x:number,y:number,small=false) {
    place('table',x,y,small?1.6:2.45,1.02)
    for(const delta of [-.92,.92]) {
      for(const i of small?[0]:[-.7,0,.7])place('seat',x+i,y+delta,.48,.48,delta>0)
    }
  }
  const common={level,props,barriers,stations}
  if(hq&&level>=4) {
    boardroom(2.75,2.28)
    fern(.51,.54,true)
    fern(4.95,.53,true)
    place('books',5.92,.41,1.24,.56)
    place('books',7.21,.41,1.24,.56)
    desk(9.62,1.29,true)
    fern(11.03,.52,true)
    place('coffee',.52,5.37,.84,1.75,true)
    place('security',1.7,7.77,1.84,.72)
    fern(.45,8.46)
    place('board',4.62,5.66,1.84,.5)
    place('lounge',8.54,5.04,2.35,.87)
    place('lounge',7.12,6.5,.87,2.35,true)
    place('table',8.82,6.68,1.6,1)
    fern(10.78,5,true)
    place('lamp',7,4.92,.3,.3)
    fern(10.77,8.31)
    if(level>=6) place('server',10.95,2.56,.8,1.2)
    return {...common,w:W,h:H,hq:true,industrial:false,slots:[],start:[5.38,4.24],meeting:[[1.03,2.25],[4.49,2.25]]}
  }
  if(level>=4) {
    desk(8.47,1.13,false,4)
    desk(10.35,1.13,false,4)
    fern(10.99,3.54,true,4)
    if(level>=5) {
      place('board',6.84,1.28,.34,1.51,true)
      place('security',6.4,8.53,.9,.35)
    }
    if(level>=6) fern(7.93,3.67,false,4)
    // Entrance from the central aisle into the glass R&D suite.
    barriers.push([7.35,0,7.47,4.25],[7.35,4.15,8.43,4.26],[9.44,4.15,W,4.26],[0,0,.36,7.01],[0,7.1,1.3,8.2])
    return {...common,w:W,h:H,hq:false,industrial:true,slots,start:[7.1,6.13],meeting:[[8.52,3.35],[9.61,3.36]]}
  }
  if(level===0){
    place('bed',1.05,1.37,1.5,2.25)
    place('lamp',2.22,.47,.4,.4)
    desk(3.51,.78,true)
    fern(4.96,.52,true)
    place('books',.4,3.56,.56,1.27,true)
    place('boxes',.56,4.55,.62,.57)
    return {...common,w:5.5,h:5.22,hq:false,industrial:false,slots:row(3.61,3.99,2),start:[2.46,3.1],meeting:[[2.35,2.98],[3.4,2.6]]}
  }
  if(level===1){
    place('locker',.6,.61,.9,.91)
    place('tools',2.29,.58,2.12,.86)
    desk(4.56,.79,true)
    place('fan',5.99,.68,.72,.75)
    place('boxes',.58,1.62,.88,.68)
    place('boxes',.52,4.79,.78,.8)
    place('locker',5.99,4.74,.78,.72)
    return {...common,w:6.62,h:5.66,hq:false,industrial:false,slots:row(1.86,3.77,4),start:[5.33,2.78],meeting:[[4.18,2.58],[5.22,2.58]]}
  }
  if(level===2){
    place('bench',1.66,.86,2.32,.8)
    fern(.43,.53,true)
    place('lamp',3.15,.57,.35,.35)
    desk(4.58,.82,true)
    desk(6.55,.82)
    fern(7.9,.65,true)
    place('books',.45,2.44,.57,1.26,true)
    place('coffee',.54,4.05,.84,1.62,true)
    boardroom(6.47,4.37,true)
    fern(.63,5.93,true)
    fern(7.82,5.78)
    return {...common,w:8.46,h:6.57,hq:false,industrial:false,slots:[...row(1.58,3.29,4),...row(2.16,5.48,3)],start:[5.57,2.67],meeting:[[5.24,4.37],[7.72,4.37]]}
  }
  place('coffee',1.58,.57,1.72,.82)
  fern(.4,.7,true)
  place('books',3.29,.49,1.22,.55)
  desk(4.98,.83,true)
  desk(6.87,.83)
  desk(8.83,.83)
  fern(10.04,.57,true)
  place('board',.38,2.66,.5,1.84,true)
  place('lounge',.7,5.2,.83,2.3,true)
  fern(.65,6.99)
  boardroom(8.36,4.73)
  fern(9.97,6.88,true)
  place('lamp',9.83,2.76,.31,.31)
  return {...common,w:10.53,h:7.58,hq:false,industrial:false,slots:[...row(1.89,3.12,5),...row(1.89,4.91,4),...row(2,6.7,2)],start:[6.48,6.41],meeting:[[6.61,4.73],[10.05,4.72]]}
}
