# Save compatibility and recovery

| Edition | Save version | Storage |
|---|---|---|
| Original | 1 | Legacy single save |
| 2.0 and 2.1 | 2 and 3 | Four Classic slots |
| 3.0 | 4 | Four Classic slots and checkpoints |
| Advanced 4.0 through 4.2 | 5 | Four independent Advanced slots and checkpoints |

The release Android application ID is **com.computefrontier.tycoon.advanced**. Classic uses **com.computefrontier.tycoon.empire**. Android isolates their storage. Use a private exported file to transfer. The debug ID ends with **.debug**. The signing certificate and package name must both match for in-place upgrades.

1. Keep the original app and export a file. In Advanced, choose **Import company**. On the same browser origin, eligible legacy slots appear as selectable copies. Classic storage is never written by the new game.
2. The reader accepts plain JSON or a supported gzip file and checks schema version, range limits, identifiers, referenced assets, team and project state, campaign structure and grid consistency. Incomplete or newer files fail validation. Technical recovery does not authorize any outside party to read a company.
3. The original founder, portfolio, models, live ID, lots, capital and subscribers transfer. The oldest format receives the legacy founder, business and social profile it lacks. New companies get a separate market, construction manager and research state. Older rivals retain scores while the market fills remaining seats to twelve.
4. Imported Classic campaigns open paused in an empty slot if possible. Managers begin in Review. Thirty simulated days protect against net subscriber loss, the original lab's daily degradation, old industry shocks and recurring SLA penalties. Energy bills, salaries, financing, dispatch settlements and other operating costs still apply. Restore throughput before the end. Reopening an Advanced save does not reset protection.
5. On Android, the native CompanyStore plugin writes paged text to SQLite and rotates the previous generation inside the same transaction. On the web, IndexedDB uses the same two-generation design in one transaction. Keys start with **compute-frontier.advanced.v5.**. Low-volume preferences and legacy fallbacks use web storage or Capacitor Preferences.
6. Saves follow state changes, page hide and backgrounding. An initial checkpoint and alternating weekly checkpoints complement the last known transaction. Replacement first preserves the previous company. Corrupt current saves fall back to the previous generation or a valid checkpoint, paused. An interrupted session offers safe graphics. Storage errors pause play. Export a private backup before freeing space.
7. Use **Load game → Backups** to select an earlier company. Do not uninstall Classic until the copy has been verified. No cloud account restores cleared browser storage or an uninstalled app. A backup contains private game content. Never post it to a public repository.

Migration is one-way. Classic cannot read a v5 company. Keep separate copies if playing both editions.

## Deleting a save in Advanced 4.2

Exit your company to the main menu. On the web, close other tabs running the same company first so they cannot save it again. Open **Load game**, choose **Delete** beside one slot and check its name, number and day. **Cancel**, Back or Escape leaves it untouched. **Delete permanently** frees that slot on this device. To keep a private copy, export a backup from the company’s Settings before deleting.

Deletion includes both generations of the autosave, the original and weekly checkpoints and any previous company stored in that slot’s replacement backup. SQLite and IndexedDB each clear all generations together. The game also removes local fallback copies and the selected slot’s interruption marker. It preserves other slots, Classic, exported files, preferences and games saved on other devices.

If only corrupt data remains, **Load game** labels that slot **Unreadable save** and keeps it out of automatic allocation. Check **Backups** before clearing it. A slot with a usable recovery copy instead appears as **Recovered**.

## In-place Advanced 4.2 update

Save version 5 and the package identity are unchanged. Earlier salaries and the identities of existing rooms and hardware are preserved. A new CEO salary above $50,000 exceeds the 4.1 importer limit. Export a copy before upgrading if you also intend to play an earlier build. There is no automatic salary increase or automatic save deletion.

## In-place Advanced 4.1 update

The package, release certificate, web origin, slot names and schema remain unchanged. Install over the signed 4.0 APK without uninstalling. The clock, construction policy and cash reserve carry over. The optional commissions record is created on the first signed client order. A commissioned order is saved together with its progress and receipt, so reopening a settled order cannot issue a second payment. The new home view changes presentation only and does not buy a facility. Camera position is held only for the current session. Keep separate exported files when comparing versions. The 4.0 rules cannot settle a 4.1 commission correctly.

## Public site check

A clean mobile Chromium session created a named company in the public Classic game. Classic performed its normal page-hide autosave. Advanced read the slot, copied it into IndexedDB, opened Construction and rotated the room. The original Classic key remained byte-identical to its post-exit value. Reloading both editions separately restored the same founder. These checks use disposable simulated data.
