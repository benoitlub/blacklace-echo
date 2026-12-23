import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, count, qaMode, readEntranceTotal, formatEntranceTotal } from "../public/anonymous-traffic.js";
const fixture=()=>{const sent=[];const b={location:{href:"https://benoitlub.github.io/blacklace-echo/island/"},navigator:{},get localStorage(){throw Error("no storage access")},get sessionStorage(){throw Error("no storage access")},fetch:(url,opts)=>{sent.push({url,...opts});return Promise.resolve({ok:true,json:async()=>({entries:2})})}};return {b,sent}};
test("entrance is counted once without approval, cookies or metadata",async()=>{
 const {b,sent}=fixture();
 assert.equal(allowed(b),true);
 await count("island/entry",b);await count("island/entry",b);
 for(const name of ["max/radio-on","refuge/dialogue","qa/probe","arbitrary text"])count(name,b);
 assert.equal(sent.length,1);assert.equal(sent[0].body,"island/entry");assert.equal(sent[0].credentials,"omit");assert.equal(sent[0].referrerPolicy,"no-referrer");
 assert.equal(await readEntranceTotal(b),2);assert.equal(sent[1].method,"GET");assert.equal(formatEntranceTotal(2),"0002");
 assert.equal(formatEntranceTotal(0),"0000");assert.equal(formatEntranceTotal(null),"—");
});
test("QA in shell and iframe, GPC and DNT block writes, without storage",()=>{
 const {b,sent}=fixture();const {b:child}=fixture();child.parent=b;
 b.location.href+="?qa=1";assert.equal(qaMode(b),true);assert.equal(qaMode(child),true);
 count("island/entry",b);count("island/entry",child);
 b.location.href="https://benoitlub.github.io/blacklace-echo/island/";
 b.navigator.doNotTrack="1";count("island/entry",b);
 b.navigator.doNotTrack="0";b.navigator.globalPrivacyControl=true;count("island/entry",b);
 assert.equal(sent.length,0);
});
test("a failed read is visibly unavailable, never a fabricated zero",async()=>{
 const {b}=fixture();b.fetch=async()=>({ok:false});
 assert.equal(await readEntranceTotal(b),null);assert.equal(formatEntranceTotal(null),"—");
});
