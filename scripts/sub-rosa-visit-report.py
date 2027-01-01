"""Read-only adapter for Sherlock: normalize operational receipts, not creative text.
Input is an authorized GitHub Actions job log over stdin; no network or publication.
Never treat a successful job without a receipt as a visit.
"""
import json
import re
import sys
from collections import Counter

ACTORS={"Aloisia","Clochette","Gérard","Gérard II"}
CATEGORIES={
 "pass":"abstention", "offer-pass":"abstention", "offer-interested":"interest",
 "offer-stopped":"opt-out", "offer-not-eligible":"not-eligible",
 "automatic-not-authorized":"not-eligible","studio-not-authorized":"not-eligible",
 "blocked":"technical-error","deposit-confirmed":"journal-deposit",
 "receipt-confirmed":"private-receipt","social-action-confirmed":"social-receipt",
 "no-deposit":"no-deposit"}
REASONS={"pass","closed","paused","atelier-not-open","private-study-confirmed",
         "decision-confirmed","deposit-confirmed","receipt-confirmed","no-deposit"}

def parse_receipts(lines, expected_actor):
    if expected_actor not in ACTORS:raise ValueError("unknown-actor")
    out=[]
    for line in lines:
        # Exact JSON at the end of GitHub timestamped output, never script echoes.
        if len(line)>4096:continue
        match=re.fullmatch(r"(?:\d{4}-\d\d-\d\dT\S+Z )?(\{[^\r\n]*\})\s*",line)
        if not match:continue
        try:d=json.loads(match[1])
        except (ValueError,TypeError):continue
        if not isinstance(d,dict) or not set(d)<= {"actor","outcome","reason","stage","status","class","seq"}:continue
        if d.get("actor",expected_actor)!=expected_actor or not isinstance(d.get("outcome"),str) or d["outcome"] not in CATEGORIES:continue
        row={"actor":expected_actor,"category":CATEGORIES[d["outcome"]],"outcome":d["outcome"]}
        if isinstance(d.get("reason"),str) and d["reason"] in REASONS:row["reason"]=d["reason"]
        if type(d.get("status")) is int and 100<=d["status"]<=599:row["status"]=d["status"]
        if d.get("stage") in ("oidc","journal","social","atelier","mailbox"):row["stage"]=d["stage"]
        out.append(row)
    return {"actor":expected_actor,"receipts":out,"counts":dict(Counter(r["category"] for r in out)),
            "evidence":"receipts" if out else "no-receipt"}

if __name__=="__main__":
    if len(sys.argv)!=2:sys.exit("usage: sub-rosa-visit-report.py ACTOR < authorized-job.log")
    print(json.dumps(parse_receipts(sys.stdin,sys.argv[1]),ensure_ascii=False))
