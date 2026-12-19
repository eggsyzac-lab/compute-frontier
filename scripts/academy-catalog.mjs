// Run node scripts/academy-catalog.mjs after changing the game catalogues.
// Embed the static reference so Academy needs neither a network nor a live company.
import { build } from 'esbuild'
import { writeFileSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
const root = fileURLToPath(new URL('../', import.meta.url))
const {outputFiles} = await build({
  stdin: {
    contents: `
      export { catalog as equipment, kinds, workloads } from './src/infra/catalog'
      export { fields, projects, benefits } from './src/discovery/catalog'
      export { catalog as lab, technologies, science, parameters, contracts } from './src/sim/data'
      export { customers, sectors } from './src/enterprise/catalog'
      export { price, names, brief } from './src/works/site'
      export { racks, campuses } from './src/fleet/index'
    `,resolveDir:root,loader:'ts'
  },write:false,bundle:true, format:'cjs',platform:'node'
})
const model={exports:{}}
new Function('module','exports','require',outputFiles[0].text)(model,model.exports,createRequire(import.meta.url))
const {equipment,kinds,workloads,fields,projects,benefits,lab,technologies,science,parameters,
  contracts,customers,sectors,price,names,brief,racks,campuses}=model.exports
const records=[]
const n=v=>v.toLocaleString('en-US',{maximumFractionDigits:4}), cash=v=>'$'+n(v)
function add(section,title,topic,...notes){records.push([section,title,topic,...notes.filter(Boolean)])}
for(const [key,level] of Object.entries(science)){
 const p=parameters[key]
 add("Models",key+' parameters',13, n(p)+' billion parameters', level ? 'Requires '+level+' research skill' : 'Available on day one',
   p>7 && 'Working InfiniBand switch or qualifying rack',p>=1800 && 'MoE required',p>=5000 && 'At least '+n(p)+' GB memory to train',
   p===100000 && 'Complete Independent safety trials first',
   p>100000 && 'Pass the AI university trial for '+key+' after all four AGI studies')
}
for(const item of Object.values(technologies))add('Models',item.name,14,item.description,cash(item.cost))
for(const item of Object.values(lab)){
 add('Lab',item.name,17,item.description,cash(item.cost),item===lab.rig && 'Founder grant price for first eligible rig $1,200',
   item.compute && n(item.compute)+' CU',item.memory && n(item.memory)+' GB',item.cooling && item.cooling+' MW cooling',
   item.capacity && item.capacity+' MW capacity',item.power && item.power+' MW draw')
}
for(const id of Object.keys(brief))add('Construction',names[id],15,brief[id],price[id]&&cash(price[id]))
for(const c of campuses)add('Regional sites',c.name,25,n(c.slots)+' bays',cash(c.cost))
for(const r of racks)add('Regional sites',r.name,25,n(r.compute)+' CU',n(r.memory)+' GB',r.power+' MW',cash(r.cost))
for(const h of equipment)add('Hardware',h.name,23,kinds[h.kind],h.brief,cash(h.cost),'Day '+n(h.releaseDay),
 h.compute && n(h.compute)+' CU',h.memory&&n(h.memory)+' GB RAM',h.storage&&n(h.storage)+' TB storage',
 h.bandwidth&&n(h.bandwidth)+' GB/s',h.network && n(h.network)+' Gbps',h.capacity&&n(h.capacity)+' MW supply',
 n(h.power*1000)+' kW draw',n(h.heat*1000)+' kW heat',n(h.reliability)+'% reliability',n(h.life)+' days',
 cash(h.maintenance)+'/month upkeep',h.compatibility.map(id=>workloads[id]).join(', '))
for(const p of projects)add('Discovery',p.name,20,fields[p.field].label,p.experimental && 'Experimental',p.detail,
 benefits[p.benefit]+' +'+p.boost+'%',cash(p.cost),n(p.days)+' base days',
 p.needs.length && 'Requires '+p.needs.map(id=>projects[id].name).join(' and '),
 p.labs && n(p.labs)+' lab capacity')
for(const contract of contracts)add('Customers',contract.name,24,'Direct API contract',contract.skill+' sales skill',
 n(contract.demand)+' t/s',contract.sla+'% SLA',cash(contract.fee)+'/month',cash(contract.penalty)+'/month penalty')
for(const c of customers)add('Customers',c.name,24,sectors[c.sector].label,c.need,c.focus+' specialty')
const file=root+'public/academy/catalog.js'
const text='// Generated with scripts/academy-catalog.mjs\nconst academyCatalog = [\n'+records.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n]\n'
if(process.argv.includes('--check')){
 if(readFileSync(file,'utf8')!==text)throw Error('Out-of-date Academy catalogue')
}else writeFileSync(file,text)
console.log('Academy reference entries',records.length)
