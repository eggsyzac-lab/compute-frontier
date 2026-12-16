import type {Slot} from './saves'

// A missing clean exit indicates a possible process kill. Never auto-open that
// company at high speed. This marker carries no company data.
const key='cf.advanced.active.slot'
export function interruptedSlot():Slot|null{
  try{
    const value=localStorage.getItem(key)
    if(value!==null&&/^[0-3]$/.test(value))return Number(value) as Slot
  }catch{}
  return null
}
export function running(slot:Slot|null) {
  try {
    if(slot===null)localStorage.removeItem(key)
    else localStorage.setItem(key,String(slot))
  }catch{}
}
