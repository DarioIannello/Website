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


if __name__ == "__main__":
    unittest.main()
