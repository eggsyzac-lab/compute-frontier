import { afterEach, describe, expect, it, vi } from 'vitest'
import { startCompany } from '../campaign'
import { legacyFounder } from '../expansion'
import { createGame } from '../sim/world'
import { stats } from '../sim/metrics'
import { sign } from '../commissions'
import { answer, topics, glossary, matchQuestion, type Topic } from './advice'
import { readAloud, unavailable } from './voice'

describe('Offline company advisor',()=>{
  it('answers every topic without mutating a new or returning company',()=>{
    for (const s of [startCompany(legacyFounder),createGame()]) {
      const m=stats(s), before=JSON.stringify(s)
      for (const key of Object.keys(topics) as Topic[]) {
        const card=answer(s,m,key)
        expect(JSON.stringify(card)).not.toMatch(/NaN|undefined|Infinity/)
        expect(card.action.dest).toBeTruthy()
        expect(+card.chapter).toBeGreaterThan(0)
        expect(+card.chapter).toBeLessThanOrEqual(96)
      }
      expect(JSON.stringify(s)).toEqual(before)
    }
  })
  it('uses the accepted client brief and the real cost of a first campus',()=>{
    const s=startCompany(legacyFounder)
    expect(answer(s,stats(s),'today').action.dest).toBe('commissions')
    sign(s,0)
    expect(answer(s,stats(s),'today').action.dest).toBe('works')
    expect(answer(s,stats(s),'site').warning).toBe(true)
    s.cash=1e9
    expect(answer(s,stats(s),'site').warning).toBe(false)
  })
  it('puts current customers ahead of expansion when overloaded',()=>{
    const s=createGame()
    s.users.free=18e6
    const m=stats(s)
    expect(m.demand).toBeGreaterThan(m.tokens)
    expect(answer(s,m,'today')).toEqual(answer(s,m,'capacity'))
    expect(answer(s,m,'capacity').warning).toBe(true)
  })
  it('distinguishes the salary ceiling, revenue limit and suspension',()=>{
    const s=createGame(),m=stats(s)
    expect(answer(s,{...m,mrr:1e6},'salary').heading).toContain('$150,000')
    expect(answer(s,{...m,mrr:40e6},'salary').heading).toContain('$5,000,000')
    s.business.removed=true
    expect(answer(s,{...m,mrr:40e6},'salary').heading).toContain('$0')
  })
  it('distinguishes terms from practical questions',()=>{
    for (const key of Object.keys(topics) as Topic[]) expect(matchQuestion(topics[key]).key).toEqual(key)
    glossary.forEach(([term],i)=>expect(matchQuestion('What does '+term+' mean?')).toEqual({key:'glossary',term:i}))
    for(const [input,key] of [
      ['Why am I losing money?', 'money'],['Where is the data centre?','facilities'],
      ['How do I buy a GPU?', 'buy'],['How do I train a model?', 'training'],
      ['Can I afford a new campus?','site'],['Why are customers leaving?', 'capacity'],
      ['What should I do next?', 'today'],['How do I protect my save?', 'recovery'],
      ['How much can I pay myself?', 'salary'],['xyzzy','help']
    ]) expect(matchQuestion(input).key,input).toBe(key)
  })
})

describe('Device speech',()=>{
  afterEach(()=>vi.unstubAllGlobals())
  it('does not send company data to a remote voice',()=>{
    const player={getVoices:()=>[{localService:false,lang:'en'}],speak:vi.fn()}
    vi.stubGlobal('window',{speechSynthesis:player,SpeechSynthesisUtterance:class {}})
    const done=vi.fn()
    readAloud('Company data',done)
    expect(player.speak).not.toHaveBeenCalled()
    expect(done).toHaveBeenCalledWith(unavailable)
  })
  it('selects only installed English voices and cancels on close',()=>{
    const local={localService:true,lang:'en_GB'}
    const player={getVoices:()=>[{localService:false,lang:'en',default:true},local],speak:vi.fn(),cancel:vi.fn()}
    class Line{constructor(public text:string){}}
    vi.stubGlobal('SpeechSynthesisUtterance',Line)
    vi.stubGlobal('window',{speechSynthesis:player,SpeechSynthesisUtterance:Line})
    const done=vi.fn()
    const stop=readAloud('2 CU',done)
    expect(player.speak.mock.calls[0][0]).toMatchObject({voice:local,text:'2 compute units'})
    stop()
    expect(player.cancel).toHaveBeenCalledTimes(1)
    expect(done).not.toHaveBeenCalled()
  })
})
