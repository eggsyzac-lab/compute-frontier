import {afterEach,expect,it,vi} from 'vitest'
import {recommendedGraphics,readGraphics,safeGraphics,setGraphics} from './graphics'
import {interruptedSlot,running} from './recovery'
afterEach(()=>vi.unstubAllGlobals())
it('defaults conservatively without device information and scales with available resources',()=>{
  vi.stubGlobal('navigator',{})
  expect(recommendedGraphics()).toMatchObject({quality:'low',fps:30})
  vi.stubGlobal('navigator',{hardwareConcurrency:8,deviceMemory:2})
  expect(recommendedGraphics()).toMatchObject({quality:'low',fps:30})
  vi.stubGlobal('navigator',{hardwareConcurrency:8,deviceMemory:8})
  expect(recommendedGraphics()).toMatchObject({quality:'high',fps:60})
})
it('tracks interrupted company sessions independently from saved data',()=>{
  const files=new Map<string,string>()
  vi.stubGlobal('localStorage',{setItem:(k:string,v:string)=>files.set(k,v),getItem:(k:string)=>files.get(k),removeItem:(k:string)=>files.delete(k)})
  running(0)
  expect(interruptedSlot()).toBe(0)
  setGraphics(safeGraphics)
  running(null)
  expect(interruptedSlot()).toBeNull()
  expect(readGraphics()).toEqual(safeGraphics)
})
