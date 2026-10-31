#!/usr/bin/env python3
"""Sync public LMU calendar announcements into a static JSON file.

The publisher does not advertise a dedicated public calendar API. This
scheduled importer uses the public announcement page, and fails closed:
unparseable/temporarily unavailable pages never overwrite the last snapshot.
"""

from __future__ import annotations

import json
import re
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from xml.etree import ElementTree


BASE_SOURCE = "https://lemansultimate.com/special-events-calendar-q3-4-2026/"
FEED_URL = "https://lemansultimate.com/feed/"
OUTPUT = Path(__file__).resolve().parents[1] / "data" / "endurance-events.json"

EVENT_PATTERN = re.compile(
    r"^w/c\s*(\d{1,2})/(\d{1,2})\s*[–—-]\s*"
    r"(\d+)\s*(?:hours?|hrs?)\s+(.+?)\s*[–—-]\s*(.+)$",
    re.IGNORECASE,
)


class TextLines(HTMLParser):
    """Text with block boundaries, without scripts and styling."""

    BLOCKS = {"p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "div", "br"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.fragments: list[str] = []
        self.ignored = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in {"script", "style"}:
            self.ignored += 1
        elif not self.ignored and tag in self.BLOCKS:
            self.fragments.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag in {"script", "style"}:
            self.ignored = max(0, self.ignored - 1)
        elif not self.ignored and tag in self.BLOCKS:
            self.fragments.append("\n")

    def handle_data(self, data: str) -> None:
        if not self.ignored:
            self.fragments.append(data)

    def lines(self) -> list[str]:
        return [
            line
            for fragment in "".join(self.fragments).splitlines()
            if (line := re.sub(r"\s+", " ", fragment).strip())
        ]


def get_text(url: str) -> str:
    request = Request(
        url,
        headers={"User-Agent": "KRL-EventCalendar/1.0 (+https://katzes-racing-league.de/)"},
    )
    with urlopen(request, timeout=25) as response:
        return response.read().decode("utf-8")


def discover_sources() -> list[str]:
    """Prefer new official calendar announcements when they appear in RSS."""
    sources = [BASE_SOURCE]
    try:
        root = ElementTree.fromstring(get_text(FEED_URL))
        for item in root.findall(".//item"):
            title = (item.findtext("title") or "").lower()
            url = (item.findtext("link") or "").strip()
            parsed = urlparse(url)
            if (
                "special events calendar" in title
                and parsed.scheme == "https"
                and parsed.hostname == "lemansultimate.com"
                and url not in sources
            ):
                sources.append(url)
    except (OSError, ValueError, ElementTree.ParseError):
        print("RSS discovery unavailable; using known official source")
    return sources


def parse_events(html: str, source: str, today: date | None = None) -> list[dict]:
    parser = TextLines()
    parser.feed(html)
    year_match = re.search(r"20\d{2}", source)
    fallback_year = (today or date.today()).year
    year = int(year_match.group(0)) if year_match else fallback_year
    parsed: list[dict] = []

    for line in parser.lines():
        match = EVENT_PATTERN.match(line)
        if not match:
            continue
        day, month, hours, track, class_text = match.groups()
        try:
            week_of = date(year, int(month), int(day))
        except ValueError:
            continue
        friday = week_of + timedelta(days=(4 - week_of.weekday()) % 7)
        sunday = friday + timedelta(days=2)
        classes = [part.strip() for part in class_text.split(",") if part.strip()]
        track = track.strip()
        if not track or not classes:
            continue
        slug = re.sub(r"[^a-z0-9]+", "-", track.lower()).strip("-")
        parsed.append(
            {
                "id": f"{friday.isoformat()}-{slug}",
                "title": f"{hours} Hours {track}",
                "duration_hours": int(hours),
                "track": "Strecke folgt" if track.lower() in {"tba", "tbd"} else track,
                "classes": classes,
                "week_of": week_of.isoformat(),
                "start_date": friday.isoformat(),
                "end_date": sunday.isoformat(),
                "date_status": "expected_weekend",
                "source": source,
            }
        )
    return parsed


def main() -> None:
    found: dict[str, dict] = {}
    failures = 0
    for source in discover_sources():
        try:
            events = parse_events(get_text(source), source)
            if not events:
                print(f"No recognizable calendar events at {source}")
                failures += 1
                continue
            for event in events:
                found[event["id"]] = event
        except (OSError, UnicodeError, ValueError) as exc:
            print(f"Could not sync {source}: {exc}")
            failures += 1

    if not found:
        raise RuntimeError("No official events parsed; keeping previous JSON unchanged")

    events = sorted(found.values(), key=lambda event: (event["start_date"], event["id"]))
    old = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else {}
    if old.get("events") == events:
        print(f"No calendar changes ({len(events)} events, {failures} source errors)")
        return

    data = {
        "source": events[-1]["source"],
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "events": events,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Updated {OUTPUT} with {len(events)} events ({failures} source errors)")


if __name__ == "__main__":
    main()
