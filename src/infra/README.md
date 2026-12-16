# Dispatch and utilities

## Play a first shift

1. Open Hardware and install one Cairn Finch I. The annex serves outside customers. Processors placed on the construction grid serve the main company instead.
2. In Contracts, select Data processing, one lane. Bid below the displayed ceiling. Leave off-peak scheduling off for same-day completion.
3. Advance one game day. Check Dispatch for the settlement and Energy for the 24-hour meter. The meter includes idle draw after the batch finished.
4. For a second simultaneous order, compare the preview with and without a 50% reservation. Inspect the workload’s latest constraint before buying more processors. A full uplink calls for fiber. A saturated local fabric calls for a switch.
5. For contracts with a clean-power commitment, consider the 30-day renewable agreement. Storage and a standby generator protect service during outages. Emergency fuel can reduce clean coverage.

## Simulation boundary

All company names, products, resource requirements, prices and regional curves in this module are fictional gameplay assumptions. One headquarters annex aggregates equipment of each model into one lot. Newly purchased equipment contributes a weighted average of age and health. A lot may be refurbished, partly sold or retired. The annex uses aggregate heat and power curves, while the construction view handles room geometry and individual rack placement.

The 96 products come from 24 designs in 11 product classes and four engineering generations. Generations arrive 360 days apart. Quantum systems have an additional three-year delay and only accept their listed workloads. Older generations remain available with age discounts. Products consume idle power and deteriorate in service. Health under 60%, heat stress and age above rated life affect capacity or upkeep. An exhausted lot supplies no useful resources until serviced. Reliability changes the wear rate. The module does not simulate individual transistor failures.

## Scheduling and accounting

- The clock settles the preceding day once. Fixed monthly upkeep flows through `infraEffects`. The daily meter pays for grid imports, water and fuel. Completion credits and penalties affect cash directly. Job energy shares in the log are informational, avoiding a second charge. Unassigned idle and storage costs remain on the facility bill.
- The job queue can hold one active contract for each of 12 work classes. Tenders rotate every four days. Thirty-six fictional buyers use size tiers from one to 100,000 lanes. Demand, reputation, economic conditions and a competing laboratory's price affect the deal. A lost auction closes that tender for the rotation.
- Each game day has 24 one-hour dispatch intervals. A reserved job competes for half its specified resources before the open pass. Priority, deadline and job ID break ties. Native processors are allocated before slower fallback devices. General-purpose fallback runs at 55% throughput. Each fraction of a job consumes compute, RAM, bandwidth, scratch storage and network capacity. Power and thermal limits reduce available compute.
- Inactive queues release their entire reservation on the main campus. Borrowing uses available shared compute and up to 16 GB of spare memory per compute unit. The main campus pays processor electricity, while the annex meters the additional link. A configured limit can exceed the actual available pool. Before the first job starts, forecasts exclude rented inference and dedicated fleet routes from the borrowing ceiling.
- Batch jobs optionally run during nine off-peak hours from 22:00 to 07:00. Live services cannot defer. SLA compliance is the mean delivered fraction of each scheduled hour. Live orders pay for served hours. Late batch work pays nothing and incurs the penalty. A missed service target or clean-power requirement incurs one penalty. The hourly projection copies the queue, inventory health and storage before running the same dispatcher. Market conditions, research and main-campus allocations stay fixed for the projection.
- Grid prices use the headquarters region, economy, heat events and hourly demand. Fixed and green power agreements last 30 days. The default grid carries a simulated 23% clean mix. On-site generation serves load first, then charges storage with 92% charging efficiency. Storage tracks clean provenance. With peak support disabled, batteries and UPS units discharge only for supply shortfalls. Fuel is last in the dispatch order. A green contract needs 80% of delivered work to run on clean power.
- The base grid connection is 150 kW with 35 kW of nominal air cooling. Ambient temperature, humidity, cooling technology and research affect cooling and PUE. Evaporative towers consume water. Renewable generation varies with weather and time. Experimental fusion has scheduled downtime.

## Persistence and checks

`GameState.infra` is optional. Old companies acquire it only when a player performs an annex action. `validInfra` checks lot references, queue uniqueness, contract shape, charge bounds and hourly reports. The module retains 24 settlements and the most recent 24 hourly readings.

Run `npm test -- src/infra` from the project root. The suite covers release timing, resource contention, bids, deadline penalties, energy accounting, outages, cooling, storage, the real save parser and a 10,800-day isolated annex run with repeat orders and maintenance. The long run uses a fixed external campus snapshot. It measures simulation invariants, not Android rendering performance.

A separate Chromium touch smoke check mounted the React module under a 45 px test header. At 568 × 320, 740 × 360 and 960 × 462 it navigated all tabs, installed a server, placed a bid, advanced the game day, signed a renewable agreement and installed storage. The navigation, list and detail columns fit each width. Physical Android frame rate, thermal impact and power draw require device testing.
