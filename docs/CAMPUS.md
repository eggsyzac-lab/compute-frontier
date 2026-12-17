# Compute Frontier • Advanced Edition 4.1

Advanced now starts at the water's edge. Visit HQ to manage the company or the hall to design its equipment floor. Enter Lab to see the indoor room from previous editions. The founder, campaign, existing staff, buildings, models and customers carry over from Advanced 4.0.

- Commission briefs change the opening choice. Each of three clients has three story chapters. Service targets depend on real rack output, a newly completed model or live inference capacity. Repeat customers build trust and pay more. Their landmarks appear around the campus.
- The map shows operating regions, electricity and demand. Select a site to visit it. Adjust the training share against a forecast before applying it.
- The campus remembers its viewpoint between visits in the same session. The lab renderer loads only when entered. The small-load power meter now resolves watts.
- The new emblem, copper-highlighted controls, interactive location picker, company setup, management drawers, illustrated hardware, client letters and keyboard shortcuts are specific to Advanced. Classic remains separately playable.

## Lab stability update 4.1.1

Phaser 3.90 registers permanent page-level visibility handlers. The Vite transform in scripts/phaser-visibility.ts binds their lifetime to each game instance. Existing page focus listeners stay active. The transform fails the build if the relevant upstream code changes. It does not modify node_modules.

The 4.1.1 run passed 222 tests across 31 files in 51.82 seconds. In a separate Chromium test, 20 Lab round trips on the paused campus held the event listener count at 235 in all six samples. Earlier, the count rose by one on every visit. The paused save was unchanged. Run `CF_GL=1 CF_LAB=1 python3 scripts/touch.py 844 390` after a build to repeat this test. Counts may vary with browser versions.

Offline Chromium also ran the signed 4.1.1 APK contents through the full ferry commission at 640×320 and 1366×768. A separate test created a company and installed a GPU with the 4.0 APK assets, then loaded the new release on the same browser origin. The saved company state matched field for field.

The 4.1.1 release uses versionCode 40101 and includes all 94 browser assets. APK alignment and signing and bundle signing were verified locally.

| File | Bytes | SHA-256 |
|---|---:|---|
| APK | 77,623,136 | 9e13564e2f17c9b5896b3fbdd2899d88db25fb8b094227525eefae038927e72c |
| Android App Bundle | 77,385,578 | 49ebde69bea4548618395e2cc62d5267458ba829b4373ba39ec8a75b576e1424 |

## Verification of 4.1.0

220 tests passed across 30 files in 51.04 seconds on the recorded development run. The 10,800-day high-population simulation is included. See the [benchmark](BENCHMARK.md) for the original methodology. Commission tests cover acceptance and withdrawal, save validation, rewards, missed deadlines, radio demand, a $2,500 startup and progression. The optional customer system stays dormant in campaigns that do not take jobs.

The signed release targets API 34 and minimum API 26. The app identifier is com.computefrontier.tycoon.advanced and versionCode is 40100. Both Android deliverables contain the same 94 web files as the browser build. The APK passed signature verification and alignment checks, and the bundle passed jarsigner verification.

| File | Bytes | SHA-256 |
|---|---:|---|
| APK | 77,623,104 | c4044655b29879d83e1dad210588f0c1597b9b74e37b984bed9501382697027b |
| Android App Bundle | 77,385,531 | f4611f48c434348c2657eac575dd03615597676f2f84835fe38ef3cae98ad893 |

The offline Chromium test at 640×320 and 1366×768 used the actual signed APK assets. It signed and delivered Bluewake Ferries’ order, reloaded the receipt, verified the cash total after filing, checked the return camera, entered Lab and tested keyboard commands. Use the README to reproduce these checks.

## Scope

Time does not run while reading a brief. The simulated day resumes at its prior speed when the brief closes. Client landmarks represent local work and do not occupy purchased lots. Existing specialists and departments keep their 4.0 rules. The lab uses its original fixed view. The four camera angles are available in Campus and Construction. An internet connection is required to load the web edition. The Android package includes the core game offline. Battery use, installed storage and sustained play on physical Android hardware are unmeasured.

The signed asset test at 844×390 with SwiftShader WebGL also passed. It exercised the four rotations, heatmap, worker, full Global directory, IndexedDB damage recovery and import of a simulated company with 18 million subscribers.
