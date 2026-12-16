# Tools used for Advanced Edition

The Android installer already contains the game, music, fonts and textures. You need **only a phone** to play it. A GitHub account with Actions access is enough to produce a new test APK from a phone.

| Task | Tools | What they do |
|---|---|---|
| Development | Codex, Git, GitHub, Node.js 22, npm | TypeScript sources, revision history, lockfile installs and hosted builds |
| Simulation | TypeScript, Web Workers | Offline seeded markets, daily calendar, hourly job dispatch and capacity planning |
| Game graphics | Phaser 3, WebGL, Canvas 2D | Existing animated lab, custom isometric renderer, touch gestures, weather, heatmaps and four camera directions |
| Menus | React 19, Vite 6, Tailwind CSS 4, Lucide, SVG, Inter, Space Grotesk | Mobile controls, charts and icons |
| Industrial art | Blender 4.3, Cycles, Python and ImageMagick 7 | Procedural models, orthographic renders and WebP texture atlases with separate low detail files |
| Title image | OpenAI image generation | Static original mountain campus illustration for the main menu and website. The game world is rendered in code. |
| Sound | Python 3, NumPy, SciPy, FFmpeg, libopus, Web Audio API and HTML audio | Compose and render original music, compress it, stream local tracks, mix dynamic sound effects |
| Storage | Android SQLite, IndexedDB, Preferences and local storage | Two transactional generations, backups, small preferences and read-only legacy access |
| Android | Capacitor 6, Java 17, Android SDK platform 34, Build Tools 34.0.0, Gradle 8.2.1 | Native wrapper, landscape fullscreen, file transfer and offline installation |
| Verification | TypeScript, Vitest, Python Playwright and Chromium, actionlint, apksigner, aapt, zipalign, jarsigner, adb | Regression tests, endurance runs, simulated phone interactions, manifest and signing checks |
| Delivery | GitHub Actions and ChatGPT Sites | Phone-triggered APK builds, tag releases and two public web editions |

Production builds use the checked-in assets. Blender, Python and FFmpeg are optional unless regenerating or checking those assets. The core game does not call a model service. The existing Playground can send a prompt to a provider only if the player enables that feature.

## Reproduction

- [Android setup and signing](../README.md)
- [Industrial art generator](../scripts/art/README.md)
- [Music synthesis and mastering](../scripts/music/README.md)
- [Simulation benchmark](BENCHMARK.md)
- [Machine-readable asset inventory](ASSETS.json)

After building, run `node scripts/assets.mjs` to recreate the file sizes and SHA-256 inventory. Its source-file records describe procedural art and are separate from distribution assets. They are not additive APK sizes.

The map is a simplified Natural Earth public-domain boundary set. Font licenses ship in `public/licenses`. Lucide icons are provided through lucide-react under its ISC and inherited MIT terms. Project art, music and game code remain under their respective rights holders. Publishing the source for inspection does not grant a separate open-source or asset resale license.

The public site reconstructs downloads from verified binary sections, reusing immutable artwork and music already present in the browser version. Each piece is checked with SHA-256. A signed APK's certificate and byte sequence remain unchanged. GitHub Releases also stores the signed APK and AAB directly. The dedicated distribution branch contains only public payload data and checksum verification instructions. The private signing identity stays outside the repository.
