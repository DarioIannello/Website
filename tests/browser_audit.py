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
                    if route == "/":
                        snow = page.locator(".christmas-snow")
                        if enabled and (snow.count()!=1 or not snow.is_visible() or snow.evaluate("el=>getComputedStyle(el).pointerEvents")!="none"):
                            failures.append(["homepage snow visibility/interaction", width])
                        frames=page.locator(".homepage .slider-container").evaluate_all("""els=>els.map(el=>{
                          const s=getComputedStyle(el);return {color:s.borderBottomColor,width:s.borderBottomWidth,
                            style:s.borderBottomStyle,margin:s.margin,padding:getComputedStyle(el.firstElementChild).padding};
                        })""")
                        if len(frames)!=2 or frames[0]!=frames[1] or frames[0]["width"]!="1px" or frames[0]["style"]!="solid":
                            failures.append(["matching stationary slideshow frames",enabled,width,frames])
                    if width in (320,375,430):
                        page.locator(".menu-toggle").click()
                        rows=page.locator(".nav-links > li > :is(a,button:not(.submenu-toggle))").evaluate_all("""els=>els.filter(e=>e.getBoundingClientRect().width).map(e=>({
                          x:e.getBoundingClientRect().x,font:getComputedStyle(e).fontSize,align:getComputedStyle(e).textAlign}))""")
                        if len({r["font"] for r in rows})!=1 or any(r["align"]!="left" for r in rows) or max(r["x"] for r in rows)-min(r["x"] for r in rows)>1:
                            failures.append(["mobile top-level navigation alignment",enabled,route,width,rows])
                        page.get_by_role("button",name="KRL F1 Liga",exact=True).click()
                        if not page.locator('.nav-links a[href="/freitagsliga"]').is_visible():
                            failures.append(["F1 mobile submenu",route,width])
                        page.get_by_role("button",name="Sonstiges",exact=True).click()
                        if page.locator('.nav-links a[href="/krlhelp"]').is_visible() or not page.locator('.nav-links a[href="/icons"]').is_visible():
                            failures.append(["guides retained and hidden from navigation",route,width])
                        page.keyboard.press("Escape")
                        page.locator(".nav-links").wait_for(state="hidden")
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

        # Advent scenarios are maintained with the new shared hunt components.
        try:
            from advent_hunt_browser import run_checks
            run_checks(browser, base, args.artifacts / "advent-hunt")
        except Exception as error:
            failures.append(["advent integration", str(error)])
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
