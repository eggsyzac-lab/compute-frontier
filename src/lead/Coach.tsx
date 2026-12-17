import type {GameState,Stats} from '../sim/types'
import {inspect,record} from '../commissions'
import {peak} from '../progression'
import {BookOpen,Compass,ChevronRight} from 'lucide-react'
import type {Navigate} from '../campus/Desk'

type Coaching = { id:string; headline:string; help:string; topic:string; key:Parameters<Navigate>[0] }
export function nextStep(s:GameState,m:Stats): Coaching | null {
 const item=(id:string,headline:string,help:string,topic:string,key:Coaching['key']):Coaching=>({id,headline,help,topic,key})
 const job=s.commissions?.order
 if(s.cash<0)return item('debt','Check your cash','Open Finance. Cut expenses or review emergency funding before buying equipment.','9','finance')
 if(s.liveId&&m.uptime<99)return item('load','Protect your customers','Open Global. Give more capacity to inference or check Auto split.','11','global')
 if(job && job.status!=='live')return item('file','File the client report','Open Commissions and tap File report. A successful job has already paid you.','4','commissions')
 if(job?.client===0){
   const result=inspect(s,job,m)
   if(!result.ok)return item('rack','Connect a new rack',result.detail+'. Review the hall quote. Look for a positive CU change, then Confirm.','4','works')
   return item('wait','Serve the ferry terminal','Run at 1×. Watch the days served below. When Result appears, pause and file the report.','4','commissions')
 }
 if(s.training) return m.trainingCompute?item('wait','Keep the clock running','1× advances one game day every four seconds. Watch training progress in Models.','12','models'):item('train','Give the model some GPUs','Increase Training in Models. If Auto split is full, check customer demand.','11','models')
 if(s.launch)return item('wait','Launch is scheduled','Let the clock run until your release day. Check capacity in Global.','8','global')
 if(s.models.length&&!s.liveId)return item('launch','Release your first AI','Models → Plan launch. Choose Commercial and set Inference to 100% before you launch.','8','models')
 if(s.liveId){
   if((s.campaign?.stage??0)>1 || peak(s)>10000)return null
   return item('review','Check your first sales','In Finance compare Revenue with Net income. Next goal, 10,000 core users and a profit.','9','finance')
 }
 if(!job && !s.commissions&&!m.rawCompute && s.day<7)return item('first','Earn your first $1,650','Sign Bluewake Ferries in Commissions before buying a rack. It pays after four days of service.','3','commissions')
 if(!job&&record(s,0).wins&&!record(s,1).wins&&!record(s,1).losses&&!s.models.length&&s.day<26)
   return item('stars','Get paid for training','Sign Hillcrest Observatory before finishing your first model. Then install the Lab rig.','5','commissions')
 if(m.rawCompute<8 && s.cash>=1434 && !s.hardware.some(h=>h.kind==='rig'))
   return item('rig','Add the $1,200 rig','Open Lab → Build → Compute. Install the discounted Consumer rig once. It speeds up training.','6','lab')
 if(!m.rawCompute)return item('rig','Start with a Lab rig','Open Lab → Build → Compute and check the cost of your first Consumer rig.','6','lab')
 return item('train','Train a Language model','Open Models, name your AI and keep 7B Dense. Check the quote, start training and resume time.','7','models')
}

export function Coach({s,m,nav}:{s:GameState;m:Stats;nav:Navigate}){
 const mode=s.journey?.mode??'Expert'
 if(mode==='Expert')return null
 const step=nextStep(s,m)
 if(!step || mode==='Experienced'&&!['load','debt','file','launch'].includes(step.id))return null
 return <div className="guide-note">
   <button className="guide-lesson" onClick={()=>nav(step.key,step.id==='rack'?'rack':undefined)}>
    <span><Compass size={15}/> {step.headline}<ChevronRight size={16}/></span>
    <small>{step.help}</small>
   </button>
   <button aria-label="Read this lesson" onClick={()=>nav('academy',step.topic)}><BookOpen size={17}/></button>
 </div>
}
