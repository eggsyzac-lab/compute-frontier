# Discovery

Open Global → Discovery to start a project. The simulation speed selector in the Global header advances experiments, shifts and deadlines. The Discovery panel uses the existing company, clock, facility grid and save slots.

## A first research run

1. Choose a research field. Tap a node to inspect its effect, prerequisites, time, cost and chance of failure. A lock marks a missing prerequisite. Tap the prerequisite in its details to jump there.
2. Begin with a foundation project in any field except quantum systems. These can run in the office. Hire an AI researcher in Workforce or an individual research specialist for deeper projects.
3. For the advanced branches, place a research center on a campus or connect a science bench inside a room. Keep the bench accessible and supplied with power and fiber. The lab readout shows capacity and, if required, the project's minimum. Lost capacity stalls work until restored.
4. Fund one experiment at a time. Lean costs 65% of list price at 72% speed and adds nine percentage points to validation risk. Priority costs 165% at 145% speed and removes five points. The listed risk includes staff experience and spare facilities. Funding is paid up front and cancellation forfeits it.
5. A single seeded validation review runs at 60%. If it fails, commission replication for 22% of list price or rework the experiment from 20% completion for free. Both clear the review. Return to Research to handle a setback.
6. Completed discoveries immediately apply to operations. File a patent for 25% of list price. Licensing earns 2.4% of list price per month before royalty bonuses and halves the discovery's internal benefit. Withdraw the license to restore the full effect. The patent stays filed.
7. Use Effects to see contributions by department, related projects and current multipliers. Tap any related project to inspect its branch.

There are 12 fields with nine named discoveries apiece. The left and right paths meet at joint projects. Quantum systems require the scientific computing project Batch sampling and additional lab capacity. All quantum projects and the final two projects of every branch are experimental. Sandbox games with early technology access start with 33 completed projects across the 11 non-quantum fields.

## People and operations

The Workforce tab covers ten additional departments. Individual specialists stay in their original hiring system. The first hire forms a department. Each hire costs one base month's salary up front, then runs on monthly payroll. Recruits enter with starting skill and the department's average experience adjusts. Releasing a member lowers morale. Releasing the last member closes the team.

Department output scales with log base 2 of one plus headcount, then skill, experience, fatigue, morale, shifts and culture. Executive leadership improves the other nine departments. The Effects tab shows actual bonuses. Overtime increases productivity and payroll by 25%. A recovery shift reduces output by 34% and clears fatigue. Every 30 days, a team with low morale or high fatigue risks losing one employee. The displayed retention percentage is the team's chance to avoid that departure.

Workshops are available every 21 days. After reaching skill 65 and 30 average days of experience, appoint a director for two months' base salary. A director boosts output 15%, adds 75% of one salary per month and unlocks Auto shifts. Auto favors recovery under pressure and uses overtime when rested. Changing company culture commits to the new policy for 30 days.

## Decisions

A first briefing arrives after 40 days, respecting migration protection. Subsequent briefings arrive 36 to 63 days after resolution. The 108 authored situations cover twelve categories. The most recent 18 incidents and two categories are excluded from the next draw. If a decision remains open for seven simulated days, the stated fallback applies.

A paid partner can avoid a disruption, while an internal response uses specialist time and adds fatigue. Productivity and relevant research reduce the impact. Every incident has a free fallback. Scientific opportunities offer temporary training boosts. Prices scale with recurring revenue and emergency savings. Only one temporary effect can be live, and its expiry and recent resolutions appear under Decisions. A briefing names the reporting location. The temporary effect applies company-wide.

## Integration and verification

- `index.ts` holds the serializable state, deterministic generator, daily update, project and incident commands, save validation and pure operating multipliers. Bonuses add before temporary effects multiply them. Power savings reduce equipment consumption. Reliability divides equipment wear. Royalties and salaries enter the existing monthly accounts.
- `catalog.ts` and `events.ts` use stable numeric IDs. Keep order stable or migrate IDs in completed projects, licenses, pending work, decisions and history. `people.ts` uses ten stable department indices and aggregate workforce statistics.
- New Advanced campaigns initialize with `newDiscovery`. Importing an existing company creates empty departments and an empty research portfolio, retaining existing specialists and legacy technology unlocks. Legacy simulations with no Discovery data receive neutral multipliers. Saves include the random generator state so reloads preserve outcomes.
- The illustrated carrier in `Discovery.tsx` is an original inline SVG with field-specific Lucide icons. It shares the game's fonts and requires no network resources or extra textures.
- Run `npx vitest run src/discovery`. Tests cover all 108 projects, funding and lab gates, review failure, licensing, staffing, shift automation, culture changes, all 108 decisions, save round-trips, malformed data and a 30-year accelerated incident simulation. The incident simulation isolates Discovery from other company systems and uses fixed monthly revenue.
