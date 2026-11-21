"""Integration/visual checks against a running static server (Python Playwright).

Usage: python3 tests/browser_audit.py --base-url http://127.0.0.1:8002
       --artifacts /tmp/krl-audit --axe /tmp/krl-axe.min.js
No answers or production data are submitted. Test-only questions/clock overrides
are intercepted in isolated browser contexts, never written into the checkout.
"""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import shutil
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
WIDTHS = (320, 375, 430, 768, 1024, 1440, 1920)
ROUTES = ["/"] + [line.split()[0] for line in (ROOT / "_redirects").read_text().splitlines() if line.strip()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8002")
    parser.add_argument("--artifacts", type=Path, default=Path("/tmp/krl-audit"))
    parser.add_argument("--axe", type=Path)
    parser.add_argument("--quick", action="store_true", help="Only home/calendar/LMU at 375/1440")
    parser.add_argument("--routes", nargs="+", help="Only these public paths; otherwise all routes")
    args = parser.parse_args()
    args.artifacts.mkdir(parents=True, exist_ok=True)
    failures, results, errors, failed_requests, axe_incomplete = [], [], [], [], []
    base = args.base_url.rstrip("/")
    config = (ROOT / "js/site-config.js").read_text()
    host = urlsplit(base).hostname

    with sync_playwright() as p:
        launch = {"headless": True}
        if shutil.which("chromium"):
            launch["executable_path"] = shutil.which("chromium")
        if os.environ.get("HTTPS_PROXY"):
            launch["proxy"] = {"server": os.environ["HTTPS_PROXY"], "bypass": "localhost,127.0.0.1"}
        browser = p.chromium.launch(**launch)

        def context(enabled=True, reduced=False):
            ctx = browser.new_context(viewport={"width": 1440, "height": 1000},
                                      reduced_motion="reduce" if reduced else "no-preference",
                                      timezone_id="America/Los_Angeles")
            if not enabled:
                ctx.route("**/js/site-config.js", lambda route: route.fulfill(
                    body=config.replace("const CHRISTMAS_ENABLED = true;", "const CHRISTMAS_ENABLED = false;"),
                    content_type="text/javascript"))
            return ctx

        def observe(page):
            page.on("pageerror", lambda error: errors.append({"url": page.url, "error": str(error)}))
            page.on("response", lambda response: failed_requests.append({"url": response.url, "status": response.status})
                    if response.status >= 400 and urlsplit(response.url).hostname == host else None)

        for enabled in (True, False):
            ctx = context(enabled)
            page = ctx.new_page()
            observe(page)
            for route in (args.routes or (["/", "/weihnachtskalender", "/lmu"] if args.quick else ROUTES)):
                response = page.goto(base + route, wait_until="networkidle")
                if response.status != 200:
                    failures.append(["http", enabled, route, response.status])
                    continue
                page.evaluate("document.fonts.ready")
                if page.locator("main").count() != 1 or page.locator("h1").count() != 1:
                    failures.append(["landmarks/headings", enabled, route])
                for width in ((375,1440) if args.quick else WIDTHS):
                    page.set_viewport_size({"width": width, "height": 1000})
                    page.wait_for_timeout(140)
                    overflow = page.evaluate("""() => ({width: innerWidth, scroll: document.documentElement.scrollWidth,
                      offenders: [...document.querySelectorAll('body *')].filter(el => {
                        const r = el.getBoundingClientRect();
                        return r.width && r.right > innerWidth + 1 &&
                          !el.closest('.carousel-track,.history-timeline,.slider-track,.slider-track2,.christmas-flight,.christmas-snow');
                      }).slice(0,8).map(el => el.tagName + '.' + el.className)})""")
                    if overflow["scroll"] > width + 1:
                        failures.append(["overflow", enabled, route, width, overflow])
                    logos = page.locator(".christmas-logo img").evaluate_all("""els => els.map(el => {
                      const r=el.getBoundingClientRect(); return {src: el.src, width:r.width, height:r.height,
                        ok: r.width > 0 && r.height > 0 && r.left >= -1 && r.right <= innerWidth+1};
                    })""")
                    if any(not logo["ok"] for logo in logos):
                        failures.append(["logo bounds", enabled, route, width, logos])
                    if not enabled:
                        if page.locator(".christmas-ribbon:visible,.christmas-logo,.christmas-snow,.christmas-flight,.christmas-lights").count():
                            failures.append(["seasonal DOM remains in normal mode", route, width])
                        if page.locator("[data-seasonal]:visible").count():
                            failures.append(["seasonal promotion remains visible", route, width])
                    if route in ("/", "/weihnachtskalender", "/freitagsliga", "/lmu") and width in (375,1440):
                        name = (route.strip("/") or "home") + f"-{width}-{'winter' if enabled else 'normal'}.png"
                        page.screenshot(path=str(args.artifacts / name), full_page=route == "/weihnachtskalender")
                    results.append([enabled, route, width])
                    if args.axe and (width == 1440 or (width == 375 and route in ("/", "/weihnachtskalender", "/freitagsliga", "/lmu"))):
                        page.add_script_tag(path=str(args.axe))
                        audit = page.evaluate("""async () => {
                          const r = await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
                          return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))})),
                            incomplete:r.incomplete.map(v=>({id:v.id,nodes:v.nodes.length}))};
                        }""")
                        if audit["violations"]:
                            failures.append(["axe", enabled, route, width, audit["violations"]])
                        if audit["incomplete"]:
                            axe_incomplete.append([enabled, route, width, audit["incomplete"]])
                # Touch/keyboard navigation, including the LMU submenu with a linked parent.
                page.set_viewport_size({"width": 375, "height": 844})
                menu = page.locator(".menu-toggle")
                menu.click()
                if menu.get_attribute("aria-expanded") != "true": failures.append(["mobile menu", route])
                submenu = page.locator(".submenu-toggle")
                submenu.click()
                if not page.locator('.nav-links a[href="/lmu/regelwerk"]').is_visible(): failures.append(["LMU submenu", route])
                page.keyboard.press("Escape")
                if menu.get_attribute("aria-expanded") != "false": failures.append(["escape", route])
                (args.artifacts / "partial-report.json").write_text(json.dumps({"layouts_checked":len(results),"failures":failures},indent=2))
                print(f"LAYOUT {'winter' if enabled else 'normal'} {route}", flush=True)
            ctx.close()

        # Browser-backed date tests, deliberately in a non-Berlin host timezone.
        try:
            for iso, expected in [
                ("2026-11-30T12:00:00+00:00", 0), ("2026-12-01T12:00:00+00:00", 1),
                ("2026-12-02T12:00:00+00:00", 2), ("2026-12-10T12:00:00+00:00", 10),
                ("2026-12-24T12:00:00+00:00", 24), ("2027-01-01T12:00:00+00:00", 24),
            ]:
                ctx = context(reduced=True)
                page = ctx.new_page(); observe(page)
                page.clock.install(time=datetime.fromisoformat(iso))
                page.goto(base + "/weihnachtskalender", wait_until="networkidle")
                assert page.locator(".advent-door").count() == 24
                assert page.locator('.advent-door[aria-disabled="false"]').count() == expected, iso
                if expected < 24:
                    page.locator(f'.advent-door[data-day="{expected+1}"]').click(force=True)
                    assert not page.locator("#advent-dialog").is_visible()
                    assert "öffnet sich erst" in page.locator("#advent-status").inner_text()
                if expected:
                    door = page.locator('.advent-door[data-day="1"]')
                    door.focus(); page.keyboard.press("Enter")
                    page.locator("#advent-dialog").wait_for(state="visible")
                    assert "wird noch vorbereitet" in page.locator("#advent-question").inner_text()
                    assert page.evaluate("document.activeElement.id") == "advent-dialog-title"
                    page.keyboard.press("Escape")
                    assert page.evaluate("document.activeElement.dataset.day") == "1"
                    assert page.evaluate("JSON.parse(localStorage.getItem('krl:advent:2026:opened'))") == [1]
                    page.reload(wait_until="networkidle")
                    assert "is-opened" in door.get_attribute("class")
                    door.click(); page.locator("#advent-dialog").wait_for(state="visible")
                    page.locator(".advent-close").click()
                ctx.close()
                print(f"DATE {iso} -> {expected}", flush=True)

            ctx = context(reduced=True); page = ctx.new_page(); observe(page)
            page.clock.install(time=datetime.fromisoformat("2026-11-30T22:59:59+00:00"))
            page.goto(base + "/weihnachtskalender", wait_until="networkidle")
            assert page.locator('.advent-door[aria-disabled="false"]').count() == 0
            page.clock.run_for(1500)
            assert page.locator('.advent-door[aria-disabled="false"]').count() == 1
            ctx.close()
            print("MIDNIGHT Berlin unlock without reload", flush=True)

            # Both answer inputs and safe text rendering; no real questions written.
            ctx = context(reduced=True)
            sample = [{"day":1,"type":"multiple-choice","question":"<img src=x onerror=alert(1)>","options":["A","B"]},
                      {"day":2,"type":"free-text","question":"Testfrage","options":[]}]
            ctx.route("**/data/advent-questions.js", lambda route: route.fulfill(
                body="globalThis.ADVENT_QUESTIONS="+json.dumps(sample), content_type="text/javascript"))
            page=ctx.new_page(); observe(page)
            page.clock.install(time=datetime.fromisoformat("2026-12-02T12:00:00+00:00"))
            page.goto(base + "/weihnachtskalender", wait_until="networkidle")
            page.locator('[data-day="1"]').click(); page.locator("#advent-dialog").wait_for(state="visible")
            assert page.locator('#advent-question input[type="radio"]').count() == 2
            assert page.locator("#advent-question img").count() == 0
            assert page.locator(".advent-submit").is_disabled()
            page.locator(".advent-close").click()
            page.locator('[data-day="2"]').click(); page.locator("#advent-dialog").wait_for(state="visible")
            assert page.locator("textarea#advent-answer").count() == 1
            page.locator("textarea").fill("Nicht speichern")
            assert "Nicht speichern" not in page.evaluate("JSON.stringify(localStorage)")
            assert page.locator(".advent-submit").is_disabled()
            ctx.close()
            print("QUESTIONS multiple choice, free text, safe rendering, no submission", flush=True)

            for reduced, save_data in [(False,False),(True,False),(False,True)]:
                ctx=context(reduced=reduced)
                if save_data:
                    ctx.add_init_script("Object.defineProperty(navigator,'connection',{value:{saveData:true}})")
                page=ctx.new_page();observe(page)
                page.goto(base + "/", wait_until="networkidle")
                assert page.locator(".christmas-flight").count() == (0 if reduced or save_data else 1)
                assert page.locator(".christmas-flake").count() == (0 if reduced or save_data else 24)
                if not reduced and not save_data:
                    assert page.locator(".christmas-flight").evaluate("el=>getComputedStyle(el).pointerEvents") == "none"
                    page.goto(base + "/endurance", wait_until="networkidle")
                    assert page.locator(".christmas-flight").count() == 0
                    page.locator(".christmas-motion").click()
                    assert page.locator(".christmas-snow").count() == 0
                    page.locator(".christmas-motion").click()
                    assert page.locator(".christmas-snow").count() == 1
                ctx.close()
            print("MOTION session-only flight, pause/resume, reduced motion, data saver", flush=True)

            ctx=context(reduced=True)
            ctx.add_init_script("for (const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw new Error('Storage disabled')}})")
            page=ctx.new_page();observe(page)
            page.clock.install(time=datetime.fromisoformat("2026-12-02T12:00:00+00:00"))
            page.goto(base + "/weihnachtskalender", wait_until="networkidle")
            page.locator('[data-day="1"]').click();page.locator("#advent-dialog").wait_for(state="visible")
            ctx.close()
            print("STORAGE disabled: calendar remains usable", flush=True)

            ctx=context(reduced=True);page=ctx.new_page();observe(page)
            for route in ("/freitagsliga", "/sonntagsliga", "/lmu", "/wettkampf-der-ligen"):
                page.goto(base + route, wait_until="networkidle")
                if page.locator(".history-year").count() > 1:
                    first=page.locator(".history-year").first
                    first.click(); before=page.locator(".history-detail").inner_text()
                    first.focus(); page.keyboard.press("ArrowRight")
                    assert page.locator(".history-detail").inner_text() != before
                viewport=page.locator(".carousel-track-container").first
                track=page.locator(".carousel-track").first
                viewport.focus();before=viewport.get_attribute("aria-label")
                page.keyboard.press("ArrowLeft")
                if track.locator("img").count()>1:
                    assert viewport.get_attribute("aria-label") != before
                    if route in ("/freitagsliga", "/sonntagsliga"):
                        active = track.locator("img:visible")
                        assert active.count() == 1
                        assert active.evaluate("img => img.getBoundingClientRect().bottom <= img.closest('.carousel-track-container').getBoundingClientRect().bottom")
            for route in ("/f1/regelwerk", "/lmu/regelwerk"):
                page.goto(base + route, wait_until="networkidle")
                page.locator("#regelSuche").fill("KeinKapitelMitDiesemTesttext")
                assert page.locator("section.regelwerk article:visible").count() == 0
                assert page.locator("#rules-search-status").inner_text().startswith("0 ")
                page.locator("#regelSuche").fill("")
                assert page.locator("section.regelwerk article:visible").count() > 0
            ctx.close()
            print("LEGACY history, carousel keyboard controls and rule search preserved", flush=True)

            ctx=context(reduced=True)
            ctx.add_init_script("localStorage.setItem('krl:advent:2026:opened', JSON.stringify(Array.from({length:24},(_,i)=>i+1)))")
            page=ctx.new_page();observe(page)
            page.clock.install(time=datetime.fromisoformat("2026-12-24T12:00:00+00:00"))
            page.goto(base + "/weihnachtskalender",wait_until="networkidle")
            assert page.locator(".advent-door.is-opened").count()==24
            assert page.locator(".advent-door-face").first.evaluate("el=>getComputedStyle(el).transform").startswith("matrix3d")
            for width in WIDTHS:
                page.set_viewport_size({"width":width,"height":1000})
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
            page.set_viewport_size({"width":1440,"height":1000})
            page.locator(".advent-grid img").evaluate_all("els=>els.forEach(el=>el.loading='eager')")
            page.screenshot(path=str(args.artifacts / "calendar-all-open.png"),full_page=True)
            ctx.close()
            print("OPENED all 24 persisted doors retain 3D geometry without overflow",flush=True)

        except Exception as error:
            failures.append(["functional", str(error)])
        browser.close()

    failures += [["JavaScript", item] for item in errors]
    failures += [["local HTTP", item] for item in failed_requests]
    report = {"layouts_checked":len(results), "widths":WIDTHS, "failures":failures,
              "axe_incomplete_manual_review":axe_incomplete, "axe_enabled":bool(args.axe)}
    (args.artifacts / "report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False))
    print(json.dumps({"layouts_checked":len(results), "failures":len(failures),
                      "axe_incomplete":len(axe_incomplete)},ensure_ascii=False),flush=True)
    if failures:
        print(json.dumps(failures[:5],indent=2,ensure_ascii=False))
        sys.exit(1)


if __name__ == "__main__":
    main()
