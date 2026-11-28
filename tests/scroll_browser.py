"""Browser checks against the built static site; no external forms are submitted."""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def run(browser, base, artifacts):
    artifacts.mkdir(parents=True, exist_ok=True)
    cases, errors, requests = [], [], []

    def passed(name):
        cases.append(name)
        print("PASS " + name, flush=True)

    def page_for(ctx):
        page = ctx.new_page()
        page.set_default_timeout(15000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" and any(word in m.text.lower() for word in ("react", "hydrat", "uncaught")) else None)
        page.on("response", lambda r: requests.append([r.status, r.url]) if r.status >= 400 and r.url.startswith(base) else None)
        return page

    def load(page, route):
        page.goto(base + route, wait_until="networkidle")
        page.wait_for_function("window.KRLScroll?.ready")
        page.evaluate("document.fonts.ready")

    ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, reduced_motion="no-preference")
    page = page_for(ctx);load(page, "/")
    page.wait_for_function("KRLScroll.lenis !== null")
    assert page.evaluate("KRLScroll.lenis.rootElement===document.documentElement")
    assert page.locator("#krl-scroll-root").count() == 1
    page.evaluate("window.firstLenis=KRLScroll.lenis")
    page.add_script_tag(url=base + "/js/scroll-provider.js")
    page.wait_for_timeout(150)
    assert page.evaluate("firstLenis===KRLScroll.lenis")
    passed("official root provider and duplicate bundle guard")

    page.mouse.move(700, 700);page.mouse.wheel(0, 900)
    page.wait_for_timeout(70);early = page.evaluate("scrollY")
    page.wait_for_timeout(300);later = page.evaluate("scrollY")
    page.wait_for_timeout(600);settled = page.evaluate("scrollY")
    assert 0 < early < later <= settled <= 901, (early, later, settled)
    passed("wheel smoothing and continued deceleration")

    delays = page.locator(".feature-item").evaluate_all("els=>els.map(e=>getComputedStyle(e).transitionDelay)")
    assert len(set(delays)) > 1, delays
    feature = page.locator(".features .feature-item").first
    page.mouse.wheel(0, 1300)
    page.wait_for_function("!document.querySelector('.features .feature-item').classList.contains('scroll-pending')")
    page.wait_for_function("getComputedStyle(document.querySelector('.features .feature-item')).opacity==='1'")
    passed("observer reveals and staggered card timings")

    scene = page.locator(".winter-promo-art")
    target_y = scene.evaluate("el=>el.getBoundingClientRect().top+scrollY+el.getBoundingClientRect().height/2-innerHeight/2")
    page.evaluate("y=>{KRLScroll.lenis.reset();scrollTo(0,y)}", target_y)
    page.wait_for_timeout(150)
    first_offset = scene.evaluate("el=>parseFloat(el.style.getPropertyValue('--parallax-y'))||0")
    page.evaluate("scrollBy(0,100)");page.wait_for_timeout(150)
    second_offset = scene.evaluate("el=>parseFloat(el.style.getPropertyValue('--parallax-y'))||0")
    assert abs(first_offset-second_offset) > 0.5 and abs(second_offset) <= 10.01, (first_offset, second_offset)
    assert page.locator("#progressBar").evaluate("el=>getComputedStyle(el).transform") != "matrix(0, 0, 0, 1, 0, 0)"
    passed("bounded desktop parallax and scroll progress")

    load(page, "/icons")
    page.locator('a[href="#icons-stories"]').click()
    page.wait_for_function("document.activeElement.id==='icons-stories'")
    assert page.url.endswith("#icons-stories")
    top = page.locator("#icons-stories").bounding_box()["y"]
    header = page.locator("body > header").bounding_box()["height"]
    assert header+10 <= top <= header+35, (top, header)
    page.go_back(wait_until="networkidle")
    page.wait_for_timeout(250)
    assert not page.url.endswith("#icons-stories")
    passed("smooth anchors, sticky-header offset, focus and hash history")

    # The existing ribbon is hidden in the current design, but its still-mode
    # signal must continue to stop the shared controller if it is used.
    page.evaluate("document.documentElement.classList.add('christmas-still')")
    page.wait_for_function("KRLScroll.lenis===null && !KRLScroll.motionEnabled")
    assert page.locator(".scroll-pending").count()==0
    page.evaluate("document.documentElement.classList.remove('christmas-still')")
    page.wait_for_function("KRLScroll.lenis!==null && KRLScroll.motionEnabled")
    passed("existing Christmas still-mode signal pauses and resumes scroll effects")

    page.keyboard.press("Home");page.wait_for_timeout(300)
    y0 = page.evaluate("scrollY");page.keyboard.press("PageDown");page.wait_for_timeout(350)
    assert page.evaluate("scrollY") > y0+100
    page.keyboard.press("End");page.wait_for_timeout(400)
    assert page.evaluate("Math.abs(scrollY-(document.documentElement.scrollHeight-innerHeight))<5")
    passed("native keyboard page navigation")

    load(page, "/")
    page.evaluate("scrollTo(0,1800)");page.wait_for_timeout(200)
    restore_y = page.evaluate("scrollY")
    page.goto(base + "/icons", wait_until="networkidle")
    page.go_back(wait_until="networkidle");page.wait_for_function("window.KRLScroll?.ready")
    page.wait_for_timeout(350)
    assert abs(page.evaluate("scrollY")-restore_y) < 8, (restore_y, page.evaluate("scrollY"))
    passed("full-page navigation and browser scroll restoration")

    page.emulate_media(reduced_motion="reduce")
    page.wait_for_function("KRLScroll.lenis===null && !KRLScroll.motionEnabled")
    assert page.locator(".scroll-pending").count() == 0
    page.emulate_media(reduced_motion="no-preference")
    page.wait_for_function("KRLScroll.lenis!==null && KRLScroll.motionEnabled")
    passed("live reduced-motion preference disables and restores Lenis")
    geometry = page.locator(".home-opening-image").bounding_box()
    page.evaluate("KRLScroll.destroy()")
    page.wait_for_timeout(100)
    after = page.locator(".home-opening-image").bounding_box()
    assert abs(geometry["height"]-after["height"]) < 1, (geometry, after)
    assert page.evaluate("!window.KRLScroll && !document.documentElement.classList.contains('lenis')")
    assert page.locator(".scroll-pending,[data-scroll-reveal]").count() == 0
    passed("cleanup restores native scrolling without changing hero dimensions")
    ctx.close()

    # The calendar has real scrolling dialogs and a nested, keyboard-focusable table.
    ctx = browser.new_context(viewport={"width":1440,"height":1000},reduced_motion="no-preference")
    ctx.clock.install(time=datetime.fromisoformat("2026-12-24T12:00:00+00:00"))
    ctx.add_init_script("localStorage.setItem('krl:advent:2026:inventory','[\"i17\"]')")
    page = page_for(ctx);load(page, "/weihnachtskalender")
    page.locator('[data-day="20"]').click();page.locator(".advent-question-text").wait_for()
    page.wait_for_function("KRLScroll.lenis?.isStopped")
    assert page.evaluate("document.documentElement.classList.contains('krl-scroll-locked')")
    page.locator(".cipher-help summary").click()
    table = page.locator(".vigenere-scroll");table.scroll_into_view_if_needed()
    assert table.evaluate("el=>el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1")
    assert page.locator(".vigenere-table td").count()==26*26
    root_y = page.evaluate("scrollY");box = table.bounding_box()
    dialog_y = page.locator("#advent-dialog").evaluate("el=>el.scrollTop")
    page.mouse.move(box["x"]+box["width"]/2,box["y"]+100);page.mouse.wheel(0,-180);page.wait_for_timeout(200)
    assert page.locator("#advent-dialog").evaluate("el=>el.scrollTop") < dialog_y
    assert table.evaluate("el=>el.scrollTop")==0
    assert abs(page.evaluate("scrollY")-root_y)<2
    page.keyboard.press("Escape");page.wait_for_function("!KRLScroll.lenis.isStopped")
    passed("dialog lock, complete alphabet grid, native dialog scrolling and Escape resume")
    page.locator('[data-inventory-item="i17"]').click();page.locator("#hunt-detail-dialog").wait_for(state="visible")
    page.get_by_role("link",name="Zum Inventar",exact=True).click()
    page.wait_for_function("document.activeElement.id==='weihnachtsinventar'")
    assert not page.locator("#hunt-detail-dialog").is_visible()
    assert not page.evaluate("KRLScroll.lenis.isStopped")
    passed("same-page navigation from a modal closes it and focuses the destination")
    page.screenshot(path=str(artifacts/"calendar-desktop.png"))
    ctx.close()

    ctx = browser.new_context(viewport={"width":375,"height":844},is_mobile=True,has_touch=True,reduced_motion="no-preference")
    page = page_for(ctx);load(page,"/icons");page.wait_for_function("KRLScroll.lenis")
    assert page.evaluate("KRLScroll.lenis.options.syncTouch===false")
    assert not page.evaluate("matchMedia('(pointer:fine)').matches")
    cdp = ctx.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":180,"y":650}]})
    for y in (580,500,420,340):
        cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":180,"y":y}]})
        page.wait_for_timeout(30)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]});page.wait_for_timeout(350)
    assert page.evaluate("scrollY")>80
    passed("native mobile touch scrolling and desktop-only parallax")
    page.locator(".menu-toggle").click();page.wait_for_function("KRLScroll.lenis.isStopped")
    assert page.locator(".menu-toggle").get_attribute("aria-expanded")=="true"
    page.locator(".submenu-toggle").click()
    assert page.locator('.nav-links a[href="/lmu/regelwerk"]').is_visible()
    page.keyboard.press("Escape");page.wait_for_function("!KRLScroll.lenis.isStopped")
    assert page.locator(".menu-toggle").get_attribute("aria-expanded")=="false"
    page.locator(".nav-links").wait_for(state="hidden")
    passed("mobile menu and submenu lock/unlock without blocking controls")
    page.screenshot(path=str(artifacts/"icons-mobile.png"));ctx.close()

    ctx = browser.new_context(reduced_motion="reduce",viewport={"width":375,"height":844})
    page=page_for(ctx);load(page,"/icons")
    assert page.evaluate("KRLScroll.lenis===null && !KRLScroll.motionEnabled")
    assert page.locator(".scroll-pending").count()==0
    page.locator('a[href="#icons-stories"]').click();page.wait_for_function("document.activeElement.id==='icons-stories'")
    passed("initial reduced-motion mode keeps content visible and anchors functional");ctx.close()

    ctx=browser.new_context()
    ctx.add_init_script("Object.defineProperty(navigator,'connection',{value:{saveData:true},configurable:true})")
    page=page_for(ctx);load(page,"/icons")
    assert page.evaluate("KRLScroll.lenis===null && !KRLScroll.motionEnabled")
    passed("data saver avoids smooth-scrolling and reveal work");ctx.close()

    ctx=browser.new_context(viewport={"width":1440,"height":1000},reduced_motion="no-preference")
    page=page_for(ctx);load(page,"/f1/race-director-notes")
    page.mouse.move(500,300);page.mouse.wheel(0,400);page.wait_for_timeout(60)
    assert page.locator("iframe").evaluate("el=>getComputedStyle(el).pointerEvents")=="auto"
    passed("PDF frames retain pointer interaction during smooth scrolling");ctx.close()

    ctx=browser.new_context(viewport={"width":375,"height":1000},reduced_motion="no-preference")
    page=page_for(ctx);load(page,"/freitagsliga")
    rail=page.locator(".history-timeline");rail.scroll_into_view_if_needed();page.wait_for_timeout(150)
    assert rail.evaluate("el=>el.scrollWidth>el.clientWidth")
    root_y=page.evaluate("scrollY");box=rail.bounding_box()
    page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
    page.mouse.wheel(450,0);page.wait_for_timeout(350)
    assert rail.evaluate("el=>el.scrollLeft")>0
    assert abs(page.evaluate("scrollY")-root_y)<2
    tabs=rail.get_by_role("tab")
    tabs.first.focus();page.keyboard.press("End")
    assert tabs.last.get_attribute("aria-selected")=="true"
    assert page.locator(".history-detail").get_attribute("aria-labelledby")==tabs.last.get_attribute("id")
    passed("native horizontal history scrolling and keyboard tabs remain functional");ctx.close()

    ctx=browser.new_context(viewport={"width":1440,"height":1000},reduced_motion="no-preference")
    page=page_for(ctx);load(page,"/icons#icons-stories");page.wait_for_timeout(300)
    box=page.locator("#icons-stories").bounding_box()
    assert -1<=box["y"]<200 and page.evaluate("scrollY")>100
    passed("direct hash navigation retains the browser's initial destination");ctx.close()

    ctx=browser.new_context(java_script_enabled=False,viewport={"width":375,"height":844})
    page=page_for(ctx);page.goto(base+"/",wait_until="networkidle")
    assert page.locator("h1").is_visible()
    assert page.locator(".fly-in").first.evaluate("el=>getComputedStyle(el).opacity")=="1"
    assert page.locator(".scroll-pending").count()==0
    passed("static content stays readable when JavaScript is disabled");ctx.close()
    assert not errors,errors
    assert not requests,requests
    report={"cases":cases,"javascript_errors":errors,"local_http_errors":requests}
    (artifacts/"scroll-report.json").write_text(json.dumps(report,indent=2))
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url",default="http://127.0.0.1:3001")
    parser.add_argument("--artifacts",type=Path,default=Path("/tmp/krl-scroll-audit"))
    args=parser.parse_args()
    with sync_playwright() as p:
        launch={"headless":True,"executable_path":shutil.which("chromium")}
        if os.environ.get("HTTPS_PROXY"):launch["proxy"]={"server":os.environ["HTTPS_PROXY"],"bypass":"localhost,127.0.0.1"}
        browser=p.chromium.launch(**launch)
        report=run(browser,args.base_url.rstrip("/"),args.artifacts)
        browser.close()
    print(json.dumps({"scenarios":len(report["cases"]),"errors":0}))


if __name__=="__main__":main()
