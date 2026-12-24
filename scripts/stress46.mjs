// Run with node scripts/stress46.mjs at the repository root after npm ci.
// Bundle the TypeScript simulation in memory using the local Vite toolchain.
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const require=createRequire(resolve('package.json'))
const {build}=require('esbuild')
const {outputFiles}=await build({
 stdin:{sourcefile:'stress46.ts',contents:'('+stress.toString()+')()',resolveDir:process.cwd()},
 platform:'node',format:'cjs',bundle:true,write:false,
})
new Function('require',outputFiles[0].text)(require)

function stress(){
 const assert=require('node:assert/strict')
 const {createGame,stats,tick}=require('./src/sim')
 const {upgradeSave}=require('./src/campaign')
 const {build,quote:deviceQuote}=require('./src/devices')
 const {kinds,specs}=require('./src/devices/load')
 const {standard}=require('./src/devices/parts')
 const {exportSave,parseSave}=require('./src/saves')
 const {keynote,quote,account,write,platforms}=require('./src/network')
 const {draftFor,quoteBrand,applyBrand}=require('./src/brand')
 const {applyOrder,quote:towerQuote}=require('./src/tower')
 const {appKeys,programs}=require('./src/venture/platform')
 const {startApp,invest,expansion}=require('./src/venture')
 const {openInstitute,staffInstitute}=require('./src/research')
 const {delegate,commission,chronicle}=require('./src/council')
 let largest=0,roundTrips=0
 function resume(s){
  const encoded=exportSave({state:s,audio:false,speed:5})
  largest=Math.max(largest,Buffer.byteLength(encoded))
  const restored=parseSave(encoded)
  assert(restored,'save rejected on day '+s.day)
  assert.deepEqual(restored.state.users,s.users)
  assert.equal(restored.state.cash,s.cash)
  assert.equal(restored.state.day,s.day)
  assert.equal(restored.state.models.length,s.models.length)
  roundTrips++
  return restored.state
 }
 const ok=value=>assert.equal(value,undefined)
 const old=createGame()
 old.cash=2e12
 old.users={free:9e8,pro:99e6,ultra:1e6}
 old.training=null
 old.research=['fp8','int4','speculative']
 let s=upgradeSave(old)
 s.guidance=require('./src/guided/state').createGuidance(s,'beginner')
 const d={...draftFor(s),name:'Mega Alpha Technologies Frontier',primary:'#ef1432',online:true}
 ok(applyBrand(s,d,quoteBrand(s,d).cost))
 const height={kind:'build',height:10}
 ok(applyOrder(s,stats(s),height,towerQuote(s,stats(s),height).fee))
 for(const a of platforms){
  ok(account(s,a,'company','company','Hello'))
  ok(write(s,a,'company','Hello world','city'))
 }
 ok(account(s,'Pulse','ceo','ceo','my bio'))
 for(const kind of kinds){
  const parts={...standard(s),material:2,cpu:2,battery:2,disk:2,memory:2,screen:2,camera:2,charge:2}
  const device={kind,name:kind,price:specs[kind].price,local:false,model:s.liveId,parts}
  ok(build(s,device,1000000,deviceQuote(s,device,1000000).cost))
 }
 for(const k of appKeys)if(k!=='store')ok(startApp(s,k,k,programs[k][4]))
 ok(invest(s,'assembly',expansion(s,'assembly').cost))
 ok(openInstitute(s))
 ok(staffInstitute(s,'research',10))
 ok(staffInstitute(s,'safety',10))
 ok(delegate(s,{power:true,tech:true,limit:250000,reserve:500000}))
 ok(commission(s,0))
 ok(commission(s,1))
 const k={title:'Hello world',target:'device-car',price:20,venue:3,host:2,theme:1,production:2,press:2,demo:true}
 ok(keynote(s,k,quote(k)))
 chronicle(s)
 s=resume(s)
 const schedule=new Map([[11,[2,4]],[14,[3]],[18,[5]],[26,[6]],[42,[7,8]],[60,[9,10]]])
 for(let month=0;month<365;month++){
  for(const channel of platforms)ok(write(s,channel,'ceo','Welcome','city'))
  for(const project of schedule.get(month)??[])ok(commission(s,project))
  if(month===4)ok(startApp(s,'store','store',programs.store[4]))
  if(month>1)ok(keynote(s,k,quote(k)))
  s=resume(tick(s,30))
 }
 assert.equal(s.devices.lines.length,11)
 assert.equal(s.venture.services.length,11)
 assert.equal(s.tower.rooms.length,10)
 assert.equal(s.council.builds.length,11)
 assert.equal(s.day,10951)
 assert.equal(roundTrips,366)
 console.log({rivals:s.rivals.length,posts:s.race.posts.length,awards:s.council.industry.years.length,elapsedDays:10950,roundTrips,largestSaveBytes:largest,endingUsers:stats(s).users,endingCash:s.cash})
}
