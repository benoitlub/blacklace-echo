import importlib.util
import pathlib
import unittest
from unittest.mock import Mock, patch

spec = importlib.util.spec_from_file_location("invite", pathlib.Path(__file__).with_name("sub-rosa-invitation.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class InvitationTest(unittest.TestCase):
    def letter(self, actor="Clochette", read_at=None):
        return {"id":"intronisation-v1-1","sender":"Sub Rosa","recipient":actor,"kind":"invitation",
                "body":"Crée quelque chose dont tu pourrais être fier.","decision":None,"read_at":read_at}
    def inbox(self, letter):
        return {"actor":"Clochette","messages":[{"id":"other","body":"UNTRUSTED PEER"},letter],"hasMore":False}
    def test_explicit_choices_no_deposit(self):
        for choice in m.CHOICES:
            receipt = {"actor":"Clochette","id":"intronisation-v1-1","read_at":123,"decision":choice,"decided_at":124}
            send = Mock(side_effect=[self.inbox(self.letter()),receipt])
            def decide(prompt):
                self.assertIn("fier",prompt)
                self.assertNotIn("UNTRUSTED PEER",prompt)
                return {"choice":choice}
            outcome = m.run("Clochette","intronisation-v1-1",lambda:"token",send,decide)
            self.assertEqual(send.call_count,2)
            path,_,body = send.call_args.args
            self.assertTrue(path.endswith("/read" if choice=="silent" else "/decision"))
            self.assertEqual(body,{} if choice=="silent" else {"decision":choice})
            self.assertNotIn(choice,outcome.values())
    def test_wrong_recipient_or_invalid_choice_no_write(self):
        for bad in (self.letter("Aloisia"),{**self.letter(),"sender":"Aloisia"}):
            send=Mock(return_value=self.inbox(bad))
            decide=Mock()
            with self.assertRaises(ValueError):
                m.run("Clochette","intronisation-v1-1",lambda:"token",send,decide)
            self.assertEqual(send.call_count,1);decide.assert_not_called()
        for bad in ({"choice":"deposit"},{"choice":"accept","author":"Gérard"},None):
            send=Mock(return_value=self.inbox(self.letter()))
            with self.assertRaises(ValueError):
                m.run("Clochette","intronisation-v1-1",lambda:"token",send,lambda _:bad)
            self.assertEqual(send.call_count,1)
    def test_initial_read_not_repeated_and_reconsider_explicit(self):
        send=Mock(return_value=self.inbox(self.letter(read_at=10)));decide=Mock()
        self.assertEqual(m.run("Clochette","intronisation-v1-1",lambda:"token",send,decide)["outcome"],"already-read")
        decide.assert_not_called()
        send=Mock(side_effect=[self.inbox(self.letter(read_at=10)),{"actor":"Clochette","id":"intronisation-v1-1","read_at":10,"decision":"defer","decided_at":20}])
        self.assertEqual(m.run("Clochette","intronisation-v1-1",lambda:"token",send,lambda _:{"choice":"defer"},True)["outcome"],"decision-confirmed")
    def test_unverified_receipt_not_success(self):
        send=Mock(return_value={"actor":"Aloisia","id":"intronisation-v1-1","read_at":123,"decision":"accept","decided_at":124})
        with self.assertRaises(ValueError):
            m.record("Clochette","intronisation-v1-1","accept","token",send)
    def test_context_and_isolated_inference(self):
        env={"GITHUB_REPOSITORY":"benoitlub/clochette-lite","GITHUB_REF":"refs/heads/main","GITHUB_WORKFLOW_REF":"benoitlub/clochette-lite/.github/workflows/sub-rosa-pilot.yml@refs/heads/main","GITHUB_EVENT_NAME":"push","GITHUB_RUN_ATTEMPT":"1"}
        self.assertEqual(m.context(env),("Clochette","intronisation-v1-1"))
        with self.assertRaises(ValueError):m.context({**env,"GITHUB_REF":"refs/heads/dev"})
        with patch.dict(m.os.environ,{"ACTIONS_ID_TOKEN_REQUEST_TOKEN":"SECRET"}),patch.object(m.subprocess,"run") as proc:
            proc.return_value.stdout='{"choice":"silent"}'
            self.assertEqual(m.local_choice("weights","invite"),{"choice":"silent"})
            self.assertNotIn("ACTIONS_ID_TOKEN_REQUEST_TOKEN",proc.call_args.kwargs["env"])
            self.assertIn("invite",proc.call_args.kwargs["input"])

    def test_node_transport_secret_is_stdin_and_failure_stage_is_safe(self):
        with patch.object(m.subprocess,"run") as proc:
            proc.return_value.stdout='{"status":200,"value":{"actor":"Clochette"}}'
            self.assertEqual(m.request(m.BASE+"/mailbox/inbox","SECRET"),{"actor":"Clochette"})
            args=proc.call_args.args[0]
            self.assertNotIn("SECRET"," ".join(args))
            self.assertIn("SECRET",proc.call_args.kwargs["input"])
            proc.return_value.stdout='{"status":403}'
            with self.assertRaises(m.TransportFailure) as err:
                m.request(m.BASE+"/mailbox/inbox","SECRET")
            self.assertEqual((err.exception.stage,err.exception.status),("mailbox",403))

if __name__=="__main__":
    unittest.main()
