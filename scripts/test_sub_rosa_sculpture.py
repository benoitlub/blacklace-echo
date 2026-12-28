import importlib.util
import unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location("sculpture",Path(__file__).with_name("sub-rosa-sculpture.py"));s=importlib.util.module_from_spec(spec);spec.loader.exec_module(s)
p={"shape":"sphere","position":[0,1,0],"scale":[1,1,1],"rotation":[0,0,0],"color":"#fefefe"}
def choice(action,**kw):return {"action":action,"title":"","parts":[],"verdict":"keep","reflection":"","externalDisclosure":False,**kw}
class Tests(unittest.TestCase):
 def test_no_consent(self):
  def send(url,token,body=None):return {"actor":"Clochette","canCreate":False,"sculptures":[]}
  self.assertEqual(s.run("Clochette",lambda:"token",send,lambda _:self.fail("inference forbidden"),"1")["outcome"],"atelier-not-open")
 def test_pass(self):
  calls=[]
  def send(url,token,body=None):calls.append(body);return {"actor":"Clochette","canCreate":True,"sculptures":[]}
  self.assertEqual(s.run("Clochette",lambda:"token",send,lambda _:choice("pass"),"1")["outcome"],"pass")
  self.assertEqual(calls,[None])
 def test_no_disclosure(self):
  def send(url,token,body=None):self.assertIsNone(body);return {"actor":"Clochette","canCreate":True,"sculptures":[]}
  with self.assertRaises(ValueError):s.run("Clochette",lambda:"token",send,lambda _:choice("new",title="Test",parts=[p]),"1")
 def test_real_receipt_contract(self):
  calls=[]
  def send(url,token,body=None):
   calls.append(body);return {"actor":"Clochette","canCreate":True,"sculptures":[],"sculpture":{"id":"sculpture-1","sha256":"a"*64,"inspection":{"provider":"metaverse-creator/sculpture-v1"}}}
  self.assertEqual(s.run("Clochette",lambda:"token",send,lambda _:choice("new",title="Test",parts=[p],externalDisclosure=True),"1")["outcome"],"private-sculpture-confirmed")
  self.assertEqual(calls[-1]["recipe"],{"parts":[p]})
 def test_invalid_recipe(self):
  self.assertFalse(s.valid_parts([{**p,"scale":[0,1,1]}]))
  self.assertFalse(s.valid_parts([{**p,"url":"https://example.com"}]))
if __name__=="__main__":unittest.main()
