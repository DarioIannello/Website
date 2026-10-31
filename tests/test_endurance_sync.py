import unittest
from datetime import date
from pathlib import Path
import importlib.util


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "sync_endurance_events.py"
spec = importlib.util.spec_from_file_location("sync_endurance_events", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class CalendarTests(unittest.TestCase):
    def test_week_commencing_tuesday_maps_to_friday(self):
        html = """
        <h3>NOVEMBER</h3>
        <p>w/c 10/11 – 8 Hours Bahrain – Hypercar, LMGT3</p>
        <h3>DECEMBER</h3>
        <p>w/c 1/12 – 6 Hours Silverstone – Hypercar, LMGT3</p>
        <p>w/c 15/12 – 6 Hours TBA – Hypercar, WEC LMP2, LMGT3</p>
        """
        events = module.parse_events(html, module.BASE_SOURCE, date(2026, 10, 31))
        self.assertEqual(len(events), 3)
        self.assertEqual(events[0]["start_date"], "2026-11-13")
        self.assertEqual(events[0]["end_date"], "2026-11-15")
        self.assertEqual(events[1]["start_date"], "2026-12-04")
        self.assertEqual(events[2]["track"], "Strecke folgt")

    def test_unrecognized_page_does_not_create_events(self):
        self.assertEqual(module.parse_events("<p>No events</p>", module.BASE_SOURCE), [])


if __name__ == "__main__":
    unittest.main()
