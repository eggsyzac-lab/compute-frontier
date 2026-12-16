# Compute Frontier · Advanced Edition 4.0

**Made by DETECH × Codex GPT 6.3 Astra**

[Play Advanced](https://compute-frontier.eggsyzac85545.chatgpt.site/advanced/) · [Android and installation](https://compute-frontier.eggsyzac85545.chatgpt.site/) · [Play Classic v3](https://compute-frontier.eggsyzac85545.chatgpt.site/play/)

![Compute Frontier Advanced, an industrial AI campus in the mountains](public/advanced.png)

Run an AI company from its first GPU to a worldwide network. Design four-view server halls, fund research, bid on jobs and compete with twelve offline rival labs. The Android game is free and works offline. The browser game needs a connection to load. The optional Playground service is separate and may have provider fees. No subscription, ads, sign-in or connected AI service is required to play.

## Install and transfer on a phone

1. Keep Classic installed. In Classic, pause and choose **Settings → Export backup file**. Save the file to a private folder. No keyboard paste is necessary.
2. Open [the game website](https://compute-frontier.eggsyzac85545.chatgpt.site/) and choose **Android APK**. In Downloads, open the signed APK. Allow this source to install apps only if you trust it. The Android 14 target supports Android 8 and newer with a compatible current Android System WebView. Revoke install permission afterward if you granted it temporarily.
3. Start **Compute Frontier Advanced**. Tap **Import company**, select the JSON or GZ file and verify the company details. In the same browser, Classic slots are also available as read-only sources. A free Advanced slot is used first. Replacing a full slot requires confirmation.
4. Check the day, subscriber count and balance before starting time. The first 30 game days after a Classic transfer protect subscriber counts and waive service penalties. Check the **Transfer report** and compare rental costs before protection expires. Imported construction starts in Review. Choose **Construction → Manager → Auto → Apply policy** to delegate.
5. Keep the original backup. Android and browser save independently. Removing the app or clearing site data can remove progress. See [save details](docs/MIGRATION.md).

## First shift

Choose **New game → Career**. Name your company and CEO. Choose a logo, brand color, founding location and budget. Hard starts in a garage with $15,000. Founder challenge starts in a bedroom with $2,500. Normal starts in a rented office with $100,000. Easy starts with $500,000.

- Open **Build → Compute** and install the $1,200 starter rig. In **Models**, name a 7B model, choose a dataset and start training. Press 1× to start time. Launch the finished model commercially. Check uptime before increasing subscription prices.
- Tap **Construction** on the lab floor. Inspect the striped service rows, rotate, tap a bay or drag from the build handle. Zoom and pan to check lines. Tap **View campus** to add a building. The original lab inventory stays on the original floor.
- New managers can spend up to 8% of opening cash in a 30-day cycle with 40% in reserve. These are adjustable defaults. They can expand and maintain existing sites. Only the player can approve land purchases, open campuses and borrow. Monthly bills continue independently.
- Open **Global** for Career, Dispatch, World markets, Discovery, bulk data centers, chip fabrication, enterprise deals, products, the boardroom and AGI. The Career field guide works offline.
- **Sandbox** offers custom money, market and rival settings. **Challenge** has six timed scenarios. **Endless** has no deadline. One day at 1× takes four seconds. Pause before switching away if you want to reopen at zero speed.
- On a budget phone choose **Settings → Performance → Low**, 30 FPS, 65% scale and Battery saver. Compatibility mode uses Canvas. FPS targets vary with WebView, memory, screen density and temperature.

## Build from a phone with GitHub Actions

Open the repository with an authorized GitHub account. If you are using the source ZIP in another repository, its root must contain package.json, the lockfile and the .github directory. Actions does not unpack a source ZIP committed as a single file.

1. Open [Build Android APK](https://github.com/eggsyzac-lab/compute-frontier/actions/workflows/build-apk.yml). If the controls are hidden, use Desktop site in your phone browser.
2. Tap **Run workflow**, choose **main**, and tap **Run workflow** again. Every push also runs it.
3. Open the successful run and download **compute-frontier-android** from Artifacts. Extract that ZIP in Files and tap **app-debug.apk**.
4. This test build uses its own app ID and a temporary runner key. Use the signed release for normal play. Export progress before replacing a debug installation.

Tag pushes attach an APK to a GitHub Release. Without signing secrets this is a test APK. Maintainers can configure Actions secrets **CF_KEYSTORE_B64** with the base64 PKCS12 file and **CF_PASSWORD** with the password of both key and store. Alias **frontier**. Protect tagged builds and never commit a signing file. With both secrets the workflow attaches the signed APK and AAB. Preserve the same certificate and increase versionCode for upgrades. The bundle is for distribution tooling and cannot be installed by tapping it. This API 34 build is designed for sideloading. It has not been submitted to Google Play.

## Build and test locally

Use Node.js 22, Java 17, SDK Platform 34, Build Tools 34.0.0 and ANDROID_HOME. Use a fresh checkout, because Classic used a different generated Android package. Keep your old project intact.

```sh
npm ci
npm test
npm run build
node scripts/assets.mjs
if [ ! -d android ]; then npx cap add android; fi
npx cap sync android
node scripts/configure-android.mjs
cd android
chmod +x gradlew
./gradlew assembleDebug
```

The APK appears in `android/app/build/outputs/apk/debug/app-debug.apk`. For a release, set **CF_KEYSTORE** to the absolute file path of the owner key and **CF_PASSWORD** in the local environment. Run `./gradlew assembleRelease bundleRelease` in android. The outputs are `app/build/outputs/apk/release/app-release.apk` and `app/build/outputs/bundle/release/app-release.aab`. Verify them with the Android SDK's apksigner and JDK jarsigner. Do not distribute an unsigned build.

Run `npm run dev` for local development. With Python Playwright and Chromium installed, run `python3 scripts/touch.py 844 390` after a build. Append an APK path to serve its bundled files in an isolated browser test. Set CF_GL=1 for SwiftShader WebGL. In Actions, **Test Android installation** accepts a build run ID or signed release tag.

## Project guide

- [Full tools list](docs/TOOLS.md) and [asset inventory](docs/ASSETS.json)
- [Architecture and simulation](docs/ARCHITECTURE.md) and [development log](docs/ROADMAP.md)
- [Construction](src/works/README.md), [hardware and power](src/infra/README.md), [markets](src/economy/README.md), [research and workforce](src/discovery/README.md)
- [30-year benchmark](docs/BENCHMARK.md) and [release notes, QA and limitations](docs/RELEASE.md)
- [Sprite generation](scripts/art/README.md) and [original soundtrack](scripts/music/README.md)
