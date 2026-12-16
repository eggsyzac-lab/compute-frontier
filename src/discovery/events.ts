// Every brief has a response chain, a field whose knowledge helps resolve it,
// and a fallback plan that trades service quality against immediate cash.
export type Metric = 'training' | 'inference' | 'growth' | 'power' | 'cooling' | 'reliability'
export const metrics: Record<Metric, string> = {
  training: 'Training',
  inference: 'Inference',
  growth: 'Demand',
  cooling: 'Cooling',
  power: 'Power use',
  reliability: 'Reliability',
}
type Brief = [title: string, summary: string, fallback: string]
function group(
  field: number,
  label: string,
  metric: Metric,
  role: number,
  contract: string,
  dispatch: string,
  briefs: Brief[],
) {
  return { field, label, metric, role, contract, dispatch, briefs }
}
export const series = [
  group(0, 'Supply chain', 'training', 1, 'Buy priority supply', 'Qualify an alternate part', [
    [
      'Wafer shortage',
      'A foundry cut next month’s wafer allocation. Your new accelerator batch has no slot.',
      'Accept a later run',
    ],
    [
      'Border delay',
      'An incoming pallet of accelerator cards is awaiting inspection. A lab upgrade depends on it.',
      'Wait for clearance',
    ],
    [
      'Memory allocation',
      'The memory supplier moved a large order ahead of yours. Local spares are running out.',
      'Use reduced batches',
    ],
    [
      'Recalled modules',
      'A vendor recalled a series of management boards. Affected racks are out of service.',
      'Park the affected racks',
    ],
    [
      'Factory refit',
      'A supplier has stopped producing your preferred network adapter during a refit.',
      'Use previous generation',
    ],
    [
      'Late optical parts',
      'Optical links missed the weekly cargo flight. The training pool cannot expand on time.',
      'Delay commissioning',
    ],
    [
      'Substrate price jump',
      'Industrial substrate prices are rising fast. Your vendor will only honor urgent orders.',
      'Ration replacements',
    ],
    [
      'Test backlog',
      'A verification line is booked by another lab. Several boards await final checks.',
      'Wait for certified stock',
    ],
    [
      'Packaging strike',
      'An industrial dispute at the packaging plant interrupted module shipments.',
      'Wait out the strike',
    ],
  ]),
  group(1, 'Model operations', 'growth', 3, 'Book outside evaluation', 'Run internal review', [
    [
      'Release regression',
      'Reviewers found inaccurate citations in a release candidate. Customers want a benchmark rerun.',
      'Postpone the release',
    ],
    [
      'Translation gap',
      'A new language pack struggles with regional terms. A distributor wants stronger evaluation.',
      'Limit availability',
    ],
    [
      'Benchmark drift',
      'An updated reasoning benchmark has changed the order of the leaderboard.',
      'Publish a research note',
    ],
    [
      'Training overlap',
      'A university reports overlap between public examples and an evaluation dataset.',
      'Retract affected scores',
    ],
    [
      'License inquiry',
      'A rights holder asks the model team to verify a dataset agreement.',
      'Exclude disputed data',
    ],
    [
      'Unstable responses',
      'A pilot customer flagged inconsistent answers during consecutive sessions.',
      'Restrict the pilot',
    ],
    [
      'Dataset appeal',
      'Independent creators want clarification on how model examples were selected.',
      'Pause the campaign',
    ],
    [
      'Calibration review',
      'The alignment team recommends more confidence checks before a public demonstration.',
      'Cancel the demonstration',
    ],
    [
      'Local adoption',
      'A growing market wants assurances your model handles its professional vocabulary.',
      'Defer local promotion',
    ],
  ]),
  group(2, 'Thermal engineering', 'cooling', 2, 'Rent a mobile cooling skid', 'Dispatch thermal engineers', [
    ['Coolant seep', 'A pressure monitor picked up a slow leak around a test manifold.', 'Isolate the loop'],
    [
      'Pump vibration',
      'A pump bearing is vibrating under high load and should leave rotation.',
      'Run one pump short',
    ],
    [
      'Intake blockage',
      'Air filters clogged faster than expected during a nearby construction project.',
      'Reduce intake flow',
    ],
    [
      'Condenser scaling',
      'Mineral deposits have reduced heat transfer in the water circuit.',
      'Run a partial wash',
    ],
    [
      'Fan controller recall',
      'The vendor requested a precautionary fan controller replacement.',
      'Limit fan speed',
    ],
    ['Water use cap', 'The city introduced temporary cooling water restrictions.', 'Conserve water'],
    [
      'Plate corrosion',
      'Routine inspection revealed early corrosion on several cold plates.',
      'Drain one branch',
    ],
    [
      'Probe mismatch',
      'Independent temperature probes report different values near a dense rack row.',
      'Use conservative limits',
    ],
    [
      'Tower inspection',
      'One cooling tower must be shut down for a required inspection.',
      'Rotate the downtime',
    ],
  ]),
  group(3, 'Power market', 'power', 5, 'Secure an efficiency service', 'Retune on-site loads', [
    ['Peak surcharge', 'The grid operator introduced a steep peak-period charge.', 'Keep the existing mix'],
    [
      'Substation work',
      'A scheduled substation repair will increase conversion losses this week.',
      'Use the long feeder',
    ],
    ['Battery aging', 'A storage module lost useful capacity after repeated cycling.', 'Delay replacement'],
    [
      'Rolling blackouts',
      'The region faces short blackouts. Emergency equipment is less efficient.',
      'Use standby equipment',
    ],
    ['Transformer inspection', 'The main transformer failed a routine efficiency test.', 'Accept the loss'],
    [
      'Fuel bottleneck',
      'A fuel depot closed and the existing standby system must run below its efficient load.',
      'Ration deliveries',
    ],
    ['Capacity auction', 'A mine bid up the regional grid reserve auction.', 'Pay spot rates'],
    [
      'Grid compliance',
      'A revised grid code requires temporary conditioning of the supply.',
      'Keep temporary converters',
    ],
    [
      'Unexpected load',
      'A local industry revival stretched regional distribution capacity.',
      'Accept peak losses',
    ],
  ]),
  group(4, 'Severe weather', 'reliability', 6, 'Purchase emergency coverage', 'Deploy a response crew', [
    [
      'Coastal storm',
      'A weather front threatens local infrastructure. Providers expect intermittent service.',
      'Operate on watch',
    ],
    [
      'Dust alert',
      'Fine dust is forcing nearby industrial plants to service their equipment more often.',
      'Shorten inspection rounds',
    ],
    [
      'Heat dome',
      'High nighttime temperatures have removed the usual recovery period.',
      'Monitor equipment closely',
    ],
    [
      'Flash flooding',
      'Rainwater has disrupted access to nearby service depots.',
      'Rely on available spares',
    ],
    ['Dry spell', 'Cooling supplies are less predictable after several dry weeks.', 'Share the reserve'],
    ['Gale warning', 'Wind damage has affected regional supply links.', 'Wait for supplier updates'],
    [
      'Cold front',
      'A sudden drop in temperature increased condensation risk around equipment.',
      'Monitor moisture',
    ],
    [
      'Lightning forecast',
      'Power quality is expected to vary during passing thunderstorms.',
      'Use existing protection',
    ],
    [
      'Smoke advisory',
      'Air quality limits have slowed delivery and service schedules.',
      'Postpone maintenance',
    ],
  ]),
  group(5, 'Demand surge', 'inference', 0, 'Reserve external capacity', 'Optimize request routing', [
    [
      'Viral short film',
      'A creator’s AI film sent thousands of new viewers to the demo service.',
      'Queue the extra traffic',
    ],
    ['School rollout', 'Several schools began onboarding classes at the same time.', 'Stagger class access'],
    [
      'Unexpected premiere',
      'A partner brought its launch forward. Its viewers are already sending requests.',
      'Delay new signups',
    ],
    ['Search integration', 'A browser trial sent more queries than forecast.', 'Rate-limit the trial'],
    [
      'Weekend tournament',
      'An esports event overloaded a regional translation service.',
      'Queue translations',
    ],
    [
      'Research release',
      'A public paper links directly to a live experiment running on your servers.',
      'Limit live experiments',
    ],
    [
      'Holiday traffic',
      'Shopping assistants are processing unusually large requests.',
      'Prioritize shorter queries',
    ],
    [
      'Long context spike',
      'A document workflow has doubled its average context window.',
      'Queue large documents',
    ],
    [
      'Migration window',
      'A discontinued service is sending new customers to your product all at once.',
      'Use a waiting list',
    ],
  ]),
  group(6, 'Maintenance', 'reliability', 2, 'Bring in a service partner', 'Run a maintenance sprint', [
    [
      'Loose mount',
      'Inspection found movement on a storage mount. A structural check is required.',
      'Limit servicing',
    ],
    ['Fan wear', 'Several fans have passed their rated operating hours.', 'Rotate spare fans'],
    ['Drive alerts', 'A storage monitor shows a cluster of aging drives.', 'Run degraded capacity'],
    [
      'Cart failure',
      'An automated parts cart has stopped working, slowing equipment service.',
      'Rely on hand carries',
    ],
    [
      'Insulation aging',
      'Insulation on a legacy equipment group is starting to show wear.',
      'Rotate affected machines',
    ],
    [
      'Lift unavailable',
      'The service lift needs recertification before the next heavy delivery.',
      'Delay heavy work',
    ],
    ['Door fault', 'A damaged equipment door has reduced the available service area.', 'Restrict access'],
    ['Cable tray issue', 'A routine review recommends replacing a loaded cable tray.', 'Slow expansion work'],
    [
      'Parts mismatch',
      'The warehouse received incompatible spares. Several jobs need rescheduling.',
      'Rotate existing parts',
    ],
  ]),
  group(7, 'Workforce', 'training', 7, 'Fund relief shifts', 'Negotiate a shift exchange', [
    [
      'Shift dispute',
      'Operators request a fairer rotation across difficult shifts.',
      'Reduce operating hours',
    ],
    [
      'Wildcat strike',
      'A subcontractor dispute has removed maintenance support from the next roster.',
      'Use a smaller roster',
    ],
    [
      'Skill shortage',
      'Applicants lack the specialist certification required for a training cluster.',
      'Delay onboarding',
    ],
    [
      'Overtime review',
      'A staff committee has requested an immediate review of overtime hours.',
      'Pause overtime',
    ],
    [
      'Recruiter pressure',
      'A competing lab is offering large bonuses to experienced engineers.',
      'Consolidate teams',
    ],
    ['Commute disruption', 'A transport strike stranded part of the on-site workforce.', 'Move work online'],
    [
      'Workshop conflict',
      'Annual recertification overlaps with a scheduled compute deployment.',
      'Defer deployment',
    ],
    [
      'Roster mismatch',
      'A change of shift length left a gap in the deployment schedule.',
      'Shorten the batch queue',
    ],
    ['Mentor gap', 'An experienced mentor left before the next apprentice intake.', 'Reduce intake'],
  ]),
  group(8, 'Service continuity', 'inference', 4, 'Hire an assurance team', 'Activate the recovery plan', [
    [
      'Access review',
      'An audit found outdated staff permissions. Auditors request a review before normal service resumes.',
      'Suspend affected accounts',
    ],
    [
      'Backup uncertainty',
      'A routine restore drill could not verify a backup. A fresh copy needs review.',
      'Restrict changes',
    ],
    [
      'Privacy request',
      'A customer asked for an independent check of data handling before renewing.',
      'Pause the integration',
    ],
    [
      'Service anomaly',
      'Operators flagged unusual activity in a business service. A continuity review is underway.',
      'Limit the service',
    ],
    [
      'Reporting deadline',
      'A regional authority shortened its incident reporting deadline.',
      'Freeze nonessential changes',
    ],
    [
      'Trust assessment',
      'A new partner requested a comprehensive security self-assessment.',
      'Defer onboarding',
    ],
    [
      'Vendor advisory',
      'A vendor recommends a precautionary maintenance window.',
      'Work at reduced capacity',
    ],
    ['Archive audit', 'An archived service is due for a retention review.', 'Limit archive requests'],
    [
      'Recovery exercise',
      'A joint business continuity test found inconsistent recovery estimates.',
      'Reserve a test window',
    ],
  ]),
  group(
    9,
    'Scientific opportunity',
    'training',
    3,
    'Sponsor an outside study',
    'Assign an internal science team',
    [
      [
        'Quantum pilot',
        'A university offers access to an experimental processor in return for compute time.',
        'Contribute spare cycles',
      ],
      [
        'Clinical study',
        'A hospital consortium wants help evaluating an imaging dataset.',
        'Offer off-peak access',
      ],
      [
        'Climate challenge',
        'A public climate challenge needs additional simulation capacity.',
        'Donate a short run',
      ],
      [
        'Astronomy survey',
        'Researchers need help processing an unusually large telescope survey.',
        'Offer a limited run',
      ],
      [
        'Robot trials',
        'A university wants to validate a robot simulator across multiple environments.',
        'Share test capacity',
      ],
      [
        'Satellite data',
        'A mapping lab asks for an urgent batch of change-detection imagery.',
        'Offer slower processing',
      ],
      [
        'Physics sprint',
        'A new physics experiment needs independent reproduction of published results.',
        'Contribute a baseline run',
      ],
      [
        'Materials challenge',
        'A partner opened a public materials simulation benchmark.',
        'Offer reference hardware',
      ],
      [
        'Forecasting prize',
        'A weather lab offers a shared research prize for better regional forecasts.',
        'Run a small submission',
      ],
    ],
  ),
  group(10, 'Regulation', 'growth', 9, 'Commission compliance review', 'Assign a policy team', [
    [
      'Carbon disclosure',
      'A regulator wants a verified energy statement from large suppliers.',
      'Delay regulated sales',
    ],
    ['Local staffing', 'A regional buyer added local recruitment requirements.', 'Withdraw the bid'],
    [
      'Water reporting',
      'The planning board has requested water usage reports for a proposed expansion.',
      'Pause the application',
    ],
    [
      'Noise limits',
      'A new nighttime noise rule affects deliveries at local sites.',
      'Move deliveries to daytime',
    ],
    [
      'Recycling law',
      'Retired electronics must now have a documented recycling route.',
      'Hold retired equipment',
    ],
    [
      'Cross-border review',
      'New contracts require an additional data residency assessment.',
      'Delay international sales',
    ],
    [
      'Patent dispute',
      'A competitor questioned a technology licensing statement.',
      'Pause outbound promotion',
    ],
    [
      'Materials audit',
      'A supply-chain disclosure law requires a list of approved suppliers.',
      'Limit product availability',
    ],
    [
      'Planning appeal',
      'A neighborhood review board appealed a construction permit.',
      'Postpone the project',
    ],
  ]),
  group(11, 'Market shifts', 'growth', 8, 'Commission market research', 'Launch a targeted campaign', [
    ['Price war', 'A competing lab cut its standard subscription price.', 'Maintain current prices'],
    [
      'Credit contraction',
      'Enterprise customers are consolidating their software spending.',
      'Keep existing terms',
    ],
    [
      'Rival acquisition',
      'A large provider acquired a distributor and bundled its AI service into renewals.',
      'Wait for renewals',
    ],
    [
      'Lost channel',
      'An industry marketplace changed how it recommends products.',
      'Accept lower visibility',
    ],
    [
      'Recession fears',
      'Several customers are reviewing discretionary compute contracts.',
      'Wait for budgets',
    ],
    [
      'Open release',
      'An open model has become a credible option for price-sensitive buyers.',
      'Focus on existing accounts',
    ],
    [
      'Currency swing',
      'A regional exchange rate shift made subscriptions more expensive.',
      'Keep list pricing',
    ],
    ['Funding pause', 'Investors postponed funding for early-stage AI customers.', 'Limit trial access'],
    ['New benchmark', 'A rival gained attention with a new benchmark suite.', 'Wait for independent scores'],
  ]),
]
export const incidents = series.flatMap((group, i) =>
  group.briefs.map(([title, summary, fallback], j) => ({
    ...group,
    id: i * 9 + j,
    position: j,
    title,
    summary,
    fallback,
    severity: 5 + ((i * 7 + j * 3) % 9),
    duration: 5 + ((i * 3 + j * 5) % 11),
    opportunity: group.field === 9,
  })),
)
export type Incident = (typeof incidents)[number]
