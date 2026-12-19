import {expect,it} from 'vitest'
import {startCompany} from '../campaign'
import {legacyFounder} from '../expansion'
import {stats} from '../sim/metrics'
import {answer,matchQuestion} from '../aria/advice'
import {commission,dailyCouncil,delegate,generator,lease,partner,used,validCouncil} from '.'
import {councilEffects,schemes} from './effects'
import {analyze} from '../works/grid'
import {estateOf,starterAt} from '../works/site'
import {build} from '../works/orders'
import {W} from '../works/geometry'
const game=()=>{const s=startCompany(legacyFounder);s.cash=100e9;s.users.free=1e9;return s}
it('keeps projects solvent and stops double charging, duplicated leases and premature capacity',()=>{
 const s=game()
 expect(commission(s,6)).toBeTruthy()
 expect(commission(s,0)).toBeUndefined()
 expect(commission(s,0)).toBeTruthy()
 expect(s.cash).toBe(100e9-schemes[0].cost)
 expect(councilEffects(s).compute).toBe(0)
 s.day+=schemes[0].days
 expect(lease(s,0,-1)).toBeTruthy()
 expect(councilEffects(s).compute).toBe(schemes[0].cu/2)
 const income=councilEffects(s).income
 expect(partner(s,0)).toBeUndefined()
 expect(partner(s,0)).toBeTruthy()
 expect(councilEffects(s).income).toBeGreaterThan(income)
 lease(s,0,100)
 expect(councilEffects(s).compute).toBe(0)
 s.day+=360
 dailyCouncil(s,stats(s))
 expect(councilEffects(s).income).toBe(0)
 expect(validCouncil(s)).toBe(true)
 s.council!.builds.push({...s.council!.builds[0]})
 expect(validCouncil(s)).toBe(false)
})
it('diagnoses loss of supply and only spends within the emergency policy',()=>{
 const s=game()
 expect(typeof build(s,{site:0,room:starterAt,dir:0,kind:'rack',sku:'vista-1',indices:[W+4]})).toBe('object')
 s.effects.outage=s.day+4
 const m=stats(s)
 expect(matchQuestion('Power circuit offline').key).toBe('outage')
 expect(answer(s,m,'today').action.dest).toBe('council')
 const cost=generator(s,0)!.cost,cash=s.cash
 dailyCouncil(s,m)
 expect(s.cash).toBe(cash)
 delegate(s,{limit:cost-1,reserve:0,power:true,tech:false})
 dailyCouncil(s,m)
 expect(s.cash).toBe(cash)
 delegate(s,{limit:cost,reserve:cash,power:true,tech:false})
 dailyCouncil(s,m)
 expect(s.cash).toBe(cash)
 delegate(s,{limit:cost,reserve:0,power:true,tech:false})
 dailyCouncil(s,m)
 expect(used(s)).toBe(cost)
 expect(s.cash).toBe(cash-cost)
 expect(analyze(s,estateOf(s,0),false).cap).toBeGreaterThanOrEqual(2)
 expect(validCouncil(s)).toBe(true)
})
it('bounds the company archive and preserves opening cash and audience records',()=>{
 const s=game(),m=stats(s)
 for(let day=1;day<=10800;day+=1){
  s.day=day
  s.news=[{day,id:day,title:'New milestone',kind:'good'}]
  dailyCouncil(s,m)
 }
 expect(s.council?.ledger).toHaveLength(96)
 expect(s.council?.quarters).toHaveLength(40)
 expect(s.council?.peak).toBe(1e9)
 expect(validCouncil(s)).toBe(true)
})
