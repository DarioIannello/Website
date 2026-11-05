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
                self.assertEqual(path.read_text(encoding="utf-8").count('href="/f1-manager"'), 1)

    def test_page_has_lineup_and_calendar_and_data_source(self):
        source = (ROOT / "pages/DetailViews/f1-manager.html").read_text(encoding="utf-8")
        data = (ROOT / "js/f1-manager.js").read_text(encoding="utf-8")
        self.assertIn('id="manager-lineup"', source)
        self.assertIn('id="manager-calendar"', source)
        self.assertIn('class="manager-lineup-stage"', source)
        self.assertIn('KRL_F1_Manager.webp', source)
        self.assertEqual(data.count('{ team:'), 11)
        self.assertEqual(data.count('{ location:'), 7)
        self.assertIn('location: "Australien"', data)
        self.assertIn('location: "Japan"', data)
        for logo in re.findall(r'logo: "(/[^"]+)"', data):
            with self.subTest(logo=logo):
                self.assertTrue((ROOT / unquote(logo).lstrip("/")).is_file())


    def test_last_season_overview_is_separate_and_linked(self):
        source = (ROOT / "pages/DetailViews/f1-manager.html").read_text(encoding="utf-8")
        image = ROOT / "resources/pictures/f1-manager/season-1-overview.webp"
        self.assertTrue(image.is_file())
        self.assertIn('id="manager-review-title"', source)
        self.assertIn("SAISON 1 / ARCHIV", source)
        self.assertIn("Andre Snizek", source)
        self.assertIn("McLaren", source)
        self.assertIn("139 Punkte", source)
        self.assertIn("246 Punkte", source)
        self.assertIn('/resources/pictures/f1-manager/season-1-overview.webp', source)
        self.assertLess(source.index('id="manager-calendar"'),
                        source.index('id="manager-review-title"'))


if __name__ == "__main__":
    unittest.main()
