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
test("local timestamp suppresses duplicate 24-hour sessions, including reloads; no marker sent",async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const sent=[];const browser=()=>({location:{href:"https://benoitlub.github.io/blacklace-echo/island/"},navigator:{},localStorage:storage,fetch:(url,opts)=>{sent.push(opts);return Promise.resolve({ok:true})}});
 const t=1000000000;
 await count("island/entry",browser(),t);
 await count("island/entry",browser(),t+1000);
 await count("island/entry",browser(),t+86400000);
 assert.deepEqual(sent.map(s=>s.body),["island/entry","island/session","island/entry","island/entry","island/session"]);
 assert.equal(data.size,1);
 assert.ok(sent.every(s=>s.credentials==="omit"&&s.referrerPolicy==="no-referrer"));
});
test("failed session delivery releases its marker; denied storage never fabricates a session",async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const sent=[];const browser=()=>({location:{href:"https://benoitlub.github.io/blacklace-echo/island/"},navigator:{},localStorage:storage,fetch:(url,opts)=>{sent.push(opts.body);return Promise.resolve({ok:opts.body!=="island/session"})}});
 await count("island/entry",browser(),1000000);
 assert.equal(data.size,0);
 await count("island/entry",browser(),1001000);
 assert.deepEqual(sent,["island/entry","island/session","island/entry","island/session"]);
});
