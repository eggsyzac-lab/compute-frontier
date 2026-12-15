# Compute Frontier: AI Lab Tycoon

**v2.0 · The Founder Update** is a free, offline single-player simulation for Android 14 in fullscreen landscape. Start a company, train and launch models, see what people make with them, and compete against seven AI labs. All money, customers, rivals and social accounts are simulated. There are no purchases or account requirements for play.

## Install on an Android phone

1. Sign in to GitHub with access to this private repository. Open the [v2.0.0 release](https://github.com/eggsyzac-lab/compute-frontier/releases/tag/v2.0.0) in your phone browser.
2. Expand **Assets** and download **app-debug.apk**. This is the ready-to-install file. The source archives contain project files.
3. Tap the APK in Downloads. Android may ask you to allow installation from your browser or file manager. Enable this only for a source you trust. You can turn it off after installation.
4. Open **Compute Frontier 2**. Choose **New game** to begin on day one or **Load game** to import a company. After installation you can play in airplane mode.

### Keep your original company

V2 installs alongside v1 as a separate app with its own storage. Keep both installed while transferring a save.

1. In v1, open **Settings → Copy save**. Keep a private copy of the entire code.
2. Open v2 and choose **Load game → Import save**. Paste the code, check the company and day, and tap **Import company**.
3. Confirm that your lab, models and balance appear in v2. Imported companies retain their original progress and get a default founder profile. New careers begin with a custom profile.

Each of the four slots autosaves after actions, on day changes and when you leave the game. **Continue** opens the most recently saved company. Use **Company → Save & return to menu** to change games. A fifth company requires you to select and confirm a slot to replace.

**Back up each slot before updating.** The requested GitHub Actions builds are debug-signed. A fresh runner can use a different key. If Android refuses a later v2 update, first copy each save using in-game **Settings → Copy save**. Uninstalling erases the app's local data. Reinstall and import each backup from the title screen. For store distribution, configure a persistent private signing key and the store's required target API.

## Build and download from GitHub Actions by phone

1. Open [Actions → Build Android APK](https://github.com/eggsyzac-lab/compute-frontier/actions/workflows/build-apk.yml). If controls are hidden, choose **Desktop site** in your browser.
2. Each push starts a build. To build on demand, tap **Run workflow**, choose **main** and confirm. You need write access for manual runs.
3. Open the run. When **Android 14 debug APK** has a green check, scroll to **Artifacts** and download **compute-frontier-android**.
4. Open the ZIP in Files, extract it and tap **app-debug.apk**. Install as described above.

Tag pushes also attach the verified raw APK to [Releases](https://github.com/eggsyzac-lab/compute-frontier/releases). From a phone, use **Releases → Draft a new release**, create a new tag on main and publish. The tag push runs the workflow. Wait for **Attach APK to release** before downloading.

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

If upgrading a local v1 checkout, move any existing generated Android project out of the checkout before creating the v2 wrapper. The package ID changed to `com.computefrontier.tycoon.founder`. Run the configuration script after each sync to apply the checked-in landscape manifest, immersive activity, icons, splash theme, Gradle distribution checksum and SDK versions. The result is `android/app/build/outputs/apk/debug/app-debug.apk`. The workflow verifies the APK signature, target API and every bundled web asset before uploading it.

For browser development, use `npm run dev`. Vitest covers save transfer, career progression, model training, hardware failures, staff, rivals, social networks, media, the Playground, pathfinding and business decisions. The app stores a versioned snapshot in localStorage and Capacitor Preferences and restores the newest valid copy.

The offline world map uses simplified [Natural Earth](https://www.naturalearthdata.com/) public-domain land outlines. Inter and Space Grotesk are bundled through Fontsource under the SIL Open Font License. License texts are included in `public/licenses`.
