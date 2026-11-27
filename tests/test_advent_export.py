"""Export privacy, incremental release and stable integration checks."""
from contextlib import redirect_stdout
from datetime import date
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest


SPEC = importlib.util.spec_from_file_location("advent_export", Path(__file__).resolve().parents[1] / "scripts/build_advent.py")


class AdventExportTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "site"
        self.root.mkdir()
        (self.root / "pages").mkdir()
        (self.root / "data").mkdir()
        (self.root / "_redirects").write_text("/weihnachtskalender /pages/weihnachtskalender.html 200\n")
        html = '<html><head><title>Example</title></head><body><main><h1>Example</h1></main></body></html>\n'
        (self.root / "index.html").write_text(html)
        (self.root / "pages/weihnachtskalender.html").write_text(html)
        days = [{"id": f"d{day:02}", "day": day, "unlockDate": f"2026-12-{day:02}", "title": "Example", "question": "Example question?", "type": "question", "hints": [], "formUrl": "", "itemIds": [f"i{day:02}"] if day <= 19 else [], "design": "gift", "solution": "PRIVATE-REFERENCE"} for day in range(1, 25)]
        items = [{"id": f"i{day:02}", "day": day, "unlockDate": f"2026-12-{day:02}", "type": "gift", "route": "/", "anchor": "h1", "position": "after", "content": {"text": "Example clue"}, "illustration": "gift", "solution": "PRIVATE-REFERENCE"} for day in range(1, 20)]
        self.source = Path(self.temp.name) / "private.json"
        self.source.write_text(json.dumps({"year": 2026, "doors": days, "items": items}))
        self.export = importlib.util.module_from_spec(SPEC)
        SPEC.loader.exec_module(self.export)
        self.export.ROOT = self.root

    def build(self, release=None):
        with redirect_stdout(io.StringIO()):
            self.export.build(self.source, release)

    def test_public_payloads_exclude_internal_references_and_location_index(self):
        self.build()
        for path in self.root.rglob("*"):
            if path.is_file():
                self.assertNotIn("PRIVATE-REFERENCE", path.read_text())
        catalog = (self.root / "data/advent-questions.js").read_text()
        for field in ('"question":', '"route":', '"anchor":', '"content":'):
            self.assertNotIn(field, catalog)
        item = json.loads((self.root / "data/advent/items/i01.json").read_text())
        self.assertNotIn("anchor", item)
        self.assertNotIn("route", item)

    def test_reexport_does_not_accumulate_script_tags_or_change_html(self):
        self.build()
        before = {p: p.read_bytes() for p in self.root.rglob("*.html")}
        self.build()
        self.assertEqual(before, {p: p.read_bytes() for p in self.root.rglob("*.html")})

    def test_date_limited_export_removes_previously_exported_future_payloads(self):
        self.build()
        self.build(date(2026, 12, 10))
        for kind in ("days", "items"):
            paths = list((self.root / "data/advent" / kind).glob("*.json"))
            self.assertEqual(len(paths), 10)
            self.assertTrue(all(json.loads(p.read_text())["day"] <= 10 for p in paths))

    def test_authoring_source_cannot_be_inside_published_checkout(self):
        inside = self.root / "private.json"
        inside.write_bytes(self.source.read_bytes())
        with self.assertRaisesRegex(ValueError, "outside"):
            self.export.build(inside)

    def test_reduced_inventory_removes_obsolete_payloads_routes_and_page_hooks(self):
        other = self.root / "pages/other.html"
        other.write_bytes((self.root / "index.html").read_bytes())
        with (self.root / "_redirects").open("a") as f:
            f.write("/other /pages/other.html 200\n")
        data = json.loads(self.source.read_text())
        data["items"][-1]["route"] = "/other"
        self.source.write_text(json.dumps(data))
        self.build()
        self.assertIn("data-advent-place", other.read_text())
        data["items"] = data["items"][:-2]
        for door in data["doors"]:
            if door["day"] in (18, 19):
                door["itemIds"] = []
        self.source.write_text(json.dumps(data))
        self.build()
        self.assertEqual(len(list((self.root / "data/advent/items").glob("*.json"))), 17)
        self.assertEqual(len(list((self.root / "data/advent/places").glob("*.json"))), 1)
        self.assertNotIn("data-advent-place", other.read_text())
        self.assertNotIn("/js/advent-hunt.js", other.read_text())

    def test_required_key_is_exported_and_must_belong_to_its_door(self):
        data = json.loads(self.source.read_text())
        data["doors"][9]["requiresItemId"] = "i10"
        self.source.write_text(json.dumps(data))
        self.build()
        payload = json.loads((self.root / "data/advent/days/d10.json").read_text())
        self.assertEqual(payload["requiresItemId"], "i10")
        data["doors"][9]["requiresItemId"] = "i01"
        self.source.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, "Required key"):
            self.build()
