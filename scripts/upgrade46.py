"""Exercise an in-place update in disposable offline Chromium profiles.

Usage: python scripts/upgrade46.py dist-or-4.6.apk 4.5.apk [4.4.apk]
Pass 4.4.apk too to verify that the previous protected backup survives.
Only APK web assets are exercised. This does not emulate Android SQLite.
"""

import json
import mimetypes
import os
import sys
from contextlib import ExitStack
from pathlib import Path
from urllib.parse import urlparse
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

OUT = Path(os.getenv("CF_QA_DIR", "test-results"))
OUT.mkdir(exist_ok=True, parents=True)
ROOT = "https://localhost/"
SLOT = "compute-frontier.advanced.v5.0"
SECOND = "compute-frontier.advanced.v5.1"
PIN = SLOT + ".upgrade46"

# The game does not run on the blank page between versions, so it cannot
# advance the clock and invalidate the comparison. Change only saved speed,
# to exercise the genuine upgrade pause even when no crash recovery is due.
SNAPSHOTS = """async setRunning => new Promise((resolve,reject)=>{
  const request=indexedDB.open("cf-advanced",1)
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
    const db=request.result
    const tx=db.transaction('saves',setRunning?'readwrite':'readonly')
    const store=tx.objectStore('saves')
    if (setRunning){
      const key="compute-frontier.advanced.v5.0"
      const q=store.get(key)
      q.onsuccess=()=>{
        const data=JSON.parse(q.result)
        data.speed=5
        store.put(JSON.stringify(data),key)
      }
    }
    tx.oncomplete=()=>{
      if(setRunning){db.close();resolve(null);return}
      db.close()
      resolve(Object.fromEntries(keys.result.map((k,i)=>[k,JSON.parse(values.result[i])])))
    }
    tx.onabort=()=>reject(tx.error)
    const keys=store.getAllKeys(), values=store.getAll()
  }
})"""


def exercise(browser, current, previous, prior, width, height, cash):
    large = bool(cash)
    page = browser.new_page(viewport={"width": width, "height": height}, has_touch=True,
                            is_mobile=True, offline=True, service_workers="block")
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    assets = prior if large and prior else previous
    name = f"{width}-{cash // 1_000_000_000}B" if large else f"{width}-career"

    def serve(route):
        url = urlparse(route.request.url)
        path = url.path.lstrip("/") or "index.html"
        if url.hostname != "localhost" or ".." in path:
            errors.append("Unexpected network request")
            route.abort()
        elif path == "_between":
            route.fulfill(body="<!doctype html><title>Between versions</title>", content_type="text/html")
        elif isinstance(assets, ZipFile):
            route.fulfill(body=assets.read("assets/public/" + path),
                          content_type=mimetypes.guess_type(path)[0] or "application/octet-stream")
        else:
            route.fulfill(path=assets / path)

    page.route("**/*", serve)

    def tap(label):
        page.get_by_role("button", name=label, exact=True).first.tap()

    def wait_game():
        page.locator("main.app").wait_for()
        page.wait_for_timeout(500)
        assert not errors, errors

    def read():
        return page.evaluate(SNAPSHOTS, False)

    def shot(step):
        page.screenshot(path=str(OUT / f"{name}-{step}.png"))

    page.goto(ROOT)
    page.get_by_role("button", name="Import company", exact=True).wait_for()
    if large:
        tap("Import company")
        seed = json.loads(Path("src/fixtures/v2.0.0-company.json").read_text())
        seed["version"] = 4
        seed["state"]["models"][-1]["name"] = "GPT-6"
        seed["state"].update(users=dict(free=990000000, pro=9100000, ultra=900000), cash=cash + 1_200_000_000)
        page.locator("input[type=file]").set_input_files(
            dict(name="seed.json", mimeType="application/json", buffer=json.dumps(seed).encode()))
        tap("Import company")
        wait_game()
        if prior:
            assets = previous
            page.reload()
            tap("Continue")
            wait_game()
            assert read()[SLOT + ".upgrade45"]["writer"] == "4.4.0"
        tap("Menu")
        tap("Infrastructure")
        page.locator(".lead-entry b", has_text="Frontier projects").first.tap()
        page.locator(".co-primary").tap()
        tap("Mandate")
        page.locator(".co-row").first.tap()
        tap("Apply mandate")
        page.get_by_role("button", name="Mandate saved", exact=True).wait_for()
        tap("Close council")
        wait_game()
    else:
        tap("New game")
        tap("Next")
        page.get_by_placeholder("Name your AI lab").fill("Kepler Cloud")
        page.get_by_placeholder("Your CEO name").fill("Amina")
        tap("Next")
        tap("Found company")
        tap("Data center")
        tap("Preview rack")
        page.locator(".wk-go").filter(has_text="Confirm").first.tap()
        tap("Close Global")
        wait_game()

    page.goto(ROOT + "_between")
    page.evaluate("localStorage.removeItem('cf.advanced.active.slot')")
    page.evaluate(SNAPSHOTS, True)
    before = read()
    company = before[SLOT]["state"]
    assert before[SLOT]["writer"] == "4.5.0" and before[SLOT]["speed"] == 5
    if large:
        assert company["cash"] == cash
        assert company["models"][-1]["name"] == "GPT-6"
        assert sum(company["users"].values()) == 1_000_000_000
        assert company["council"]["power"] and company["council"]["builds"]
    else:
        assert any(cell["kind"] == "rack" and cell["paid"] > 0
                   for site in company["works"]["sites"]
                   for room in site["rooms"] for cell in room["cells"])

    assets = current
    page.goto(ROOT)
    tap("Continue")
    wait_game()
    shot("resumed")
    after = read()
    assert after[SLOT]["writer"] == "4.6.0" and after[SLOT]["speed"] == 0
    assert after[SLOT]["state"] == company
    assert after[PIN] == before[SLOT]
    for point in (".start", ".upgrade43", ".upgrade44", ".upgrade45", ".weekA", ".weekB"):
        if SLOT + point in before:
            assert after[SLOT + point] == before[SLOT + point]
    print(name, "4.5 → 4.6 opened paused, all company fields and prior backups intact", flush=True)


    if cash == 2_000_000_000_000:
        # Change authority on the copy, then discard it via both exit paths.
        # All pinned and weekly snapshots must be identical throughout.
        def practice():
            tap("Settings")
            tap("Play style")
            tap("Start practice")
            page.get_by_role("button", name="Return to company").wait_for()
            wait_game()
            baseline = read()
            assert baseline[SLOT]["state"] == company
            tap("Settings")
            tap("Play style")
            tap("Beginner")
            tap("Apply Beginner")
            page.locator(".guide45-sub h2", has_text="Beginner").wait_for()
            tap("Close assistant panel")
            wait_game()
            assert read() == baseline, "Practice must never change any saved copy"

        practice()
        shot("practice")
        page.get_by_role("button", name="Return to company").tap()
        page.locator(".practice45").wait_for(state="hidden")
        wait_game()
        assert read()[SLOT]["state"] == company
        practice()
        # Crossing a weekly checkpoint would also expose a hidden backup write.
        initial = read()
        tap("5x speed")
        page.wait_for_function(
            """day => Number(document.querySelector('.brief-stage')?.textContent.match(/\\d+/)?.[0]) >= day""",
            arg=6)
        page.wait_for_timeout(300)
        assert read() == initial, "Simulation in Practice altered a live save or checkpoint"
        page.reload()
        tap("Continue")
        wait_game()
        resumed = read()
        assert resumed[SLOT]["state"] == company and resumed[SLOT]["speed"] == 0
        assert not page.locator(".practice45").count()
        for point, snapshot in after.items():
            if point not in (SLOT, SLOT + ".before"):
                assert resumed[point] == snapshot
        print(name, "Practice isolated on return and reload", flush=True)

    page.reload()
    tap("Load game")
    tap("Backups")
    pins = page.locator(".slot[data-protected=true]")
    pins.first.wait_for()
    assert "Before 4.6" in pins.first.inner_text()
    if large and prior:
        assert "Before 4.5" in pins.nth(1).inner_text()
    shot("backups")
    pins.first.tap()
    wait_game()
    restored = read()
    assert restored[SECOND]["state"] == restored[SLOT]["state"] == company
    assert restored[PIN] == before[SLOT] and restored[SECOND]["speed"] == 0
    page.reload()
    tap("Load game")
    tap("Delete slot 1")
    tap("Cancel")
    assert read()[PIN] == before[SLOT]
    tap("Delete slot 1")
    tap("Delete permanently")
    page.get_by_text("Slot 1 deleted").wait_for()
    deleted = read()
    assert all(not key.startswith(SLOT) for key in deleted)
    assert deleted[SECOND]["state"] == company
    assert not errors, errors
    print(name, "protected restore, cancellation and isolated deletion passed", flush=True)
    page.close()


if __name__ == "__main__":
    with ExitStack() as stack:
        target = Path(sys.argv[1])
        current = stack.enter_context(ZipFile(target)) if target.is_file() else target
        previous = stack.enter_context(ZipFile(sys.argv[2]))
        prior = stack.enter_context(ZipFile(sys.argv[3])) if len(sys.argv) > 3 else None
        playwright = stack.enter_context(sync_playwright())
        browser = playwright.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=["--disable-webgl", "--disable-gpu"])
        stack.callback(browser.close)
        for width, height in [(844, 390), (640, 320)]:
            for cash in (2_000_000_000_000, 100_000_000_000, 0):
                exercise(browser, current, previous, prior, width, height, cash)
