// Each lesson links to the permanent chapter numbers in guide.js.
// Answers are intentionally local. There is no currency, score server or save access.
const courses = [
  ['AI fundamentals', 'Keep a new service online', 'Operator', [1,6,7,11], [
    ['The training bar just reached 100%. Nobody can use the new model yet. What opens it to paying users?', ['Turn on marketing','Plan a commercial launch','Buy a larger model'],1, 'Customers need a public launch. Private testing alone leaves the current public service unchanged.'],
    ['A model cannot fit in your existing VRAM. Which resource is it short of?', ['GPU memory','Water','A larger advertising budget'],0,'VRAM is fast memory. Add enough compatible memory or reduce requirements with quantization.'],
    ['Live customers demand 10,000 tokens/s while your GPUs deliver 8,000. What percentage can you serve?', '%',80,'Divide supply by demand, multiply by 100 and cap at 100%. Moving shared training capacity to inference can close the gap.']
  ]],
  ['Data center engineering', 'Wire a rack and avoid a blackout', 'Site engineer', [3,4,15,16,17], [
    ['A ferry contract calls for an extra rack. Where should you install it?', ['Dispatch hardware','A new office','A Data center hall'],2,'Commission work for the ferry counts additional installed hall racks. A prewired striped row is a good start.'],
    ['A rack has power and cooling but zero network service. What should you check first?', ['Fiber to a working switch','The loan rate','The chiller fan'],0,'Connect network fiber under the machine. Check the switch has power and the Network overlay shows spare capacity.'],
    ['Peak demand is 12 MW and you have 9 MW available. How many additional MW are required at minimum?', 'MW',3,'Subtract the available supply from peak demand. Extra backup power is useful above that minimum.']
  ]],
  ['Business management', 'Choose jobs your team can deliver', 'Operations lead', [18,19,23,24], [
    ['An API buyer demands 99% uptime. Your current forecast after signing is 87%. What should you do?', ['Sign and hire marketers','Improve inference before signing','Allocate more to training'],1,'A missed service promise costs money and can lose an enterprise customer.'],
    ['A batch job fills your Dispatch uplink. Which upgrade targets the bottleneck?', ['A larger office','Server memory','More optical links'],2,'Fiber expands external bandwidth. For an internal bottleneck inspect the switch instead.'],
    ['Your 30-day manager allowance is 8% of $100,000. How much can the manager spend before the reserve check?', 'USD',8000,'Multiply opening cash by 0.08. The purchase must also preserve the cash reserve. Bills still settle separately.']
  ]],
  ['AI development', 'Plan a stable training run', 'Model designer', [5,7,8,12,13,14], [
    ['The observatory wants its first 7B Language model. What should come first?', ['Sign the brief before finishing a new model','Publish your oldest model','Close the Free plan'],0,'Only a qualifying model finished after signing counts. Leave time for review.'],
    ['A run shows loss spikes at a high learning rate. What is your first adjustment?', ['Raise the rate','Cancel immediately','Lower it to 1×'],2,'Rates at or below 1.2× avoid the rate-driven instability. Canceling forfeits the data fee.'],
    ['A 70B model needs effective research skill of 180. Your team provides 139. How many more points do you need?', 'skill',41,'180 minus 139 equals 41. Also check network eligibility, available memory and operating costs.']
  ]],
  ['Marketing', 'Get attention without overspending', 'Publisher', [8,10,21,22], [
    ['A new Career company has 800 core users. How many more does it need for the marketing team?', 'users',200,'New Career companies reach the marketing milestone at 1,000 core users. Keep your core service healthy as you grow.'],
    ['You want your team to draft posts while you make the final decision. Pick a strategy.', ['Automatic','Approval','Manual'],1,'Approval puts drafts in your queue for up to three days.'],
    ['Which cost is outside the 30-day ad budget?', ['Team salaries','A paid team promotion','An automatic team ad'],0,'Team salaries and the model launch event budget are separate expenses.']
  ]],
  ['Corporate finance', 'Distinguish cash from income', 'Treasurer', [9,10,26,29,30,31], [
    ['Your business earns $3,600 monthly after expenses. About how much reaches cash each day before one-time transactions?', 'USD',120,'The game settles a thirtieth of the monthly result each day.'],
    ['The founder is CEO and MRR is $100,000. What is the maximum monthly salary?', 'USD',15000,'Salary is limited to 15% of MRR with a $5 million ceiling. Check whether the company can afford it.'],
    ['Your company has raised Seed and Series A, earns $250,000 MRR and has 55% board confidence. Why is the IPO blocked?', ['You need a fab','You need 60% board confidence','You need a different brand'],1,'With the CEO role, two rounds and $200,000 MRR, reaching 60% board confidence is the remaining requirement.']
  ]],
  ['Advanced technology', 'Plan a long-term research program', 'Chief architect', [20,27,28,32,33], [
    ['A project lists a $40,000 price. A patent costs 25% of that. What is the filing fee?', 'USD',10000,'A patent lets you license the discovery for royalties. Licensing halves its internal benefit until you withdraw the license.'],
    ['Which choice makes a new proprietary design available as physical stock?', ['Publish the blueprint','Schedule a foundry batch','Hire a salesperson'],1,'A design describes a chip. A completed fabrication batch supplies units you can install or sell.'],
    ['You want to train 100T after meeting the Career user milestone. Which trial must be complete?', ['A new IPO','The first 7B run','Independent safety trials'],2,'Finish the 50T model with RLHF, then the safety study. Next check 100T memory, staffing and funding.']
  ]],
  ['Your first year', 'Choose a safe next move with ARIA', 'Careful founder', [81,87,91,92], [
    ['Your power panels have gone dark during a temporary grid outage. What should you do first?', ['Dismantle all the servers','Check the blackout timer and backup options','Buy another training rack'],1,'Keep the layout. Power can return when the clock advances. Review the proposed repair or backup cost before spending.'],
    ['You have $25,000. Training costs $6,000 today and the business loses $3,000 over 30 days. With no other changes, how much cash remains?', 'USD',16000,'The data fee leaves $19,000. Subtract monthly losses of $3,000 to reach $16,000.'],
    ['You disabled executive Autopilot. A marketing campaign still spent money. Where should you check next?', ['Marketing team settings','A rack’s fiber connection','Your model’s name'],0,'Turning off executive automation leaves independent team and construction instructions in place. Review their budgets individually.']
  ]]
]

const glossary = [
 ['ARIA',85,'Your offline CEO assistant. Ask for a recommendation, choose a topic or check the health of your company.'],
 ['Autopilot',91,'The switch that allows executives to act automatically within their authority. Other teams have their own controls.'],
 ['Forecast',92,'An estimate of your cash if current conditions continue. Check the assumptions before making a purchase.'],
 ['Practice',94,'A way to try decisions without keeping them in your company. Academy courses offer shorter exercises.'],
 ['Quick create',89,'A guided way to choose a training plan from a purpose and a budget.'],
 ['Relaxed',83,'A way to learn the business with bankruptcy protection.'],
 ['Reserve',91,'Money set aside to keep an automated purchase from consuming all your operating cash. Ordinary bills still need paying.'],
 ['AGI',32,'Artificial general intelligence. The final sequence of model studies in this simulation.'],
 ['API',24,'An interface that lets another company’s software request results from your model.'],
 ['Arena Elo',13,'A competitive preference score. A higher live score raises your position against rivals.'],
 ['Campus',25,'An operating site with buildings and rack space. An extra room on one site is still part of that same site.'],
 ['Churn',11,'Customers leaving the service. Poor uptime, competing offers and high prices can all contribute.'],
 ['Commission',3,'A one-time brief for a story client. A successful delivery raises trust with that client.'],
 ['Core users',10,'Your Free, Pro and Ultra customers combined. Social followers and app users are counted separately.'],
 ['CU',4,'Compute units. A common measure of processing power. Output in tokens per second also depends on the model.'],
 ['CUDA',14,'Specialist GPU programming skill. Hire engineers to improve serving and qualify for efficiency upgrades.'],
 ['Equity',30,'Your ownership share. Selling equity brings in capital and can reduce your control.'],
 ['Fab',28,'A semiconductor factory that can turn chip designs into physical inventory.'],
 ['GPU',6,'Graphics processing unit. This processor performs many calculations at once for training and inference.'],
 ['GPQA',13,'The science benchmark. Compare models on difficult science questions.'],
 ['Inference',11,'Using an existing model to answer new requests. Too little inference capacity reduces uptime.'],
 ['IPO',30,'Initial public offering. Investors buy a portion of the company as it enters the public markets.'],
 ['Loss',12,'The error measured during training. A decreasing value generally indicates learning.'],
 ['MMLU',13,'A benchmark for general knowledge across multiple subjects.'],
 ['MoE',13,'Mixture of experts. Activating only a subset of the model for each token can reduce serving cost.'],
 ['MRR',9,'Monthly recurring revenue before operating expenses. One-time order receipts are separate.'],
 ['MW',17,'Megawatt. One MW equals 1,000 kW. Check peak demand and available supply together.'],
 ['Net income',9,'Monthly revenue remaining after operating costs, penalties and taxes.'],
 ['PUE',17,'Power usage effectiveness. Total facility power divided by computing equipment power. Lower is generally better.'],
 ['RLHF',7,'Reinforcement learning from human feedback. A safety-oriented training step required by the AGI studies.'],
 ['SLA',24,'Service-level agreement. An uptime promise with penalties if your delivery falls short.'],
 ['SWE',13,'Software engineering benchmark. Compare how well different models handle coding tasks.'],
 ['Token',11,'A small piece of output. Tokens per second, or t/s, measure how quickly your system can respond.'],
 ['Training',7,'Developing a future model. Training competes with customer requests for shared hardware.'],
 ['Uptime',11,'The share of demand your system can serve, up to 100%.'],
 ['Valuation',29,'An estimate of what the company is worth. Use cash to decide what you can spend today.'],
 ['VRAM',14,'The memory available to a GPU. Too little memory for the serving model slows output.']
].map(([name,id,meaning])=>['Glossary',name,id,meaning])

const milestones = [
 ['1,000','Marketing team',22],['10,000','Enterprise bids',24],['100,000','Advanced Discovery',20],
 ['1 million','International expansion and Devices',25],['10 million','Silicon',28],
 ['20 million','Robotics',27],['100 million','Mega AI city',25],['500 million','Late AGI trials',32],
 ['1 billion','Global leadership badge',33]
]
