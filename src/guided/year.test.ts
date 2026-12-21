import {describe,it,expect} from 'vitest'
import {defaultMode, startCompany} from '../campaign'
import {createGame} from '../sim/world'
import {stats, tick} from '../sim'
import {interrupt} from '../sim/clock'
import {legacyFounder} from '../expansion'
import {parseSave,exportSave} from '../saves'
import {optIn,chooseLevel,validGuidance,createGuidance,safetyNet} from './state'
import {lessonDone,lessons,visitLesson,reviewDay,nextGoal} from './year'
import {upgradeSave} from '../campaign'

describe('Guided play',()=>{
  const create=()=>startCompany(legacyFounder,{...defaultMode,assistance:'beginner'})
  it('keeps old authority until explicitly selecting a preset and never resets existing spending',()=>{
    const s=startCompany(legacyFounder)
    s.works!.manager.mode='manual'
    expect(s.guidance).toBeUndefined()
    const g=optIn(s)
    expect([g.compact,g.tutorial,g.relaxed,g.cabinet.autopilot]).toEqual([false,false,false,false])
    expect(s.works!.manager.mode).toBe('manual')
    g.cabinet.seats.engineer.spent=27
    const before=structuredClone(s.works!.manager)
    for(const [level,mode] of [['beginner','auto'],['standard','review'],['expert','manual']] as const){
      chooseLevel(s,level)
      expect(s.works!.manager).toEqual({...before,mode})
      expect(g.cabinet.seats.engineer.spent).toBe(27)
    }
  })
  it('applies grants only for opted-in Career and Endless accounts, including repeated loss days',()=>{
    for(const mode of ['career','endless','sandbox','challenge'] as const) {
      const s=startCompany(legacyFounder,{...defaultMode,mode,assistance:'standard',relaxed:true})
      const eligible=['career','endless'].includes(mode)
      expect(s.guidance!.relaxed).toBe(eligible)
      s.cash=-2750
      safetyNet(s)
      expect(s.cash).toBe(eligible?2500:-2750)
      if(eligible){
        s.cash=-23
        safetyNet(s)
        expect(s.guidance!.support).toBe(7773)
      }
    }
    const s=create()
    s.cash=-2000
    expect(tick(s).cash).toBeLessThan(0)
    s.guidance!.relaxed=true
    expect(tick(s).cash).toBe(2500)
  })
  it('keeps 12 real monthly reports through saving and rejects invalid coaching values',()=>{
    const s=tick(create(),390)
    const g=s.guidance!
    expect(g.reports.length).toBe(12)
    expect(g.reports.at(-1)?.day).toBe(61)
    expect(g.reports[0].cash).toBe(s.cash)
    expect(g.reports[0].users).toBe(stats(s).users)
    expect(parseSave(exportSave({state:s,audio:false,speed:0}))?.state.guidance).toEqual(g)
    expect(validGuidance({...g,plain:'true'})).toBe(false)
    expect(validGuidance({...g,reports:[...g.reports,g.reports[0]]})).toBe(false)
  })
  it('records lesson visits only when due, pauses on graduation, retains advanced options after a year',()=>{
    const s=upgradeSave(createGame())
    s.guidance=createGuidance(s,'beginner')
    visitLesson(s,'finance')
    expect(lessonDone(s,stats(s),4)).toBe(false)
    for(let i=4;i<12;i++){
      s.day=1+(i-3)*30
      visitLesson(s,lessons[i][1])
      expect(lessonDone(s,stats(s),i)).toBe(true)
    }
    s.day=365
    const t=tick(s)
    expect(reviewDay(t)).toBe(365)
    expect(interrupt({...t,day:t.day-1},t)).toBe(true)
    t.guidance!.tutorial=false
    expect(interrupt({...t,day:t.day-1},t)).toBe(false)
  })
  it('suggests expansion to a mature CEO without signing orders',()=>{
    const s=upgradeSave(createGame())
    s.cash=2e12
    s.training=null
    s.guidance=createGuidance(s,'beginner')
    const m=stats(s)
    const tip=nextGoal(s,m,{areas:[],score:100})
    expect(tip.dest).toBe('projects')
    expect(s.cash).toBe(2e12)
  })
})
