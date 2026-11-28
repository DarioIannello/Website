"""F1 Manager routing and roster/calendar regression checks."""
from pathlib import Path
import re
from urllib.parse import unquote
import unittest

ROOT = Path(__file__).resolve().parents[1]


class F1ManagerTests(unittest.TestCase):
    def test_navigation_links_to_new_league_on_every_page(self):
        pages = [ROOT / "index.html", *(ROOT / "pages").rglob("*.html")]
        for path in pages:
            with self.subTest(page=path.relative_to(ROOT)):
                source = path.read_text(encoding="utf-8")
                navigation = re.search(r'<nav\b[^>]*class="navbar"[^>]*>[\s\S]*?</nav>', source)
                self.assertIsNotNone(navigation)
                self.assertEqual(navigation.group().count('href="/f1-manager"'), 1)

    def test_page_has_lineup_and_calendar_and_data_source(self):
        source = (ROOT / "pages/DetailViews/f1-manager.html").read_text(encoding="utf-8")
        data = (ROOT / "js/f1-manager.js").read_text(encoding="utf-8")
        styles = (ROOT / "css/f1-manager.css").read_text(encoding="utf-8")

        self.assertIn('id="manager-lineup"', source)
        self.assertIn('id="manager-calendar"', source)
        self.assertIn('class="manager-lineup-stage"', source)
        self.assertIn('class="manager-calendar-grid"', source)
        self.assertIn("KRL_F1_Manager.webp", source)
        self.assertNotIn("manager-calendar-details", source)
        self.assertNotIn("season-2-race-calendar.webp", source)
        self.assertIn(".manager-race-card", styles)
        self.assertNotIn(".manager-race-photo", styles)
        self.assertIn(".manager-race-flag-image", styles)
        self.assertNotIn(".manager-race-scene::before", styles)
        self.assertIn('element("article", "manager-race-card', data)
        self.assertNotIn("/f1-manager/tracks/", data)
        self.assertIn('flagPhoto.src = race.flagImage', data)
        self.assertEqual(len(re.findall(r'^\s+team: "', data, re.MULTILINE)), 11)
        self.assertEqual(data.count('isoDate: "'), 7)
        self.assertEqual(data.count('location: "'), 14)
        self.assertEqual(data.count('special: "Sprint"'), 4)
        self.assertIn('location: "Barcelona"', data)
        self.assertIn('location: "Brasilien"', data)
        self.assertIn('special: "Doppelte Punkte"', data)
        for asset in re.findall(r'(?:logo|image|flagImage): "(/[^"]+)"', data):
            with self.subTest(asset=asset):
                self.assertTrue((ROOT / unquote(asset).lstrip("/")).is_file())

    def test_last_season_overview_is_separate_and_linked(self):
        source = (ROOT / "pages/DetailViews/f1-manager.html").read_text(encoding="utf-8")
        image = ROOT / "resources/pictures/f1-manager/season-1-overview.webp"
        self.assertTrue(image.is_file())
        self.assertIn('id="manager-review-title"', source)
        self.assertIn("SAISON<span>RÜCKBLICK.", source)
        self.assertIn('/resources/pictures/f1-manager/season-1-overview.webp', source)
        self.assertLess(source.index('id="manager-calendar"'),
                        source.index('id="manager-review-title"'))


if __name__ == "__main__":
    unittest.main()

