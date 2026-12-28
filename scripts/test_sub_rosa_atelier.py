import importlib.util
from pathlib import Path
import unittest
from unittest.mock import Mock,patch
spec=importlib.util.spec_from_file_location("atelier",Path(__file__).with_name("sub-rosa-atelier.py"));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
C="Clochette"
CHOICE={"action":"start","title":"Test","medium":"poem","intention":"Idée","content":"Ébauche","reflection":"Encore à revoir"}
DRAFT={"draft_id":"draft-1","version":1,"title":"Test","medium":"poem","intention":"Idée","content":"Ébauche","reflection":"Encore à revoir","state":"working"}
class Tests(unittest.TestCase):
    def test_no_acceptance_never_loads_model_or_writes(self):
        for state in (None,"decline","defer"):
            send=Mock(return_value={"actor":C,"canWrite":False,"invitationDecision":state});decide=Mock()
            self.assertEqual(m.run(C,lambda:"token",send,decide,"123")["outcome"],"atelier-not-open")
            decide.assert_not_called();self.assertEqual(send.call_count,1)
    def test_pass_is_not_a_write(self):
        send=Mock(side_effect=[{"actor":C,"canWrite":True,"invitationDecision":"accept"},{"actor":C,"drafts":[]}])
        self.assertEqual(m.run(C,lambda:"token",send,lambda _:dict(CHOICE,action="pass"),"123")["outcome"],"pass")
        self.assertEqual(send.call_count,2)
    def test_resume_and_ready_private(self):
        send=Mock(side_effect=[{"actor":C,"canWrite":True,"invitationDecision":"accept"},{"actor":C,"drafts":[{"draft_id":"draft-1","state":"working"}]},{"actor":C,"draft":DRAFT},{"actor":C,"draft":{"draft_id":"draft-1","version":2,"client_id":"atelier-123"}}])
        def decide(p):
            self.assertIn("Ébauche",p);return dict(CHOICE,action="ready")
        self.assertEqual(m.run(C,lambda:"token",send,decide,"123")["outcome"],"private-revision-confirmed")
        path,_,body=send.call_args.args
        self.assertTrue(path.endswith("/atelier/drafts/draft-1"));self.assertEqual(body["expected"],1);self.assertEqual(body["state"],"ready");self.assertNotIn("/events",path)
    def test_wrong_identity_or_invalid_model_never_writes(self):
        send=Mock(return_value={"actor":"Aloisia","canWrite":True,"invitationDecision":"accept"})
        with self.assertRaises(ValueError):m.run(C,lambda:"token",send,Mock(),"123")
        send=Mock(side_effect=[{"actor":C,"canWrite":True,"invitationDecision":"accept"},{"actor":C,"drafts":[]}])
        with self.assertRaises(ValueError):m.run(C,lambda:"token",send,lambda _:dict(CHOICE,action="ready"),"123")
        self.assertEqual(send.call_count,2)
    def test_model_no_identity_and_abandon_retains_previous_work(self):
        _,body=m.plan(dict(CHOICE,action="abandon",content="replace"),DRAFT,"123")
        self.assertEqual(body["content"],DRAFT["content"]);self.assertEqual(body["state"],"abandoned")
        with patch.dict(m.os.environ,{"ACTIONS_ID_TOKEN_REQUEST_TOKEN":"SECRET"}),patch.object(m.subprocess,"run") as proc:
            proc.return_value.stdout='{"action":"pass"}'
            m.local_choice("weights","private")
            self.assertNotIn("ACTIONS_ID_TOKEN_REQUEST_TOKEN",proc.call_args.kwargs["env"])
if __name__=="__main__":unittest.main()
