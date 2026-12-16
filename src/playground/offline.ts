import type { GameState, Model } from '../sim/types'

export interface Attachment { name:string; text:string }
export type Format = 'Chat'|'Image'|'Video'|'Audio'
export type Output = { seed:number; text:string; code?:string; format:Format }

export const samples:Attachment[]=[
  {name:'Pilot report.txt',text:'The pilot served 900 learners across three campuses. Students rated explanations 4.6 out of 5. The most common complaint was slow replies after 6 PM. The team recommends moving 15% more GPUs to inference during exam week.'},
  {name:'Launch checklist.md',text:'Preview access opens Tuesday for 200 testers. Nia owns the model card and accessibility audit. Jo must secure image licenses by Friday. The public release depends on a clean safety review and 99.9% API uptime.'},
  {name:'Operations log.csv',text:'Time, Facility, Event, Owner\n08:20, North, Coolant alert, Sky\n09:02, North, Chiller serviced, Sky\n10:35, East, Demand exceeded capacity, Daya\n11:00, East, Scale up complete, Daya'},
]

export function seedFor(input:string) {
  let seed=17
  for (const c of input) seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0
  return seed
}

// Small arithmetic grammar, with no code execution or dynamic lookups.
export function calculate(prompt:string) {
  const input=prompt.toLowerCase().trim()
    .replace(/^(please\s+)?(what is|what's|calculate|evaluate|solve|compute|how much is)\s+/,'')
    .replace(/[=?.]$/,'')
    .replace(/\b(plus)\b/g,'+').replace(/\b(minus)\b/g,'-')
    .replace(/\b(times|multiplied by)\b|×|x/g,'*').replace(/\bdivided by\b|÷/g,'/')
    .replace(/%\s*(?:of\b)/g,'/100*').replace(/\s+/g,'')
  if (!/^[\d.()+*/-]{1,160}$/.test(input)) return null
  let pos=0
  function atom():number {
    if (input[pos]==='-') {pos++;return -atom()}
    if (input[pos]==='('){
      pos++
      const n=sum()
      if(input[pos++]!==')')return NaN
      return n
    }
    const digits=input.slice(pos).match(/^(?:\d+(?:\.\d*)?|\.\d+)/)?.[0]
    if(!digits)return NaN
    pos+=digits.length
    return Number(digits)
  }
  function multiply() {
    let n=atom()
    while(input[pos]==='*'||input[pos]==='/'){
      const op=input[pos++],rhs=atom()
      n=op==='*'?n*rhs:n/rhs
    }
    return n
  }
  function sum(){
    let n=multiply()
    while(input[pos]==='+'||input[pos]==='-'){
      const op=input[pos++],rhs=multiply()
      n=op==='+'?n+rhs:n-rhs
    }
    return n
  }
  const n=sum()
  if(pos!==input.length)return null
  return Number.isFinite(n)?Number(n.toPrecision(12)).toString():'undefined'
}

function readDocument(doc:Attachment,prompt:string,depth:number) {
  const query=prompt.toLowerCase().match(/[a-z0-9]+/g)??[]
  const keywords=new Set(query.filter(w=>w.length>=3&&!/^(the|this|for|who|where|did|when|what|which|about|with|how|was|can|you|document|file|attached|text)$/.test(w)))
  const summary=/\b(summary|summar[yi]se|summarize|outline|extract|review|highlights?|key points?)\b/i.test(prompt)
  // A phone-sized CSV can contain tens of thousands of short lines. Keep
  // only the few best matches and inspect each word once per sentence.
  const limit=summary?depth+1:depth
  const ranked:{s:string;i:number;score:number}[]=[]
  let i=0
  const hits = new Set<string>()
  for(const line of doc.text.split(/\n+|(?<=[.!?])\s+/)){
    const s=line.trim()
    if(!s)continue
    hits.clear()
    for(const word of s.toLowerCase().match(/[a-z0-9]+/g)??[]){
      if(keywords.has(word))hits.add(word)
    }
    const score=hits.size
    if(ranked.length===limit&&ranked[limit-1].score>=score)continue
    const insert=ranked.findIndex(r=>r.score<score)
    ranked.splice(insert<0?ranked.length:insert,0,{i:i++,s,score})
    if(ranked.length>limit)ranked.pop()
  }
  if(!ranked.length)return 'This file is empty. Try another text document.'
  if(!summary&&ranked[0].score===0) return 'I can’t locate that in '+doc.name+'. Ask for a summary or try a specific word from the file.'
  const best=ranked.filter(r=>summary||r.score)
    .sort((a,b)=>a.i-b.i).map(({s})=>'• '+s.slice(0,300)+(s.length>300?'…':''))
  return 'From '+doc.name+'\n'+best.join('\n')
}

function codeExample(prompt:string,quality:number) {
  const python=/python|\bpy\b/i.test(prompt)
  const expert=quality>=45
  const examples=[
    [/prime/i,'I’ll test divisors up to the square root.','def is_prime(n):\n    return n >= 2 and all(n % i for i in range(2, int(n ** 0.5) + 1))','function isPrime(n) {\n  for (let i=2; i*i<=n; i++) {\n    if (n % i === 0) return false\n  }\n  return n >= 2\n}'],
    [/fib/i,'This returns the first n Fibonacci numbers.','def fib(n):\n    out = []\n    a, b = 0, 1\n    for _ in range(n):\n        out.append(a)\n        a, b = b, a+b\n    return out','function fib(n) {\n  const out = []\n  let a = 0, b = 1\n  while (out.length < n) {\n    out.push(a)\n    ;[a, b] = [b, a + b]\n  }\n  return out\n}'],
    [/sort/i,'I’ll sort the numbers while keeping the input intact.','def ordered(xs):\n    return sorted(xs)','function ordered(xs) {\n  return [...xs].sort((a,b) => a - b)\n}'],
    [/add|sum/i,'This totals the numbers in a list.','def total(xs):\n    return sum(xs)','const total = xs => xs.reduce((a,b) => a+b, 0)'],
    [/reverse/i,'Here is a string reversal.','def reverse(s):\n    return s[::-1]','const reverse = s => Array.from(s).reverse().join("")'],
    [/duplicat|unique/i,'A set tracks unique entries in insertion order.','def unique(xs):\n    return list(dict.fromkeys(xs))','const unique = xs => [...new Set(xs)]'],
    [/hello/i,'Try this first example.','print("Hello, world!")','console.log("Hello, world!")'],
  ] as const
  const match=examples.find(([re])=>re.test(prompt))
  if (!match) return {text:'My offline coding tests cover sorting, primes, Fibonacci, sums, string reversal and removing duplicates. Which one would you like in Python or JavaScript?'}
  return {text:(python?'Python':'JavaScript')+' · '+match[1]+(expert?' Test an ordinary input and the smallest allowed value before using it.':''),code:python?match[2]:match[3]}
}

export function respond(s:GameState,model:Model,raw:string,format:Format,doc?:Attachment,previous=''):Output {
  const prompt=raw.trim()
  const seed=seedFor(model.name+'|'+model.id+'|'+prompt)
  const choose=(...items:string[])=>items[seed%items.length]
  const output=(text:string):Output=>({seed,text,format})
  if(format!=='Chat')return output(choose('First take','Studio take','Preview')+' · '+(model.specialty??'Language')+' · '+model.size)
  const depth=model.scores.mmlu>=80?3:model.scores.mmlu>=62?2:1
  if(doc)return output(readDocument(doc,prompt,depth))
  if(/^(explain|tell me more|what else|why|go on|more|show me|continue|elaborate)\W*$/i.test(prompt)&&previous){
    const topic=previous.slice(0,100)
    const calculation=calculate(topic)
    if(calculation!==null)return output('Evaluate brackets first, then multiplication and division from left to right, then addition and subtraction. That gives '+calculation+'.')
    if(/\bgpu|training|loss/i.test(topic))return output('Watch the loss curve while training. If it jumps up, restore stability with a learning rate of 1.2× or lower. Extra scientists shorten runs.')
    if(/subscri|revenue|price|sales|demand/i.test(topic))return output('Watch demand relative to tokens per second. When you miss demand, shift the compute slider toward inference to reduce churn and SLA penalties.')
    return output('For “'+topic+'”, try comparing my answer with a second model and checking the result against a source document. You can flag a weak answer below.')
  }
  const n=calculate(prompt)
  if(n!==null)return output((depth>1?'The result is ':'')+n+(depth===3?' · arithmetic check complete':''))
  if(/\b(python|javascript|js|code|function|program|fib(onacci)?|sort|reverse)\b/i.test(prompt))
    return {...output(''),...codeExample(prompt,model.scores.swe)}
  const company=s.founder.name
  const specialty=model.specialty??'Language'
  if(/\b(hello|hi|hey|who are you|your name|what can you do|introduce yourself)\b/i.test(prompt))
    return output(choose('Hello','Hey','Hi there')+'! I’m '+model.name+', a '+model.size+' '+specialty.toLowerCase()+' model from '+company+'. Try a calculation, attach a report, ask about our business or request a launch post.')
  if(/\b(elo|benchmark|score|model size|parameters?|strengths?)\b/i.test(prompt))
    return output('I use a '+model.size+' '+model.architecture+' architecture. I scored '+model.scores.mmlu+' on MMLU, '+model.scores.swe+' on SWE-Bench and '+model.scores.gpqa+' on GPQA. My Arena Elo is '+model.scores.elo+'.')
  if(/\b(cash|salary|money|finance|budget|revenue|user|customers?|users?|subscribers?|business|our lab|my company)\b/i.test(prompt)){
    const users=s.users.free+s.users.pro+s.users.ultra
    const next=!s.liveId?'Our next goal is a public launch.':s.hardware.some(h=>h.fault)?'Check the faulty hardware first.':s.allocation>75?'We may need more inference capacity.':'Check uptime before signing another contract.'
    return output(company+' has $'+Math.round(s.cash).toLocaleString('en-US')+' in cash and '+users.toLocaleString('en-US')+' users. '+next+(depth>=2?' The team has '+s.staff.length+' employees and '+s.hardware.length+' installed units.':''))
  }
  if(/\b(announcement|announce|launch|tweet|post|pitch|slogan|advert|release|tagline)\b/i.test(prompt)){
    const use={Science:'interpret new observations',Robotics:'plan simulated motion',Language:'turn notes into clear writing',Image:'explore ideas in pictures',Video:'turn a scene into motion',Coding:'test ideas in code',Reasoning:'break difficult questions into smaller steps',Multimodal:'work across words, pictures and sound',Audio:'give a story its own soundtrack',Agents:'organize work into steps'}[specialty]
    return output(choose('Meet '+model.name+' from '+company+'.','Today at '+company+' we’re introducing '+model.name+'.','Say hello to '+model.name+'!')+' Our '+model.size+' model helps you '+use+'. '+choose('What will you make first?','Try it and tell us what you think.','Share your first experiment with us.'))
  }
  if(/\b(poem|story|haiku|creative|write a song)\b/i.test(prompt)){
    const subject=prompt.match(/(?:about|for|on)\s+(.+?)[.!?]*$/i)?.[1]?.slice(0,58)??company
    if(/\bstory\b/i.test(prompt))return output('On the night '+company+' went live, its last server typed a single line about '+subject+'. '+choose('Nobody remembered teaching it those words.','The cooling fans fell silent just long enough to hear the rain.')+' By morning that line was printed above the door.')
    return output('“'+subject+'”\n\n'+choose('Lights across the bay','Silver wires hum','Midnight in the lab')+'\n'+choose('A new voice wakes in the dark','A bright thought crosses the sky','We count tomorrow in sparks')+'\n'+choose('Dawn fills the windows','One more light turns green','The last star blinks out'))
  }
  if(/\b(ai|gpu|training|loss|rlhf|neural|machine learning|inference|transformer|data center)\b/i.test(prompt)){
    if(/rlhf/i.test(prompt))return output('RLHF means reinforcement learning from human feedback. People compare outputs, and the training process learns to prefer the better ones. In our lab this improves benchmark results.')
    if(/loss|training/i.test(prompt))return output('Training adjusts a model’s weights to reduce prediction error. Loss measures that error. '+(depth>1?'A lower training loss does not guarantee that the model generalizes well to new examples.':'Look for a steadily falling curve.'))
    if(/inference|gpu|data center/i.test(prompt))return output('GPUs perform many calculations in parallel. We reserve '+s.allocation+'% for training and '+(100-s.allocation)+'% for inference, which serves live requests.'+(depth>1?' Increasing one reduces the capacity available for the other.':''))
    return output('A language model predicts the next token from its context. Transformers use attention to weigh useful connections between tokens. '+(model.rlhf?'Human feedback can make responses more helpful.':'Check factual claims against trusted sources.'))
  }
  if(/\b(capital|geography)\b/i.test(prompt)){
    const capitals:Record<string,string>={france:'Paris',nigeria:'Abuja',japan:'Tokyo',ghana:'Accra',india:'New Delhi',brazil:'Brasília',canada:'Ottawa',usa:'Washington, D.C.',kenya:'Nairobi',egypt:'Cairo',mexico:'Mexico City',uk:'London',germany:'Berlin',australia:'Canberra',china:'Beijing',italy:'Rome',spain:'Madrid'}
    const country=Object.keys(capitals).find(key=>new RegExp('\\b'+key+'\\b','i').test(prompt))
    if(country)return output(capitals[country]+'.')
  }
  return output(choose('I don’t have a verified answer','I need more context','I can’t answer that reliably')+' for “'+prompt.slice(0,90)+'”. Attach a short text file so I can find relevant lines, or test me with a calculation, coding challenge or launch pitch.')
}
