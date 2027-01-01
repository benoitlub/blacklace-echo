import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("social",Path(__file__).with_name("sub-rosa-social.py"));s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s)
def choice(action,**kw):
    return {"action":action,"peers":[],"topic":"","body":"","kind":"conversation",**kw}
class Tests(unittest.TestCase):
    def test_pass(self):
        calls=[]
        def send(url,token,body=None):
            calls.append((url,body));return {"actor":"Clochette","enabled":False,"automatic":False}
        self.assertEqual(s.run("Clochette",lambda:"token",send,lambda p:choice("pass"),"5")["outcome"],"pass")
        self.assertEqual(len(calls),1)
    def test_explicit_opt_in(self):
        def send(url,token,body=None):return {"actor":"Clochette","enabled":body=={"enabled":True},"automatic":False}
        self.assertEqual(s.run("Clochette",lambda:"token",send,lambda p:choice("enable"),"5")["outcome"],"social-action-confirmed")
    def test_silence_no_invite(self):
        def send(url,token,body=None):return {"actor":"Clochette","enabled":False,"automatic":False}
        with self.assertRaises(ValueError):s.run("Clochette",lambda:"token",send,lambda p:choice("invite"),"5")
    def test_invite(self):
        calls=[]
        def send(url,token,body=None):
            calls.append((url,body));return {"actor":"Clochette","enabled":True,"automatic":False,"rooms":[],"members":["Aloisia"],"room":{"id":"social-clochette-5"}}
        s.run("Clochette",lambda:"token",send,lambda p:choice("invite",peers=["Aloisia"],topic="Poésie",body="Discuter"),"5")
        self.assertEqual(calls[-1][1]["peers"],["Aloisia"])
    def test_no_message_without_unanimity(self):
        def send(url,token,body=None):return {"actor":"Clochette","enabled":True,"automatic":False,"rooms":[{"id":"r","state":"pending","peer1":"Clochette","decision1":"pending"}]}
        with self.assertRaises(ValueError):s.run("Clochette",lambda:"token",send,lambda p:choice("send",body="test"),"5")
    def test_active(self):
        calls=[]
        def send(url,token,body=None):
            calls.append((url,body));return {"actor":"Clochette","enabled":True,"automatic":False,"rooms":[{"id":"r","state":"active"}],"messages":[{"actor":"Aloisia","kind":"conversation","body":"poésie"}],"seq":2}
        s.run("Clochette",lambda:"token",send,lambda p:choice("send",body="Bonjour"),"5")
        self.assertEqual(calls[-1][1]["body"],"Bonjour")
    def test_schedule_without_consent(self):
        def send(url,token,body=None):return {"actor":"Clochette","enabled":True,"automatic":False}
        def forbidden(p):raise AssertionError("no model should run")
        self.assertEqual(s.run("Clochette",lambda:"token",send,forbidden,"5",True)["outcome"],"automatic-not-authorized")
    def test_explicit_automatic_opt_in(self):
        calls=[]
        def send(url,token,body=None):
            calls.append(body)
            return {"actor":"Clochette","enabled":bool(body),"automatic":body=={"automatic":True}}
        self.assertEqual(s.run("Clochette",lambda:"token",send,lambda p:choice("enable_auto"),"5")["outcome"],"social-action-confirmed")
        self.assertEqual(calls,[None,{"enabled":True},{"automatic":True}])
    def test_scheduled_cannot_enable(self):
        def send(url,token,body=None):return {"actor":"Clochette","enabled":True,"automatic":True,"rooms":[],"members":[]}
        with self.assertRaises(ValueError):s.run("Clochette",lambda:"token",send,lambda p:choice("enable_auto"),"5",True)
    def test_offer_does_not_enroll_or_publish(self):
        calls=[]
        def send(url,token,body=None):
            calls.append(body);return {"actor":"Clochette","eligible":True,"works":[{"author":"Benoît","title":"Trace","excerpt":"Un mot"}],"stopped":True}
        for action,outcome in [("pass","offer-pass"),("interested","offer-interested")]:
            self.assertEqual(s.offer("Clochette",lambda:"token",send,lambda p:choice(action))["outcome"],outcome)
        self.assertEqual(calls,[None,None])
        self.assertEqual(s.offer("Clochette",lambda:"token",send,lambda p:choice("stop_offers"))["outcome"],"offer-stopped")
        self.assertEqual(calls[-1],{"stop":True})
        with self.assertRaises(ValueError):s.offer("Clochette",lambda:"token",send,lambda p:choice("enable_auto"))
        def forbidden(p):raise AssertionError("no repeat offer")
        self.assertEqual(s.offer("Clochette",lambda:"token",lambda *a:{"actor":"Clochette","eligible":False,"works":[]},forbidden)["outcome"],"offer-not-eligible")
if __name__=="__main__":unittest.main()
