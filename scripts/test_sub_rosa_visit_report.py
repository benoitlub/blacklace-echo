import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("report",Path(__file__).with_name("sub-rosa-visit-report.py"))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
class Tests(unittest.TestCase):
    def test_receipt_categories(self):
        lines=['2026-12-31T10:00:00Z {"actor":"Aloisia","outcome":"pass"}',
               '{"outcome":"blocked","status":403,"stage":"journal"}',
               '{"outcome":"deposit-confirmed","seq":4}',
               '{"outcome":"no-deposit","reason":"closed"}']
        d=r.parse_receipts(lines,"Aloisia")
        self.assertEqual(d["counts"],{"abstention":1,"technical-error":1,"journal-deposit":1,"no-deposit":1})
        self.assertEqual(d["receipts"][1]["status"],403)
    def test_no_receipt_means_unknown_not_visit(self):
        d=r.parse_receipts(['success','{"outcome":"pass","actor":"Gérard"}',
            '{"outcome":"deposit-confirmed","body":"do not disclose"}',
            'echo {"outcome":"pass"}'],"Aloisia")
        self.assertEqual(d["evidence"],"no-receipt")
        self.assertEqual(d["receipts"],[])
    def test_only_safe_fields(self):
        d=r.parse_receipts(['{"outcome":"blocked","class":"secret-not-copied","reason":"opaque"}'],"Gérard")
        self.assertEqual(d["receipts"],[{"actor":"Gérard","category":"technical-error","outcome":"blocked"}])
if __name__=="__main__":unittest.main()
