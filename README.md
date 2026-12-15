# Compute Frontier: AI Lab Tycoon

Run an AI lab from a converted warehouse. Build a GPU fleet, manage power and cooling, recruit specialists and race four rival labs to the top of the Arena Elo leaderboard. The game runs offline in landscape on Android 14.

## Build and install on your phone

1. Sign in to GitHub in your phone browser. Open [Build Android APK](https://github.com/eggsyzac-lab/compute-frontier/actions/workflows/build-apk.yml) or go to **Actions → Build Android APK** in this repository. If controls are hidden, choose **Desktop site** in your browser.
2. A push starts a build automatically. For a fresh build, tap **Run workflow**, choose **main**, and confirm **Run workflow**. You need write access for manual runs.
3. Open the run. When **Android 14 debug APK** has a green check, scroll to **Artifacts** on the run summary and download **compute-frontier-android**. GitHub wraps the APK in a ZIP.
4. In Files, open Downloads, extract the ZIP and tap **app-debug.apk**. Android may ask you to allow installation from your file manager. Only allow it for a build you trust. After installation, you can turn this permission off again.
5. Launch **Compute Frontier**. The app enters fullscreen landscape. Network access and a GitHub login are unnecessary for play.

**Tagged builds** also attach the raw APK to [Releases](https://github.com/eggsyzac-lab/compute-frontier/releases). Download **app-debug.apk** there to skip ZIP extraction. To create one from a phone, use **Releases → Draft a new release**, create a tag such as `v1.0.1` on main, and publish. The tag push triggers the workflow. The release job attaches the verified APK when it finishes.

**Updates and saves.** These are installable debug builds. A fresh GitHub runner can sign with a different Android debug key. Before replacing an installation, open **Settings → Copy save** and paste the entire code into a private note. If Android reports a signature conflict, uninstall the old app *only after securing that backup*. Uninstalling erases local data. In the new app choose **Settings → Import save**, paste, review and confirm. For Play Store distribution, use a persistent private release key and an appropriate store target API.

## First session

- One day takes four seconds at 1×. Pause or use 2× and 5× in the top bar. Billing uses 30 simulated days per month. The game stops in the background and saves on actions, day changes and suspension.
- Drag the floor to pan, pinch to zoom or use + and −. The crosshair restores the view. Tap a person or equipment to inspect. The **Warehouse 01** panel shows capacity, PUE, faults and uptime. The layer, thermometer and lightning controls switch the floor view.
- Amber racks train, cyan racks serve requests, green racks are idle and flashing crimson signals throttling or faults. Keep the facility below 47°C. Above 68°C, GPUs risk permanent damage. Use **Build → Cooling** and **Power** before expanding. **Install** picks an empty bay. **Place** lets you choose.
- Nova Mini is already live. Nova-1 starts at 42%. Watch loss, keep the learning rate at or below 1.2× for stability, then use **Models → Library** to deploy. Deployment affects token throughput and the benchmark standings. Larger runs require more research skill and suitable networking. Data costs are paid up front.
- Move the compute slider toward inference if uptime falls. Compare free, Pro and Ultra tiers in **Finance**. Hire sales staff to sign enterprise contracts. Check demand before accepting an SLA.
- Recruit CUDA engineers for efficiency research. Scientists unlock 70B, 400B and 1.8T MoE. Technicians repair equipment and alignment staff reduce incident risk. Respond to competing offers in **Staff** before the deadline.
- Check **News** for simulated events and active market conditions. Reaching #1 brings a wave of users. Keep playing to defend the lead. If cash drops below $100K, **Finance → Overview** offers emergency restructuring.

Sound starts muted. The speaker toggles synthesized audio. Settings includes help, save transfer and a confirmed new-game reset. The Android Back button closes panels, pauses play, then minimizes the paused game.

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

The generated project is disposable. Run the configuration script after each sync to apply the checked-in landscape manifest, immersive activity, icons, splash theme, Gradle distribution checksum and SDK versions. The result is `android/app/build/outputs/apk/debug/app-debug.apk`. The workflow verifies the APK signature, target API and every bundled web asset before uploading it.

For browser development, use `npm run dev`. Vitest covers economy, staffing, hardware failure, training stability, rival competition, survival and a campaign through 1.8T. The app stores a versioned snapshot in localStorage and Capacitor Preferences and restores the newest valid copy.

Inter and Space Grotesk are bundled through Fontsource under the SIL Open Font License. License texts are included in `public/licenses`.
