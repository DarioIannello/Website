"""Fast, dependency-free checks for the public static site's essentials."""

from html.parser import HTMLParser
from pathlib import Path
import unittest
from urllib.parse import urlsplit
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]
BASE_URL = "https://katzes-racing-league.de"


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.headings = 0
        self.titles = []
        self._in_title = False
        self.descriptions = []
        self.canonicals = []
        self.resources = []
        self.images_without_alt = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "h1":
            self.headings += 1
        if tag == "title":
            self._in_title = True
        if tag == "meta" and attrs.get("name") == "description":
            self.descriptions.append(attrs.get("content", ""))
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href", ""))
        if tag == "link" and attrs.get("rel") == "stylesheet":
            self.resources.append(attrs.get("href", ""))
        if tag == "script" and attrs.get("src"):
            self.resources.append(attrs["src"])
        if tag == "img" and "alt" not in attrs:
            self.images_without_alt += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False

    def handle_data(self, data):
        if self._in_title:
            self.titles.append(data.strip())


def redirects():
    mapping = {}
    for line in (ROOT / "_redirects").read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        source, target, status = line.split()[:3]
        if status != "200":
            raise AssertionError(f"Unexpected redirect status: {line}")
        mapping[source] = target
    return mapping


class SiteIntegrityTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = [ROOT / "index.html", *sorted((ROOT / "pages").rglob("*.html"))]
        cls.parsed = {}
        for page in cls.pages:
            parser = PageParser()
            parser.feed(page.read_text(encoding="utf-8"))
            cls.parsed[page] = parser

    def test_every_page_has_one_h1_and_unique_metadata(self):
        seen_titles = set()
        seen_urls = set()
        for page, parser in self.parsed.items():
            with self.subTest(page=page.relative_to(ROOT)):
                self.assertEqual(parser.headings, 1)
                self.assertEqual(len(parser.titles), 1)
                self.assertNotIn(parser.titles[0], seen_titles)
                seen_titles.add(parser.titles[0])
                self.assertEqual(len(parser.descriptions), 1)
                self.assertGreaterEqual(len(parser.descriptions[0]), 45)
                self.assertEqual(len(parser.canonicals), 1)
                self.assertTrue(parser.canonicals[0].startswith(BASE_URL + "/"))
                self.assertNotIn(parser.canonicals[0], seen_urls)
                seen_urls.add(parser.canonicals[0])

    def test_public_routes_target_real_pages(self):
        routing = redirects()
        self.assertEqual(len(routing), len(self.pages) - 1)
        for route, target in routing.items():
            with self.subTest(route=route):
                target_file = ROOT / target.lstrip("/")
                self.assertTrue(target_file.is_file(), target)
                self.assertEqual(self.parsed[target_file].canonicals, [BASE_URL + route])

    def test_sitemap_contains_only_canonical_public_urls(self):
        tree = ElementTree.parse(ROOT / "sitemap.xml")
        namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        actual = [el.text for el in tree.findall("s:url/s:loc", namespace)]
        expected = {parser.canonicals[0] for parser in self.parsed.values()}
        self.assertEqual(set(actual), expected)
        self.assertEqual(len(actual), len(expected))

    def test_local_stylesheets_and_scripts_exist(self):
        for page, parser in self.parsed.items():
            for href in parser.resources:
                parsed_url = urlsplit(href)
                if parsed_url.scheme or parsed_url.netloc:
                    continue
                local = (ROOT / parsed_url.path.lstrip("/") if href.startswith("/")
                         else page.parent / parsed_url.path)
                with self.subTest(page=page.relative_to(ROOT), resource=href):
                    self.assertTrue(local.is_file(), f"Missing local resource: {local}")

    def test_images_are_described(self):
        for page, parser in self.parsed.items():
            with self.subTest(page=page.relative_to(ROOT)):
                self.assertEqual(parser.images_without_alt, 0)

    def test_legacy_google_font_imports_are_gone(self):
        for page in self.pages:
            with self.subTest(page=page.relative_to(ROOT)):
                self.assertNotIn("fonts.googleapis.com/css2?family=", page.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
