# Advanced Edition economic endurance test

[The test](../src/campaign/decades.test.ts) runs a synthetic, seeded Classic save through **10,800 individual game days** and compares its first 360 days to a second run with the same opening balance, equipment and operating policy. One fiscal year means twelve 30-day months. These are fictional game values.

Run this from the repository root after `npm ci`.

```sh
npm test -- src/campaign/decades.test.ts --disableConsoleIntercept --reporter=verbose
```

## Controls

- The saved company uses the v3 Classic schema (save version 4), built from the game's seeded fixture. It is synthetic and contains no player data. It begins with 16.5 million free, 1.38 million Pro and 120,000 Ultra accounts. The live model has all three Classic inference optimizations. Training is idle. Starting capital is $2 billion before purchasing three regional hubs in the US, Canada and Brazil, each with one initial B200, 41 additional B300, GB300 or Rubin racks respectively, and a wind farm.
- The test confirms the migrated cash, subscribers and fleet agree with Classic and verifies the construction manager starts in review. It authorizes a $25 million monthly budget and a $100 million cash reserve, with no land or campus expansion and no loans. It buys one Vista rack and one science bench per site, including HQ. The main run also buys a standby generator at each of the four facilities. The one-year comparison omits these four generators.
- The dispatch pool includes ten units each of Finch, Vista, Thread and Relay, plus four each of wind, battery, liquid cooling and emergency generation. A tier-zero bid at 90% of the reference quote rotates through the twelve job classes every ten days. The strategy authorizes elastic inference rentals only after the first year, with a $25 billion maximum monthly quote and the same cash reserve. Actual rental volume follows shortages.
- Every department starts staffed. The operator counters poaching with bonuses, checks team vacancies, hires missing safety, sales and kernel specialists, and services dispatch lots under 60% health and legacy equipment below 65% or in fault every ten days. The script buys a standard-budget eligible experiment when possible, repeats failed research without a rush fee and pays for incident responses when affordable. No outside capital enters after setup.
- Each simulated day checks finite balances, a single-day advance, subscriber and uptime bounds, twelve competitors, three hubs, borrowing and manager spending. Every 30 days the test exports JSON, runs the production parser and validators, compares the entire decoded state with its source, and resumes from the decoded copy. Each year it measures gzip size. The worker yields every month to keep Vitest responsive.

## Findings during development

The first unprotected run exposed a save validation defect on day 1,471. A legitimate rack price combined supplier inflation and simultaneous supply shocks, exceeding the old validator's ceiling. The corrected bound covers the economic multipliers as well as upgrades. Another run reached 14.73 billion combined accounts because each tier had its own saturation curve. A regression assertion now checks peak combined users against eight billion for this fixture.

## Measured run after balance changes

The revised simulation applies reach saturation and an aggregate account cap. Distribution costs and regional tax apply after transfer protection. These figures come from the automatic management strategy above. Cash is the balance on the checkpoint day. Revenue and net income are the rates shown for the month under the conditions on that day. The first row of each run follows 360 daily advances.

Fiscal year | Accounts | Cash, $B | Monthly revenue, $B | Monthly net, $B | Discoveries | Rival sites
---:|---:|---:|---:|---:|---:|---:
1 | 46,101,797 | 2.76 | 0.344 | 0.240 | 13 | 21
5 | 946,194,656 | 81.56 | 7.546 | 5.302 | 59 | 49
10 | 4,583,134,127 | 1,470.46 | 66.124 | 46.404 | 108 | 62
15 | 4,994,487,297 | 5,665.38 | 85.473 | 59.989 | 108 | 74
20 | 4,781,637,464 | 8,589.14 | 71.587 | 50.237 | 108 | 77
25 | 3,188,119,182 | 12,327.71 | 60.415 | 42.421 | 108 | 78
30 | 4,740,704,722 | 15,491.11 | 82.213 | 57.701 | 108 | 78

**Local redundancy mattered.** The comparison without local backup at the four sites ended its first year with 7,762,248 accounts, $1.874 billion cash and 16 days below 99% service. The protected company had 46,101,797 accounts after the same year. Over all 30 years, service dipped below 99% on two days in the protected run. Dispatch backup and campus wind alone left the attached halls vulnerable to outages.

**The long run passed.** Account totals ranged from 17,058,672 to 7,477,239,434. All four economic phases occurred. Annual inflation varied from −1.44% to +8.98% and the aggregate price index peaked at 1.094. The economy recorded 1,834 days of supply shortages. Twelve competitors reached generations 18–60. The company responded to 217 events, delivered 1,080 jobs without a delivery failure, serviced dispatch lots 15 times and spent $2,025,074 through its manager. No manager order required approval. No borrowing or new campus purchase occurred.

**Test host.** Vitest 3.2.7 ran under Node 22.24.0 on a shared Linux host reporting AMD EPYC 9V45 96-Core Processor. The entire standalone run passed in 34.94 seconds. The 10,800-day loop took 33.747 seconds wall time, including monthly save checks and yearly compression. Process CPU time was 36.30 seconds user and 0.95 seconds kernel. CPU totals include Node support threads. The 360-day comparison took 0.640 seconds. All 372 checkpoints passed.

**Storage and memory.** The largest monthly JSON save was 117,414 bytes. The largest yearly gzip sample was 22,253 bytes. In the long run the JavaScript heap started at 22,821,368 bytes, reached a monthly sampled high of 136,444,032 bytes and ended at 57,918,448 bytes. Sampling uses `process.memoryUsage().heapUsed` without forced garbage collection. It includes Vitest and can miss transient peaks.

**Limitations.** This is one deterministic, well-funded business strategy. It buys no new models and oversupplies small tenders. Its final 70.2% monthly profit margin, delivery record and cash accumulation suggest that customer acquisition, higher-tier service penalties and mature-company spending still warrant playtesting. The benchmark exercises the production day loop and in-memory parser. It cannot establish real-device frame rate, storage durability during power loss, battery drain, audio latency or Android memory consumption.

## Short renderer and navigation probe

Run `CF_SOAK=1 python3 scripts/touch.py 844 390 /path/to/Compute-Frontier-v4.0.0.apk` in the same Chromium setup described in the root guide. The fixture imports a simulated large company, selects 5× time and repeatedly opens Construction, rotates a hall and returns to the lab. A new crisis can interrupt the run. The monitor samples the active Phaser floor, so the first second after a resume, the period while covered, and any pauses are not valid FPS samples.

On the development host, Chromium Canvas at 65% scale with Battery saver, a 30 FPS cap and an 844×390 viewport reported 30 FPS in the first eight active readings. Day 184 paused for a management decision. The JavaScript heap after forced garbage collection grew from 9.02 MB before the first visit to 10.74 MB after nine visits, including lazy-loaded code. In a separate paused test of 20 consecutive Construction cycles, the post-close DOM stayed at 462 nodes and 249 registered listeners from visit one through visit twenty. The document contained two canvases after closing. This is a short diagnostic test. It does not isolate native texture memory or demonstrate sustained frame rates on a phone.

The input method matters for this measurement. Playwright's touch locator path retained additional element handles in the test runtime, making the node count increase per visit. The control run used in-page button clicks for repeated navigation, forced collection and checked the same counters. Separate functional tests exercise real simulated touches.
