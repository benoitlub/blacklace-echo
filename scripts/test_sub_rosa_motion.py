import importlib.util,unittest,hashlib,base64
from pathlib import Path
p=Path(__file__).with_name("sub-rosa-motion.py")
s=importlib.util.spec_from_file_location("motion",p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
class Motion(unittest.TestCase):
 def test_no_consent(self):
    result=m.run("Clochette",lambda:"token",lambda *a:{"actor":"Clochette","canCreate":False,"motions":[]},lambda p:self.fail("inference forbidden"),"1")
    self.assertEqual(result["outcome"],"atelier-not-open")
 def test_pass(self):
    def send(url,*a):
        if url==m.BASE:return {"actor":"Clochette","canCreate":True,"motions":[]}
        if url.endswith("/drafts"):return {"actor":"Clochette","drafts":[]}
        self.fail("unexpected write")
    c={"action":"pass","title":"","usePoem":False,"scenes":[],"reflection":"","verdict":"keep"}
    self.assertEqual(m.run("Clochette",lambda:"token",send,lambda p:c,"1")["outcome"],"pass")
 def test_real_render_and_poem_receipt(self):
    c={"action":"new","title":"Test","usePoem":True,"scenes":[{"seconds":2,"background":"#201a31","caption":"Test technique","captionColor":"#ffffff","layers":[{"shape":"ring","color":"#f1bc8a","from":[.2,.3],"to":[.8,.6],"size":.2,"endSize":.4,"angle":0,"endAngle":180,"easing":"smooth"}]}],"reflection":"","verdict":"keep"}
    def send(url,token,body=None):
        prefix={"actor":"Clochette"}
        if url==m.BASE:return {**prefix,"canCreate":True,"motions":[]}
        if url.endswith("/drafts"):return {**prefix,"drafts":[{"medium":"poem","draft_id":"p","state":"working"}]}
        if url.endswith("/drafts/p"):return {**prefix,"draft":{"draft_id":"p","medium":"poem","state":"working","version":1,"content":"Test technique"}}
        self.assertEqual(url,m.BASE+"/motion-1");self.assertEqual(body["poem"],{"id":"p","version":1})
        raw=base64.b64decode(body["data"]);self.assertEqual(hashlib.sha256(raw).hexdigest(),body["sha256"]);self.assertEqual(raw[4:8],b"ftyp")
        return {**prefix,"motion":{"id":"motion-1","sha256":body["sha256"],"inspection":{"byteLength":len(raw)}}}
    self.assertEqual(m.run("Clochette",lambda:"token",send,lambda p:c,"1")["outcome"],"private-motion-confirmed")
if __name__=="__main__":unittest.main()
