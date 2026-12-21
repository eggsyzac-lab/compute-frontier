import type { GameState, ModelConfig, Stats } from '../sim/types'
import { buildingStarter, buildCost, trainCost, stats, trainDays, planPrices, operating } from '../sim/metrics'
import { reason } from '../sim/commands'
import { catalog, technologies, science, parameters } from '../sim/data'
import { getWorks } from '../works/site'
import { price, siteStats, type Site } from '../fleet'
import { terms } from '../commissions/terms'
import { inspect } from '../commissions'
import { scenarios, stages, reached } from '../campaign'
import { CEO_REVENUE_PERCENT, MAX_CEO_SALARY, countryById, valuation } from '../business'
import { unlocked } from '../progression'
import { health } from '../guided/health'
import { nextGoal } from '../guided/year'

const n = (v:number) => v.toLocaleString('en-US',{maximumFractionDigits:2})
const usd = (v:number) => (v < 0 ? '−' : '')+'$'+n(Math.abs(Math.round(v)))
const pct = (v:number) => n(Math.floor(v*100)/100)+'%'

interface Action { label: string; dest: string }
export type Insight = {
  heading: string
  advice: string
  why: string
  action: Action
  chapter: string
  warning: boolean
}
function note(heading:string,advice:string,why:string,label:string,dest:string,chapter:number,warning=false):Insight {
  return {heading,advice,why,action:{label,dest},chapter:String(chapter),warning}
}

export const topics = {
  today: 'What should I do next?',
  health: 'How healthy is my company?',
  coach: 'Can you guide my first year?',
  engineer: 'Can you help fix my racks?',
  quick: 'Can we create a model quickly?',
  executives: 'Who can run things for me?',
  inbox: 'What needs my attention?',
  assistance: 'Can I change my play style?',
  practice: 'Can I practice safely?',
  points: 'How can I reach 5T?',
  relaxed: 'How does Relaxed work?',
  outage: 'Why is the power circuit offline?',
  identity: 'Can I change my logo or company brand?',
  media: 'How do I host a developer conference?',
  trials: 'How can I train a 1Q model?',
  investment: 'Where can I build an orbital data center?',
  capacity: 'Why are users leaving?',
  money: 'Am I losing money?',
  buy: 'Which GPU should I buy?',
  site: 'Can I afford a new site?',
  training: 'How do I train a model?',
  salary: 'How much can I pay myself?',
  stage: 'What is my next milestone?',
  growth: 'How do I grow faster?',
  facilities: 'Where is the data center?',
  heat: 'Why are machines slowing?',
  team: 'Who should I hire?',
  manager: 'Who is spending money?',
  contracts: 'How do I win contracts?',
  recovery: 'How do I protect my save?',
  rank: 'What is my company worth?',
  research: 'How do I research upgrades?',
  devices: 'Can I make phones?',
  funding: 'How do I raise money?',
  production: 'How do I design a chip?',
  jobs: 'How do I finish a brief?',
  dispatch: 'How do outside jobs work?',
  tour: 'Can I walk around?',
  glossary: 'Explain the terms',
  help: 'What can I ask?',
} as const
export type Topic = keyof typeof topics

export const glossary = [
  ['AGI','Artificial general intelligence. In the game you work through four research studies and then qualify for university trials.',55],
  ['API','An interface that lets another company send requests to your model. Each API contract adds to your load.',24],
  ['Cash reserve','Money your managers must leave untouched when buying equipment. Regular bills may still reduce your balance.',90],
  ['CU','Compute units measure your processing power. You can split shared CU between training and serving customers.',11],
  ['CUDA','Engineering skill that improves serving speed and reduces memory overhead. Check Staff for CUDA engineers.',14],
  ['Dense','A model that uses all its parameters for each answer. Try this setting on a first 7B run.',7],
  ['Elo','A score for head-to-head model comparisons. A higher score helps you climb the Arena ranking.',13],
  ['GPU','A processor that can do many calculations at once. GPUs do the work behind training and customer responses.',6],
  ['Inference','Running a trained model to answer customer requests. More capacity here can help keep users online.',11],
  ['IPO','An initial public offering lists your company and issues shares to investors. You give up some ownership.',30],
  ['MoE','Mixture of experts. Each request activates part of a model, reducing computing work compared to a dense model.',13],
  ['Monthly net','What is left after monthly costs. A negative number means your company is losing money before one-time purchases or funding.',9],
  ['MRR','Monthly recurring revenue. This is the income your current customers and other repeat business bring in before costs.',9],
  ['MW','A megawatt equals 1,000 kilowatts. Compare peak power with available supply before ordering machines.',17],
  ['Parameters','The adjustable values inside an AI model. 7B means seven billion values and 5T means five trillion. Larger sizes take more computing power.',13],
  ['PUE','Power usage effectiveness. Divide total facility power by computing equipment power. A result near 1 means less overhead.',17],
  ['RLHF','Reinforcement learning from human feedback. This post-training step improves safety and is required for AGI studies.',7],
  ['Runway','How long your cash will last at the current loss rate. One game month is 30 days. A new purchase changes the estimate.',92],
  ['SLA','A service level agreement promises a customer a minimum level of service. Missing it can cost you a penalty.',24],
  ['Tokens/s','Tokens per second measure how quickly the company can generate chunks of output. Compare this supply with demand.',11],
  ['Training','Building a new model with data and compute. After training, plan a public launch to make the model available to subscribers.',7],
  ['Uptime','The share of customer demand you can serve. Supplying 8,000 of 10,000 requested tokens per second gives 80% uptime.',11],
  ['VRAM','The fast memory GPUs use to hold your model. If available memory falls short, inference slows down.',14],
] as const

// Only map local questions to known calculations. Unknown prompts stay on the device.
const rules: [RegExp, Topic][] = [
  [/\b(health(y)?|company score|diagnos\w*|how (am i|are we) doing)\b/,'health'],
  [/\b(first (year|steps?)|show me how|tutorial\w*|coach|walkthrough|i(['’]m| am) (lost|confused)|overwhelm\w*)\b/,'coach'],
  [/\b(quick (create|model|training|start)|simple model|easy model|auto train)\b/,'quick'],
  [/\b(smart build|power cable|network cable|connections?|wiring|fiber|fibre|offline (rack|server)s?)\b|\b(offline|disconnected|fix|broken|repair|demolish|build)\b.*\b(rack|server|hall)s?\b|\b(rack|server|hall)s?\b.*\b(offline|disconnected|broken|repair)\b/,'engineer'],
  [/\b(autopilot|auto pilot|manage my company|executives?|coo|cto|cfo|cmo|chro|chief|run (it|my company|things) for me)\b/,'executives'],
  [/\b(inbox|notifications?|alerts?|report(s)?|attention)\b/,'inbox'],
  [/\b(practi[sc]e|try safely|test (bed|company))\b/,'practice'],
  [/\b(relaxed|safety net|easier money|no bankruptcy)\b/,'relaxed'],
  [/\b(play style|difficulty|plain english|help level|beginner|standard mode|expert mode|easier)\b/,'assistance'],
  [/\b(5[ ]?t|5 trillion|five trillion|research (points?|skill|score)|raise research|more research|increase (my )?research)\b/,'points'],
  [/\b(outages?|blackouts?|grid failure|power circuit|power cut|power offline|backup power|generator|no power|panel offline)\b/,'outage'],
  [/\b(branding|logo|rebrand|brand|website|chatbot|slogan|rename my company)\b/,'identity'],
  [/\b(conference|sponsorship|keynote|social desk|relay)\b/,'media'],
  [/\b(1q|250t|500t|university|quadrillion|trials)\b/,'trials'],
  [/\b(orbital|quantum campus|frontier projects|fusion|meridian)\b/,'investment'],
  [/\b(help|examples?|questions?)\b/,'help'],
  [/\b(what|how|why)\b.*\b(unlock|reach)\b.*\b(milestones?|features?|level|progress)\b/,'stage'],
  [/\b(release|train|build|publish|launch|make|improve|upgrade)\b.*\b(model|7b|70b|400b)\b/,'training'],
  [/\b(what next|what (should|can|do) i do|today|next step|priority|priorities|begin|start playing|do next|do now|where do i start)\b/,'today'],
  [/\b(transfer|import|export|backup|back up|save|recover|delete|lost my|saved|restore)\b/,'recovery'],
  [/\b(salary|pay myself|founder|ceo pay|wallet|pay me|car|house|personal)\b/,'salary'],
  [/\b(approvals?|managers?|automation|delegate|spending|auto build)\b/,'manager'],
  [/\b(buy|afford|open|new|expand|next|cost|price|another|second)\b.*\b(sites?|campus|data ?cent(?:er|re)s?|branches)\b|\b(regional sites?|campuses)\b/,'site'],
  [/\b(walk|tour|visit|move around)\b/,'tour'],
  [/\b(virality|marketing|social|growth|advertis\w*|ads|promot\w*|grow|followers|gain|more users|increase users)\b/,'growth'],
  [/\b(valua\w*|worth|biggest|leaderboard|rank\w*|trillion|rivals?)\b/,'rank'],
  [/\b(commission\w*|ferr\w*|bluewake|brief|hillcrest|radio|observatory)\b/,'jobs'],
  [/\b(dispatch|annex|jobs?|outside|lanes?)\b/,'dispatch'],
  [/\b(contracts?|enterprise|clients?|deals?|api|sla|integrat\w*|bids?)\b/,'contracts'],
  [/\b(ipo|funding|stocks?|invest\w*|loan|raise money|equity|public offering|board)\b/,'funding'],
  [/\b(phone\w*|smartphone\w*|laptop\w*|devices?|electronics)\b/,'devices'],
  [/\b(silicon|chips?|fab|processors?)\b/,'production'],
  [/\b(research|quantization|fp8|int4|decoding|patents?|discovery)\b/,'research'],
  [/\b(hire|hiring|staff|team|employees?|engineers?|recruit\w*|salesperson|poach\w*)\b/,'team'],
  [/\b(heat\w*|overheat\w*|cool\w*|power|slow|slowing|electricity|pue|fans?|fault\w*|broken|repair\w*|temp\w*|throttl\w*)\b/,'heat'],
  [/\b(gpu\w*|hardware|upgrade|h100|b200|buy|rigs?|server racks?)\b/,'buy'],
  [/\b(data ?cent(?:er|re)s?|lab|buildings?|offices?|rooms?|where|hall)\b/,'facilities'],
  [/\b(money|budget|expens\w*|costs?|profit\w*|broke|cash|bankrupt\w*|debt|payroll|mrr|revenue|income|losses)\b/,'money'],
  [/\b(unlock\w*|level|stages?|milestones?|career|goals?|objectives?|progress|next|challenge)\b/,'stage'],
  [/\b(uptime|service|subscribers?|customer\w*|users?|churn|leav\w*|traffic|inference|capacity|overload\w*|demand|tokens?|shortfall|losing)\b/,'capacity'],
  [/\b(live|train\w*|run|model\w*|learn\w*|loss|launch\w*|publish|release|7b|70b|400b)\b/,'training'],
  [/\b(glossary|explain|dictionary|terms?|words?)\b/,'glossary'],
]
export function matchQuestion(question:string):{key:Topic;term?:number}{
  const text = question.trim().toLowerCase().replace(/[?!.,]+$/,'')
  if(!text) return {key:'today'}
  const exact=(Object.keys(topics) as Topic[]).find(key=>topics[key].replace(/\?$/,'').toLowerCase()===text)
  if(exact) return {key:exact}
  const definition = text.replace(/^(what (does|is|are)|explain|define|meaning of|what['’]s|tell me about) (an? |the )?/,'')
    .replace(/ (mean|stand for|meaning)$/,'').replace(/^(t\/s|tokens|tokens per second)$/,'tokens/s')
  const term = glossary.findIndex(([word])=>word.toLowerCase()===definition)
  if(term>=0) return {key:'glossary',term}
  return {key:rules.find(([pattern])=>pattern.test(text))?.[1] ?? 'help'}
}

const starter:ModelConfig = {
  name: 'Example',size:'7B',architecture:'Dense',mix:{web:35,code:35,books:20,synthetic:10},
  lr:1,rlhf:true,specialty:'Language'
}

function commission(s:GameState,m:Stats) {
  const job=s.commissions?.order
  if (!job) return note('Choose one client brief','Open Commissions and check the setup fee before accepting. For a ferry brief, sign before adding the rack. For the observatory, sign before the model finishes.',
    'A brief pays once. Only a new rack on the Data center floor counts for ferries. A Lab rig helps with training. Radio uses live inference.',
    'Read briefs','commissions',3)
  const t=terms(job)
  if(job.status!=='live')return note('File your report',job.status==='paid' ? t.title+' paid '+usd(t.amount)+'. The deposit is already in company cash.' : t.title+' closed without payment. Review the report before choosing another brief.',
    'Only one commission can be open. Filing frees up that slot.','See report','commissions',4)
  const check=inspect(s,job,m)
  const hint=[
    'Install a new Data center rack on a striped row. The hall needs '+n(t.cu*.9)+' CU in total.',
    'Complete a new '+t.specialty+' model of at least '+t.size+' and allow time for review.',
    'Launch a public model and maintain at least '+t.sla+'% uptime.',
  ][job.client]
  return note(t.title+' · '+job.days+'/'+t.goal+' days',check.ok ?
    'On target. Resume time for '+(t.goal-job.days)+' more qualifying game days.' : hint,
    check.detail+'. You have '+(t.due-s.day)+' days left. Each successful day counts, even if interrupted.',
    check.ok?'See brief':check.next==='works'?'Data center':'Open models',check.ok?'commissions':check.next,job.client===1?5:4,!check.ok)
}

function capacity(s:GameState,m:Stats):Insight {
  if(!s.liveId) return note('No public service yet','You need a public model for subscribers. '+(s.models.length?'Choose a trained model in Library, then Plan launch → Commercial.':'Train a 7B Language model first.'),
    'Without active requests, the meter reads 100% uptime even if you have no customers. A private launch keeps the public service unchanged.',
    'Open models','models',8)
  const gap=m.demand-m.tokens
  const short=m.requiredMemory-m.memory
  const load=n(m.tokens)+' t/s supplied for '+n(m.demand)+' requested.'
  const grace=(s.campaign?.importedUntil??0)-s.day
  if(gap>0) {
    const full=s.allocation ? stats({...s,allocation:0}).tokens : m.tokens
    const fix=full>=m.demand ? 'Set training to 0% for now. That projects '+n(full)+' t/s for customers.' :
      short>0 ? 'The live model needs '+n(short)+' GB more memory. Try a smaller model or research quantization.' :
      m.reservedCompute>0 ? 'Dispatch is borrowing '+n(m.reservedCompute)+' CU. Review that reservation before buying more GPUs.' :
      (full>m.tokens?'Even with training at 0%, the gap is '+n(m.demand-full)+' t/s. ':'')+'Compare temporary Cloud rentals in Regional sites.'
    const dest=full>=m.demand?'global':short>0?'models':m.reservedCompute>0?'infra':'fleet'
    return note(n(gap)+' t/s short',fix,load+' Lost service can drive people away and trigger contract penalties. '+
      (grace>0?grace+' days of Classic transfer protection remain.':'Keep extra capacity for a surge.'),
      dest==='global'?'Review split':dest==='models'?'Models':dest==='infra'?'Dispatch':'Regional sites',dest,11,true)
  }
  const headroom=Math.ceil(m.demand*11/10)-m.tokens
  return note('Demand is covered',load+' '+(headroom>0?'Add '+n(headroom)+' t/s for a 10% buffer before advertising.':
    'If signups fall, compare your Pro price of '+usd(planPrices(s).pro)+' with rivals and read Mentions for complaints.'),
    'Uptime is '+pct(m.uptime)+' right now. Earlier outages, pricing and competition can still affect retention. Closing a subscription tier removes its users.',
    headroom>0?'Review split':'Read social',headroom>0?'global':'social',10)
}

function finance(s:GameState,m:Stats) {
  if(!s.liveId&&!m.mrr&&m.net>=0) return note('No recurring revenue yet','Aim for your first public launch. One-time commissions can help cover setup costs along the way.',
    'Cash pays for purchases now. MRR estimates your revenue for a month. Net income is what remains after running costs.','Open models','models',9)
  const costs:[string,number][]=[
    ['Payroll',m.payroll],['Global operations',m.expansionExpenses],['Service penalties',m.penalties],
    ['Power and fuel',m.utility],['Maintenance',m.upkeep],['Distribution',m.distribution],['Tax',m.tax],
  ]
  const [item,cost] = costs.sort((a,b)=>b[1]-a[1])[0]
  const days = m.net<0 ? Math.floor(Math.max(s.cash,0)*30/-m.net) : Infinity
  const tail=m.net<0?'At this rate cash covers roughly '+n(days)+' days.':'Check purchases, loan principal and one-time transactions if cash fell.'
  const budget=(m.net<0?'Losing ':'Earning ')+usd(Math.abs(m.net))+' per month'
  return note(m.net===0?'Breaking even':budget,
    (cost ? item+' is the largest monthly cost at '+usd(cost)+'. ':'')+tail,
    'Monthly revenue is '+usd(m.mrr)+'. About '+usd(m.net/30)+' settles each day before one-time transactions.'+
    (m.penalties>0?' Restore uptime to reduce penalties.':' Inspect the breakdown in Overview.'),
    'See finances','finance',9,m.net<0)
}

function buy(s:GameState,m:Stats) {
  const cost=buildCost(s,'rig')
  if(buildingStarter(s) && !s.models.length) return note('Start with the Lab rig',
    'Lab → Build → Compute has a '+usd(cost)+' Consumer rig with 10 CU and 48 GB.'+(cost<=s.cash?' Install it for the first model.':' Earn another '+usd(cost-s.cash)+' before buying it.'),
    'For a first ferry contract use a hall rack instead. Sign the brief first, then choose Data center → Preview rack. The Lab rig alone cannot satisfy it.',
    cost<=s.cash?'Visit Lab':'Commissions',cost<=s.cash?'lab':'commissions',6)
  if(m.fleetSites>0 || s.hardware.length>=24) {
    const constrained = s.fleet?.sites.find(site=>siteStats(s,site).delivered<.98)
    return note(constrained?'Inspect '+constrained.name:'Compare bulk GPU orders',
      constrained?'Open Regional sites. Check grid supply, cooling, health and crew coverage. A single crew supports 25 racks.':
      'Use Regional sites to compare GPU orders. Choose Inference for customer load, Training for future models or Shared to follow your split.',
      'Projected output accounts for the support equipment at the site. Check power and crew costs as well as GPU price.',
      'Regional sites','fleet',25)
  }
  const kind=(['b200','h100','rig'] as const).find(k=>!reason(s,{type:'build',kind:k}) && s.cash-buildCost(s,k)>=Math.max(0,-m.net))
  if(!kind) return note('Hold off on a Lab upgrade','Preserve one month of operating losses before buying. A Consumer rig costs '+usd(cost)+' right now. Check the smaller rack quotes in the Data center.',
    'An H100 or B200 in the Lab needs a working InfiniBand switch. A B200 also needs a liquid chiller.','Compare racks','works',15)
  const gpu=catalog[kind]
  const trial=stats({...s,hardware:[...s.hardware,{id:s.nextId,kind,slot:0,health:100,fault:null,starter:kind==='rig'&&buildingStarter(s)}]})
  const risk=trial.temp>47||trial.power>trial.powerCap
  return note(risk?'Prepare the Lab first':'Compare the '+gpu.name,
    'A '+gpu.name+' costs '+usd(buildCost(s,kind))+'. At the current split the Lab would reach '+n(trial.temp)+'°C and draw '+n(trial.power*1000)+' kW.',
    risk?'Add cooling or power before purchase, or use a wired hall bay.':'This quote leaves one month of current losses covered. Check full-load cooling before training. A switch unlocks larger Lab GPUs.',
    'Visit Lab','lab',17,risk)
}

function newSite(s:GameState,m:Stats) {
  const country=s.founder.country
  const cost=price(s,country,0)
  const site:Site={id:s.fleet?.next??1,country,tier:0,health:100,name:'Quote',route:'auto',lots:[{id:'b200',count:1}],
    crews:1,substation:0,cooling:0,solar:0,wind:0,fusion:0}
  const expenses=siteStats(s,site).expenses
  const remaining=s.cash-cost
  const after=remaining+m.net-expenses
  return note(remaining<0?'Short by '+usd(-remaining):after<0?'Wait before opening':'Within reach at home',
    'A small campus in '+countryById(country).city+' costs '+usd(cost)+' now, with about '+usd(expenses)+' in monthly site expenses.',
    'This includes a B200 and crew. '+(remaining<0?'You have '+usd(s.cash)+' available.':
      'Cash after purchase would be '+usd(remaining)+'. After a month at the current net rate, less estimated site expenses, projected cash is '+usd(after)+'.')+' Excludes new sales, tax changes and one-time payments.',
    'Review sites','fleet',25,remaining<0||after<0)
}
function training(s:GameState,m:Stats) {
  if(!m.rawCompute) return buy(s,m)
  if(!m.compute && m.reservedCompute) return note('Dispatch has the GPU pool',
    'Check active jobs and lower their shared reservation if you can still meet their deadlines.',
    'Dispatch is reserving '+n(m.reservedCompute)+' CU. An empty job queue releases its reservation.','See Dispatch','infra',23,true)
  const run=s.training
  if(run){
    const title=run.name+' · '+Math.floor(run.progress)+'%'
    if(!m.trainingCompute) return note('Training needs capacity',
      s.frontier?.auto?'Auto split is protecting customers. Increase output or use a dedicated training site.':'Raise the training share in Models. Check the effect on live uptime first.',
      title+'. Training requires active compute. Canceling loses progress and the data fee.','Open models','models',11,true)
    return note(title,(run.lr>1.2?'Lower the learning rate to 1.2× or less to avoid spikes. ':'')+
      'About '+n(m.daysLeft)+' game days remain at '+n(m.trainingCompute)+' training CU.',
      'Launch from Models when the run finishes. Training alone keeps the new model private.','View training','models',12)
  }
  if(s.launch) return note('A launch is scheduled','Check the plan in Models. There are '+n(Math.max(0,s.launch.day-s.day))+' game days to go.',
    'A private demo leaves public access unchanged. Canceling returns only part of the marketing budget.','Review plan','models',8)
  if(!s.liveId && s.models.length)return note('Your model is ready','In Models → Library choose a trained model, Plan launch, then Commercial. Set Inference to 100% for this first release.',
    'Your first public launch can attract organic viewers even at zero ad spend. Return to the campus and resume time to see signups.','Plan launch','models',8)
  const fee=trainCost(starter,s)
  const days=trainDays(s,starter)
  const time=Number.isFinite(days)?'About '+n(days)+' days at this split.':
    s.frontier?.auto?'Auto split needs spare capacity for training.':'Raise Training above 0% before starting.'
  const launch = !s.models.length ? 'First model' : 'Next model'
  return note(launch+' · '+usd(fee),'In Models, name a 7B Language model. Leave Dense, RLHF and 1× learning rate on. '+time,
    (s.cash<fee?'You still need '+usd(fee-s.cash)+' for the data fee. ':'')+
    'This quote uses the default dataset. Only the first 7B run gets a starter discount. Let the clock run and monitor progress.',
    'Open models','models',7,s.cash<fee)
}

function milestones(s:GameState,m:Stats) {
  const c=s.campaign
  if(c?.mode==='challenge'){
    const scenario=scenarios[c.scenario]
    return note(scenario.name,scenario.brief,'Your streak is '+c.streak+' of '+scenario.goal+' days. '+Math.max(0,c.start+scenario.days-s.day)+' days left in the challenge.','View challenge','campaign',2)
  }
  const gate=reached(s,m)
  const current=c?.stage??gate
  const explain=gate<current ? 'An earlier requirement needs attention again. ' : gate>current ? 'Advance a day to update progress. ' : ''
  return note(stages[current][0],explain+stages[gate][1],
    n(m.users)+' core users, '+n(m.fleetSites)+' regional campuses, '+n(s.infra?.wins??0)+' Dispatch wins. Product users and social followers are separate. Check Corporate milestones for all nine stages.',
    'View Career','campaign',33)
}

export function answer(s:GameState,m:Stats,topic:Topic):Insight {
  const issues=s.hardware.filter(x=>!!x.fault)
  switch(topic){
    case 'health': {
      const {score,areas}=health(s,m)
      const first=areas[0]
      const urgent=areas.filter(a=>a.urgency==='critical').length
      const advice=urgent ? 'I’d handle '+first.title.toLowerCase()+' first. '+first.why :
        first.urgency==='recommended'?'Nothing urgent. I’d look at '+first.title.toLowerCase()+' next.':'No urgent issues in these six areas. Tap a department to inspect it.'
      return note('Company health · '+score+'%',advice,'I average active departments equally. An unopened department never lowers your score.',first.action,first.dest,86,urgent>0)
    }
    case 'coach':return note('Let’s do one thing at a time','Open First year. I’ll show you a small task and where to do it. You can return here any time.',
      'You can keep playing while you learn. Play style lets you change how much help you want.','First year','coach',82)
    case 'engineer':{
      if(s.effects.outage)return answer(s,m,'outage')
      const infra=health(s,m).areas.find(a=>a.title==='Infrastructure')!
      if(infra.urgency!=='info')return note('Let’s check your equipment',infra.why,
        'Keep your racks in place. Lost power or a missing connection can make a working server go dark.',infra.action,infra.dest,87,true)
      return note('Keep the racks in place','Open Smart build to check the hall. Review the suggested fix or the cost of an expansion before you approve it.',
        'A hall rack needs power, a network link and cooling. In the Lab, inspect individual machines under Build.','Smart build','engineer',88)
    }
    case 'quick':
      if(s.training||s.launch||(!s.liveId&&s.models.length))return training(s,m)
      if(!m.rawCompute)return note('Let’s get your first machine','Open Smart build to see a rack quote. A discounted Lab rig can also train your first model.',
        'Once you have working processors, use Quick create to choose a purpose and a budget.','Smart build','engineer',88)
      return note('Name your AI','Choose its purpose and select a budget. Check the fee and the time estimate before starting.',
        'Lean keeps the model small. Quick create checks your equipment and research first. You can still customize everything in Models.','Quick create','quick',89)
    case 'executives':{
      const c=s.guidance?.cabinet
      const count=c?Object.values(c.seats).filter(seat=>seat.mode==='auto').length:0
      return note('Executive autopilot is '+(c?.autopilot?'on':'off'),count+' of 7 seats are set to Automatic. Check each role’s limits and required staff in Executives.',
        'I can suggest a step. Executives can act when you delegate. The construction manager also has a separate budget. Land, new campuses and borrowing still need you.',
        'Executives','executives',91)
    }
    case 'inbox':return note('I’ve gathered your updates','Start with Critical, then review recommendations when you have a moment. '+(s.guidance?'The monthly report tracks changes in cash and customers.':'Open Reports and tap Start monthly reports to start tracking cash and customers.'),
      'Open the full news feed to see the recent history of individual events.','Open inbox','inbox',93)
    case 'assistance':return note('Choose how much help you want','Beginner offers the most help. Standard asks for decisions. Expert leaves you in control. Check your automatic spending limits after a change.',
      'Switch on Plain English to explain technical terms. You can change your play style without restarting.','Play style','assistance',83)
    case 'practice':return note('Try a decision first','Use Practice to experiment away from your saved company. Leaving Practice discards your test changes. Device preferences are shared.',
      'Export your main company through Settings before changing phones or installing an update.','Play style','assistance',94)
    case 'relaxed':return note(s.guidance?.relaxed?'Relaxed is on':'Play without cash pressure','In Career or Endless, turn on Relaxed for emergency support if your cash falls below zero at day’s end.',
      'Support brings your balance back to $2,500. You still need enough cash to afford a purchase.','Play style','assistance',83)
    case 'points':{
      const missing=Math.max(0,science['5T']-m.skill.research)
      const memory=Math.max(0,parameters['5T']-m.memory)
      const network=operating(s,'switch')||m.fleetRacks
      const faculty=s.staff.length>=24||!!s.institute
      const why='For 5T choose MoE. You need '+n(parameters['5T'])+' GB memory, a working Lab switch or a rack in the data center, spare training capacity and the data fee.'
      if(missing) return note(n(m.skill.research)+' of '+science['5T']+' research skill',
        'You need '+n(missing)+' more. '+(faculty?'A university team of ten AI scientists adds 80 skill. Check salaries before hiring.':'Hire research scientists. Higher morale and skill make each hire more effective.'),
        why,faculty?'AI university':'See candidates',faculty?'institute':'team',55)
      if(memory||!network)return note('You have enough research skill',memory?'You still need '+n(memory)+' GB of memory. Review rack specifications first.':'Install an InfiniBand switch in the Lab or add a rack in the data center.',
        why,memory?'See regional sites':'Open Lab',memory?'fleet':'lab',55)
      return note('5T research target reached','You have '+n(m.skill.research)+' research skill. Choose 5T and MoE in Models to review the fee and training time.',why,'Open models','models',55)
    }
    case 'identity':return note('Design your company','Open Brand studio. Pick your mark, palette and public name, then check Review before you apply.','Check the cost and recognition change before a relaunch. Publishing the simulated site also lets you track visitors.','Brand studio','brand',37)
    case 'media':return note('Put your model on stage','In Social desk select Conference, choose a product and set your production budget.','Live demonstrations are sensitive to downtime. Your service is at '+pct(m.uptime)+' now. Aim for 97% or higher.','Open conference','conference',48,m.uptime<97)
    case 'trials':return note('Open an AI university','After the AGI demonstration, pass the university trials in order. Start with a 100T RLHF model.','The next evaluations need a 250T model with 128K context and a 500T model with four agents. Use RLHF on both.','Open university','institute',55)
    case 'investment':return note('Build a distributed AI city','Complete Tidevault, Farlink and Parallax. In parallel complete Helios, Catalyst and Frostline. Then commission Meridian.','Select a project to see its capital cost, construction time, lease income and running cost.','Frontier projects','projects',75)
    case 'outage':{
      // Returning CEOs keep their original Council route until they opt into 4.5 guidance.
      if(s.effects.outage){
        const days=Math.max(1,s.effects.outage-s.day)
        return note('Grid outage · '+days+' day'+(days===1?'':'s')+' left',
          'Keep your racks. Resume time for the grid to return or install a generator on a roadside plot in the affected campus.',
          'During a blackout the panel can be offline even when there is a cable under it. Removing servers will not restore the grid.',
          'Check backup power',s.guidance?'engineer':'council',s.guidance?87:73,true)
      }
      return note('The grid is available','Trace a cable from the problem rack to a working power panel. Inspect panel load and check site capacity.',
        'Generators only supply a hall during a grid outage. Service roads must reach the hall.',
        s.guidance?'Smart build':'Inspect the hall',s.guidance?'engineer':'works',s.guidance?87:71)
    }
    case 'today':
      if(s.guidance?.tutorial){
        const check=health(s,m),goal=nextGoal(s,m,check)
        const warning=!!s.discovery?.crisis||check.areas.some(a=>a.urgency==='critical')
        const review=goal.dest==='debut'
        const why=warning?'I prioritize urgent company problems before expansion. Health shows the six areas I check.':
          'This is your next step in First year. Open a different question or turn off coaching in Play style whenever you like.'
        return note(goal.heading,goal.detail,why,review?'Review launch':goal.label,review?'coach':goal.dest,+goal.chapter,warning)
      }
      if(s.effects.outage)return answer(s,m,'outage')
      if(s.works?.crisis)return note('A facility needs attention',s.works.crisis,'A new facility incident can pause the clock. Review the equipment before resuming.','Review incident','manager',16,true)
      if(s.discovery?.crisis)return note('A decision is waiting','Open Discovery → Decisions and review the options.','There is a free response. If seven simulation days pass without an answer, the fallback applies.','Review decision','discovery',20,true)
      const facility=health(s,m).areas.find(a=>a.title==='Infrastructure')
      if(facility?.urgency==='critical'&&facility.dest==='engineer')return answer(s,m,'engineer')
      if(s.liveId && m.demand>m.tokens)return capacity(s,m)
      if(m.temp>47||m.power>m.powerCap||issues.length)return answer(s,m,'heat')
      if(s.cash<=0||m.net<0&&s.cash< -m.net)return finance(s,m)
      if(s.poach)return answer(s,m,'team')
      if(s.commissions?.order) return commission(s,m)
      if(!s.models.length&&!m.rawCompute) return note('Sign before you build','Try Bluewake Ferries in Commissions. Accept the setup fee, then install a Cairn Finch I on a striped row in the Data center.',
        'The ferry needs an added rack. Signing first lets your first rack count. You can also skip the brief and use a Lab rig for your first model.',
        'See commissions','commissions',3)
      if(!s.models.length && !s.training && m.rawCompute<8 && buildingStarter(s) && s.cash>=buildCost(s,'rig')) return buy(s,m)
      if(!s.liveId||s.training||s.launch)return s.guidance?.plain ? answer(s,m,'quick') : training(s,m)
      if(m.net<0)return finance(s,m)
      return milestones(s,m)
    case 'training':return s.guidance?.plain ? answer(s,m,'quick') : training(s,m)
    case 'stage':return milestones(s,m)
    case 'buy':return buy(s,m)
    case 'jobs':return commission(s,m)
    case 'site':return newSite(s,m)
    case 'money':return finance(s,m)
    case 'capacity':return capacity(s,m)
    case 'manager': {
      const w=getWorks(s), p=w.manager
      const left=Math.max(0,Math.min(p.budget-p.spent,s.cash-p.reserve))
      return note('Construction · '+p.mode,
        p.mode==='auto'?'At most '+usd(left)+' is available for automatic purchases within this cycle’s limits.':'Construction orders need your intervention in this mode.',
        'The monthly allowance is '+usd(p.budget)+' and the reserve is '+usd(p.reserve)+'. Bills still reduce cash. Open Departments to review other managers.','Review policy','manager',16)
    }
    case 'heat':{
      const trouble=m.temp>47||m.power>m.powerCap||issues.length>0
      const first=issues[0]
      return note(trouble?'Check the Lab':'Lab within limits',
        n(m.temp)+'°C in the Lab. Drawing '+n(m.power*1000)+' of '+n(m.powerCap*1000)+' kW. '+
        (first ? catalog[first.kind].name+' has a fault. '+(first.fault==='fried'?'It must be replaced.':'Inspect it under Build → Installed.') :
          m.power>m.powerCap?'Reduce power demand or add a transformer.':m.temp>47?'Add cooling before installing more GPUs.':'For hall heat, use Data center → Heat.'),
        'The Lab slows down above 47°C. Hall temperatures are measured separately. Check fiber, cooling coverage and clear service paths.',
        trouble?'Visit Lab':'Data center',trouble?'lab':'works',17,trouble)
    }
    case 'team':{
      if(s.poach)return note('A rival wants your staff',s.poach.rival+' made an offer. Check Staff → Offers before day '+s.poach.deadline+'.',
        'A raise adds payroll, a bonus spends cash now and dedicated GPUs take computing power away from the business.','Review offers','team',18,true)
      const role=m.tokens<m.demand?'CUDA engineer':m.temp>47||issues.length?'technician':'research scientist'
      return note('Hire for a bottleneck','Consider a '+role+'. '+(s.models.length?'Check the monthly cost against '+usd(m.net)+' in net income.':'Your first 7B run needs no hire.'),
        'CUDA engineers improve serving. Researchers support larger models. Sales and alignment help win deals. Technicians maintain equipment. Budget for signing fees and salaries.','See candidates','team',18)
    }
    case 'salary':{
      const cap=s.business.removed?0:Math.min(MAX_CEO_SALARY,Math.floor(m.mrr*CEO_REVENUE_PERCENT/100))
      const raise=cap-s.business.salary
      return note('CEO limit · '+usd(cap)+'/mo',s.business.removed?'The board suspended your pay. Reach 45% board confidence and request a new vote in Investors.':
        'Your salary is '+usd(s.business.salary)+'/mo. '+(raise>m.net?'Maxing it out could strain your budget.':'Use Founder life → Income to adjust it.'),
        'The CEO can set up to 15% of monthly revenue, capped at $5 million. Current MRR is '+usd(m.mrr)+'. Salary transfers money from the company to your personal wallet.',
        s.business.removed?'See board':'Founder life',s.business.removed?'investors':'ceo',29)
    }
    case 'growth': {
      if(!s.liveId||m.tokens<m.demand)return capacity(s,m)
      const enabled=unlocked(s,'marketing')
      return note('Reach more customers',enabled?'Review Marketing → Strategy and delegate posts with Approval. Check actual signups before increasing ad spend.':'Post an example in Social. The Marketing team opens at 1,000 core users.',
        'You have '+n(m.users)+' core users. Followers are separate. Make sure that requests stay below '+n(m.tokens)+' t/s as demand grows.',
        enabled?'Marketing':'Open social',enabled?'marketing':'social',enabled?22:21)
    }
    case 'contracts':{
      const enabled=unlocked(s,'enterprise')
      return note('Serve business customers',enabled?'Start with a pilot under Enterprise → Clients. Check the model, trust, staff skills and spare throughput before offering a service level.':'Enterprise bidding opens at 10,000 core users. For a direct API deal, launch a public model then check Finance → Enterprise.',
        'Your sales skill is '+n(m.skill.sales)+'. '+n(Math.max(0,m.tokens-m.demand))+' spare t/s. Allow for peak traffic or you risk penalties.',
        enabled?'Review bids':'Finance',enabled?'enterprise':'finance',24)
    }
    case 'facilities':return note('Follow the orange sign','The low building is the Data center. Tap its orange sign or open it here. The tall Office is for business decisions.',
      'The Lab with numbered pads holds individual GPUs. Both rooms supply your models. Dispatch buys separate hardware for outside customers.','Data center','works',1)
    case 'tour':return note('Explore headquarters','Enter the CEO walk to explore the grounds. Visit the hall for server equipment and the Office for management.',
      'Use the labeled buildings or the direct controls if your camera is zoomed in.','Start walk','tour',1)
    case 'devices':return note('Consumer electronics',unlocked(s,'devices')?'Open the devices division to compare manufacturing costs for phones, laptops and home hardware.':'Reach one million core users to unlock your devices division.',
      'Phone maker contracts are separate. They let existing brands use your AI without manufacturing your own hardware.',
      unlocked(s,'devices')?'Open devices':'View goals',unlocked(s,'devices')?'devices':'campaign',27)
    case 'recovery':return note('Keep a backup file','Pause the game. In Settings, export your company to a file before changing devices or updating.',
      'Load game contains weekly backups. Android and browser saves are separate. Deleting a slot also removes its local recovery copies.','Settings','settings',35)
    case 'rank':return note('Company value · '+usd(valuation(s)),'Check your valuation against rival firms and the $100 trillion goal.',
      'Valuation estimates what the business is worth. Your spendable cash is '+usd(s.cash)+'. Model Elo is a separate competition in Models → Rankings.','Compare firms','rank',31)
    case 'funding':return note('Protect your ownership','You own '+n(s.business.equity)+'% of the company. '+(s.business.listingDay?'You are already publicly listed. Check your shares in Investors.':'Review investor funding if you need cash. An IPO requires Series A, $200,000 MRR, 60% board confidence and the CEO role.'),
      'Funding gives investors a stake. Treasury loans preserve ownership but require repayments. Your board confidence is '+pct(s.business.confidence)+'.','Investors','investors',30)
    case 'research':{
      const next = (['fp8','int4','speculative'] as const).find(k=>!s.research.includes(k))
      return next?note('Upgrade inference','Models → Research offers '+technologies[next].name+' at '+usd(technologies[next].cost)+'. It requires '+({fp8:45,int4:95,speculative:140})[next]+' CUDA skill. You have '+n(m.skill.cuda)+'.',
        technologies[next].description+' For industrial research, select Discovery.','Open models','models',14):
        note('Explore Discovery','You have all three model serving upgrades. Check Discovery for projects, staffing, patents and validation decisions.',
          n(s.discovery?.completed.length??0)+' discoveries completed. Advanced trials also need separate studies in Global → AGI research.','Open Discovery','discovery',20)
    }
    case 'production':{
      const enabled=unlocked(s,'silicon')
      return note('Design a processor',enabled?'In Silicon, hire an architect and choose a design. Compare the chip’s energy use and compute with off-the-shelf options.':'Reach 10 million core users to open Silicon.',
        'A design needs a production run before you can install or sell it. A company fab also adds recurring costs.',
        enabled?'Open Silicon':'Career',enabled?'silicon':'campaign',28)
    }
    case 'dispatch':return note('Outside jobs','Try a one-lane Data processing bid in Dispatch. Preview the work and confirm that your equipment can meet the deadline.',
      'Hardware here only serves outside work. Active reservations can borrow from your shared GPU pool. The company has delivered '+n(s.infra?.wins??0)+' jobs.','Open Dispatch','infra',23)
    default:return note('Let’s narrow it down','I can check your company offline. Try “Fix my racks”, “Am I losing money?” or “What is VRAM?”',
      'Choose a question or open the guide. I read your company locally and show you where to act.','Open Academy','academy',85)
  }
}
