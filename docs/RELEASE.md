# Compute Frontier · Advanced Edition 4.0.0

For the current release see the [4.1 campus update](CAMPUS.md).

This release keeps the Classic laboratory, social networks, hiring, commercial releases, marketing office, enterprise contracts, silicon and product design. Open Construction for the new four-view district and Global for dispatch, discovery, markets and career reporting.

## What changed

- Interactive campus and hall plans with reversible placement, utility routes, local thermal effects, blueprints and monthly manager limits. Land, new sites and borrowing remain player decisions.
- 96 equipment products, 12 workload families, 24-hour energy dispatch, auctions, deadlines and service credits. Existing bulk enterprise sites remain usable.
- 12 independent offline labs and 28 game regions. Expand through subsidiaries and links, issue equity, negotiate or borrow.
- 108 research projects, 108 incident variants, patents, licensing, ten staffing departments and new science and robotics model specialties.
- Four modes, six scenarios, nine career stages, credit and operating statements, field guide and award tracking.
- Separate Android package, SQLite and IndexedDB saves, four slots, older-save import, worker-based days, adjustable render scale and audio buses, 13 original music tracks.

## Build and validation record

| Check | Observed result |
| --- | --- |
| Vitest | 205 tests in 27 files passed in 48.39 seconds on the recorded development run |
| TypeScript and production Vite | Passed |
| Endurance | 10,800 game days and a 360-day comparison, all 372 monthly reloads successful. See [benchmark](BENCHMARK.md). |
| Chromium touch UI | 640×320, 844×390 and 1280×640. Created a company, opened all Global pages, stepped time, rotated the hall, switched layers and site views, restored a damaged save and imported an 18M-user fixture. |
| APK asset replay | 844×390 Chromium with SwiftShader WebGL, external requests blocked, APK assets served locally. Menu import control available after 336 ms on this desktop run. This is not an Android cold start measurement. |
| Audio and art | 13 decodes and playback checks, 18 WebP atlases, four orientations, low/high district interaction tests |
| Android packaging | Release and debug assemblies, release bundle, apksigner v2 verification, APK zip alignment, target 34, min 26, asset-by-asset comparison and signed JAR verification for the AAB |
| Workflow | GitHub Actions run [49862932282](https://github.com/eggsyzac-lab/compute-frontier/actions/runs/49862932282) built the first Advanced debug package. The first API 34 emulator installed it and reached Import with radios disabled. The broad device log check failed on another PID. Follow-up uses app and renderer checks. |

## Distribution sizes

| Measurement | Bytes |
| --- | ---: |
| Signed APK | 77,588,422 |
| Signed Android App Bundle | 77,350,047 |
| APK contents, uncompressed ZIP entries | 83,813,777 |
| Web game files before APK compression | 77,013,371 |
| Local music, Opus | 68,006,287 |
| District atlases | 3,017,694 |
| Title illustration | 2,849,398 |

ZIP entry sizes are not installed storage. Android stores the APK, optimized code, application data and WebView state differently on each device. No physical device storage result is inferred from this table. The small download comes from reusable procedural buildings, 2D atlases, compressed music, system WebView and simulated workloads. There are no model weights, duplicate uncompressed music masters, high-poly runtime scenes or filler to reach the 500 MB aspiration.

| Item | SHA-256 |
| --- | --- |
| Release APK | `3a02b19e9896bc1c7fc56cbc5028e1b45991de99e68318e5fba1a91cc2980df8` |
| Release AAB | `aee9da79f2932a9bef4ccc08101f5bd401fd595ae66d656510514c9ee85b10d1` |
| Owner signing certificate | `65aa1aa624fa6d8ea23e3726fc7b67e0e672e5678832964ca64308c0ad592ae2` |

## Known limits

- No physical Android device was attached. Performance, temperature, battery life, long play sessions, hardware-specific gestures and installation size on actual phones remain unverified. The FPS controls specify limits. No sustained 30 or 60 FPS result is claimed.
- This is an optimized 2.5D game. Four views and direct manipulation apply to the Construction district. The Classic starter room retains its fixed camera. Materials and lighting use pre-rendered and procedural approximations. They do not implement continuous 3D rotation, runtime physically based reflections or volumetric fluid dynamics.
- Dispatch simulates a separately metered annex. The main lab and bulk campuses use their existing billing rules. Workloads, scoring, corporate finances, benchmark results, hardware, energy and geography are fictionalized. Customers and brand references in inherited tenders are simulated. No real endorsement or affiliation is implied.
- Crew and vehicle animations visualize activity. The economic system models staff as both specialists and department cohorts. There is no per-person travel or city traffic simulation. Incidents use authored families of choices with varying severity and circumstances. Not every milestone completely rebuilds the original room.
- The browser needs a connection to fetch assets. Android bundles them. Optional provider chat is outside offline tests. Local saves require a manual file backup before removal. A prior version cannot load a company converted to schema 5.
- GitHub Actions always produces a separate debug build. The owner must configure signing secrets for future automatic signed release builds. The current owner-signed release was built with an external private keystore. Store that separately.

## API 34 offline follow-up

[Workflow run 49864703854](https://github.com/eggsyzac-lab/compute-frontier/actions/runs/49864703854) passed on an 844×392 API 34 x86_64 emulator with SwiftShader, 2 GB RAM, airplane mode on, Wi-Fi off and cellular data off. It installed the debug build from run 49862932282, opened Import, entered a company and founder name, founded the company, opened the district, verified camera controls and checked Continue after force-stop and cold relaunch. The app PID persisted until the intentional stop. This test used the first Advanced debug build. [49864703925](https://github.com/eggsyzac-lab/compute-frontier/actions/runs/49864703925) subsequently passed the full balance and simulation revision in CI.

| Debug emulator observation | Result |
| --- | ---: |
| Cold activity start, Android am start -W | 2,369 ms |
| Cold activity start after force-stop | 1,770 ms |
| Installed package directory, du -k | 76,668 KiB |
| App process PSS at title | 93,128 KiB |
| App process PSS at Import | 88,402 KiB |
| App process PSS in district | 99,239 KiB |

These samples exclude separate renderer processes, user storage and external caches. Activity launch time does not measure time to interactive. Neither emulator memory nor startup time is a hardware FPS result.

## Signed release on Android 14

[Run 49866709739](https://github.com/eggsyzac-lab/compute-frontier/actions/runs/49866709739) passed the offline test with the signed v4.0.0 APK. The SHA-256 of the installed base.apk matched the published release above. On API 34 the test opened Import, created a named company, entered Construction, checked the district controls, force-stopped the app and found Continue after restarting. The test used an emulator and did not play through an entire campaign or import a real player's file.

| Signed emulator observation | Result |
| --- | ---: |
| First activity launch, am start -W | 1,339 ms |
| Relaunch after force-stop | 1,066 ms |
| Installed base.apk, du -k | 75,776 KiB |
| App process PSS at menu | 83,638 KiB |
| App process PSS at Import | 79,197 KiB |
| App process PSS in district | 89,071 KiB |

An earlier signed run stopped because Android denied the shell access to optimized code. The revised storage check measures the installed APK separately and records that restriction. Total installed storage including compiled code, cache and private data remains unknown. The app memory samples exclude separate WebView processes. On the public website, a fresh Chromium session transferred a disposable Classic company and verified that the original stayed unchanged.
