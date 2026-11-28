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


class EnduranceStructure(HTMLParser):
    """Read contact headings and classes without relying on HTML formatting."""

    def __init__(self):
        super().__init__()
        self.class_counts = {}
        self.contact_names = []
        self._contact_depth = 0
        self._heading = None

    def handle_starttag(self, tag, attrs):
        classes = dict(attrs).get("class", "").split()
        for name in classes:
            self.class_counts[name] = self.class_counts.get(name, 0) + 1
        if tag == "article":
            if self._contact_depth:
                self._contact_depth += 1
            elif "e-contact" in classes:
                self._contact_depth = 1
        if tag == "h3" and self._contact_depth:
            self._heading = []

    def handle_data(self, data):
        if self._heading is not None:
            self._heading.append(data)

    def handle_endtag(self, tag):
        if tag == "h3" and self._heading is not None:
            self.contact_names.append(" ".join("".join(self._heading).split()))
            self._heading = None
        if tag == "article" and self._contact_depth:
            self._contact_depth -= 1
            if not self._contact_depth:
                self._heading = None


class VisualStructureTests(unittest.TestCase):
    def test_homepage_highlights_follow_league_grid(self):
        home = page("index.html")
        self.assertLess(home.index("</header>"), home.index('<main class="homepage">'))
        anchors = (
            'class="LigenContainer"',
            'class="counter-container"',
            'class="slider-container home-sim-marquee"',
            'class="people-section"',
            'class="home-socials"',
        )
        # Zwei Plattform-Logo-Bänder: eines vor dem Ligengitter, eines danach.
        self.assertEqual(home.count('class="slider-container home-sim-marquee"'), 2)
        positions = [home.index(anchor) if "home-sim-marquee" not in anchor
                     else home.rindex(anchor) for anchor in anchors]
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
        structure = EnduranceStructure()
        structure.feed(endurance)
        self.assertNotIn("e-roster", structure.class_counts)
        self.assertIn("NYSTHO", structure.contact_names)
        self.assertIn("HAMMDALL", structure.contact_names)
        self.assertEqual(structure.class_counts.get("e-title-word", 0), 3)
        self.assertNotIn(
            "Die Termine werden aus dem offiziellen Eventkalender", endurance
        )

    def test_leagues_feature_new_points_and_contacts(self):
        wdl = page("pages/DetailViews/wdl.html")
        lmu = page("pages/DetailViews/lmu.html")
        self.assertIn("DXZXPTI0N", wdl)
        self.assertIn("EMESHA", wdl)
        self.assertIn('class="header wdl-hero"', wdl)
        self.assertIn('class="header lmu-hero"', lmu)
        for document in (wdl, lmu):
            self.assertIn("punkte-container points-showcase", document)
        self.assertEqual(wdl.count('class="wdl-team-assignment"'), 11)
        for line in wdl.splitlines():
            if 'class="wdl-team-assignment"' in line:
                self.assertIn("<img ", line)
                self.assertNotIn("<span>", line)
        self.assertNotIn("teamMappingContainer", wdl)
        self.assertNotIn("team-mapping-section", wdl)

    def test_histories_are_shared_rails_with_separate_details(self):
        for file in (
            "pages/DetailViews/F1Leagues/friday.html",
            "pages/DetailViews/F1Leagues/sunday.html",
            "pages/DetailViews/F1Leagues/saturday.html",
            "pages/DetailViews/wdl.html",
        ):
            document = page(file)
            self.assertIn('class="history-timeline"', document)
            self.assertIn('class="history-detail"', document)
            self.assertIn("window.krlHistoryData =", document)
            self.assertNotIn('class="info-box"', document)

    def test_shared_carousels_and_typography(self):
        modern_js = page("js/modern.js")
        css = page("css/modern.css")
        self.assertIn('document.querySelectorAll(".carousel")', modern_js)
        self.assertIn("historyDetail.replaceChildren", modern_js)
        self.assertIn("width: min(88vw,520px)", css)
        self.assertIn(".points-showcase { display: none !important; }", css)
        self.assertNotIn("Barlow Condensed", css)
        for file in (
            "pages/DetailViews/F1Leagues/friday.html",
            "pages/DetailViews/F1Leagues/sunday.html",
            "pages/DetailViews/F1Leagues/saturday.html",
            "pages/DetailViews/lmu.html",
            "pages/DetailViews/wdl.html",
        ):
            self.assertNotIn('document.querySelectorAll(".carousel")', page(file))

    def test_ticker_and_banner_use_correct_sizes(self):
        css = page("css/modern.css")
        modern_js = page("js/modern.js")
        self.assertIn("max-height: none;", css)
        self.assertIn("krl-logo-loop", css)
        self.assertIn("logo-marquee-segment", modern_js)
        self.assertIn('track.classList.add("logo-marquee-ready")', modern_js)
        self.assertIn("width: min(92vw,880px)", css)
        self.assertIn("repeat(4,minmax(0,1fr))", css)
        self.assertIn(".history-year.is-active", css)
        self.assertNotIn('label.className = "lineup-team-name"', modern_js)

    def test_results_are_centered_and_driver_numbers_hidden(self):
        css = page("css/modern.css")
        self.assertIn(".carousel-section .middle-carousel > .carousel", css)
        self.assertIn("text-align: center !important;", css)
        self.assertIn("body[data-theme='lmu'] .carousel-section .middle-carousel", css)
        self.assertIn("body[data-theme='wdl'] .carousel-section .middle-carousel", css)
        self.assertIn("width: min(90vw,960px)", css)
        self.assertIn("body[data-theme='wdl'] .f1-driver-grid .team-card", css)
        self.assertIn("content: none !important;", css)

    def test_organizer_and_decorative_eyebrows(self):
        home = page("index.html")
        self.assertIn("<h3>DXZXPti0N</h3>", home)
        for file in ("pages/rdn_f1.html", "pages/rdn_lmu.html", "pages/DetailViews/wdl.html"):
            self.assertNotIn(" · ", page(file))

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
