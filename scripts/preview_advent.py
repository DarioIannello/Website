#!/usr/bin/env python3
"""Simulate individual dates with an isolated developer browser clock.

Start scripts/serve.py, then run with --date 2026-12-18 --headed to explore.
Set ADVENT_UNLOCK_ALL = false to inspect the daily date gates.
Only localhost URLs are accepted. Progress is isolated from normal browsing.
"""
import argparse
from datetime import datetime
import os
from pathlib import Path
import shutil
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", required=True, type=lambda value: datetime.strptime(value, "%Y-%m-%d"))
    parser.add_argument("--url", default="http://127.0.0.1:3000/weihnachtskalender")
    parser.add_argument("--headed", action="store_true")
    parser.add_argument("--screenshot", type=Path, default=Path("/tmp/krl-advent-preview.png"))
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ("localhost", "127.0.0.1"):
        parser.error("Date simulation is restricted to a local development server")
    if not datetime(2026, 12, 1) <= args.date <= datetime(2026, 12, 24):
        parser.error("Choose 2026-12-01 through 2026-12-24")
    with sync_playwright() as p:
        launch = {"headless": not args.headed}
        if shutil.which("chromium"):
            launch["executable_path"] = shutil.which("chromium")
        if os.environ.get("HTTPS_PROXY"):
            launch["proxy"] = {"server": os.environ["HTTPS_PROXY"], "bypass": "localhost,127.0.0.1"}
        browser = p.chromium.launch(**launch)
        context = browser.new_context(viewport={"width": 1440, "height": 1000})
        # Context clock is entirely external to the production application.
        context.clock.install(time=args.date.replace(hour=12, tzinfo=ZoneInfo("Europe/Berlin")))
        page = context.new_page()
        page.goto(args.url, wait_until="networkidle")
        args.screenshot.parent.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(args.screenshot), full_page=True)
        print(f"Local simulation: {args.date.date()}, screenshot: {args.screenshot}", flush=True)
        if args.headed:
            input("Press Enter to close this isolated test browser. ")
        browser.close()


if __name__ == "__main__":
    main()
