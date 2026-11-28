"""Static checks complement the real-browser integration and axe audit."""
from collections import Counter
from html.parser import HTMLParser
import json
from pathlib import Path
import unittest
from urllib.parse import unquote, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
PAGES = [ROOT / "index.html", *sorted((ROOT / "pages").rglob("*.html"))]
ROUTES = {parts[0]: parts[1] for line in (ROOT / "_redirects").read_text().splitlines()
          if (parts := line.split()) and not line.startswith("#")}


class Document(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.elements = []
        self.structured = []
        self.in_json = False
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.elements.append((tag, attrs))
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.in_json = True

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_json = False

    def handle_data(self, data):
        if self.in_json and data.strip():
            self.structured.append(json.loads(data))


class AccessibilityAndAssetTests(unittest.TestCase):
    def test_main_landmarks_navigation_names_and_unique_ids(self):
        for page in PAGES:
            doc = Document(page.read_text())
            with self.subTest(page=page.relative_to(ROOT)):
                self.assertEqual(sum(tag == "main" for tag, _ in doc.elements), 1)
                ids = [a["id"] for _, a in doc.elements if "id" in a]
                self.assertFalse([key for key, count in Counter(ids).items() if count > 1])
                for tag, attrs in doc.elements:
                    if tag == "nav":
                        self.assertTrue(attrs.get("aria-label") or attrs.get("aria-labelledby"))

    def test_every_local_link_asset_and_responsive_image_exists(self):
        for page in PAGES:
            for tag, attrs in Document(page.read_text()).elements:
                values = [attrs.get(key, "") for key in ("src", "href", "data-seasonal-src")]
                values += [item.strip().split(" ")[0] for item in attrs.get("srcset", "").split(",")]
                if tag == "meta" and attrs.get("property") == "og:image":
                    self.assertTrue(attrs["content"].startswith("https://katzes-racing-league.de/"))
                    values.append(urlsplit(attrs["content"]).path)
                for value in values:
                    parsed = urlsplit(value)
                    if not value or parsed.scheme or parsed.netloc or value.startswith("#"):
                        continue
                    path = unquote(parsed.path)
                    with self.subTest(page=page.relative_to(ROOT), resource=value):
                        self.assertTrue(path.startswith("/"), "Use root-relative URLs for clean/raw routes")
                        target = ROOT / ROUTES.get(path, path).lstrip("/") if path != "/" else ROOT / "index.html"
                        self.assertTrue(target.is_file(), target)

    def test_shared_config_and_seasonal_layer_load_exactly_once(self):
        for page in PAGES:
            source = page.read_text()
            with self.subTest(page=page.relative_to(ROOT)):
                for asset in ("/js/site-config.js", "/js/modern.js", "/js/christmas.js", "/css/christmas.css"):
                    self.assertEqual(source.count('"' + asset + '"'), 1)
                self.assertLess(source.index('/js/site-config.js'), source.index('</head>'))
                self.assertNotIn("const menuToggle", source)
                script_sources = [attrs.get("src", "").lower() for tag, attrs in Document(source).elements if tag == "script"]
                self.assertFalse(any("jquery" in src for src in script_sources), "Do not load the retired jQuery dependency")

    def test_social_metadata_and_structured_data_are_valid(self):
        for page in PAGES:
            doc = Document(page.read_text())
            meta = {a.get("property", a.get("name")): a.get("content")
                    for tag, a in doc.elements if tag == "meta"}
            with self.subTest(page=page.relative_to(ROOT)):
                self.assertEqual(meta["og:locale"], "de_DE")
                self.assertEqual(meta["twitter:card"], "summary_large_image")
                for name in ("og:title", "og:description", "og:url", "og:image", "og:image:alt"):
                    self.assertTrue(meta.get(name), name)
                for entry in doc.structured:
                    self.assertEqual(entry["@context"], "https://schema.org")
                    self.assertNotIn("aggregateRating", entry)

    def test_custom_svgs_parse_and_symbol_references_resolve(self):
        namespace = {"s": "http://www.w3.org/2000/svg"}
        for path in (ROOT / "resources/illustrations").glob("*.svg"):
            tree = ElementTree.parse(path)
            ids = {el.get("id") for el in tree.iter() if el.get("id")}
            for use in tree.findall(".//s:use", namespace):
                href = use.get("href", "")
                if href.startswith("#"):
                    self.assertIn(href[1:], ids, path)


if __name__ == "__main__":
    unittest.main()
