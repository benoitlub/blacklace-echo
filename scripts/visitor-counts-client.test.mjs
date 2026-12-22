import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, count, installSettings, qaMode } from "../public/anonymous-traffic.js";
const KEY="blacklace-anonymous-counts-opt-in";
const store=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
const fixture=()=>{const sent=[];const b={location:{href:"https://benoitlub.github.io/blacklace-echo/island/"},navigator:{},localStorage:store(),sessionStorage:store(),fetch:(url,opts)=>{sent.push({url,...opts});return Promise.resolve()}};return {b,sent}};
test("no opt-in, DNT and GPC never send; request contains only fixed event",()=>{
 const {b,sent}=fixture();
 count("island/entry",b);assert.equal(sent.length,0);
 b.localStorage.setItem(KEY,"yes");b.navigator.doNotTrack="1";
 count("max/radio-on",b);assert.equal(sent.length,0);
 b.navigator.doNotTrack="0";b.navigator.globalPrivacyControl=true;
 count("max/radio-on",b);assert.equal(sent.length,0);
 b.navigator.globalPrivacyControl=false;
 count("arbitrary text",b);count("qa/probe",b);assert.equal(sent.length,0);
 count("max/radio-on",b);
 assert.equal(sent.length,1);assert.equal(sent[0].body,"max/radio-on");assert.equal(sent[0].credentials,"omit");assert.equal(sent[0].referrerPolicy,"no-referrer");
});
test("QA suppression stays in the same tab, not in ordinary storage",()=>{
 const {b,sent}=fixture();b.localStorage.setItem(KEY,"yes");b.location.href+="?qa=1";
 assert.equal(qaMode(b),true);assert.equal(allowed(b),false);count("max/cocktail",b);
 b.location.href="https://benoitlub.github.io/blacklace-echo/map";
 assert.equal(allowed(b),false);count("max/cocktail",b);assert.equal(sent.length,0);
 assert.equal(b.localStorage.getItem(KEY),"yes");
});
test("entry counted once; checkbox may be revoked without any identity",()=>{
 const {b,sent}=fixture();const listeners={};class Input{checked=false;disabled=false;addEventListener(k,v){listeners[k]=v}};
 b.HTMLInputElement=Input;const input=new Input();const doc={querySelector:s=>s==="#bl-anon-opt-in"?input:null};
 installSettings(doc,b,()=>count("island/entry",b));assert.equal(input.checked,false);
 input.checked=true;listeners.change();count("island/entry",b);assert.equal(sent.length,1);
 input.checked=false;listeners.change();assert.equal(allowed(b),false);
 count("max/cocktail",b);assert.equal(sent.length,1);
});
