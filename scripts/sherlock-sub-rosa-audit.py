"""Private, read-only Sherlock adapter. Consume authorized job evidence over stdin.
Never upload inputs or outputs to a public workflow, repository or world feed.
"""
import json
import re
import sys
from collections import Counter
import importlib.util
from pathlib import Path

_spec=importlib.util.spec_from_file_location("receipt_parser",Path(__file__).with_name("sub-rosa-visit-report.py"))
_receipts=importlib.util.module_from_spec(_spec);_spec.loader.exec_module(_receipts)
JOBS={"verify","creative_visit","private_studio"}
CONCLUSIONS={"success","failure","cancelled","skipped","timed_out","action_required","neutral"}
ACTOR_REPOS={"Aloisia":"benoitlub/blacklace-echo","Clochette":"benoitlub/clochette-lite",
             "Gérard":"benoitlub/poulpe-fiction","Gérard II":"benoitlub/poulpe-fiction"}

def probe_confirmed(lines, actor):
    for line in lines:
        if len(line)>4096:continue
        match=re.fullmatch(r"(?:\d{4}-\d\d-\d\dT\S+Z )?(\{[^\r\n]*\})\s*",line)
        if not match:continue
        try:d=json.loads(match[1])
        except (ValueError,TypeError):continue
        if isinstance(d,dict) and set(d)<={"actor","verified","peerSeen","creativePosts"} and d.get("actor")==actor and d.get("verified") is True:return True
    return False

def summarize(records):
    rows=[]; seen=set()
    for r in records:
        if not isinstance(r,dict):continue
        actor=r.get("actor");name=r.get("name");repo=r.get("repo")
        if not isinstance(actor,str) or not isinstance(name,str) or actor not in ACTOR_REPOS or ACTOR_REPOS[actor]!=repo or name not in JOBS:continue
        run_id=r.get("run_id");job_id=r.get("job_id")
        if not all(type(v) is int and v>0 for v in (run_id,job_id)):continue
        key=(repo,job_id)
        if key in seen:continue
        seen.add(key)
        conclusion=r.get("conclusion")
        if not isinstance(conclusion,str) or conclusion not in CONCLUSIONS:conclusion="unknown"
        log=r.get("log")
        lines=log.splitlines() if isinstance(log,str) else []
        report=_receipts.parse_receipts(lines,actor)
        categories=report["counts"]
        if conclusion=="skipped":categories={"not-executed":1}
        elif name=="verify" and probe_confirmed(lines,actor):categories={"identity-probe":1}
        elif conclusion in {"failure","cancelled","timed_out","action_required"}:
            categories={**categories,"job-error":1}
        elif not categories:categories={"no-receipt" if isinstance(log,str) else "evidence-unavailable":1}
        rows.append({"actor":actor,"run_id":run_id,"job_id":job_id,"job":name,
                     "conclusion":conclusion,"categories":categories,
                     "receipts":report["receipts"] if conclusion!="skipped" and name!="verify" else []})
    result={}
    for actor in ACTOR_REPOS:
        actor_rows=[r for r in rows if r["actor"]==actor]
        counts=Counter()
        for row in actor_rows:counts.update(row["categories"])
        result[actor]={"counts":dict(counts),"jobs":actor_rows,"coverage":"jobs-observed" if actor_rows else "no-evidence"}
    return {"scope":"private operational evidence; no visit inferred from job success","actors":result}

if __name__=="__main__":
    data=json.load(sys.stdin)
    if not isinstance(data,list):sys.exit("expected a list of authorized job records")
    print(json.dumps(summarize(data),ensure_ascii=False))
