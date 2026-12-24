import {expect,it} from 'vitest'
import {upgradeSave} from '../campaign'
import {createGame,stats,tick} from '../sim'
import {commission,lease,validCouncil} from '.'
import {councilEffects,reserveMW,retained,schemes} from './effects'
import {answerReview,deals,fine,industryDay,sign} from './industry'
import {parseSave,exportSave} from '../saves'

function large(){
 const s=tick(upgradeSave(createGame()),1)
 s.cash=2e12
 s.users={free:1e9,pro:0,ultra:0}
 return s
}
it('commissions all eleven projects and scales carried capacity with the lease and downtime',()=>{
 const s=large()
 expect(commission(s,10)).toMatch(/Frostline/)
 expect(commission(s,7.5)).toBeTruthy()
 for(let id=0;id<11;id++){
  expect(commission(s,id)).toBeUndefined()
  expect(commission(s,id)).toBeTruthy()
  expect(retained(s,id)).toBe(0)
  s.day+=schemes[id].days
 }
 expect(s.cash).toBe(2e12-schemes.reduce((n,d)=>n+d.cost,0))
 expect(reserveMW(s)).toBe(387)
 expect(lease(s,9,0)).toBeUndefined()
 expect(reserveMW(s)).toBe(762)
 const baseline=councilEffects(s)
 s.council!.builds[9].down=s.day+1
 expect(reserveMW(s)).toBe(12)
 expect(councilEffects(s).compute).toBe(baseline.compute-schemes[9].cu)
 expect(validCouncil(s)).toBeTruthy()
})
it('requires an operating project, collects fees once and settles exactly 360 days',()=>{
 const s=large(),m=stats(s)
 const d=deals[0]
 expect(sign(s,0)).toBeTruthy()
 s.council!.builds.push({id:7,open:s.day,down:0,lease:50})
 const start=s.cash
 expect(sign(s,0)).toBeUndefined()
 expect(sign(s,0)).toBeTruthy()
 expect(s.cash).toBe(start-d.fee)
 const saved=parseSave(exportSave({state:s,speed:0,audio:false}))
 expect(saved?.state.council?.industry).toEqual(s.council?.industry)
 for(let i=1;i<=360;i++){
  s.day++
  if(i===359)lease(s,7,100)
  industryDay(s,{...m,uptime:i===1?98:100})
 }
 expect(s.cash).toBe(start-d.fee+357*Math.round(d.rate/30)+3*Math.round(-d.rate/120))
 expect(s.council?.industry?.contract).toBeUndefined()
 expect(s.council?.industry?.years).toHaveLength(1)
 expect(sign(s,0)).toBeTruthy()
})
it('reviews only sustained dominance, respects consent, rejects stale settlements and saves results',()=>{
 const s=large(),m=stats(s)
 s.race!.runs.forEach(r=>r.users=100)
 s.day=180+s.race!.since
 for(let day=0;day<90;day++){
  s.day++
  industryDay(s,{...m,users:1e9})
 }
 const v=s.council!.industry!
 expect(v.review).toBe(s.day+30)
 expect(answerReview(s,false,fine(s)-1)).toBeTruthy()
 expect(answerReview(s,true,0)).toBeUndefined()
 expect(v.openUntil).toBe(s.day+180)
 expect(answerReview(s,true,0)).toBeTruthy()
 s.day+=400
 for(let y=0;y<10;y++){s.day=1080+y*360;industryDay(s,m)}
 expect(v.years).toHaveLength(8)
 expect(validCouncil(s)).toBeTruthy()
 v.years[0].wins.push(900)
 expect(validCouncil(s)).toBeFalsy()
})
