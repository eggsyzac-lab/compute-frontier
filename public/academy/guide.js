// The complete 35-topic Advanced 4.2 guide. Chapter numbers are persistent deep links.
const chapters = [
  [
    "home",
    "Which building is mine?",
    "Campus  /  Day 1",
    [
      [
        "Your job",
        "You run an AI company. Buy computing power, train a model and release it. Customers then use those same computers. Keep the service fast enough that customers stay and their payments cover your bills."
      ],
      [
        "Look for the orange sign",
        "The short building with rooftop fans is your Data center. Tap its orange sign or the orange button at bottom left. The taller Office opens the business menu. Tapping the company name does the same thing."
      ],
      [
        "Where did the campus go?",
        "The room with desks and numbered floor pads is the GPU Lab. Tap Campus along the bottom to go outdoors. If you see an office with marketing staff, back out to the company menu and close it with ×."
      ],
      [
        "Your next goal",
        "Open Global → Career. The current stage tells you what to do next. If you already have millions of users, start with the later chapters on capacity and career goals."
      ]
    ]
  ],
  [
    "location",
    "Pick a starting point",
    "New game  /  Career",
    [
      [
        "One safe way to learn",
        "Use an empty slot, choose Career and name the company and CEO. The example here uses Normal, San Francisco and a company called Nova AI. All amounts are simulated dollars. Your market and events can change them."
      ],
      [
        "Choose your budget",
        "Easy gives $500,000, Normal $100,000, Hard $15,000 and Founder challenge $2,500. These labels describe your starting budget and Lab. Even the bedroom start in Advanced has access to the hall."
      ],
      [
        "Other ways to play",
        "Sandbox lets you adjust money, markets, competition and technology. Endless has no deadline. Challenge has six timed scenarios, including a blackout and a turnaround. Watch the required streak of consecutive days."
      ],
      [
        "Control the clock",
        "The pause symbol freezes time. At 1×, four real seconds pass per game day. Use 2× or 5× to skip ahead. Many full-screen menus stop the clock. Close them and watch the date to check."
      ]
    ]
  ],
  [
    "job",
    "Get paid for the first rack",
    "Commissions  /  Bluewake Ferries",
    [
      [
        "Choose The night crossing",
        "With time paused, tap Commissions on the campus panel or the brief count at the bottom. Accept Bluewake Ferries before buying the rack. Our first setup fee was $83. Your job is to keep the ferry’s passenger list available."
      ],
      [
        "What counts",
        "The first brief needs an additional hall rack delivering at least 0.9 compute units for four days within 18. A Lab rig or Dispatch computer cannot fill this order. If you already bought a rack, read the new target before spending."
      ],
      [
        "Go straight to the preview",
        "After accepting, tap Data center in the brief. This shortcut takes you to the rack quote. If you open the hall from campus instead, choose Preview rack yourself."
      ],
      [
        "One job at a time",
        "Only qualifying days count. They can be spread out. The setup fee is lost if you withdraw or miss the deadline. A commission is optional and pays once."
      ]
    ]
  ],
  [
    "quote",
    "Install a working server",
    "Data center  /  Hall 01  /  Preview rack",
    [
      [
        "Check the quote",
        "Choose the Cairn Finch I on the suggested striped row. Our preview showed bay E2, $890, +1 CU and $22 monthly operating cost. CU means compute units, the game’s measure of processing power. Check your own price."
      ],
      [
        "Tap Confirm once",
        "A preview is free. Confirm spends the money. Inspect the new rack and look for about 1 CU delivered. If you see zero, follow the connection checks in the construction chapter."
      ],
      [
        "Collect $1,650",
        "Close the hall with ×. Run the clock until four qualifying days have passed. Pause and open Result or Commissions. Our first payment arrived on Day 5. The cash arrived automatically. Tap File report to free the slot."
      ],
      [
        "Check the math",
        "Our $100,000 became $100,674. The fee, the rack and running costs came out before the $1,650 payment. Monthly recurring revenue was still zero."
      ]
    ]
  ],
  [
    "stars",
    "Take the observatory job",
    "Commissions  /  Hillcrest Observatory",
    [
      [
        "Use the first-model discount",
        "After filing the ferry report, select Lost star charts. Accept before your first model finishes. In this run we paid $115 and the job offered $2,300 for a new 7B or larger Language model."
      ],
      [
        "Leave time for review",
        "The first brief allowed 40 days, including two qualifying review days. An older model already in your library cannot count. A new private model can, so you can finish the job without rushing a public launch."
      ],
      [
        "Why an extra computer helps",
        "Our hall rack was enough for the ferry but slow at training. A single Finch I estimated about 71 days at the default split. The discounted Lab rig on the next page cut the estimate to seven days alongside that rack."
      ],
      [
        "If the offer differs",
        "Follow the specialty, size and deadline printed on your version of the brief. Later orders change. You can skip the job and still release a model."
      ]
    ]
  ],
  [
    "rig",
    "Add the $1,200 Lab rig",
    "Lab  /  Build  /  Compute",
    [
      [
        "Find the numbered floor",
        "Close Commissions. Tap Lab along the bottom, then Build at the top left. Under Compute, find Consumer rig. In our game the founder grant gave us 10 CU and 48 GB for $1,200."
      ],
      [
        "Choose Install",
        "Install uses an available pad. Place lets you pick the pad yourself. Buy just one at the discounted price. Our 1 CU hall rack plus the Lab rig supplied about 11 CU together."
      ],
      [
        "Why both rooms matter",
        "The Lab is a small room for individual GPU rigs. The Data center lets you design a much larger hall. Both supply your models. Linked bays show equipment you already own and do not give a second copy of its output."
      ],
      [
        "A shorter start",
        "If you want to skip commissions, buy this rig first and go straight to Models. No hire is required for your first 7B training run."
      ]
    ]
  ],
  [
    "newmodel",
    "Train your first AI",
    "Models  /  Training",
    [
      [
        "Give the model a name",
        "Type a name such as Nova One. Leave the specialty on Language, the model size at 7B and the architecture on Dense. The B stands for billion parameters. Leave RLHF on for human-feedback training."
      ],
      [
        "Use the defaults once",
        "Keep the learning rate at 1× and training at 75%. Scroll down the side panel to find Compute allocation. With the two machines, Start training showed $234 and 7d. A Lab rig alone estimated about eight days."
      ],
      [
        "Start training and run time",
        "Tap Start training. Return to campus and run at 1×. Training uses the data fee immediately. The model stays private when it finishes. When you see Plan release, pause."
      ],
      [
        "Watch the second price",
        "The first 7B run uses a discounted starting model. With the same settings our next quote was $58,140. Read the price and duration before tapping Start training again."
      ]
    ]
  ],
  [
    "now",
    "Open for business",
    "Models  /  Training or Library  /  Plan launch",
    [
      [
        "Choose Commercial",
        "Open your finished model and tap Plan launch. Keep the delay at 0 days, Pro at $20, Ultra at $200 and marketing at $0. Your first public launch attracts viewers without a paid campaign."
      ],
      [
        "Give customers the GPUs",
        "Scroll down to Inference. For a first launch with no other training, move Inference to 100%. This gives the machines to people asking the model questions. Tap Launch now and then Return to lab."
      ],
      [
        "Check the first few days",
        "Let three days run and open Finance. Also file Hillcrest’s report once its two review days finish. Your first public model completes the first Career goal when the day advances."
      ],
      [
        "Other release choices",
        "Open weights attracts more trials but fewer paid conversions. Private keeps the existing public service unchanged. A new public model replaces the live one. A relaunch needs ad spend for extra viewers."
      ]
    ]
  ],
  [
    "finance",
    "Read the money correctly",
    "Finance  /  Overview",
    [
      [
        "Cash is available now",
        "In our example on Day 15, the bank held about $101,580. We had 1,850 core users. The display rounds that to 1.9K. These figures describe one playthrough."
      ],
      [
        "MRR is a monthly estimate",
        "Monthly recurring revenue was about $4,970. Net income was about $3,760 after expenses and tax. A positive result means operations earn money. Divide by 30 for the approximate daily gain, about $125 here."
      ],
      [
        "Why cash still changes",
        "Equipment, data, setup fees, job payments, loans and other one-time transactions change cash separately. Open Global → Career → Statements for a breakdown and weekly balance history."
      ],
      [
        "Choose a next goal",
        "Grow toward 10,000 users with positive monthly income. A new employee on $7,000 a month would turn this example into a loss unless the hire brought in enough extra income."
      ]
    ]
  ],
  [
    "subs",
    "What each subscriber pays",
    "Finance  /  Subscriptions",
    [
      [
        "Free, Pro and Ultra",
        "All three plans start open. At full service, Free earns $0.36 per user per month from ads. Pro starts at $20 and Ultra at ten times Pro. Only paid customers pay a subscription fee."
      ],
      [
        "A simple example",
        "1,000 Free users, 100 Pro users and 5 Ultra users give $360 + $2,000 + $1,000, or $3,360 per month at default prices and full uptime. Subtract payroll, energy, maintenance, taxes and other costs to find profit."
      ],
      [
        "Change prices carefully",
        "Set the next Pro price in Plan launch or Plan relaunch. Higher prices can reduce paid demand. Closing a plan immediately removes every user on that plan. Keep at least one tier open."
      ],
      [
        "Count the right audience",
        "Followers, product users, enterprise seats and core subscribers are different. Career subscriber goals count Free, Pro and Ultra together. At large scale, distribution and service also cost money."
      ]
    ]
  ],
  [
    "global",
    "Keep the service online",
    "Global  /  Compute allocation",
    [
      [
        "Read the pair left to right",
        "The lower bar in our example says 104 / 1,399 tokens/s. Users requested 104 units of text per second. We could serve 1,399, leaving 1,295 spare. A token is a small chunk of model output."
      ],
      [
        "Uptime follows capacity",
        "If demand is 10,000 t/s and you can supply only 8,000, the game shows 80% uptime. Customers may leave and contracts can incur penalties. Aim for 100% and hold extra capacity for spikes."
      ],
      [
        "Training or inference?",
        "Training builds a future model. Inference answers customers today. Moving the Training slider up takes shared GPUs away from customers. Move it down when service falls. Restore a training share before your next run."
      ],
      [
        "Try Auto split",
        "Global → Auto split aims to leave 10% headroom over demand and gives spare capacity to active training. Moving the slider returns to manual control. Dedicated regional capacity follows its own assignment."
      ]
    ]
  ],
  [
    "progress",
    "Improve model quality",
    "Models  /  Training  /  Advanced settings",
    [
      [
        "Read the loss graph",
        "A falling loss means the model is learning. Spikes waste time. Start at 1× and keep the learning rate at or below 1.2× to avoid rate-driven instability. Canceling loses progress and the data fee."
      ],
      [
        "Choose a dataset",
        "Web crawl is inexpensive but carries copyright risk. Curated code and math help coding scores. Licensed books cost more. Synthetic data above 40% risks model collapse. The starter mix is 35% web, 35% code, 20% books and 10% synthetic."
      ],
      [
        "Pick the right model",
        "Language is a versatile first choice. Coding, reasoning, science, media, agents and robotics can suit particular customers. Larger models generally need more memory and serve fewer requests on the same equipment."
      ],
      [
        "Continue a family",
        "Use Family & architecture to group versions. Useful Playground feedback supports later versions in the same family. Compare demand and memory before switching your live service."
      ]
    ]
  ],
  [
    "ranks",
    "Compare models before launch",
    "Models  /  Library and Rankings",
    [
      [
        "Four scores tell different stories",
        "MMLU measures general knowledge, SWE measures coding, GPQA measures hard science and Arena Elo measures competitive preference. Higher is better. Ranking uses the live model’s Elo. First place triggers a one-time wave of signups."
      ],
      [
        "Live versus trained",
        "Library stores finished models. Trained means available to test. Live means the public is using it. Before changing the live one, read New capacity, New demand and New uptime in the launch plan."
      ],
      [
        "When you can go bigger",
        "7B needs no researcher. The effective research thresholds for 70B, 400B and 1.8T are 180, 270 and 355. Above 7B, or for MoE, you need a working Lab switch or a qualifying hall or fleet rack."
      ],
      [
        "Dense or MoE",
        "Dense uses the full network. Mixture of experts, or MoE, uses a subset per token. It can cut serving load. The game requires MoE for 1.8T and larger. Plan the cost of running the model after training."
      ]
    ]
  ],
  [
    "research",
    "Serve more people per GPU",
    "Models  /  Research",
    [
      [
        "Check serving VRAM",
        "VRAM is the fast memory GPUs use for the model. When required memory exceeds what you have, throughput falls. A fresh 7B model here showed 19 GB needed. The 16 GB hall rack alone was short. The 48 GB Lab rig helped."
      ],
      [
        "Quantization",
        "Hire CUDA engineers for the skill requirements. FP8 costs $95,000 at 45 CUDA skill, halves the memory per parameter and raises throughput by 40%. INT4 costs $165,000 at 95 skill, requires FP8 and adds another 50% while reducing memory again."
      ],
      [
        "Speculative decoding",
        "At 140 CUDA skill, $260,000 buys a method that predicts groups of tokens and raises output by 80%. These upgrades benefit existing models. Check the projected gain against the cost of new servers and salaries."
      ],
      [
        "Which research menu?",
        "Models → Research improves serving. Discovery covers broader industrial projects. Global → AGI research runs separate advanced trials."
      ]
    ]
  ],
  [
    "plans",
    "Design a server room",
    "Data center  /  Inspect, Build and Plans",
    [
      [
        "Start with striped rows",
        "Drag to pan, pinch to zoom and use the curved arrows for four views. Tap a machine in Inspect. Build lets you tap a bay or drag a part. The orange Confirm button commits the quoted cost."
      ],
      [
        "Connect an ordinary bay",
        "Use Plan connection if offered. Power runs from panels, network fiber from switches and coolant pipes from chillers. Chillers and switches also need power. Leave a clear path from the door so technicians can reach the equipment."
      ],
      [
        "Diagnose lost output",
        "Switch Natural to Utilization, Heat, Power, Coverage, Airflow or Network. Heat above 48°C slows hall equipment and speeds wear. Align fans, cool hot neighbors, check overloaded circuits and service damaged machines."
      ],
      [
        "Copy a proven layout",
        "Inspect offers Move, Retrofit and Remove. Removal recovers only part of the cost. Undo can reverse the latest eligible order on the same day. Use Plans → Save layout, then preview its cost and fit in another hall."
      ]
    ]
  ],
  [
    "manager",
    "Delegate construction",
    "Data center  /  Manager",
    [
      [
        "Auto, Review or Manual",
        "Auto handles repairs first and looks for extra capacity every three days. Review asks before spending. Manual leaves the work to you. Tap Apply policy after changing the mode or limits."
      ],
      [
        "Understand the budget",
        "By default the allowance is 8% of cash at the start of a 30-day cycle and the reserve is 40%. At $100,000, that is up to $8,000 in orders while leaving $40,000 untouched by manager purchases. Bills can still reduce that balance."
      ],
      [
        "Your decisions",
        "Managers may expand an existing site within policy. You approve land, new campuses and borrowing. Check a pending proposal or crisis before assuming the manager is inactive. Classic imports begin in Review."
      ],
      [
        "More space at home",
        "Choose View campus to work on land. Buy an adjoining lot, plan roads and build another data center. An isolated hall delivers only 65% throughput. A second hall on the same land is still part of your original site."
      ]
    ]
  ],
  [
    "lab",
    "Protect the original Lab",
    "Lab  /  Build  /  Installed",
    [
      [
        "Use the local meters",
        "Power is electricity demand. 1 MW equals 1,000 kW. The Lab temperature on the top bar describes this room. A cool Lab can coexist with a hot remote hall. Use each facility’s own display to diagnose trouble."
      ],
      [
        "Upgrade in the right order",
        "Read the power and temperature previews before installing a GPU. Add CRAC air cooling or a liquid chiller for heat. A transformer raises capacity. Solar cuts grid demand and backup power helps during outages."
      ],
      [
        "Protect your investment",
        "Install an InfiniBand switch before H100 or B200 units in the Lab. A disabled switch also affects performance. Lab heat above 47°C starts limiting output. Severe heat can destroy a GPU. Inspect faults and repair early."
      ],
      [
        "Read PUE",
        "Power usage effectiveness measures facility power divided by computing equipment power. A lower ratio near 1 means less overhead. PUE may rise while hardware idles even though the bill falls."
      ]
    ]
  ],
  [
    "staff",
    "Hire for one bottleneck",
    "Staff  /  Recruit, Team and Offers",
    [
      [
        "Need to train a larger model?",
        "Choose ML research scientists. They speed training and increase research skill. CUDA engineers raise inference speed and reduce memory overhead. Look at effective skill, since morale and traits affect the total."
      ],
      [
        "Are machines failing?",
        "Hire a data center technician to help with equipment and cooling efficiency. Alignment specialists reduce model safety risks and help meet deal requirements. Enterprise sales specialists qualify you for larger API customers."
      ],
      [
        "Budget before hiring",
        "A named specialist can have both a signing fee and monthly pay. Check the salary against net income. Team shows existing employees. Offers is where you respond to a rival trying to recruit one of them."
      ],
      [
        "Keep key people",
        "Counter with a raise, bonus or compute allocation, or let the employee go. Compute grants reduce the pool available to the company. Recheck research and service levels after a departure."
      ]
    ]
  ],
  [
    "ops",
    "Choose who runs each task",
    "Company name  /  Departments",
    [
      [
        "Appoint a manager",
        "Assign an eligible specialist. HR can hire or counter rival offers. Finance can move computing power toward service. Research can limit risky learning rates and buy serving upgrades. Infrastructure can service equipment."
      ],
      [
        "Set limits",
        "Try Review to see recommendations before approving them. Auto allows one action per day for a manager within their limits. Check CEO reports and Promotions to see what happened and develop staff."
      ],
      [
        "Why so many teams?",
        "Staff recruits individuals. Departments assigns them management duties. Discovery → Workforce hires groups of workers. Marketing runs the social team. Data center → Manager controls physical construction."
      ],
      [
        "Diagnose unexpected changes",
        "If your GPU split changes, check Global → Auto split and the Finance manager before resetting the slider. For unexpected equipment purchases, check the construction policy and regional expansion settings."
      ]
    ]
  ],
  [
    "discovery",
    "Research new technology",
    "Discovery  /  Research and Workforce",
    [
      [
        "Follow the branches",
        "There are 108 discoveries across 12 fields. Select a node to see cost, prerequisites, time, risks and benefits. Start with an unlocked office project. Advanced experiments may need a campus research building or an accessible science bench with power and fiber."
      ],
      [
        "Fund one experiment",
        "Lean is cheaper and riskier. Priority costs more and finishes sooner. A setback at 60% can be resolved by paying for replication or reworking from 20% for free. Canceled funding is lost."
      ],
      [
        "Patents and licensing",
        "Filing costs 25% of the listed project price. Licensing earns monthly royalties but halves that discovery’s internal bonus. Withdraw the license to recover the full bonus. Effects shows the results."
      ],
      [
        "Protect your workforce",
        "Overtime adds 25% output and pay. Recovery shifts reduce fatigue. Train teams, watch retention and appoint a director for automatic shifts. Decisions contains crises and their deadlines."
      ]
    ]
  ],
  [
    "social",
    "Build a following",
    "Social  /  Choose a network",
    [
      [
        "Choose where to post",
        "Pulse is for short updates. Frame showcases images. Loop and Streamly support video-style posts. Threadline is for discussion and Connect for business. These fictional networks and all their users exist inside your game."
      ],
      [
        "Create your account",
        "Select a network, choose the account or posting control and set your company handle, bio and logo. Join that network. Write a post or attach a supported project. Check Mentions for things people make with your models."
      ],
      [
        "Listen to complaints",
        "Follow creators, reply to comments and look at messages. Slow responses point to inference capacity. Complaints about price or quality may call for a different launch plan. A follower is a potential customer."
      ],
      [
        "Testing the model",
        "Company name → Playground lets you try trained models and rate results. Offline responses and media are simulated. The optional online chat uses a separately configured provider, which may charge you."
      ]
    ]
  ],
  [
    "marketing",
    "Let a marketer post for you",
    "Company name  /  Marketing",
    [
      [
        "Hire the right person",
        "Choose Team → Social Media Manager. In San Francisco, Ada Okeke’s base pay is $480 a month. Her basic assignment covers two feeds a day and can rotate across all six. Add creators or other roles when income supports them."
      ],
      [
        "Connect your profiles",
        "Under Strategy, use Create six accounts or Create remaining accounts. Choose the networks you want. Start with Approval so you can read drafts in Approvals. Drafts expire after three days."
      ],
      [
        "Move to Automatic",
        "Your team can post and reply as days pass. To avoid ad spend, leave automatic ads off. To authorize ads, enter the 30-day limit, tap Set limit and enable automatic ads. Team payroll and launch spending are separate."
      ],
      [
        "Market a new model",
        "Use Campaigns for a scheduled or live release, depending on the offer. Check Insights for reach and engagement. Compare actual signups and profit in Finance before increasing the budget."
      ]
    ]
  ],
  [
    "bids",
    "Earn money on outside jobs",
    "Dispatch  /  Hardware, Contracts and Energy",
    [
      [
        "A separate equipment room",
        "Dispatch runs work for other customers. Its Hardware purchases stay in a separate room. Buying a processor here will not rescue the uptime of the model in your main Lab."
      ],
      [
        "Practice with one small job",
        "In Hardware install a Cairn Finch I. Under Contracts look for Data processing, select one lane and bid below the ceiling. Check the preview and leave off-peak scheduling off for a fast first delivery. Run one day, then check Dispatch for a result."
      ],
      [
        "Know what is missing",
        "Read the limiting resource. A full uplink needs fiber, a congested internal network needs a switch and low memory needs RAM. A reservation can borrow spare company GPUs while jobs are queued. Check public uptime after increasing it."
      ],
      [
        "Read the conditions",
        "Batch work can use cheap hours from 10 pm to 7 am. Late batches pay nothing and can incur a penalty. Live services must run when needed. Energy shows hourly demand, storage, grid prices and renewable coverage."
      ]
    ]
  ],
  [
    "enterprise",
    "Win business customers",
    "Finance → Enterprise   /   Global → Enterprise",
    [
      [
        "Direct API contracts",
        "Finance → Enterprise lists fixed agreements. An API lets other software use your AI. An SLA is the service level you promise. Orbit Docs needs 45 sales skill and adds 1,100 t/s of demand. It pays $68,000 per month for 97% uptime. Below that target, penalties accrue daily."
      ],
      [
        "Phone makers and other bids",
        "In Global → Enterprise → Clients, choose Phone makers. Try a Language pilot with TECNO before a larger rollout. The company names appear in fictional deals. Check skill, trust, Elo, memory, integration cost and spare output."
      ],
      [
        "How the model reaches people",
        "Cloud runs on your servers. Hybrid needs FP8 and uses less server capacity. On device needs INT4 and a 7B or 70B model. Compare revenue after expenses. A stronger service promise can cost more to miss."
      ],
      [
        "Protect the deal",
        "Pilot, Regional and Full rollout run for 30, 90 and 360 days. Track Bids and Contracts. Five consecutive service misses can lose the customer. Auto-renew keeps the existing terms."
      ]
    ]
  ],
  [
    "sites",
    "Expand beyond headquarters",
    "Global  /  Regional sites",
    [
      [
        "Which expansion counts?",
        "A hall is a room on an existing campus. A regional site is another campus where you order hardware in bulk. Open Sites and compare local prices and monthly costs. The first tier has 50 bays and a $5M base price. It includes a B200, grid, liquid cooling and one crew."
      ],
      [
        "Pick its job",
        "Shared follows the company split. Inference protects live customers. Training reserves a site for the next model. Lease out sells its capacity to tenants. Leased machines cannot also serve your users."
      ],
      [
        "Order responsibly",
        "Under GPU orders compare the projected gain against peak power, heat removal, bays and crew coverage. One crew covers 25 racks. Use Power to strengthen the site. Adding chips alone can leave a supply problem unresolved."
      ],
      [
        "Rent during a surge",
        "Cloud rents extra inference. A burst limit can cover temporary gaps. Review the monthly quote, set a spending limit and cut rentals when owned capacity catches up. Rented inference will not train your next model."
      ]
    ]
  ],
  [
    "markets",
    "Compare locations and rivals",
    "Global  /  World markets",
    [
      [
        "Read the map",
        "The Global map shows 28 game regions. Use Network, Power and Demand to compare potential sites. Land prices, tariffs, exchange rates, taxes and demand are fictional game values. The city picker also works when markers overlap."
      ],
      [
        "Know what you are buying",
        "Company name → World map offers offices for reach and smaller fixed data centers for compute. For bulk machines use Regional sites. In World markets, subsidiaries need local operations and a released model. Compare link costs with projected regional gains."
      ],
      [
        "Watch twelve rival labs",
        "Rivals adjust prices, invest, compete for contracts and take customers. A 90-day distribution deal can help reach and power bills. Exchange lets company cash buy risky stakes in rivals. Both buying and selling incur a spread."
      ],
      [
        "Use debt cautiously",
        "Treasury shows the interest rate, initial fee and repayments on loans. Interest affects profit. Principal repayments also lower cash. Check the first installment and avoid borrowing to cover a permanent monthly loss."
      ]
    ]
  ],
  [
    "products",
    "Build apps on your AI",
    "Global  /  Products",
    [
      [
        "Give a model another use",
        "After a public launch, choose New product. Match a trained model to a service, choose a name, price and team size. A coding model suits developer tools. The development team costs money before the first sale."
      ],
      [
        "Check the unit economics",
        "A product can bring in its own paying users, but those users also consume tokens. Inspect the projected margin and the effect on your core service before scaling. Robotics also needs manufactured stock to sell."
      ],
      [
        "Route cheaper traffic",
        "If you have a lighter trained model than your live one, Routing can send a percentage of Free traffic to it. This can reduce demand on the main model and free capacity for paying customers."
      ],
      [
        "Keep the counts straight",
        "Global lists Core users and App users separately. A large app audience improves the business but does not satisfy a core subscriber milestone. Pausing a product and retiring it have different consequences."
      ]
    ]
  ],
  [
    "silicon",
    "Design and manufacture chips",
    "Global  /  Silicon",
    [
      [
        "Build a design team",
        "In the Silicon Lab, hire a chip architect. Design lets you choose a technology and profile. Compare compute, memory, power, design fees and production cost. A finished design counts toward Career. You still need units to install."
      ],
      [
        "Pay a foundry",
        "Foundry turns a design into physical stock. External manufacturers have different access fees, lead times and output. Check how many units you will actually be able to power or sell before ordering a batch."
      ],
      [
        "Invest in your own factory",
        "Research Chiplets, then 3D stack to unlock a company fab. The build costs $165 million, takes 26 game days and adds $480,000 per month in overhead. Owning one is a late Career requirement."
      ],
      [
        "Sell or deploy",
        "Use Sales for outside orders or equip your own regional sites with available stock. A high-output design can still be a poor choice if energy and cooling costs erase the advantage."
      ]
    ]
  ],
  [
    "ceo",
    "Separate your personal money",
    "Company name  /  Founder life  /  Income",
    [
      [
        "Two balances",
        "Company cash pays for payroll, racks and experiments. Your personal wallet receives your salary and eligible rental income. Valuation estimates what the business is worth. You cannot simply spend the valuation."
      ],
      [
        "Set a sustainable salary",
        "Enter a whole dollar amount or tap Max, then Set salary. The limit is 15% of monthly recurring revenue, capped at $5 million per month. A company with $100,000 MRR can set at most $15,000."
      ],
      [
        "When can I take $5 million?",
        "You need at least $33,333,334 MRR and the CEO role. Your salary is a company expense. Check net income afterward. Pay is distributed over game days and can be suspended when cash runs out."
      ],
      [
        "Personal choices",
        "Use Homes, Cars and Property inside Founder life for personal purchases. Meetings handles team and board opportunities. If a lifestyle purchase is blocked while company cash is high, check the personal wallet first."
      ]
    ]
  ],
  [
    "investors",
    "Raise money and go public",
    "Company name  /  Investors",
    [
      [
        "Consider outside money",
        "Funding exchanges a share of the company for cash. The standard Seed offer after your first model is $45,000 for 15%. Series A requires $15,000 monthly revenue. Compare the cash with the founder ownership you give up."
      ],
      [
        "Keep the board on your side",
        "After funding, check Board for its next revenue target and date. Meet the target and keep net income nonnegative. Missed targets hurt confidence. Below 30%, a listed company or founder with under 50% ownership can lose the CEO role."
      ],
      [
        "Prepare an IPO",
        "An initial public offering lists your company. Complete Seed and Series A, keep the CEO role, reach $200,000 MRR and hold at least 60% board confidence. Use Investors → Stock → Go public. Investors buy 20% and private rounds close."
      ],
      [
        "If you lose the seat",
        "Your pay and some deal authority are suspended. Rebuild confidence to 45% and seek another vote in Investors. Use the Board page to track progress."
      ]
    ]
  ],
  [
    "board",
    "Run a public company",
    "Global  /  Boardroom",
    [
      [
        "Board",
        "Choose executives for a specific problem. A CTO adds capacity to fixed regional data centers. A COO cuts local electricity rates. Executive salaries can be substantial. Compare the monthly benefit to the cost."
      ],
      [
        "Markets",
        "Review acquisitions and possible challenges to your control. A listed company can spend corporate money on share buybacks. This raises founder ownership but uses cash you could have spent on hardware."
      ],
      [
        "Events and History",
        "Plan public events to reach customers and watch for negative coverage. Use History to compare company results over time. News on the campus ticker also covers industry shocks and rival announcements."
      ],
      [
        "Which finance screen?",
        "Investors handles fundraising and your public listing. Boardroom runs executive strategy. World markets → Exchange trades company holdings in rivals. Finance → Overview tells you if everyday operations are profitable."
      ]
    ]
  ],
  [
    "agi",
    "Complete the AGI program",
    "Global  /  AGI research",
    [
      [
        "Each stage has two costs",
        "First train the matching MoE model with RLHF. It can remain private. Then pay for the study, keep the required skills on staff and let time pass. The costs below cover the study alone. Training needs at least 1 GB per billion parameters for these sizes."
      ],
      [
        "5T and 10T",
        "Cross-domain reasoning requires 425 research, 50 safety and a 5T model. Budget $20M and 30 days. Long-horizon planning requires 490 research, 100 safety and a 10T model. Budget $120M and 60 days."
      ],
      [
        "50T and 100T",
        "Independent safety trials need 565 research and 150 safety, $500M and 90 days. Completing them unlocks 100T training. The final demonstration needs 650 research, 200 safety, $2B and 120 days."
      ],
      [
        "Finish the program",
        "The final bonus is 25% faster training and 10% more inference throughput. This is a game milestone. It does not train a real AI or require an online service."
      ]
    ]
  ],
  [
    "career",
    "The nine Career stages",
    "Global  /  Career  /  Corporate milestones",
    [
      [
        "1–3   Startup to regional",
        "1. Launch a public model. 2. Reach 10,000 core users and positive monthly net income. 3. Open one regional campus or complete three Dispatch jobs. The three story clients are commissions and do not count as Dispatch wins."
      ],
      [
        "4–6   Enterprise to international",
        "4. Reach one million users and 100,000 tokens per second. 5. Operate in three countries with at least one regional campus. Your headquarters counts. 6. Finish 12 Discovery projects and one Silicon chip design."
      ],
      [
        "7–9   Research to experimental",
        "7. Go public and reach 20 million core users. 8. Own a fab, file five patents and finish the AGI program. 9. You have reached Experimental computing. Keep growing or try another mode."
      ],
      [
        "Why a goal can look stuck",
        "The game checks the goals in order each day. Check earlier conditions too. Career lists current counts. Statements shows profit, Awards tracks achievements and Field guide contains short lessons."
      ]
    ]
  ],
  [
    "large-goal",
    "If you have 18 million users",
    "Pause  /  Export your company  /  Global",
    [
      [
        "Find the limiting factor",
        "This separate test company had 18M users and only 9,603 t/s of supply against 1,064,500 t/s of demand. That gave just 0.90% uptime. Your mix of paid users, products and contracts will differ. Read Global before starting the clock."
      ],
      [
        "If uptime is below 100%",
        "Move shared capacity toward inference, reduce Dispatch borrowing and review dedicated site routes. Try Cloud for a temporary gap. Check memory, cooling, staffing, power and lighter Free routing before buying millions of dollars in GPUs."
      ],
      [
        "If users grow but cash shrinks",
        "Review distribution costs, salaries, rentals, electricity, penalties and product teams. Pause unprofitable growth and repair service before another promotion. Leave cash for bills alongside construction reserves."
      ],
      [
        "If you want Stage 8",
        "A Classic import may show Stage 1 until time advances. Stabilize it first. Then check Career and your listing. If you meet all earlier goals and already went public, you need 2M more core users to go from 18M to 20M."
      ]
    ]
  ],
  [
    "settings",
    "Recover, save and get unstuck",
    "Settings  /  Load game  /  Field guide",
    [
      [
        "Protect your company",
        "Advanced autosaves your current company in one of four slots. Choose Settings → Export backup file before an update. Skip the clipboard. Use Import company to bring in that file. Android and browser storage are separate."
      ],
      [
        "Restore or remove carefully",
        "Look under Load game → Backups for weekly copies. Delete permanently removes that slot and all its local backups after confirmation. External exports survive. Classic imports have 30 game days of subscriber and service-penalty protection. Expenses continue."
      ],
      [
        "If time or training stops",
        "Check the date and speed, close full-screen menus and handle pending decisions. Make sure some working GPUs are assigned to training. A full customer load can leave Auto split with no room to start a new model."
      ],
      [
        "If the game slows down",
        "Settings → Performance → Low, 30 FPS, 65% resolution and Battery saver. Try Compatibility mode if the view freezes, then Apply settings. For keyboard play, B opens Data center, L switches Lab and Campus, M opens Models, G opens Global and Space pauses."
      ]
    ]
  ]
]
