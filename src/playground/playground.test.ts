import {afterEach,describe,expect,it,vi} from 'vitest'
import {createGame} from '../sim'
import {calculate,respond,samples} from './offline'
import {chatURL,requestText} from './online'

describe('local playground',()=>{
  it('handles arithmetic without executing scripts',()=>{
    expect(calculate('What is 45% of 280?')).toBe('126')
    expect(calculate('2 × (8 - 5) / .5')).toBe('12')
    expect(calculate('6 divided by 0')).toBe('undefined')
    expect(calculate('alert(2)')).toBeNull()
    expect(calculate('3 + (1+4')).toBeNull()
    expect(calculate('2'.repeat(170))).toBeNull()
    expect(calculate('7'+' '.repeat(1750)+'+ 2?')).toBe('9')
  })
  it('answers from the tested model and local save',()=>{
    const s=createGame(),m=s.models[0]
    s.founder.name='New Horizon'
    m.name='Pilot 01'
    m.specialty='Coding'
    const output=respond(s,m,'Write a launch post','Chat')
    expect(output.text).toContain('Pilot 01')
    expect(output.text).toContain('code')
    expect(respond(s,m,'Who are you?','Chat').text).toContain('New Horizon')
    expect(respond(s,m,'Sort numbers in Python','Chat').code).toContain('sorted(xs)')
    expect(respond(s,m,'why?','Chat',undefined,'2*(5+8)').text).toContain('26')
  })
  it('extracts matching lines from a document without inventing missing results',()=>{
    const s=createGame(),m=s.models[0]
    const ask=(q:string)=>respond(s,m,q,'Chat',samples[1]).text
    expect(ask('Who handles image licenses?')).toContain('Jo')
    expect(ask('What are the key points?')).toContain('Preview access')
    expect(ask('Total cost?')).toContain('can’t locate')
  })
  it('finds matching text at the end of a large local CSV',()=>{
    const s=createGame()
    const doc={name:'Report.csv',text:'x\n'.repeat(32700)+'project A complete\nproject B postponed'}
    const prompt=Array.from({length:250},(_,i)=>'item'+i).join(' ')+' project postponed'
    const r=respond(s,s.models[0],prompt,'Chat',doc)
    expect(r.text).toContain('project B postponed')
    expect(r.text).not.toContain('• x')
  })
  it('reproduces a scene per model and leaves the simulation untouched',()=>{
    const s=createGame(),m=s.models[0]
    const saved=JSON.stringify(s)
    const card=respond(s,m,'Beach','Video')
    expect(respond(s,m,'Beach','Video')).toEqual(card)
    expect(respond(s,{...m,id:200},'Beach','Video').seed).not.toBe(card.seed)
    expect(JSON.stringify(s)).toBe(saved)
  })
})

describe('optional provider',()=>{
  const connection={url:'https://model.example/v1',key:'test-key',model:'demo'}
  const call=()=>requestText(connection,'Our first prompt',new AbortController().signal)
  afterEach(()=>{vi.unstubAllGlobals()})
  it('accepts HTTPS base and completion URLs only',()=>{
    expect(chatURL('https://model.example')?.href).toBe(connection.url+'/chat/completions')
    expect(chatURL('https://model.example/compat/chat/completions/')?.pathname).toBe('/compat/chat/completions')
    for(const unsafe of ['','file:///game','http://plain.test','https://user:pass@host','https://host?key=test','https://host#hash']){
      expect(chatURL(unsafe)).toBeNull()
    }
  })
  it('sends the current prompt only, without history, cookies or redirects',async()=>{
    const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify({choices:[{message:{content:'Welcome!'}}]})))
    vi.stubGlobal('fetch',fetch)
    await expect(requestText({...connection,url:'http://plain.test'},'hi',new AbortController().signal)).rejects.toThrow('HTTPS')
    expect(fetch).not.toHaveBeenCalled()
    await expect(call()).resolves.toBe('Welcome!')
    expect(fetch).toHaveBeenCalledTimes(1)
    const [url,options]=fetch.mock.calls[0]
    expect(url.href).toBe(connection.url+'/chat/completions')
    expect(options).toMatchObject({method:'POST',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'})
    expect(options.headers.Authorization).toBe('Bearer test-key')
    expect(JSON.parse(options.body)).toEqual({model:'demo',messages:[{role:'user',content:'Our first prompt'}],max_tokens:512,stream:false})
  })
  it('bounds provider responses and hides arbitrary error details',async()=>{
    vi.stubGlobal('fetch',vi.fn()
      .mockResolvedValueOnce(new Response('test-key',{status:401}))
      .mockResolvedValueOnce(new Response('test-key'))
      .mockResolvedValueOnce(new Response('x'.repeat(1024*1024+1)))
      .mockRejectedValueOnce(new Error('test-key')))
    await expect(call()).rejects.toThrow('HTTP 401')
    await expect(call()).rejects.toThrow('did not return')
    await expect(call()).rejects.toThrow('too large')
    await expect(call()).rejects.toThrow('Couldn’t reach')
  })
})
