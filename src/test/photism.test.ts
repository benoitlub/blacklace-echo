import {describe,it,expect} from 'vitest';
import {photismFrame} from '../../public/photism-engine.js';
import {BAG_KEY,createCollectionSession} from '../../public/collection-session.js';
describe('Photism',()=>{
 it('responds smoothly to real bands and switches off immediately',()=>{
  const a=photismFrame({bass:1,mid:1,treble:1},1);
  expect(a.bass).toBeGreaterThan(0);expect(a.bass).toBeLessThan(1);
  expect(a.spark).toBeGreaterThan(0);expect(photismFrame({},0,a).warp).toBe(0);
 });
 it('three distinct virtual mushrooms trigger trance, calm and expiry reset it',()=>{
  let t=1000;let bag=JSON.stringify(Object.fromEntries(['a','b','c'].map(k=>[k,{name:k,kind:'mushroom'}])));
  const session=createCollectionSession({storage:{getItem:k=>k===BAG_KEY?bag:null,setItem:(_,v)=>{bag=v}},now:()=>t});
  session.use('a');session.use('b');expect(session.snapshot().trance).toBe(false);
  session.use('c');expect(session.snapshot().trance).toBe(true);
  t+=90001;expect(session.snapshot().trance).toBe(false);
 });
});