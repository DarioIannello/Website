"""Real-browser checks; artifacts and reconstructed locations stay outside site.

python3 tests/advent_hunt_browser.py --base-url http://127.0.0.1:3000
Requires the existing development installation of Python Playwright/Chromium.
"""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTHS = (320, 375, 430, 768, 1024, 1440, 1920)


def placement_routes():
    routes = {"/": "index.html"}
    for line in (ROOT / "_redirects").read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            route, target, _ = line.split()
            routes[route] = target.lstrip("/")
    result = {}
    for route, path in routes.items():
        match = re.search(r'data-advent-place="(p\d{2})"', (ROOT / path).read_text())
        if match:
            result[route] = json.loads((ROOT / "data/advent/places" / (match.group(1) + ".json")).read_text())
    return result


def run_checks(browser, base, artifacts):
    base = base.rstrip("/")
    artifacts.mkdir(parents=True, exist_ok=True)
    errors, http_failures, cases = [], [], []
    placements = placement_routes()
    assert not {"/krlhelp", "/samstagsliga"}.intersection(placements), "Hidden pages must not contain collectible items"
    catalog_text = (ROOT / "data/advent-questions.js").read_text()
    assert "question\":" not in catalog_text and '"route"' not in catalog_text

    def context(iso="2026-12-24T12:00:00+00:00", unlock_all=False, live_clock=False, **kwargs):
        ctx = browser.new_context(viewport={"width": 375, "height": 900}, has_touch=True,
                                  reduced_motion="reduce", timezone_id="America/Los_Angeles", **kwargs)
        ctx.clock.install(time=datetime.fromisoformat(iso))
        if not live_clock:ctx.clock.set_fixed_time(datetime.fromisoformat(iso))
        config=(ROOT / "js/site-config.js").read_text()
        ctx.route("**/js/site-config.js",lambda route:route.fulfill(
            body=re.sub(r"const ADVENT_UNLOCK_ALL = (?:true|false);",f"const ADVENT_UNLOCK_ALL = {str(unlock_all).lower()};",config),
            content_type="text/javascript"))
        return ctx

    def page_for(ctx):
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: http_failures.append((r.status, r.url)) if r.status >= 400 and r.url.startswith(base) else None)
        return page

    def close_item(page):
        page.locator(".hunt-close").click()

    # Date gate: no future content requests, inventory entries or object payloads.
    for iso, unlocked, available, active_root in [
        ("2026-11-30T22:59:59+00:00", 0, 0, 0),
        ("2026-11-30T23:00:00+00:00", 1, 0, 0),
        ("2026-12-03T12:00:00+00:00", 3, 2, 0),
        ("2026-12-06T12:00:00+00:00", 6, 9, 1),
        ("2026-12-10T12:00:00+00:00", 10, 9, 1),
        ("2026-12-18T12:00:00+00:00", 18, 11, 1),
        ("2026-12-24T12:00:00+00:00", 24, 14, 1),
        ("2026-12-24T23:00:00+00:00", 24, 14, 0),
        ("2027-01-01T12:00:00+00:00", 24, 14, 0),
    ]:
        ctx=context(iso);page=page_for(ctx);requests=[]
        page.on("request", lambda r: requests.append(r.url))
        page.goto(base + "/weihnachtskalender?date=2026-12-24", wait_until="networkidle")
        assert page.locator(".advent-door").count() == 24
        assert page.locator('.advent-door[aria-disabled="false"]').count() == unlocked
        assert page.locator(".inventory-card").count() == available
        assert page.locator(".advent-answer-link").count()==0
        assert page.locator(".advent-week-title").all_text_contents()==["🔥 Woche des Kaminfeuers","❄️ Woche der Eiskristalle","🎄 Woche des Weihnachtsbaums","🎅 Woche des Weihnachtsmanns"]
        for week in range(4):
            assert page.locator(".advent-week").nth(week).locator(".advent-door").evaluate_all("els=>els.map(e=>+e.dataset.day)")==list(range(week*6+1,week*6+7))
        assert not any("/data/advent/days/" in url or "/data/advent/items/" in url for url in requests)
        if unlocked < 24:
            page.locator(f'.advent-door[data-day="{unlocked+1}"]').click(force=True)
            assert not page.locator("#advent-dialog").is_visible()
        page.goto(base + "/", wait_until="networkidle")
        assert page.locator("[data-hunt-item]").count() == active_root
        ctx.close();cases.append("date " + iso)
    print("DATES: door gates, content requests, inventory and December 24 expiry", flush=True)

    for iso in ("2026-11-30T12:00:00+00:00","2027-01-01T12:00:00+00:00"):
        ctx=context(iso,unlock_all=True);page=page_for(ctx)
        page.goto(base + "/weihnachtskalender",wait_until="networkidle")
        assert page.locator('.advent-door[aria-disabled="false"]').count()==24
        assert page.locator(".inventory-card").count()==14
        assert "Demo-Modus" in page.locator("#advent-status").inner_text()
        page.locator('[data-day="24"]').click();page.locator(".advent-question-text").wait_for()
        assert page.locator("#advent-dialog-title").inner_text()=="Das große Weihnachtsfinale"
        route,definitions=next(iter(placements.items()));item_id=definitions[0]["id"]
        page.goto(base + route,wait_until="networkidle")
        assert page.locator("[data-hunt-item]").count()==len(definitions)
        page.locator(f'[data-hunt-item="{item_id}"] button').click()
        page.locator("#hunt-detail-dialog").wait_for(state="visible")
        page.goto(base + "/weihnachtskalender",wait_until="networkidle")
        assert page.locator(".inventory-card.is-known").count()==1
        ctx.close()
    cases.append("config demo toggle opens doors and permits persistent finds outside Advent")

    ctx=context();page=page_for(ctx)
    page.goto(base + "/weihnachtskalender", wait_until="networkidle")
    for day in (6,7,8,10,13,15,18,19,20,24):
        page.locator(f'[data-day="{day}"]').click()
        page.locator(".advent-question-text").wait_for()
        if day in (18,20):
            assert page.get_by_role("button",name="Antwort einreichen",exact=True).is_disabled()
            assert page.locator("#advent-key-status").inner_text()=="Finde zuerst den versteckten Schlüssel."
            assert page.locator(".strategy-sheet,.cipher-help,.alphabet-row").count()==0
            assert page.locator(".puzzle-monitor").inner_text()==""
            text=page.locator("#advent-dialog").inner_text()
            assert not any(word in text for word in ("Monza","MONZA","Sekunden","Caesar","Spalten"))
        else:
            assert page.get_by_role("link",name="Antwort einreichen",exact=True).is_visible()
        if day in (7,10,15):
            assert page.locator(".puzzle-collection,.puzzle-monitor,.strategy-workbench,.puzzle-hint").count()==0
        assert not page.locator(".puzzle-mini-item.is-known").count()
        if day in (8,13,19,24):assert page.locator("#advent-dialog a[href='/f1/regelwerk'],#advent-dialog .puzzle-hint").count()==0
        if day in (18,20): assert page.locator(".hunt-cipher").count()==0
        page.keyboard.press("Escape")
        assert page.evaluate("document.activeElement.dataset.day")==str(day)
    cases.append("unknown contents and names remain concealed")

    # Finding the key in another tab unlocks the open door without reloading.
    for day in (18,20):
        gate_ctx=context();watcher=page_for(gate_ctx);collector=page_for(gate_ctx)
        entry=json.loads((ROOT / f"data/advent/days/d{day:02}.json").read_text());key=entry["requiresItemId"]
        route=next(route for route,definitions in placements.items() if any(i["id"]==key for i in definitions))
        watcher.goto(base + "/weihnachtskalender",wait_until="networkidle")
        watcher.locator(f'[data-day="{day}"]').click();watcher.locator(".advent-question-text").wait_for()
        assert watcher.get_by_role("button",name="Antwort einreichen",exact=True).is_disabled()
        collector.goto(base + route,wait_until="networkidle")
        collector.locator(f'[data-hunt-item="{key}"] button').click()
        watcher.get_by_role("link",name="Antwort einreichen",exact=True).wait_for()
        watcher.locator(".puzzle-monitor .hunt-clue-text").wait_for()
        clue=json.loads((ROOT / f"data/advent/items/{key}.json").read_text())["content"]["text"]
        assert watcher.locator(".puzzle-monitor .hunt-clue-text").inner_text()==clue
        watcher.keyboard.press("Escape");watcher.reload(wait_until="networkidle")
        watcher.locator(f'[data-day="{day}"]').click()
        watcher.get_by_role("link",name="Antwort einreichen",exact=True).wait_for()
        collector.evaluate("localStorage.setItem('krl:advent:2026:inventory','[]')")
        watcher.get_by_role("button",name="Antwort einreichen",exact=True).wait_for()
        assert watcher.get_by_role("button",name="Antwort einreichen",exact=True).is_disabled()
        assert watcher.locator(".puzzle-monitor").inner_text()==""
        gate_ctx.close();cases.append(f"door {day}: live key requirement, cross-tab updates, persistence and revocation")

    # Find every object through real clicks on its existing page, on a phone viewport.
    discovered=set();layout_checks=0
    for route,definitions in placements.items():
        page.goto(base + route, wait_until="networkidle")
        assert page.locator("[data-hunt-item]").count()==len(definitions)
        for width in (320,768,1440):
            page.set_viewport_size({"width":width,"height":900})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"), (route,width)
            for entry in definitions:
                button=page.locator(f'[data-hunt-item="{entry["id"]}"] button')
                button.scroll_into_view_if_needed()
                box=button.bounding_box()
                assert box and box["width"]>=44 and box["height"]>=44 and box["x"]>=-1 and box["x"]+box["width"]<=width+1
                if entry["id"]=="i08":
                    assert button.locator("..").evaluate("el=>{const r=el.getBoundingClientRect(),p=el.parentElement.getBoundingClientRect();return r.x+r.width/2>p.x+p.width/2}")
            layout_checks+=1
        page.set_viewport_size({"width":375,"height":900})
        for entry in definitions:
            selector=f'[data-hunt-item="{entry["id"]}"] button'
            button=page.locator(selector);button.click()
            page.locator("#hunt-detail-dialog").wait_for(state="visible")
            assert page.locator("#hunt-detail-dialog figcaption, #hunt-detail-dialog .hunt-item-name").count()==0
            assert "Gegenständen gesammelt" not in page.locator("#hunt-detail-dialog").inner_text()
            if entry["day"]==13:
                assert not re.search(r"Regelwerk|Strafenkatalog|§\s*10",page.locator("#hunt-detail-dialog").inner_text(),re.I)
            discovered.add(entry["id"])
            count=page.evaluate("JSON.parse(localStorage.getItem('krl:advent:2026:inventory')).length")
            assert count==len(discovered)
            assert page.locator(".hunt-toast").is_visible()
            close_item(page)
            assert page.locator(selector).evaluate("el=>el===document.activeElement")
            button.click();page.locator("#hunt-detail-dialog").wait_for(state="visible")
            assert page.evaluate("JSON.parse(localStorage.getItem('krl:advent:2026:inventory')).length")==len(discovered)
            close_item(page)
    assert len(discovered)==14
    cases.append("all 14 actual objects, mobile hit areas, deduplication and focus return")
    print("COLLECTION: all 14 actual placements reached and collected once", flush=True)

    page.goto(base + "/weihnachtskalender",wait_until="networkidle")
    assert page.locator(".inventory-card.is-known").count()==14
    page.locator("#inventory-filter").select_option("missing")
    assert page.locator(".inventory-card").count()==0
    page.locator("#inventory-filter").select_option("found")
    page.wait_for_function("document.querySelectorAll('.inventory-card.is-known').length===14")
    for width in WIDTHS:
        page.set_viewport_size({"width":width,"height":1000})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
        layout_checks+=1

    # All 24 questions map to their date and their actual independent form link.
    for day in range(1,25):
        page.locator(f'[data-day="{day}"]').click()
        page.locator(".advent-question-text").wait_for()
        entry=json.loads((ROOT / f"data/advent/days/d{day:02}.json").read_text())
        assert page.locator(".advent-question-text").inner_text().strip()==entry["question"].strip()
        assert page.locator("#advent-dialog-title").inner_text()==entry["title"]
        link=page.get_by_role("link",name="Antwort einreichen",exact=True)
        assert link.get_attribute("href")==entry["formUrl"]
        assert link.get_attribute("target")=="_blank" and "noopener" in link.get_attribute("rel")
        assert page.locator("#advent-form-status").count()==0
        for width in (320,768,1440):
            page.set_viewport_size({"width":width,"height":1000})
            assert page.locator("#advent-dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1"),(day,width)
            layout_checks+=1
        if day in (1,3,6,10,18,20,24):
            page.screenshot(path=str(artifacts / f"door-{day:02}.png"))
        page.keyboard.press("Escape")
    cases.append("all 24 question/date/style/form assignments and dialog widths")
    print("QUESTIONS: all 24 exact contents, individual designs and real form links", flush=True)

    for day in (18,20):
        page.locator(f'[data-day="{day}"]').click();page.locator(".puzzle-monitor .hunt-clue-text").wait_for()
        clue=page.locator(".puzzle-monitor .hunt-clue-text").inner_text()
        item=json.loads((ROOT / f"data/advent/items/{'i16' if day==18 else 'i17'}.json").read_text())
        assert clue==item["content"]["text"]
        assert page.locator(".alphabet-row,.cipher-controls").count()==0
        if day==18:assert page.locator(".cipher-help").count()==0
        else:
            page.locator(".cipher-help summary").click()
            assert page.locator(".vigenere-table td").count()==26*26
            assert page.locator(".vigenere-table td").first.inner_text()=="B"
            expected=[["ABCDEFGHIJKLMNOPQRSTUVWXYZ"[(i+j+1)%26] for j in range(26)] for i in range(26)]
            assert page.locator(".vigenere-table tbody tr").evaluate_all("rows=>rows.map(r=>[...r.querySelectorAll('td')].map(c=>c.textContent))")==expected
            for width in WIDTHS:
                page.set_viewport_size({"width":width,"height":900})
                assert page.locator(".vigenere-scroll").evaluate("el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1"),width
                assert page.locator(".vigenere-table").evaluate("el=>el.getBoundingClientRect().right<=el.parentElement.getBoundingClientRect().right+1"),width
                layout_checks+=1
        page.set_viewport_size({"width":320,"height":900})
        assert page.locator("#advent-dialog").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        page.keyboard.press("Escape")
    cases.append("found key clues and A=1 table; no Caesar widgets or automatic decoding")
    state=ctx.storage_state();ctx.close()

    # Saved finds remain inspectable after Christmas; physical objects expire.
    ctx=context("2027-01-01T12:00:00+00:00",storage_state=state);page=page_for(ctx)
    page.goto(base + "/weihnachtskalender",wait_until="networkidle")
    assert page.locator(".inventory-card.is-known").count()==14
    page.locator(".inventory-card.is-known").first.click();page.locator("#hunt-detail-dialog").wait_for(state="visible");close_item(page)
    page.goto(base + "/",wait_until="networkidle");assert page.locator("[data-hunt-item]").count()==0
    ctx.close();cases.append("post-Christmas inventory readback and ended collection")

    ctx=context("2026-11-30T22:59:59+00:00",live_clock=True);page=page_for(ctx)
    page.goto(base + "/weihnachtskalender",wait_until="networkidle")
    ctx.clock.run_for(1500)
    assert page.locator('.advent-door[aria-disabled="false"]').count()==1
    ctx.close()
    ctx=context("2026-12-24T22:59:59+00:00",live_clock=True);page=page_for(ctx)
    page.goto(base + "/",wait_until="networkidle");assert page.locator("[data-hunt-item]").count()==1
    ctx.clock.run_for(1500);assert page.locator("[data-hunt-item]").count()==0
    ctx.close();cases.append("live midnight unlock and live search expiry")

    # Real configured targets, intercepted before reaching Google; no answers sent.
    ctx=context(storage_state=state);ctx.route("https://forms.gle/**",lambda route:route.fulfill(body="<title>Intercepted form</title>",content_type="text/html"))
    page=page_for(ctx);page.goto(base + "/weihnachtskalender",wait_until="networkidle")
    for day in range(1,25):
        entry=json.loads((ROOT / f"data/advent/days/d{day:02}.json").read_text())
        page.locator(f'[data-day="{day}"]').click()
        link=page.get_by_role("link",name="Antwort einreichen",exact=True);link.wait_for()
        assert link.get_attribute("target")=="_blank" and "noopener" in link.get_attribute("rel")
        with page.expect_popup() as popup:link.click()
        popup.value.wait_for_load_state()
        assert popup.value.url==entry["formUrl"] and popup.value.evaluate("window.opener===null")
        popup.value.close();page.keyboard.press("Escape")
    ctx.close();cases.append("all 24 actual Google Form buttons open the assigned target with no opener or submission")

    ctx=context();ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('Storage disabled')}})")
    page=page_for(ctx);page.goto(base + "/freitagsliga",wait_until="networkidle")
    page.locator(".hunt-find").click();page.locator("#hunt-detail-dialog").wait_for(state="visible")
    assert "kein dauerhaftes Speichern" in page.locator(".hunt-toast").inner_text()
    ctx.close();cases.append("unavailable persistent storage is handled honestly")

    # Native storage events keep another open page's inventory current.
    ctx=context();watcher=page_for(ctx);collector=page_for(ctx)
    watcher.goto(base + "/weihnachtskalender",wait_until="networkidle")
    route,definitions=next(iter(placements.items()));item_id=definitions[0]["id"]
    collector.goto(base + route,wait_until="networkidle")
    collector.locator(f'[data-hunt-item="{item_id}"] button').click()
    watcher.locator(f'[data-inventory-item="{item_id}"].is-known').wait_for()
    assert watcher.locator(".inventory-card.is-known").count()==1
    ctx.close();cases.append("native cross-tab storage synchronization")
    # Previous inventories retain every surviving find and discard retired
    # collectibles and the removed strategy-workbench state.
    legacy_ctx=context();legacy_ids=[f"i{i:02}" for i in range(1,20)]
    legacy_ctx.add_init_script("localStorage.setItem('krl:advent:2026:inventory'," + json.dumps(json.dumps(legacy_ids)) + ");localStorage.setItem('krl:advent:2026:strategy','[\"i12\",\"i13\",\"i11\"]')")
    legacy_page=page_for(legacy_ctx);legacy_page.goto(base + "/weihnachtskalender",wait_until="networkidle")
    legacy_page.wait_for_function("document.querySelectorAll('.inventory-card.is-known').length===14")
    assert legacy_page.evaluate("localStorage.getItem('krl:advent:2026:strategy')") is None
    assert legacy_page.evaluate("JSON.parse(localStorage.getItem('krl:advent:2026:inventory')).length")==14
    assert legacy_page.locator('[data-inventory-item="i10"],[data-inventory-item="i11"],[data-inventory-item="i12"],[data-inventory-item="i13"],[data-inventory-item="i15"]').count()==0
    assert legacy_page.locator("#inventory-status .hunt-small").inner_text()=="14 insgesamt"
    legacy_ctx.close();cases.append("previous progress retains 14 surviving finds and retires the workbench state")
    assert not errors,errors
    assert not http_failures,http_failures
    print("INVENTORY / INTERACTION: persistence, all puzzle inputs, expiry and form links verified",flush=True)
    report={"cases":cases,"objects_collected":len(discovered),"layout_checks":layout_checks,"javascript_errors":errors,"http_failures":http_failures}
    (artifacts / "hunt-report.json").write_text(json.dumps(report,indent=2))
    return report


def check_browser_restart(playwright, launch, base):
    """Use a real on-disk Chromium profile, without exporting storage_state."""
    route,definitions=next(iter(placement_routes().items()));item_id=definitions[0]["id"]
    with tempfile.TemporaryDirectory(prefix="krl-hunt-profile-") as profile:
        for visit in range(2):
            ctx=playwright.chromium.launch_persistent_context(profile,**launch)
            ctx.clock.install(time=datetime.fromisoformat("2026-12-24T12:00:00+00:00"))
            page=ctx.new_page()
            if visit==0:
                page.goto(base.rstrip("/") + route,wait_until="networkidle")
                page.locator(f'[data-hunt-item="{item_id}"] button').click()
                page.locator("#hunt-detail-dialog").wait_for(state="visible")
            else:
                page.goto(base.rstrip("/") + "/weihnachtskalender",wait_until="networkidle")
                page.locator(f'[data-inventory-item="{item_id}"].is-known').wait_for()
                assert page.locator(".inventory-card.is-known").count()==1
            ctx.close()
    print("PERSISTENCE: actual Chromium process closed and relaunched with the same profile",flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url",default="http://127.0.0.1:3000")
    parser.add_argument("--artifacts",type=Path,default=Path("/tmp/krl-hunt-audit"))
    args=parser.parse_args()
    with sync_playwright() as p:
        options={"headless":True}
        if shutil.which("chromium"):options["executable_path"]=shutil.which("chromium")
        if os.environ.get("HTTPS_PROXY"):options["proxy"]={"server":os.environ["HTTPS_PROXY"],"bypass":"localhost,127.0.0.1"}
        browser=p.chromium.launch(**options)
        report=run_checks(browser,args.base_url,args.artifacts)
        browser.close()
        check_browser_restart(p,options,args.base_url)
        report["cases"].append("real browser shutdown and profile-based return visit")
        (args.artifacts / "hunt-report.json").write_text(json.dumps(report,indent=2))
    print(json.dumps({"cases":len(report["cases"]),"objects":report["objects_collected"],"layouts":report["layout_checks"],"errors":0}))


if __name__=="__main__":main()
