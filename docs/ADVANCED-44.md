# Advanced 4.4.0 · Corporate Empire

The first 35 lessons remain at their original links. Start at [chapter 36](https://compute-frontier.eggsyzac85545.chatgpt.site/academy/index.html#36) for the update. On a phone use the Academy button or the book icon next to a department. Chapter 80 covers saves.

| Find it in Menu | Learn how it works | Chapters |
| --- | --- | --- |
| Headquarters → Brand studio | [Identity, logo import, assistant and public store](BRAND44.md) | 37–43 |
| Marketing → Social desk | [Seven channels, creators and conferences](NETWORK44.md) | 44–49 |
| AI laboratory → University | [Teams, model properties and trials](RESEARCH44.md) | 50–55 |
| Business → Devices and Manufacturing | [Assembly, GPU design and software](FACTORY44.md) | 56–61 |
| Headquarters → Executive tower and Personal life | [Offices, workshops and personal finances](TOWER44.md) | 62–67 |
| Infrastructure → Data center | [Rack ID, inspection, outages and restoration](RACKS44.md) | 68–72 |
| Headquarters → Executive council, Infrastructure → Frontier projects | [Authority, investments and history](COUNCIL44.md) | 73–78 |
| Global → Valuation ranking | Cash, assets, debt and revenue determine valuation | 79 |
| Academy → Settings and backups | [Migration and recovery](MIGRATION.md) | 80 |

## Limits

Core gameplay, simulated social platforms, the in-world company site, the assistant preview and ARIA run locally. No post, corporate website or conference leaves the game. The optional external Playground integration remains separate. Experimental projects use dedicated capacity and a portfolio view. They do not add a second editable campus grid. A new archive cannot reconstruct records that old saves did not keep.

Physical device frame rates, installed size and vendor-specific Android gallery behavior require device measurements. A simulation stress fixture exercises progression and persistence, not graphics. Actual sales, market movements and financial outcomes depend on the company.

## Reproduce the checks

Use Node 22 and npm ci in the project root. The Python checks use Playwright and a Chromium binary at /usr/bin/chromium. All game saves used for verification are disposable.

```sh
npm test
node scripts/stress44.mjs
node scripts/academy-catalog.mjs --check
npm run build
node scripts/assets.mjs
python scripts/academy-test.py
python scripts/upgrade-web.py dist ../Compute-Frontier-v4.3.0.apk
python scripts/upgrade-empire.py dist ../Compute-Frontier-v4.3.0.apk
CF_43=1 python scripts/touch.py 640 320
CF_GUIDE=1 python scripts/touch.py 844 390
```

The empire test also accepts a signed 4.4 APK instead of dist. It serves the APK web assets in an isolated browser profile. Android installation and update tests run separately in the Test Android installation workflow. See the main README for compilation and signing.

## Release measurements

The 4.4.0 production build passed TypeScript and Vite. Vitest passed all 313 tests across 45 files. The regular regression includes a 10,800-day run. A separate 10,950-day simulated company with a billion starting users, seven projects and 11 devices completed 366 export and parse round trips. The largest measured save was 167,492 bytes. Its final audience was 1,855,560,126 core users. These figures describe that specific fixture.

The handbook passed all 80 chapter loads, five viewport layouts, search, calculators, course persistence and the embedded close protocol. The catalog has 324 entries. The standalone PDF has 84 pages with 341 internal links. Its screenshots show test companies. The benchmark does not use or inspect a real player's data.

The Android package retains com.computefrontier.tycoon.advanced, version code 40400 and the existing signing certificate. Minimum API 26, target 34. The signed APK is 91,431,201 bytes and the AAB is 91,158,315 bytes. The APK passed signature and alignment checks. The signed bundle verified. All 207 built web assets matched both packages byte for byte. Installed storage varies and was not measured.

SHA-256

```
79aecd3dd48c23bd2529a20fe5b8a4539648b098adf04422970bbf7c83bfcd37  Compute-Frontier-v4.4.0.apk
cf1d131bca0b800ca013b1aa75d7d845e168df20ffd1d8e2b182061d0524fbdc  Compute-Frontier-v4.4.0.aab
```
