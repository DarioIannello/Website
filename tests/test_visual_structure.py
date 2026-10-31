"""Regression checks for the static KRL page structure."""

from html.parser import HTMLParser
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]


def page(relative_path):
    return (ROOT / relative_path).read_text(encoding="utf-8")


class TagCounter(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags = {}

    def handle_starttag(self, tag, attrs):
        self.tags[tag] = self.tags.get(tag, 0) + 1


class VisualStructureTests(unittest.TestCase):
    def test_homepage_highlights_follow_league_grid(self):
        home = page("index.html")
        anchors = (
            'class="LigenContainer"',
            'class="home-lmu"',
            'class="home-endurance"',
            'class="home-quote-section"',
        )
        positions = [home.index(anchor) for anchor in anchors]
        self.assertEqual(positions, sorted(positions))

    def test_icons_have_visible_profiles_and_no_accordions(self):
        icons = page("pages/icons.html")
        parser = TagCounter()
        parser.feed(icons)
        self.assertEqual(parser.tags.get("details", 0), 0)
        self.assertEqual(parser.tags.get("summary", 0), 0)
        self.assertEqual(icons.count('class="icon-profile"'), 19)
        self.assertNotIn("Wähle einen Namen aus", icons)

    def test_endurance_uses_contacts_without_roster(self):
        endurance = page("pages/DetailViews/endurance.html")
        self.assertNotIn('class="e-roster"', endurance)
        self.assertIn("<h3>NYSTHO</h3></div>", endurance)
        self.assertIn("<h3>HAMMDALL</h3></div>", endurance)

    def test_leagues_feature_new_points_and_contacts(self):
        wdl = page("pages/DetailViews/wdl.html")
        lmu = page("pages/DetailViews/lmu.html")
        self.assertIn("DXZXPTI0N", wdl)
        self.assertIn("EMESHA", wdl)
        self.assertIn('class="header wdl-hero"', wdl)
        self.assertIn('class="header lmu-hero"', lmu)
        for document in (wdl, lmu):
            self.assertIn("punkte-container points-showcase", document)

    def test_race_director_pages_have_no_instruction_steps(self):
        for file in ("pages/rdn_f1.html", "pages/rdn_lmu.html"):
            document = page(file)
            self.assertNotIn("rdn-steps", document)
            self.assertNotIn("Gemeinsam fair fahren", document)

    def test_legal_contact_and_current_statute(self):
        legal = page("pages/impressum.html")
        self.assertIn("§ 5 DDG", legal)
        self.assertNotIn("§ 5 TMG", legal)
        self.assertIn('href="mailto:Katzes-Racing-League@web.de"', legal)


if __name__ == "__main__":
    unittest.main()
