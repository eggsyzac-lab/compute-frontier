# Compute Frontier: AI Lab Tycoon

**Made by DETECH × Codex GPT 6.3 Astra**

[![Compute Frontier at sunset. Your first AI lab starts with $2,500 and a bedroom.](docs/screenshots/cover.png)](https://compute-frontier.eggsyzac85545.chatgpt.site/)

**[Play in your browser](https://compute-frontier.eggsyzac85545.chatgpt.site/play/)** · **[Download for Android · v3.0](https://compute-frontier.eggsyzac85545.chatgpt.site/Compute-Frontier-v3.0.0.apk)** · [Get the story poster](https://compute-frontier.eggsyzac85545.chatgpt.site/story.png)

You have $2,500. Your first GPU rig costs $1,200. How much can you spend training your first model before you need a paying customer?

Pick **Founder challenge** to start in a bedroom, name your company and see how far you can take it. Hire your first researcher. Decide how much compute to spend on tomorrow’s model while people are still using today’s. Win subscribers, keep your servers cool and take on rival labs for the top spot on the leaderboard.

**Free single-player game.** The Android edition runs offline, with no purchases or sign-in. The browser game needs a connection to load. Play in landscape on a phone. Training, social networks and financial results are simulated. Optional online text chat uses your own provider.

## Inside the game

![An AI lab training a 1.8T model while serving customers](docs/screenshots/training.png)

*An established company training Aurora. Every new company starts paused on day one.*

<details>
<summary><strong>See the marketing studio and a creator’s post</strong></summary>

![Marketing staff at work in their studio](docs/screenshots/office.png)

Launch a campaign with the marketing team, then see what users make with your model in the social feed.

![A creator posts an animated sunset on the simulated Loop network](docs/screenshots/loop.png)

</details>

## Challenge a friend

Choose **Founder challenge**, start your clocks and compare the game day when you land your first paying customer. [Share the game](https://compute-frontier.eggsyzac85545.chatgpt.site/) or [download the poster with its QR code](https://compute-frontier.eggsyzac85545.chatgpt.site/story.png). Share a screenshot of your lab and keep your save code private.

## Install on Android

Download the [v3.0.0 APK](https://compute-frontier.eggsyzac85545.chatgpt.site/Compute-Frontier-v3.0.0.apk) on Android 8 or later and open it in Downloads. This APK is a debug-signed build distributed outside Google Play. Only allow installation from a source you trust. You can switch off that permission after installing.

The browser and app use separate storage. To move a v2.1 company, pause and use **Settings → Export backup file**, then **Load game → Import save → Choose file** on the other device. Check the company name and day before confirming.


## Keep your company when moving to v3.0

**Keep v2.1 installed with its app data.** The v2.1 debug signing key was temporary. Compute Frontier 3 installs separately, so Android keeps the old app and its saves intact. Your new game cannot access another app’s private storage automatically.

1. In **Compute Frontier 2.1**, pause your company and choose **Settings → Export backup file**. Use Android’s share menu to keep the JSON file in a private folder you can access. This avoids keyboard clipboard limits.
2. Install **Compute Frontier 3**. On the title screen choose **Import company** or **Load game → Import save**. Tap **Choose file** and select your JSON. A complete v1 or v2 save code also works if that is all you have.
3. Check the company name, day, model count and cash before tapping **Import company**. Your company opens paused. Review **Global** for network demand before advancing time. Confirm your model library, staff and users. Choose **Company → Save & return to menu**, then **Continue** to verify the copy. Keep your backup.
4. Repeat for other slots. Browser players who return to the same site with the same browser profile can continue a v2.1 slot directly. The old slot is preserved separately. Browser and Android campaigns progress independently.

V3 can export standard JSON or a smaller GZ file on compatible WebViews. V3 saves include the expansion and cannot be reopened in earlier editions.

## Global Expansion

Open **Global** on the bottom bar. Time pauses while the menu is open. Close it with **×** and choose a speed to advance bids, factory orders, events and research.

| Destination | What to try |
| --- | --- |
| Data centers | Open multiple campuses in any of 28 countries, from 50 racks to a 20,000-rack city. Choose inference, training, shared compute or leasing. Bulk orders can include extra cooling, crews and substations. Solar, wind and fusion provide local power. |
| GPU orders and Cloud | Install B300 Ultra, GB300 NVL72, Rubin, Rubin Ultra, Feynman or chips you designed. Rent capacity for spikes or cap automatic purchases and set a protected reserve. Each campus stores rack counts by type. |
| Enterprise | Select from 52 fictional buyers in eight sectors, including 16 phone makers. Pick a model, price, service level and cloud, hybrid or on-device delivery. Compete for pilots, counteroffers, regional contracts and full rollouts. Watch SLA penalties and renewals. Existing API contracts remain in Finance. |
| Products | Name and run multiple products across 15 categories, including business plans, search, music, coding, agents, operating systems and robotics. Route a share of free traffic to a lighter model and weigh savings against churn. |
| Silicon | Recruit chip engineers, design an accelerator, order production, and deploy or sell your inventory. |
| Boardroom | Hire executives and regional directors, review monthly charts, buy back shares, acquire rivals, contest bids and run live events. The economy cycles through four phases. |
| AGI research | Train 5T, 10T and 50T MoE models with RLHF. Fund each study in order and maintain research and safety staffing. Safety trials unlock 100T training and the final demonstration. |

For a lab with millions of users, compare current demand with available tokens per second on **Global**. If demand is higher, use **Rent compute** for immediate relief or open a campus assigned to inference. Turn on **Auto split** to reserve 10% above current demand when capacity allows. It only reallocates shared compute. Moving the training slider restores manual control. The original lab’s power and temperature remain local, with separate readings for each campus.

Company names in simulated tenders, device counts, prices, chip performance and research outcomes are fictional gameplay scenarios. They imply no real contract, product specification or endorsement.

## Backups and recovery

- Four independent slots autosave after actions and simulated days, with a second copy in Android Preferences. New and imported companies get an initial backup. Each slot alternates between two weekly backups. A replacement also retains the previous company before writing over the slot.
- **Load game → Backups** opens a paused copy in a free slot. When all four slots are full, review and confirm the slot to replace or back out. The latest valid backup is used automatically if both active copies are unreadable.
- **Settings → Export backup file** opens the Android share sheet. Save the JSON somewhere private outside the app. Use **Import save → Choose file** to restore it. **Copy save** also works. Keep a backup of each company before changing installations. Uninstalling or clearing storage deletes local backups too.
- If the game stopped without a clean exit, **Continue** opens the affected slot paused with safe graphics. If the same game day still causes trouble, open an earlier weekly copy. Keep the original slot. Note the day, what you tapped and whether you were in the lab or a social app to help diagnose it.

## Performance on different Android phones

The APK targets Android 14 (API 34), minimum Android 8 (API 26). Use an up-to-date Android System WebView. Performance depends on memory, GPU, WebView support and temperature. Graphics settings apply to the device and leave company data unchanged.

| Phone or situation | Suggested settings |
| --- | --- |
| Budget phone or limited memory | Low, 30 FPS, Battery saver |
| Midrange | Medium, 30 FPS |
| Flagship | High, 60 FPS, try Ultra if stable |
| Blank lab or repeated graphics problems | Compatibility mode, Low and 30 FPS |

Open **Settings → Performance** on the title screen or in the game. Select a preset and tap **Apply settings**. **Recommended** uses available processor and memory information. Battery saver and Canvas compatibility mode use the Low rendering budget at up to 30 FPS. The optional FPS monitor can show zero when the floor is paused. On Low or battery saver, tap to play feed videos.

## Hire a marketing team

1. Open **Staff → Recruit → Hire marketing team** or **Company → Marketing**. Hire the Social Media Manager to start. Salaries depend on your location and count toward payroll.
2. Use **Manage socials → Create six accounts** to fill any missing profiles. Existing handles are preserved. Enable the networks you want to manage and set a goal. You can still open Social to post or edit profiles yourself.
3. Leave control on **Manual**, choose **Approval** to review drafts, or choose **Automatic** to let staff post and reply as the clock advances. Ads are off by default. Set a 30-day limit and grant permission separately to allow automated ad spending. Payroll and the launch event budget are separate.
4. In **Models**, schedule a future commercial or open-weights release. Use **Marketing → Campaigns** for teasers, early access and a countdown in the last three days. After release you can buy ads, creator sponsorships, live demos and global campaigns. Check **Insights** for spend, reach, signups and attributed recurring revenue. Rival ads can reduce reach.
5. Add a Content Creator, Community Manager, Marketing Specialist, PR Manager and Chief Marketing Officer. Promote them as they gain experience. **Marketing → Office** visits the studio. Tap a staff member to open the team, or **Lab** to go back. **Company → Office design** changes flooring, signs and brand colors.

## Delegate and review

Open **Company → Departments**. Assign an eligible specialist as manager. Each person can lead one department. Use **Manual**, **Review** or **Auto**, set limits and protect a cash reserve. Automation starts disabled. Time stops in full-screen management views. Return to your lab and resume the clock for daily work.

| Department | Duties |
| --- | --- |
| HR | Hire to a chosen target and respond to rival offers |
| Finance | Balance compute for uptime and optionally accept contracts |
| Research | Stabilize learning rate and purchase efficiency upgrades |
| Infrastructure | Repair faults and service worn equipment |

Promotions raise staff rank and pay. CEO reports show the last eight weekly summaries, including revenue, staffing, uptime and concerns.

## Build and download from GitHub Actions by phone

1. Open [Actions → Build Android APK](https://github.com/eggsyzac-lab/compute-frontier/actions/workflows/build-apk.yml). If controls are hidden, choose **Desktop site** in your browser.
2. Each push starts a build. To build on demand, tap **Run workflow**, choose **main** and confirm. You need write access for manual runs.
3. Open the run. When **Android 14 debug APK** has a green check, scroll to **Artifacts** and download **compute-frontier-android**.
4. Open the ZIP in Files, extract it and tap **app-debug.apk**. Install as described above.

Tag pushes also attach the verified raw APK to [Releases](https://github.com/eggsyzac-lab/compute-frontier/releases). From a phone, use **Releases → Draft a new release**, create a new tag on main and publish. The tag push runs the workflow. Wait for **Attach APK to release** before downloading. Each clean runner creates a fresh debug signing key. For an existing installation, keep its APK and a separate backup before switching builds. A different signature prevents an in-place update.

## Build your first lab

Name the company and founder. Pick a portrait, logo, brand color, mission, difficulty and one of 12 headquarters locations. Your local power rates, salaries, taxes and regulatory pressure affect your strategy. Those values are game assumptions.

| Difficulty | Starting capital | First location |
| --- | ---: | --- |
| Founder challenge | $2,500 | Bedroom |
| Hard | $15,000 | Garage |
| Normal | $100,000 | Rented office |
| Easy | $500,000 | Small office |
| Sandbox | Unlimited | Private campus |

1. Every new career opens paused on day one with no equipment, employees, models, customers or followers. Use **Build → Compute → Consumer rig → Install**. The first rig costs $1,200. **Place** lets you choose a bay.
2. In **Models**, name your model, family and version, choose a specialty and start a 7B training run. A starter grant reduces its cost. Tap **1×** to start the clock when ready. Keep learning rate at or below 1.2× for stability. Watch the loss chart and balance training against inference.
3. Try your trained model in **Playground**. Under **Models → Plan launch**, choose a private demo, commercial launch or open weights. Check inference capacity, set pricing and marketing, then launch immediately or schedule a date. A public debut can attract users even with a $0 campaign.
4. Open **Social** to see what creators do with the release. Set up a company handle, logo and bio on each of six fictional platforms. Pulse, Frame, Loop, Streamly, Threadline and Connect have different audiences. Publish, reply, repost, follow creators and check mentions and messages. A company can post once per network per game day.
5. Hire specialists under **Staff**, improve efficiency and unlock larger architectures. Manage tiers, contracts and uptime in **Finance**. Watch **News**, respond to poaching attempts and reach #1 in Arena Elo for a subscriber surge.
6. Visit **Company** for meetings, investor offers, board decisions, IPOs, acquisitions, international offices and data centers. **Founder life** manages your personal salary, properties and cars. Your lab grows as you add people and equipment.

## Controls and facility management

- Tap an empty tile to walk. Drag to pan, pinch to zoom, or use + and −. The crosshair restores the view. Tap people, rooms and equipment to inspect them. Larger facilities include a separate HQ view.
- Amber racks train, cyan racks serve users, green racks are idle and flashing crimson signals trouble. Tap the thermometer and lightning icons to see heat and power. Check capacity, PUE and uptime in the facility panel. Expand cooling and power before adding hot equipment.
- One day takes four seconds at 1×. Use pause, 2× or 5× in the top bar. Billing uses 30 simulated days per month. Time stops in Settings, full-screen apps and the background. Android Back closes the current screen, pauses the game, then minimizes it.
- Sound starts muted. The speaker toggles synthesized ambience and effects.

## Offline Playground and optional online chat

The simulator runs on the phone. Offline model tests use local rules and scripted responses. Artwork, short animations and music are generated procedurally. Your device does not train actual foundation models. PNG images, WAV audio and WebM clips can be exported where supported. Sharing a creation from Android opens the system share sheet. Social feeds stay inside the game.

The optional online mode covers text chat only. In **Playground**, supply a trusted HTTPS OpenAI-compatible endpoint, model ID and an API key if required. The provider must allow cross-origin browser requests from the app. The endpoint can be a base URL ending in `/v1` or a full `/chat/completions` URL. A bare host uses `/v1/chat/completions`.

Only an explicitly submitted online prompt, model and necessary request parameters and credentials go to the selected provider. The key stays in memory. Save files and chat history are excluded from the request. No paid provider or key is bundled. A provider may charge and apply its own data policy. Leave online mode disabled to play entirely offline.

## Development and verification

The TypeScript simulation, seeded news, artwork, fonts and Web Audio run entirely on device. No API keys, cloud inference or remote assets are required. React and Tailwind render the HUD. Phaser 3 uses WebGL when available, cached procedural canvas textures, particles, additive lights and a custom airflow shader. A Canvas fallback supports systems without WebGL.

Use Node.js 22, Java 17, Android platform 34 and Build Tools 34.0.0. With the SDK configured in `ANDROID_HOME`, the local equivalent of the workflow is

```sh
npm ci
npm test
npm run build
if [ ! -d android ]; then npx cap add android; fi
npx cap sync android
node scripts/configure-android.mjs
cd android
chmod +x gradlew
./gradlew assembleDebug
```

When upgrading a local checkout, move the generated Android project out of the checkout before creating the v3 wrapper. The package ID changed to `com.computefrontier.tycoon.empire`. Run the configuration script after each sync to apply the checked-in landscape manifest, immersive activity, icons, splash theme, Gradle distribution checksum and SDK versions. The result is `android/app/build/outputs/apk/debug/app-debug.apk`. The workflow verifies the APK signature, target API and every bundled web asset before uploading it.

For browser development, use `npm run dev`. Vitest covers save transfer, career progression, model training, hardware failures, staff, rivals, social networks, media, the Playground, pathfinding and business decisions. The app stores a versioned snapshot in localStorage and Capacitor Preferences and restores the newest valid copy.

The offline world map uses simplified [Natural Earth](https://www.naturalearthdata.com/) public-domain land outlines. Inter and Space Grotesk are bundled through Fontsource under the SIL Open Font License. License texts are included in `public/licenses`.

### Verify startup on an Android 14 emulator

In **Actions → Test Android installation → Run workflow**, enter the numeric run ID from a successful **Build Android APK** run. It is the number after `/actions/runs/` in the run URL. The check installs that run's APK on a fresh Android 14 emulator, opens the company transfer screen and saves both screenshots and device logs in **android-install-checks** for seven days. The emulator has no access to your phone's data.
