# Advanced 4.5 · Your first year

The first question for a new player is what to do next. A new Career starts paused, with the ferry brief, Smart build and Quick create within reach. Current players can keep their layout, enable just the compact controls, or try an assistance preset in Practice. The 4.4 directory and original detailed editors remain accessible. See [migration](MIGRATION.md) and [the player guide](https://compute-frontier.eggsyzac85545.chatgpt.site/academy/index.html#81).

## Game logic

- The optional state in src/guided/state.ts holds authority, the tutorial, grants and a rolling twelve reports. Only explicit preset selection changes management levels on old companies. Relaxed in Career or Endless covers a negative end-of-day balance and returns cash to $2,500. Grants accumulate separately. This is a safety net for daily losses. Purchases still require enough cash.
- The campus and ARIA share nextGoal in year.ts. The first four check-ins follow actual business progress. Eight later check-ins invite inspection every 30 days. Opening a due screen counts without requiring a purchase. The decision clock pauses at early settlements, first training completion and graduation. Hints and the compact layout are independent.
- health.ts scores six areas, excluding unopened functions from the mean. Pay attention to the reason shown for the lowest-scoring area. The snapshot is advisory. ARIA matches questions locally and uses the installed English TTS voice when available.
- engineer.ts uses the actual layout and quote engine, looks for connected paths and rejects plans that impair working equipment. Repair one fault at a time and check again. The player can inspect the problem tile or authorize the quoted order. Owner purchases and delegated monthly limits are distinct.
- trainingPlan.ts previews the normal training action on a private draft. A one-time rig can be bundled with training. The forecast uses current demand and operating rates, allowing for training to finish during the month. Later events and grants can change actual cash. Game.tsx validates and applies an entire batch on a fork before committing it.
- executives.ts assesses seven roles in the daily simulation. The COO and Chief Engineer have limited interim coverage from ARIA. Other automatic roles need an appointed specialist. Salary and hiring use the normal recruitment market. The executive switch controls these seats only. Construction, department and council settings remain visible and independent.
- Academy files under public/academy ship in Android and on the website. The HTML and PDF handbook can be rebuilt via scripts/academy-export/render.py. Earlier screenshots retain the original interface.

## Reproducible checks

Run npm ci, npm test and npm run build. Run node scripts/stress45.mjs to exercise 10,950 game days with a $2 trillion starting company, one billion users and Beginner assistance. Run scripts/compare45.cjs as documented in its header to compare five 4.4 save simulations before enabling guidance. The script checks every field at 12 monthly resumptions each.

Use CF_45=1 python3 scripts/touch.py 844 390 to play two commissions, a rack purchase, model training, a commercial launch and change guidance. Add the APK path after the height for packaged files. Use python3 scripts/upgrade45.py followed by the paths to 4.5, 4.4 and 4.3 APKs for synthetic migrations. Use python3 scripts/academy-test.py for the browser guide checks. These tests use disposable profiles. No real player saves are required.

## Release checks

All 366 tests in 50 suites passed. The separate 10,950-day fixture completed 366 save round trips with a maximum serialized size of 172,414 bytes. All 60 old-company monthly comparisons matched. The guide passed 96 chapter checks, five display sizes and eight courses. The PDF contains 101 pages. The local Android package uses Android 14 as target, minimum API 26 and version code 40500. Signature, zip alignment, the bundle and all 233 web assets passed comparison. These results do not establish performance or recovery guarantees for a physical phone.
