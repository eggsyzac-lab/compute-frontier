import type { GameState, Stats, Action } from '../sim/types'
import { terms } from '../commissions/terms'
import { inspect, record } from '../commissions'
import { peak } from '../progression'
import { stages } from '../campaign'
import { health } from './health'
import { optIn } from './state'

export type Route45 = 'coach'|'engineer'|'quick'|'executives'|'inbox'|'assistance'|'health'|'office45'|'ai45'|'business45'|'world45'
export const routes:Record<Route45,[string,string]>={
  coach:['First year','82'],engineer:['Smart build','88'],quick:['Quick create','89'],executives:['Executives','90'],
  inbox:['Inbox','93'],assistance:['Play style','83'],health:['Health','86'],office45:['Company','84'],
  ai45:['AI models','89'],business45:['Business','92'],world45:['World','95']
}
export const lessons=[
 ['First client','commissions','Check the setup fee and the deadline. Sign Bluewake before installing a rack.'],
 ['First rack','engineer','Preview a wired rack at headquarters. Check its cost, then confirm.'],
 ['First model','quick','Pick a purpose, name the model and choose a budget. Start small.'],
 ['First launch','models','Wait for training to finish. Send capacity to customers before going live.'],
 ['Read the books','finance','Look at monthly profit. Revenue pays the bills first. Keep enough cash for slow months.'],
 ['Meet the team','team','Compare salary and skill. Hiring can wait if the monthly cost would put you in debt.'],
 ['Listen to customers','social','Check public reactions. A social profile lets you announce a release.'],
 ['Watch demand','health','Check reliability. Slow service can cost subscribers even when your model is excellent.'],
 ['Delegate a job','executives','Inspect one executive’s spending limit. Leave Manual on for decisions you want to make.'],
 ['Try a discovery','discovery','Compare research cost and duration. Start a project only when you can afford it.'],
 ['Plan expansion','fleet','Compare local costs and demand before opening another site. Only you can approve it.'],
 ['Year in review','inbox','Compare your last two reports. Are users and profit growing together?'],
] as const
export function visitLesson(s:GameState,dest:string) {
  if(!s.guidance?.tutorial)return
  const index=lessons.findIndex(x=>x[1]===dest)
  if(index>=4 && s.day-s.guidance.start>=30*(index-3))s.guidance.lessons|=1<<index
}
export function lessonDone(s:GameState,m:Stats,i:number) {
  if(i===0)return !!s.commissions||!!m.rawCompute||!!s.liveId
  if(i===1)return !!m.rawCompute||!!s.liveId
  if(i===2)return !!s.models.length||!!s.training
  if(i===3)return !!s.liveId
  return !!((s.guidance?.lessons??0)&(1<<i))
}
export function debut(s:GameState):Action[]{
  const model=s.models.at(-1)
  return model?[{type:'allocate',value:0},{type:'launch',plan:{id:model.id,day:s.day,price:20,budget:0,access:'commercial',pitch:'Meet '+model.name+'. Try our first public model.'}}]:[]
}
export function reviewDay(s:GameState){
  const age=s.day-(s.guidance?.start??1)
  return Math.min(365,Math.max(0,age))
}
export function nextGoal(s:GameState,m:Stats,check=health(s,m)){
  const item=(heading:string,detail:string,label:string,dest:string,chapter='82')=>({heading,detail,label,dest,chapter})
  const crisis=check.areas.find(a=>a.urgency==='critical')
  if(s.discovery?.crisis)return item('Incident to review','Decide how to respond before resuming time.','Review incident','events','20')
  if(crisis)return item('Check '+crisis.title.toLowerCase(),crisis.why,crisis.action,crisis.dest,'86')
  const job=s.commissions?.order
  if(job&&job.status!=='live')return item(job.status==='paid'?'Your client paid you':'Client report ready','File the report to close the job and see the next offer.','File report','file','4')
  if(job?.client===0){
    const details=inspect(s,job,m)
    if(!details.ok)return item('Connect a server rack','Install a new wired rack for the ferry terminal.','Review rack','engineer','88')
    return item('Keep the ferry online',job.days+' of '+terms(job).goal+' days served. Run the clock to finish the job.','Run at 1×','clock','4')
  }
  if(job?.client===1&&inspect(s,job,m).ok)return item('Review in progress','Hillcrest is checking your model. Run the clock until the client pays.','Run at 1×','clock','5')
  if(s.training)return m.trainingCompute?
    item('Training '+s.training.name,Math.floor(s.training.progress)+'% done · About '+m.daysLeft+' days left. Run time to finish.','Run at 1×','clock','12'):
    item('Training is waiting','Give some capacity to training or add equipment.','Open Models','models','11')
  if(s.launch)return item('Your launch is booked','Run until day '+s.launch.day+' to meet your customers.','Run at 1×','clock','8')
  if(!m.rawCompute&&!s.liveId&&!s.models.length&&!s.commissions&&s.day<7&&s.cash>=1500)
    return item('Earn your first $1,650','A ferry operator needs a server. Sign the job before buying your rack.','Review offer','commissions','3')
  if(!m.rawCompute)return item('Get a server running','Check power and cooling first. Smart build can connect a rack for you.','Smart build','engineer','87')
  if(!s.models.length){
    if(job?.client===1)return item('Train for Hillcrest',terms(job).specialty+' model due by day '+terms(job).due+'. Check the finish date and add the starter rig if needed.','Quick create','quick','89')
    if(record(s,0).wins&&!job&&!record(s,1).wins&&!record(s,1).losses&&s.day<26)
      return item('Get paid to train','Hillcrest needs a Language model. Review the client offer or go straight to Quick create.','Review offer','commissions','5')
    return item('Name your first AI','A small Language model is a good place to start. Check the quote before training.','Quick create','quick','89')
  }
  if(!s.liveId)return item('Ready to launch','Give all GPUs to customers and release '+s.models.at(-1)!.name+' commercially today. Pro costs $20 per month. No ad spend.','Launch now','debut','8')
  const age=reviewDay(s)
  const lesson=lessons.findIndex((_,i)=>i>=4&&age>=30*(i-3)&&!lessonDone(s,m,i))
  if(s.guidance?.tutorial && lesson>=4 && age<365){
    const [title,dest,detail]=lessons[lesson]
    return item(title,detail,'Show me',dest)
  }
  if(s.guidance?.tutorial&&age===365)return item('First year complete','Compare your reports and choose a goal for year two.','Review my year','inbox','93')
  const stage=s.campaign?.stage??0
  if(peak(s)>=1e9||s.cash>=1e12)return item('Your next frontier','Your company can finance major projects. Compare power, capacity and risk before committing.','Review projects','projects','75')
  if(s.guidance?.tutorial&&age<365){
    const day=s.guidance.start+Math.min(365,age>=270?365:30*(Math.floor(age/30)+1))
    return item('Your service is live','Next check-in on day '+day+'. Keep time moving and watch monthly profit.','Run at 1×','clock')
  }
  return item(stages[stage][0],stages[stage][1],'View milestones','milestones','95')
}
export function startTutorial(s:GameState){
  const g=optIn(s)
  g.tutorial=true
  if(s.day-g.start>=365){g.start=s.day;g.lessons=0}
}
