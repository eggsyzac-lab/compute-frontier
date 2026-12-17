import { EventEmitter, getEventListeners } from 'node:events'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { scopeVisibility } from '../../scripts/phaser-visibility'

describe('Lab visibility handler',()=>{
  it('scopes each Phaser entry point and detects future upstream changes',()=>{
    for(const name of ['dist/phaser.js','dist/phaser.esm.js','src/core/VisibilityHandler.js']){
      const code=readFileSync('node_modules/phaser/'+name,'utf8')
      expect(scopeVisibility(code)).toContain('removeEventListener(hiddenVar, onChange, false)')
    }
    expect(()=>scopeVisibility('')).toThrow('VisibilityHandler changed')
  })
  it('emits lifecycle events and releases only the instance being destroyed',()=>{
    const source=readFileSync('node_modules/phaser/src/core/VisibilityHandler.js','utf8')
    const document=Object.assign(new EventTarget(),{hidden:false})
    const window=new EventTarget()
    const module={exports:undefined as unknown}
    const constants={HIDDEN:'hidden',VISIBLE:'visible',FOCUS:'focus',BLUR:'blur',DESTROY:'destroy'}
    // Execute the installed handler using isolated event targets.
    new Function('window','document','module','require',scopeVisibility(source))(window,document,module,()=>constants)
    const attach=module.exports as (game:{events:EventEmitter,config:{autoFocus:boolean}})=>void
    const create=()=>{
      const events=new EventEmitter()
      const log:string[]=[]
      for(const type of Object.values(constants)) events.on(type,()=>log.push(type))
      attach({events,config:{autoFocus:false}})
      return {events,log}
    }
    const active=create()
    for(let i=0;i<20;i++){
      const old=create()
      old.events.emit('destroy')
      expect(getEventListeners(document,'visibilitychange')).toHaveLength(1)
      for(const event of ['focus','blur']) expect(getEventListeners(window,event)).toHaveLength(1)
    }
    window.dispatchEvent(new Event('blur'))
    document.hidden=true
    document.dispatchEvent(new Event('visibilitychange'))
    document.hidden=false
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new Event('focus'))
    active.events.emit('destroy')
    expect(active.log).toEqual(['blur','hidden','visible','focus','destroy'])
    expect(getEventListeners(document,'visibilitychange')).toHaveLength(0)
    for(const event of ['focus','blur']) expect(getEventListeners(window,event)).toHaveLength(0)
  })
})
