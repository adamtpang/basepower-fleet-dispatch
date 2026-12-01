"""The Austin permit clock: scripts/permit-clock.py builds data/permit-clock.json and permits.html from public records."""
import datetime as dt
import importlib.util
import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("permit_clock", ROOT / "scripts" / "permit-clock.py")
pc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pc)


def row(applied, issued, final=None, who="Base Power", zip_code="78704", desc="BASE: Installing a backup battery system"):
    return {"contractor_company_name": who, "applieddate": applied + "T00:00:00.000", "issue_date": issued + "T00:00:00.000",
            "completed_date": (final + "T00:00:00.000") if final else None, "status_current": "Final" if final else "Active",
            "statusdate": "2026-11-30T00:00:00.000", "original_zip": zip_code, "description": desc, "permit_class_mapped": "Residential",
            "original_address1": "1 SECRET ST", "permit_number": "2026-000001 EP"}


class PermitClockTests(unittest.TestCase):
    def test_a_young_permit_is_never_scored_as_late(self):
        as_of = dt.date(2026, 11, 30)
        rows = pc.shape([
            row("2026-08-01", "2026-08-10", "2026-09-01"),   # final in 22 days
            row("2026-08-01", "2026-08-10", "2026-10-20"),   # final in 71 days
            row("2026-08-01", "2026-08-10"),                 # issued 112 days ago, still open
            row("2026-11-01", "2026-11-20"),                 # issued 10 days ago: too young to judge at 30 days
        ])
        w = pc.done_within(rows, as_of, 30)
        self.assertEqual((w["eligible"], w["done"]), (3, 1))
        w = pc.done_within(rows, as_of, 90)
        self.assertEqual((w["eligible"], w["done"]), (3, 2))

    def test_build_by_hand(self):
        raw = [row("2026-08-01", "2026-08-11", "2026-09-10"), row("2026-08-03", "2026-08-17"), row("2026-09-01", "2026-09-21", "2026-10-01"),
               row("2026-03-01", "2026-04-01", "2026-04-02"),                                        # before July: left out
               row("2026-08-01", "2026-08-05", "2026-08-20", who="Other Solar LLC", desc="Solar PV with battery backup"),
               row("2026-08-01", "2026-08-05", who="Other Solar LLC", desc="Solar PV only")]         # no battery: not a peer
        d = pc.build(raw, dt.date(2026, 11, 30))
        self.assertEqual(d["base"]["permits"], 3)
        self.assertEqual(d["baseEarlier"], 1)
        self.assertEqual(d["base"]["step1"]["median"], 14)            # waits of 10, 14 and 20 days
        self.assertEqual(d["base"]["step2Finished"], {"n": 2, "median": 20, "p90": 30})
        self.assertEqual(d["open"]["total"], 1)
        self.assertEqual(d["open"]["buckets"][-1], {"label": "Over 90 days", "n": 1})
        self.assertEqual(d["peers"]["permits"], 1)
        self.assertEqual(sum(w["issued"] for w in d["weeks"]), 3)
        self.assertEqual(d["zips"], [], "a ZIP with fewer than 15 permits is not shown")

    def test_nothing_below_the_zip_code_is_published(self):
        raw = [row("2026-08-01", "2026-08-11", "2026-09-10") for _ in range(20)]
        d = pc.build(raw, dt.date(2026, 11, 30))
        text = json.dumps(d) + pc.render(d, "<!--permit-clock-->")
        self.assertNotIn("SECRET ST", text)
        self.assertNotIn("2026-000001", text)
        self.assertEqual(d["zips"][0]["zip"], "78704")

    def test_the_published_page_and_data(self):
        d = json.loads((ROOT / "data" / "permit-clock.json").read_text(encoding="utf-8"))
        page = (ROOT / "permits.html").read_text(encoding="utf-8")
        self.assertGreater(d["base"]["permits"], 500)
        self.assertEqual(sum(b["n"] for b in d["open"]["buckets"]), d["open"]["total"])
        self.assertEqual(sum(m["issued"] for m in d["months"]), d["base"]["permits"])
        self.assertIn(format(d["base"]["permits"], ","), page)
        self.assertIn('<meta name="robots" content="noindex">', page, "sent privately first: not indexed")
        self.assertIn("Not affiliated with or endorsed by Base Power", page)
        self.assertIn("Adam Pang", page)
        self.assertNotIn("—", page)
        self.assertNotIn("—", (ROOT / "scripts" / "permit-clock.py").read_text(encoding="utf-8"))
        self.assertNotIn("megawatt.fun/permits", (ROOT / "sitemap.xml").read_text(encoding="utf-8"))
        self.assertIsNone(re.search(r"\d{3,5} [A-Z]+ (ST|DR|RD|LN|AVE|BLVD|CT|CV|TRL|WAY)\b", page), "no street address on the page")

    def test_the_landing_page_quotes_the_same_numbers(self):
        d = json.loads((ROOT / "data" / "permit-clock.json").read_text(encoding="utf-8"))
        home = (ROOT / "index.html").read_text(encoding="utf-8")
        grab = lambda i: re.search(r'<span id="%s">([^<]*)</span>' % i, home).group(1)
        self.assertEqual(grab("pc-permits"), format(d["base"]["permits"], ","))
        self.assertEqual(grab("pc-step1"), pc.num(d["base"]["step1"]["median"]))
        self.assertEqual(grab("pc-w60"), "%d%%" % round(d["base"]["within"]["60"]["share"] * 100))
        self.assertIn(pc.fmt_day(d["asOf"]).replace("November", "Nov"), home)


if __name__ == "__main__":
    unittest.main()
