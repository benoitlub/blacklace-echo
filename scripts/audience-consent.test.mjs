import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY,LIFETIME,permitted,choice,saveChoice,clearAnalyticsCookies } from '../public/island-audience-policy.js';
const browser=()=>{
  const values=new Map();
  return {location:{href:'https://benoitlub.github.io/blacklace-echo/island/'},navigator:{},localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
};
test('explicit choice expires; default and invalid records deny',()=>{
  const b=browser(), t=1000;
  assert.equal(choice(b,t),null);assert.equal(saveChoice(b,'yes',t),true);assert.equal(choice(b,t),'yes');
  assert.equal(choice(b,t+LIFETIME),null);
  assert.equal(saveChoice(b,'no',t+5),true);assert.equal(choice(b,t+5),'no');
  b.localStorage.setItem(KEY,'corrupt');assert.equal(choice(b,t),null);
  b.localStorage.setItem(KEY,JSON.stringify({value:'yes',time:t+5}));assert.equal(choice(b,t),null);
});
test('only live island shell, never QA, GPC or DNT',()=>{
  const b=browser();assert.equal(permitted(b),true);
  b.navigator.globalPrivacyControl=true;assert.equal(permitted(b),false);delete b.navigator.globalPrivacyControl;
  b.navigator.doNotTrack='1';assert.equal(permitted(b),false);delete b.navigator.doNotTrack;
  b.location.href+='?qa=1';assert.equal(permitted(b),false);
  b.location.href='https://benoitlub.github.io/blacklace-echo/island/audience.html';assert.equal(permitted(b),false);
  b.location.href='http://localhost:8080/blacklace-echo/island/';assert.equal(permitted(b),false);
});
test('storage blocked: fail closed; clearing touches only dedicated cookie names',()=>{
  const b=browser();b.localStorage.setItem=()=>{throw Error('blocked')};assert.equal(saveChoice(b,'yes'),false);
  const deleted=[]; const d={get cookie(){return '_ga=other; blacklaceaudience_ga=ours; blacklaceaudience_ga_2YSBX0TC82=ours; game=keep'},set cookie(v){deleted.push(v)}};
  clearAnalyticsCookies(d);assert.equal(deleted.length,2);assert.ok(deleted.every(v=>v.includes('Path=/blacklace-echo/island/')&&v.startsWith('blacklaceaudience_')));
});
