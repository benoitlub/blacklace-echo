import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("audit",Path(__file__).with_name("sherlock-sub-rosa-audit.py"))
a=importlib.util.module_from_spec(spec);spec.loader.exec_module(a)
def record(**kwargs):
    return {"actor":"Clochette","repo":"benoitlub/clochette-lite","run_id":1,"job_id":1,
            "name":"creative_visit","conclusion":"success","log":"",**kwargs}
class Tests(unittest.TestCase):
    def counts(self,*records):return a.summarize(records)["actors"]["Clochette"]["counts"]
    def test_success_without_receipt(self):
        self.assertEqual(self.counts(record()),{"no-receipt":1})
    def test_probe_not_visit(self):
        self.assertEqual(self.counts(record(name="verify",log='{"actor":"Clochette","verified":true,"peerSeen":true,"creativePosts":0}')),{"identity-probe":1})
    def test_skip_not_visit(self):
        self.assertEqual(self.counts(record(conclusion="skipped",log='{"outcome":"deposit-confirmed"}')),{"not-executed":1})
    def test_technical(self):
        self.assertEqual(self.counts(record(conclusion="failure",log='{"outcome":"blocked","status":403,"stage":"journal"}')),{"technical-error":1,"job-error":1})
    def test_dedup_and_privacy(self):
        rec=record(log='{"outcome":"pass"}\n{"outcome":"deposit-confirmed","body":"never emit"}')
        report=a.summarize([rec,rec,record(repo="unknown",job_id=2)])
        self.assertEqual(report["actors"]["Clochette"]["counts"],{"abstention":1})
        self.assertNotIn("never emit",str(report))
    def test_missing_evidence(self):
        self.assertEqual(self.counts(record(log=None)),{"evidence-unavailable":1})
    def test_receipt_evidence(self):
        self.assertEqual(self.counts(record(log='{"outcome":"deposit-confirmed","seq":123}')),{"journal-deposit":1})
    def test_no_coverage(self):
        self.assertEqual(a.summarize([])["actors"]["Gérard"]["coverage"],"no-evidence")
if __name__=="__main__":unittest.main()
