import {describe,it,expect} from 'vitest'
import {createGame,forkSimulation} from '../sim/world'
import {stats} from '../sim/metrics'
import {exportSave,parseSave} from '../saves'
import {applyOrder,dailyTower,extras,floors,initialTower,privateAssets,quote,validTower,type Order} from './index'
import {furnish,path} from './route'

const setup=()=>{
  const s=createGame(),m=stats(s)
  s.cash=1e9
  s.business.wallet=100e6
  function order(a:Order){
    const q=quote(s,m,a)
    return applyOrder(s,m,a,q.fee)
  }
  return {s,m,order}
}
const build:Order={kind:'build',height:10}
describe('Executive tower',()=>{
 it('leaves legacy saves unchanged until an explicit purchase and validates the round trip',()=>{
   const {s,m,order}=setup(),before=forkSimulation(s)
   dailyTower(s,m)
   quote(s,m,build)
   expect(s).toEqual(before)
   expect(validTower(s)).toBe(true)
   expect(order(build)).toBeUndefined()
   expect(s.cash).toBe(before.cash-floors.reduce((n,f)=>n+f[4],0))
   expect(s.business.wallet).toBe(before.business.wallet)
   expect(s.tower?.rooms.length).toBe(10)
   expect(order({kind:'remodel',style:2,level:4,layout:2,finish:1})).toBeUndefined()
   expect(order({kind:'contact',name:'Nora',relation:2})).toBeUndefined()
   expect(order({kind:'invest',lots:123})).toBeUndefined()
   expect(order({kind:'buy',id:2})).toBeUndefined()
   const restored=parseSave(exportSave({state:s,speed:0,audio:false}))
   expect(restored?.state.tower).toEqual(s.tower)
   const edited=forkSimulation(s)
   edited.tower!.rooms[0].finish=50
   expect(validTower(edited)).toBe(false)
   expect(parseSave(exportSave({state:edited,speed:0,audio:false}))).toBeNull()
   expect(validTower(s)).toBe(true)
 })
 it('rejects overspending, frozen budgets, repeated purchases and stale quotes',()=>{
   const {s,m,order}=setup()
   s.business.removed=true
   expect(order(build)).toBeTruthy()
   s.business.removed=false
   expect(applyOrder(s,m,build,1)).toBeTruthy()
   s.cash=2000
   expect(order(build)).toBeTruthy()
   expect(s.tower).toBeUndefined()
   expect(s.cash).toBe(2000)
   expect(order({kind:'buy',id:2})).toBeUndefined()
   expect(order({kind:'buy',id:2})).toBeTruthy()
   expect(order({kind:'sell',id:2})).toBeUndefined()
   expect(order({kind:'sell',id:2})).toBeTruthy()
   expect(s.business.wallet).toBe(100e6-extras[2].cost*.3)
   expect(s.cash).toBe(2000)
   expect(validTower(s)).toBe(true)
 })
 it('charges a sale spread, values holdings at proceeds and prevents fractional lots',()=>{
   const {s,order}=setup()
   expect(order({kind:'invest',lots:-120})).toBeTruthy()
   expect(order({kind:'invest',lots:.1})).toBeTruthy()
   expect(order({kind:'invest',lots:100})).toBeUndefined()
   const proceeds=privateAssets(s)
   expect(proceeds).toBeLessThan(s.tower!.principal)
   const wallet=s.business.wallet
   expect(order({kind:'exit'})).toBeUndefined()
   expect(s.business.wallet).toBe(wallet+proceeds)
   expect(privateAssets(s)).toBe(0)
   expect(order({kind:'exit'})).toBeTruthy()
 })
 it('distributes dividends according to founder ownership once per month',()=>{
   const {s,m,order}=setup()
   m.net=1e6
   expect(order({kind:'payout'})).toBeTruthy()
   s.business.listingDay=1
   s.business.equity=25
   expect(order({kind:'payout'})).toBeUndefined()
   expect(order({kind:'payout'})).toBeTruthy()
   expect(s.business.wallet).toBe(100e6+12500)
   expect(s.cash).toBe(1e9-50000)
 })
 it('limits workshops, applies morale boosts and respects the shared social calendar',()=>{
   const {s,m,order}=setup()
   s.staff[0].morale=65
   expect(order({kind:'remodel',level:1,layout:1,style:0,finish:2})).toBeUndefined()
   expect(order({kind:'staff',level:1})).toBeUndefined()
   expect(s.staff[0].morale).toBe(74)
   expect(order({kind:'staff',level:0})).toBeTruthy()
   expect(order({kind:'contact',name:'Alex',relation:0})).toBeUndefined()
   expect(order({kind:'contact',name:'alex',relation:1})).toBeTruthy()
   expect(order({kind:'media'})).toBeUndefined()
   expect(s.tower!.contacts[0].bond).toBe(26)
   expect(order({kind:'holiday',id:0})).toBeTruthy()
   s.day+=7
   expect(order({kind:'security'})).toBeUndefined()
   expect(order({kind:'media'})).toBeUndefined()
   expect(s.tower!.contacts[0].bond).toBe(26)
   for(let i=0;i<2;i++){
     s.day+=7
     expect(order({kind:'holiday',id:0})).toBeUndefined()
   }
   s.day=30
   s.tower!.fame=40
   const wallet=s.business.wallet,rep=s.social.reputation
   dailyTower(s,m)
   expect(s.staff[0].morale).toBe(75)
   expect(s.social.reputation).toBe(rep+1)
   expect(s.tower!.contacts[0].bond).toBe(76)
   expect(s.business.wallet).toBe(wallet)
   expect(validTower(s)).toBe(true)
 })
 it('can walk to all empty tiles in all 30 room plans without intersecting furniture',()=>{
   for(let floor=0;floor<10;floor++)for(let layout=0;layout<3;layout++){
     const {blocked,list}=furnish(floor,layout)
     expect(blocked.size).toBe(list.reduce((n,f)=>n+f.width*f.depth,0))
     for(let to=0;to<81;to++){
       const steps=path(76,to,blocked)
       expect(steps.some(cell=>blocked.has(cell))).toBe(false)
       if(!blocked.has(to))expect(steps.at(-1)??76).toBe(to)
     }
   }
 })
 it('rejects malformed holdings, members and timestamps',()=>{
   const {s}=setup()
   s.tower=initialTower()
   s.tower.assets=[1,1]
   expect(validTower(s)).toBe(false)
   s.tower.assets=[]
   s.tower.contacts=[{name:' ',relation:1,bond:25}]
   expect(validTower(s)).toBe(false)
   s.tower.contacts=[]
   s.tower.securityUntil=s.day+31
   expect(validTower(s)).toBe(false)
 })
})
