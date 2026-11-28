"""Verify complete history rails, native navigation and the public release labels.

Run against a built static site with Python Playwright and Chromium installed.
"""
import argparse
import json
import os
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright
from browser_audit import ROUTES, WIDTHS

HISTORY_ROUTES=("/freitagsliga","/samstagsliga","/sonntagsliga","/wettkampf-der-ligen")


def run(browser,base,artifacts):
    artifacts.mkdir(parents=True,exist_ok=True)
    errors,requests,layouts=[],[],[]

    def page_for(ctx):
        page=ctx.new_page();page.set_default_timeout(15000)
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("response",lambda r:requests.append([r.status,r.url]) if r.status>=400 and r.url.startswith(base) else None)
        return page

    def load(page,route):
        page.goto(base+route,wait_until="networkidle")
        page.wait_for_function("window.KRLScroll?.ready")
        page.evaluate("document.fonts.ready")

    for reduced in (True,False):
        ctx=browser.new_context(viewport={"width":375,"height":1000},reduced_motion="reduce" if reduced else "no-preference")
        page=page_for(ctx)
        for route in HISTORY_ROUTES:
            load(page,route)
            # Reserve each active result image before navigating to the rail;
            # otherwise lazy result images can still move the whole document.
            page.evaluate("""()=>Promise.all([...document.querySelectorAll('.carousel-track img:not([hidden])')].map(img=>{
              img.loading='eager';return img.decode().catch(()=>{});
            }))""")
            data=page.evaluate("krlHistoryData")
            rail=page.locator(".history-timeline")
            assert rail.get_by_role("tab").count()==len(data)
            assert rail.locator(".history-timeline-track").count()==1
            for width in WIDTHS:
                page.set_viewport_size({"width":width,"height":1000})
                rail.scroll_into_view_if_needed()
                for fraction in (0,.5,1):
                    rail.evaluate("(el,f)=>el.scrollLeft=f*(el.scrollWidth-el.clientWidth)",fraction)
                    metrics=rail.evaluate("""el=>{
                      const track=el.firstElementChild,r=track.getBoundingClientRect(),style=getComputedStyle(track,'::before');
                      const tabs=[...track.querySelectorAll('[role=tab]')],first=tabs[0].getBoundingClientRect(),last=tabs.at(-1).getBoundingClientRect();
                      const start=parseFloat(style.left),end=start+parseFloat(style.width);
                      return {track:r.width,lineStart:start,lineEnd:end,first:first.x+first.width/2-r.x,
                        last:last.x+last.width/2-r.x,viewport:el.clientWidth,scroll:el.scrollWidth,offset:el.scrollLeft};
                    }""")
                    assert metrics["lineStart"]<=metrics["first"]<metrics["last"]<=metrics["lineEnd"],(route,width,metrics)
                    assert metrics["lineEnd"]>=metrics["track"]-33,(route,width,metrics)
                    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(route,width)
                layouts.append([route,width,reduced])
                if not reduced and width in (375,1440):
                    page.locator(".krl-history").screenshot(path=str(artifacts/(route.strip("/")+f"-{width}.png")))

            page.set_viewport_size({"width":375,"height":1000})
            tabs=rail.get_by_role("tab")
            tabs.first.focus();page.keyboard.press("End")
            page.wait_for_function("document.querySelector('[role=tab][aria-selected=true]')===document.querySelector('.history-timeline-track').lastElementChild")
            assert page.locator(".history-winners strong").all_text_contents()==[data[-1]["fahrer"],data[-1]["team"]]
            assert tabs.last.evaluate("el=>el===document.activeElement")
            page.keyboard.press("Home")
            page.wait_for_function("document.querySelector('.history-timeline').scrollLeft<2")
            assert page.locator(".history-winners strong").all_text_contents()==[data[0]["fahrer"],data[0]["team"]]
            assert tabs.first.evaluate("el=>el===document.activeElement")
            page.keyboard.press("ArrowRight")
            assert page.locator(".history-winners strong").all_text_contents()==[data[1]["fahrer"],data[1]["team"]]
            page.keyboard.press("Home");page.wait_for_function("document.querySelector('.history-timeline').scrollLeft<2")
            page.wait_for_timeout(300);rail.scroll_into_view_if_needed()
            root_y=page.evaluate("scrollY");box=rail.bounding_box()
            page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
            page.mouse.wheel(450,0)
            page.wait_for_function("document.querySelector('.history-timeline').scrollLeft>20")
            assert abs(page.evaluate("scrollY")-root_y)<3
            print(f"PASS history {route} · reduced={reduced}",flush=True)
        ctx.close()

    # Real native touch pan through the same tab list, with no transformed root.
    ctx=browser.new_context(viewport={"width":375,"height":900},has_touch=True,is_mobile=True,reduced_motion="reduce")
    page=page_for(ctx);load(page,"/wettkampf-der-ligen")
    rail=page.locator(".history-timeline");rail.scroll_into_view_if_needed()
    rail.evaluate("el=>el.scrollLeft=0");page.wait_for_timeout(200)
    box=rail.bounding_box();y=box["y"]+box["height"]/2
    cdp=ctx.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":box["x"]+box["width"]-20,"y":y}]})
    for step in (50,100,150,200):
        cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[{"x":box["x"]+box["width"]-20-step,"y":y}]})
        page.wait_for_timeout(30)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
    page.wait_for_function("document.querySelector('.history-timeline').scrollLeft>30")
    ctx.close()

    ctx=browser.new_context(reduced_motion="reduce")
    page=page_for(ctx)
    for route in ROUTES:
        load(page,route)
        version=page.locator('footer a[href="/changelog"]')
        assert version.count()==1 and version.inner_text().strip()=="Version: 04.00.00",route
    load(page,"/changelog")
    assert page.locator("main h2").first.inner_text()=="Release 04.00.00 (28.11.2026)"
    assert page.locator('main h2').all_text_contents()[1]=="Release 03.01.00 (18.04.2026)"
    page.screenshot(path=str(artifacts/"changelog-4.0.png"))
    ctx.close()
    assert not errors,errors
    assert not requests,requests
    report={"history_layouts":len(layouts),"history_routes":HISTORY_ROUTES,"widths":WIDTHS,
            "footer_routes":len(ROUTES),"keyboard_mouse_touch":"passed","javascript_errors":errors,"http_errors":requests}
    (artifacts/"history-report.json").write_text(json.dumps(report,indent=2))
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url",default="http://127.0.0.1:3001")
    parser.add_argument("--artifacts",type=Path,default=Path("/tmp/krl-history-audit"))
    args=parser.parse_args()
    with sync_playwright() as p:
        launch={"headless":True,"executable_path":shutil.which("chromium")}
        if os.environ.get("HTTPS_PROXY"):launch["proxy"]={"server":os.environ["HTTPS_PROXY"],"bypass":"localhost,127.0.0.1"}
        browser=p.chromium.launch(**launch)
        report=run(browser,args.base_url.rstrip("/"),args.artifacts)
        browser.close()
    print(json.dumps(report),flush=True)


if __name__=="__main__":main()
