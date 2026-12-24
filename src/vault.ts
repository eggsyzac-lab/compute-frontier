import { Capacitor, registerPlugin } from '@capacitor/core'
interface CompanyStore {
  keys():Promise<{keys:string[]}>
  erase(o:{key:string}):Promise<void>
  write(o:{key:string;value:string}):Promise<void>
  read(o:{key:string;previous:boolean}):Promise<{value?:string}>
}
const store=registerPlugin<CompanyStore>('CompanyStore')
const native=()=>Capacitor.getPlatform()==='android'
let connection:Promise<IDBDatabase>|undefined
function openDB() {
 if(!connection){
   connection=new Promise<IDBDatabase>((resolve,reject)=>{
     const request=indexedDB.open('cf-advanced',1)
     request.onupgradeneeded=()=>request.result.createObjectStore('saves')
     request.onerror=()=>reject(request.error)
     request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();connection=undefined};resolve(request.result)}
   })
   connection.catch(()=>{connection=undefined})
 }
 return connection
}
export const hasVault=()=>native()||typeof indexedDB!=='undefined'
export async function getSnapshot(key:string,previous=false):Promise<string|null>{
 if(native())return (await store.read({key,previous})).value??null
 const db=await openDB()
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('saves','readonly')
   const q=tx.objectStore('saves').get(previous?key+'.before':key)
   q.onsuccess=()=>resolve(q.result??null)
   q.onerror=()=>reject(q.error)
   tx.onabort=()=>reject(tx.error)
 })
}
export async function putSnapshot(key:string,value:string){
 if(/\.upgrade4[3456]$/.test(key))throw new Error('Protected backup')
 if(native())return store.write({key,value})
 const db=await openDB()
 await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction('saves','readwrite')
   tx.oncomplete=()=>resolve()
   tx.onabort=()=>reject(tx.error)
   const saves=tx.objectStore('saves')
   const prior=saves.get(key)
   prior.onsuccess=()=>{
     if(prior.result) saves.put(prior.result,key+'.before')
     saves.put(value,key)
   }
 })
}

// A one-time upgrade copy lives beneath its slot so the same explicit erase
// operation removes it. It never joins the rotating autosave generations.
// Reserve the key while the native bridge checks and writes it.
// On web, add() also rejects a simultaneous insert from another tab.
const pinning = new Set<string>()
export async function pinUpgradeSnapshot(key: string, value: string) {
  if (!/^compute-frontier\.advanced\.v5\.[0-3]\.upgrade4[3456]$/.test(key)) throw new Error('Invalid backup key')
  if (native()) {
    if (pinning.has(key)) throw new Error('Backup in progress')
    pinning.add(key)
    try {
      if (await getSnapshot(key) !== null) throw new Error('Backup already exists')
      await store.write({key, value})
    } finally {
      pinning.delete(key)
    }
  } else {
    const db = await openDB()
    await new Promise<void>((resolve,reject) => {
      const tx = db.transaction('saves','readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      tx.objectStore('saves').add(value,key)
    })
  }
  if (await getSnapshot(key) !== value) throw new Error('Could not verify upgrade backup')
}

// Inspect keys without decoding or copying a damaged company into memory.
export async function snapshotKeys():Promise<string[]> {
 if(native())return (await store.keys()).keys
 const db=await openDB()
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('saves','readonly')
   const q=tx.objectStore('saves').getAllKeys()
   tx.oncomplete=()=>resolve(q.result.filter((key):key is string=>typeof key==='string'))
   tx.onabort=()=>reject(tx.error)
 })
}

// One transaction removes both generations of this slot and every checkpoint.
export async function eraseSnapshots(key:string) {
 if(!/^compute-frontier\.advanced\.v5\.[0-3]$/.test(key))throw new Error('Invalid save slot')
 if(native())return store.erase({key})
 const db=await openDB()
 await new Promise<void>((resolve,reject)=>{
   const tx=db.transaction('saves','readwrite')
   tx.oncomplete=()=>resolve()
   tx.onabort=()=>reject(tx.error)
   const saves=tx.objectStore('saves')
   saves.delete(key)
   saves.delete(IDBKeyRange.bound(key+'.',key+'.\uffff'))
 })
}
