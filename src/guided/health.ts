import { inventory, siteStats } from '../fleet'
import { unlocked } from '../progression'
import type { GameState, Stats } from '../sim/types'
import { summarize } from '../works/grid'
import { siteName } from '../works/site'

export type Urgency = 'critical' | 'recommended' | 'info'
export type HealthArea = {
  title: string
  score: number
  active: boolean
  why: string
  action: string
  dest: string
  urgency: Urgency
}
const money = new Intl.NumberFormat('en-US', { style:'currency', currency:'USD', maximumFractionDigits:0 })
const num = new Intl.NumberFormat('en-US',{maximumFractionDigits:1})
const priority = { critical: 0, recommended: 1, info: 2 }
const percent = (n:number) => Math.max(0, Math.min(100, Math.round(n)))
function area(title:string, value:number|null, why:string, action:string, dest:string, urgency:Urgency='info'): HealthArea {
  return { title, score:percent(value??0), active:value!==null, why, action, dest, urgency }
}

function finances(s:GameState,m:Stats) {
  if(s.cash<0) return area('Finances',0,'Cash is below zero by '+money.format(-s.cash)+'. Review emergency funds before buying anything.','Review finances','finance','critical')
  if(m.net>=0) return area('Finances',100,m.net ? 'Income covers bills with '+money.format(m.net)+' left each month.' : 'Your monthly income matches your bills.','See finances','finance')
  const days=Math.floor(s.cash/-m.net*30)
  const why='Losing '+money.format(-m.net)+' each month. Cash covers about '+num.format(days)+' days at this rate.'
  return area('Finances',days*100/90,why,'Review costs','finance',days<30?'critical':days<90?'recommended':'info')
}

// Reuse the electrical and cooling model's cached room totals. No per-frame grid walk,
// pathfinding or mutation. Linked regional racks stay in fleet totals only.
function infrastructure(s:GameState,m:Stats) {
  const parts:HealthArea[]=[]
  const add=(score:number,why:string,action:string,dest:string,urgency:Urgency)=>
    parts.push(area('Infrastructure',score,why,action,dest,urgency))
  if(s.hardware.length){
    const faults=s.hardware.filter(h=>h.fault).length
    const score=(100-m.throttle)*(1-faults/s.hardware.length)
    const why=faults ? faults+' of '+s.hardware.length+' Lab units need attention. Inspect damaged equipment before replacing anything.' :
      m.temp>47 ? 'The Lab is at '+m.temp+'°C. Add cooling to restore output.' :
      m.power>m.powerCap ? 'The Lab needs more electricity. Check the power supply before adding a rack.' :
      'Lab cooling and power are within limits. All '+s.hardware.length+' units are running.'
    add(score,why,'Inspect Lab','lab',faults||m.throttle>0?'critical':'info')
  }
  for(const site of s.works?.sites??[]){
    const t=summarize(s,site)
    if(!t.racks&&!t.lost)continue
    const linked=s.fleet?.sites.find(f=>f.id===site.id)?.lots.reduce((sum,lot)=>sum+lot.count,0)??0
    const score=Math.min(t.racks?100*t.delivered/t.racks:100,linked?100*(1-t.lost/linked):100)
    const prefix=siteName(s,site.id)+' · '
    const issue=t.off ? t.off+' offline in the hall ('+t.racks+' installed). Check connections first.' :
      t.hot ? t.hot+' hall '+(t.hot===1?'rack is':'racks are')+' at 64°C or hotter. Check cooling.' :
      t.lost ? 'Linked racks are losing output. Inspect hall connections.' :
      score<95 ? 'Racks are running below capacity. Check heat, cabling and service roads.' :
      'Hall racks deliver '+percent(score)+'% of rated capacity on average.'
    add(score,prefix+issue,'Check hall','engineer',t.off||t.hot?'critical':t.lost||score<95?'recommended':'info')
  }
  if(s.fleet?.sites.length){
    const stock=inventory(s)
    for(const site of s.fleet.sites){
      const t=siteStats(s,site,stock)
      if(!t.count) continue
      const score=100*t.delivered
      const why=t.heat>t.cooling?'Add cooling for peak demand.':t.peak>t.grid+t.generated?'Power supply is too low.':
        t.staffing<1?'Add crew to cover every rack.':site.health<85?'Check maintenance.':'Power, cooling and staffing are sufficient.'
      add(score,site.name+' delivers '+percent(score)+'% of rated output. '+why,'Regional sites','fleet',score<60?'critical':score<90?'recommended':'info')
    }
  }
  const weakest=parts.sort((a,b)=>a.score-b.score)[0]
  const urgent=parts.sort(byPriority)[0]
  if(s.effects.outage){
    const days=Math.max(1,s.effects.outage-s.day)
    const interrupted=urgent?.urgency==='critical'||m.demand>m.tokens
    return area('Infrastructure',weakest?.score??null,'The grid is down. Keep your racks. Power should return in '+days+' game day'+(days===1?'':'s')+'.','Check backup power','engineer',interrupted?'critical':'recommended')
  }
  if(s.works?.crisis) return area('Infrastructure',weakest?.score??null,s.works.crisis,'Review incident','manager','critical')
  if(!urgent) return area('Infrastructure',null,'No installed equipment to check yet. Compare your first rack plan before buying.','See a plan','engineer')
  return {...urgent,score:weakest.score,why:urgent===weakest?urgent.why:urgent.why+' Weakest output · '+weakest.score+'%.'}
}

function technology(s:GameState,m:Stats) {
  if(s.training&&!m.trainingCompute) return area('AI technology',0,'Training has stalled. Give your model some processing power to continue.','Adjust capacity','models','recommended')
  if(!s.liveId){
    if(s.models.length)return area('AI technology',null,s.launch?'Launch planned for day '+s.launch.day+'.':'Your model is ready. Make it public to enter the rankings.','See models','models')
    return s.training ? area('AI technology',null,'Your first model is '+Math.floor(s.training.progress)+'% trained. Let the clock run.','Check progress','models') :
      area('AI technology',null,'Train your first model when processing power is available.','Quick create','quick')
  }
  const best=s.rivals.reduce((v,r)=>Math.max(v,r.scores.elo),Math.max(1,m.live.scores.elo))
  const score=100*m.live.scores.elo/best
  if(m.memory<m.requiredMemory){
    return area('AI technology',score,'Your live model needs '+num.format(m.requiredMemory-m.memory)+' GB more memory for full speed. Compare smaller models.','See models','models','recommended')
  }
  const why='Your live model ranks #'+m.rank+' with '+num.format(m.live.scores.elo)+' Arena points. The top score is '+num.format(best)+'.'
  return area('AI technology',score,why,'Compare models','models',score<70?'recommended':'info')
}

function customers(s:GameState,m:Stats) {
  if(!s.liveId||!m.demand)return area('Customers',null,s.liveId?'No incoming requests yet. Review your subscription tiers.':'Release a public model to start serving users.',s.liveId?'Review plans':'See models',s.liveId?'finance':'models')
  const gap=m.demand-m.tokens
  const why=gap>0?'You can answer '+Math.floor(m.uptime*10)/10+'% of demand. Shift more power to customers or expand capacity.' :
    'Every request is covered. You have '+num.format(Math.floor((m.tokens/m.demand-1)*100))+'% spare capacity above demand.'
  // Avoid promising 100% coverage when a small but costly SLA gap remains.
  return area('Customers',gap>0?Math.min(99,m.uptime):100,why,'Review split','global',gap>0&&(m.uptime<95||m.penalties>0)?'critical':m.tokens<m.demand*1.1?'recommended':'info')
}

function team(s:GameState) {
  let count=s.staff.length
  let total=s.staff.reduce((sum,p)=>sum+p.morale,0)
  const specialist=s.staff.some(p=>p.morale<70)
  let tired=false
  for(const t of s.discovery?.teams??[]){
    count+=t.count
    total+=t.morale*t.count
    if(t.count&&(t.fatigue>55||t.morale<70))tired=true
  }
  if(!count)return area('Team',null,'No specialists or Discovery staff yet. Check salaries before your first hire.','See candidates','team')
  const score=total/count
  if(s.poach) return area('Team',score,'A rival made a job offer. Review it before day '+s.poach.deadline+'.','Review offer','team','critical')
  if(tired)return area('Team',score,'A Discovery team needs rest. Try a Recovery shift to improve morale and fatigue.','Open Discovery','discovery','recommended')
  return area('Team',score,specialist?'A specialist has low morale. Check the monthly cost of a raise.':'Average morale across '+count+' specialist and Discovery staff.','See staff','team',specialist?'recommended':'info')
}

function marketing(s:GameState) {
  const profiles=Object.values(s.social.channels).filter(c=>c.account)
  if(!s.liveId&&!profiles.length)return area('Marketing',null,'Your company can open a social account before launch.','Set up social','social')
  const score=s.social.reputation
  const why=!profiles.length?'No social profiles yet. Create one and share a demo of your model.':
    score<60?'Your reputation needs work. Respond to criticism and check service before buying ads.':
    'Your public reputation is '+percent(score)+' out of 100. Compare signups with follower growth.'
  const delegate=profiles.length&&unlocked(s,'marketing')&&score>=60
  return area('Marketing',score,why,delegate?'View marketing':'Open social',delegate?'marketing':'social',score<60||!profiles.length?'recommended':'info')
}
function byPriority(a:HealthArea,b:HealthArea){
  return priority[a.urgency]-priority[b.urgency]||Number(b.active)-Number(a.active)||a.score-b.score
}

/** An advisory mean. Unstarted departments don't penalize a first-day company. */
export function health(s:GameState,m:Stats){
  const areas=[finances(s,m),infrastructure(s,m),technology(s,m),customers(s,m),team(s),marketing(s)].sort(byPriority)
  const active=areas.filter(a=>a.active)
  const score=percent(active.reduce((sum,a)=>sum+a.score,0)/active.length)
  return {score,areas}
}
