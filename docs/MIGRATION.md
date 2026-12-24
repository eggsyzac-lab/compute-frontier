# Save compatibility and recovery

| Edition | Save version | Storage |
|---|---|---|
| Original | 1 | Legacy single save |
| 2.0 and 2.1 | 2 and 3 | Four Classic slots |
| 3.0 | 4 | Four Classic slots and checkpoints |
| Advanced 4.0 through 4.6 | 5 | Four independent Advanced slots and checkpoints |

The release Android application ID is **com.computefrontier.tycoon.advanced**. Classic uses **com.computefrontier.tycoon.empire**. Android isolates their storage. Use a private exported file to transfer. The debug ID ends with **.debug**. The signing certificate and package name must both match for in-place upgrades.

1. Keep the original app and export a file. In Advanced, choose **Import company**. On the same browser origin, eligible legacy slots appear as selectable copies. Classic storage is never written by the new game.
2. The reader accepts plain JSON or a supported gzip file and checks schema version, range limits, identifiers, referenced assets, team and project state, campaign structure and grid consistency. Incomplete or newer files fail validation. Technical recovery does not authorize any outside party to read a company.
3. The original founder, portfolio, models, live ID, lots, capital and subscribers transfer. The oldest format receives the legacy founder, business and social profile it lacks. New companies get a separate market, construction manager and research state. Older rivals retain scores while the market fills remaining seats to twelve.
4. Imported Classic campaigns open paused in an empty slot if possible. Managers begin in Review. Thirty simulated days protect against net subscriber loss, the original lab's daily degradation, old industry shocks and recurring SLA penalties. Energy bills, salaries, financing, dispatch settlements and other operating costs still apply. Restore throughput before the end. Reopening an Advanced save does not reset protection.
5. On Android, the native CompanyStore plugin writes paged text to SQLite and rotates the previous generation inside the same transaction. On the web, IndexedDB uses the same two-generation design in one transaction. Keys start with **compute-frontier.advanced.v5.**. Low-volume preferences and legacy fallbacks use web storage or Capacitor Preferences.
6. Saves follow state changes, page hide and backgrounding. An initial checkpoint and alternating weekly checkpoints complement the last known transaction. Replacement first preserves the previous company. Corrupt current saves fall back to the previous generation or a valid checkpoint, paused. An interrupted session offers safe graphics. Storage errors pause play. Export a private backup before freeing space.
7. Use **Load game → Backups** to select an earlier company. Do not uninstall Classic until the copy has been verified. No cloud account restores cleared browser storage or an uninstalled app. A backup contains private game content. Never post it to a public repository.

Migration is one-way. Classic cannot read a v5 company. Keep separate copies if playing both editions.

## Updating an existing Advanced company to 4.3

1. Pause in the old game and use **Settings → Export backup file**. Keep that file somewhere private outside the game. Close other tabs running the company.
2. On Android, install the signed update over the existing release. **Do not uninstall** or clear app data. On the web, use the same site, browser and profile. Different browsers, devices and the Android app have separate saves.
3. Choose **Continue** or **Load game**. Before opening or replacing a pre-4.3 company, the game checks that the slot still matches your selection. It then stores and reads back a protected copy in the same slot. This works even with all four slots full. If verification fails, the game stops before replacing your company. Check free space and reopen the game.
4. For recovery, choose **Load game → Backups → Before 4.3 · Protected** under your company's name. A restored copy opens paused in a free slot. If all slots are full, you can go back or explicitly choose a slot to replace. Regular saves, weekly checkpoints and replacements leave the protected copy intact.

The update keeps save schema 5. New saves carry a `writer` marker. The first verified upgrade copy for each slot has the suffix `.upgrade43` and retains the old save time. A recovered generation opens paused. Existing companies keep access to their divisions without meeting new Career milestones. The upgrade copy is local, so clearing storage, uninstalling or confirming deletion of that slot removes it. Keep an exported file if you need an independent backup.

## Deleting a save in Advanced 4.2 and later

Exit your company to the main menu. On the web, close other tabs running the same company first so they cannot save it again. Open **Load game**, choose **Delete** beside one slot and check its name, number and day. **Cancel**, Back or Escape leaves it untouched. **Delete permanently** frees that slot on this device. To keep a private copy, export a backup from the company’s Settings before deleting.

Deletion includes both generations of the autosave, the original and weekly checkpoints, the protected upgrade copy and any previous company stored in that slot’s replacement backup. SQLite and IndexedDB each clear all generations together. The game also removes local fallback copies and the selected slot’s interruption marker. It preserves other slots, Classic, exported files, preferences and games saved on other devices.

If only corrupt data remains, **Load game** labels that slot **Unreadable save** and keeps it out of automatic allocation. Check **Backups** before clearing it. A slot with a usable recovery copy instead appears as **Recovered**.

## In-place Advanced 4.2 update

Save version 5 and the package identity are unchanged. Earlier salaries and the identities of existing rooms and hardware are preserved. A new CEO salary above $50,000 exceeds the 4.1 importer limit. Export a copy before upgrading if you also intend to play an earlier build. There is no automatic salary increase or automatic save deletion.

## In-place Advanced 4.1 update

The package, release certificate, web origin, slot names and schema remain unchanged. Install over the signed 4.0 APK without uninstalling. The clock, construction policy and cash reserve carry over. The optional commissions record is created on the first signed client order. A commissioned order is saved together with its progress and receipt, so reopening a settled order cannot issue a second payment. The new home view changes presentation only and does not buy a facility. Camera position is held only for the current session. Keep separate exported files when comparing versions. The 4.0 rules cannot settle a 4.1 commission correctly.

## Public site check

A clean mobile Chromium session created a named company in the public Classic game. Classic performed its normal page-hide autosave. Advanced read the slot, copied it into IndexedDB, opened Construction and rotated the room. The original Classic key remained byte-identical to its post-exit value. Reloading both editions separately restored the same founder. These checks use disposable simulated data.

## Advanced 4.3 to 4.4

Keep the same Android package, signing certificate and browser origin. Export a private file from the old app first. Update in place, then use Continue. A company from an earlier writer starts paused. Compare the company name, balance, user count and model library before resuming.

The current container version and four slot keys stay unchanged. New optional state fields are brand, network, tower, venture, institute and council. Older fields retain their existing meaning. Missing features remain dormant until chosen, except the daily history recorder. Both emergency permissions start off. Prior companies keep progression access and prior protected copies.

When opening an older slot the game pins and verifies a separate .upgrade44 snapshot before allowing edits. A failure to secure this copy stops the upgrade. Load game → Backups lists Before 4.4 and any older Before 4.3 copy. Select a free slot for recovery. The pre-demolition snapshots alternate between two days, capturing the layout before the first removal of that day. A readback failure aborts removal. Undo remains a separate, temporary construction history.

Deleting a slot permanently removes its protected local copies and checkpoints. A backup exported outside the app is independent. Never clear storage or uninstall to resolve an update error. Browser and installed app storage are independent. Transfer by file if changing devices, browser origin or app variants.

## Advanced 4.4 to 4.5

Export a private file backup in Settings first. Leave the Android app installed and use the signed update in the same phone profile. Android app data stays under com.computefrontier.tycoon.advanced. On the web, keep the same site, browser and profile. Close other tabs running the company. The two platforms do not synchronize.

Writer 4.5.0 retains schema 5. Before an older local slot can be continued or replaced, the game pins its state in a separate add-only .upgrade45 record and verifies it. If storage cannot secure the record, the game stops the update of that slot. An existing protected copy is never overwritten. The current slot resumes paused for review. Older .upgrade43 and .upgrade44 copies remain accessible. Load game → Backups → Before 4.5 · Protected restores the saved company to an empty slot if available. Replacing a full slot needs approval. Deleting a slot removes its local recovery copies too. Keep file exports independently.

Returning companies have no guidance object by default. The new reports and executive jobs run only after opt-in. A layout toggle alone leaves the construction manager intact and creates no new automatic authority. Choosing Apply Beginner, Standard or Expert changes the seven new seats and construction settings as shown in Play style. Manual department, Council and other mandates remain independent. Practice flushes the paused company before copying it and skips autosaves, backup rotation, imports and demolition checkpoints until the copy is discarded. Device preferences and Academy reading progress are shared.

## Advanced 4.5 to 4.6

The 4.6.0 writer uses the original schema 5 keys, database, Android ID and signature. Secure opening pins an add-only .upgrade46 snapshot and verifies it before the first save. Earlier .upgrade43, .upgrade44 and .upgrade45 records are separately protected. Older companies resume paused. Local backups are per slot. Deleting a slot also erases its pins. Export a file before updating or deleting anything.

On first simulation advance the twelve active labs retain their indices and fourteen extra labs join. New fields for competition, phone engagement, awards and agreements are optional on old saves. Normal slots retain their management settings. Only confirmation of Fierce in AI rivals enables the new 30-day insolvency rule. Use a practice copy to try it. Navigation shortcuts are device preferences, outside the company snapshot. The new state can exceed older apps’ validation limits. Use the pre-update export if returning to older software.
