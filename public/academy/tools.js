// Standalone planning exercises. These numbers never read or change a save.
const price = amount => (amount < 0 ? '−' : '') + '$' + fmt(Math.abs(amount))
function estimate({demand,supply,rack,cost,mrr,net,free,pro,ultra,fee,overhead}) {
  const uptime = demand ? Math.min(1,supply/demand) : 1
  const gap = Math.max(0,Math.ceil(demand*11/10)-supply)
  const racks = Math.ceil(gap/rack)
  const volume = Math.ceil((41*free+180*pro+1020*ultra)/1000)
  const served = volume ? Math.min(1,supply/volume) : 1
  const consumer = Math.round(.36*free*served)+fee*(pro+10*ultra)
  return {uptime:100*uptime,spare:supply-demand,gap,racks,capital:racks*cost,
    daily:net/30,salary:Math.min(5000000,Math.floor(mrr*15/100)),volume,consumer,profit:consumer-overhead}
}
function capitalPlan({balance,purchase,net,change}){
  const now=balance-purchase
  const monthly=net+change
  return {now,monthly,end:now+monthly}
}
function calculator() {
  const field=(id,label,value,min=0,max=1e12)=>`<label>${label}
    <input type="number" inputmode="${min<0?'text':'numeric'}" name="${id}" value="${value}" min="${min}" max="${max}" step="1" required></label>`
  const results = id=>`<output id="${id}" aria-live="polite"></output>`
  app.innerHTML = heading('03 / PLANNING','What can you afford?','Enter whole numbers from Global and Finance or try an example. These figures stay on this page.')+`
    <form id="planning"><div class="tools">
      <article><h2>Check your service</h2><p>Global shows demand first and supply second. Use your measured gain per extra rack. Output depends on the model and available power.</p>
        <div class="fields">${field('demand','Demand · t/s',104)}${field('supply','Supply · t/s',1399)}
        ${field('rack','Extra t/s per rack',100,1)}${field('cost','Price per rack · $',890,0,1e10)}</div>
        ${results('health')}<small>Capacity estimate assumes equal output per rack, stable demand and sufficient utilities. The 10% buffer matches Auto split. Add any facility upgrade costs separately.</small></article>
      <article><h2>Estimate subscription income</h2><p>Use the supply above and a proposed mix of customers. Ultra costs ten times Pro. Free accounts earn ads on delivered service.</p>
        <div class="fields">${field('free','Free users',1000)}${field('pro','Pro users',100)}${field('ultra','Ultra users',5)}${field('fee','Pro price · $5 to $100',20,5,100)}${field('overhead','Monthly expenses incl. tax · $',1200)}</div>
        ${results('plans')}<small>Standalone consumer plans only. Assumes standard routing and no apps, contracts, churn, events or other traffic.</small></article>
      <article><h2>Check pay and profit</h2><p>Enter actual monthly figures from Finance, including all sources of recurring revenue.</p>
        <div class="fields">${field('mrr','Total MRR · $',4970,0,1e15)}${field('net','Monthly net income · $',3760,-1e15,1e15)}</div>
        ${results('income')}<small>The salary cap assumes an active CEO. A maximum salary can still make payroll unaffordable. Daily income excludes one-time costs and loan principal.</small></article>
      <article><h2>Try a purchase</h2><p>Use the monthly net from Check pay and profit. Enter a negative change for extra monthly bills.</p>
        <div class="fields">${field('balance','Current cash · $',25000,0,1e15)}${field('purchase','One-time cost · $',6000,0,1e15)}${field('change','Change to monthly net · $',0,-1e15,1e15)}</div>
        ${results('forecast')}<small>Practice estimate at a constant rate. Excludes future events, new orders and Relaxed support. ${link(92,'Understand a forecast')}</small></article>
    </div><div class="actions"><button type="reset">Reset examples</button>${link('11','Understand uptime')}${link('29','About CEO pay')}</div></form>`
  const form = document.getElementById('planning')
  const kpi=(title,value)=>`<div><span>${title}</span><b>${value}</b></div>`
  function update(){
    const valid = form.checkValidity()
    if(!valid) {
      form.querySelectorAll('output').forEach(o=>o.textContent='Check the highlighted fields. Enter a whole number within each allowed range.')
      return
    }
    const values = Object.fromEntries(Array.from(new FormData(form),([k,v])=>[k,Number(v)]))
    const data = estimate(values)
    const budget = capitalPlan(values)
    document.getElementById('forecast').innerHTML=kpi('Cash after purchase',price(budget.now))+
      kpi('New monthly result',price(budget.monthly))+kpi('Cash after 30 days',price(budget.end))+
      (budget.now<0?kpi('Warning','Insufficient cash now'):budget.end<0?kpi('Warning','Expected shortfall'):'')
    const cap = Number.isSafeInteger(data.capital) ? price(data.capital) : 'Beyond estimate range'
    document.getElementById('health').innerHTML = kpi('Uptime',fmt(data.uptime)+'%')+kpi(data.spare>=0?'Spare capacity':'Shortfall',fmt(Math.abs(data.spare))+' t/s')+
      kpi('Extra for 10% buffer',fmt(data.gap)+' t/s')+kpi('Additional racks',fmt(data.racks))+kpi('Equipment estimate',cap)
    document.getElementById('plans').innerHTML = kpi('Consumer demand',fmt(data.volume)+' t/s')+kpi('Monthly revenue',price(data.consumer))+kpi('Operating result',price(data.profit))
    document.getElementById('income').innerHTML = kpi('Daily result',price(data.daily))+kpi('CEO monthly limit',price(data.salary))
  }
  form.onsubmit=e=>e.preventDefault()
  form.oninput=update
  form.onreset=()=>setTimeout(()=>{if(form.isConnected)update()},0)
  update()
}
