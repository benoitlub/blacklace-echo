import {test} from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,receiverAt,createShadowClock,renderRotasShadowFrame,mountRotasShadow} from '../public/rotas-spatial-light.mjs';
const frame=(state)=>renderRotasShadowFrame(new Uint8ClampedArray(WIDTH*HEIGHT*4),state);
const alpha=(data)=>data.filter((_,i)=>i%4===3);
test('registered receiver classes and protected foreground',()=>{
  assert.equal(receiverAt(.035,.31).material,'water');
  assert.equal(receiverAt(.53,.29).material,'facade');
  assert.equal(receiverAt(.62,.67).material,'ground');
  assert.equal(receiverAt(.5,.97),null);
  assert.equal(receiverAt(.98,.92),null);
});
test('night transparent and moving daylight bounded',()=>{
  assert.ok(alpha(frame({night:true})).every(x=>x===0));
  const a=alpha(frame({travel:15,cover:1.5})),b=alpha(frame({travel:40,cover:1.5}));
  assert.ok(a.some(x=>x>20));assert.ok(a.every(x=>x<=62));
  assert.notDeepEqual(a,b);
  assert.ok(alpha(frame({travel:15,cover:.24})).reduce((a,b)=>a+b,0)<a.reduce((a,b)=>a+b,0));
});
test('same time and weather produces identical frame, wrap continuous',()=>{
  assert.deepEqual(frame({travel:25}),frame({travel:25}));
  assert.deepEqual(frame({travel:0}),frame({travel:240}));
});
test('clock is frame-rate independent and reverses smoothly',()=>{
  const now=Date.UTC(2026,0,1),a=createShadowClock(now),b=createShadowClock(now);
  a.advance(now+1000,{sky:'retour'});b.advance(now+1000,{sky:'retour'});
  for(let i=2;i<=10;i++)a.advance(now+i*1000,{sky:'retour'});
  const va=a.advance(now+10000,{sky:'retour'}),vb=b.advance(now+10000,{sky:'retour'});
  assert.ok(Math.abs(va.travel-vb.travel)<1e-8);
  assert.ok(va.speed<0);
});

test('mount redraws without input, clears at night and reduced-motion, cancels on destroy',()=>{
  let next, cancelled=false, paints=0, clears=0, motion={sky:'cumulus'}, reduced={matches:false};
  const globals={document:globalThis.document,matchMedia:globalThis.matchMedia,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
  try {
    globalThis.document={hidden:false};globalThis.matchMedia=()=>reduced;
    globalThis.requestAnimationFrame=fn=>{next=fn;return 7};
    globalThis.cancelAnimationFrame=id=>{assert.equal(id,7);cancelled=true};
    const context={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:()=>paints++,clearRect:()=>clears++};
    const canvas={dataset:{},getContext:()=>context};
    const c=mountRotasShadow(canvas,{getMotion:()=>motion});
    assert.equal(paints,1);next(160);assert.equal(paints,2);
    motion={...motion,night:true};next(320);assert.equal(canvas.dataset.cloudShadow,'off');assert.equal(clears,1);
    motion={...motion,night:false};next(480);assert.equal(canvas.dataset.cloudShadow,'on');
    reduced.matches=true;next(640);assert.equal(canvas.dataset.cloudShadow,'off');
    c.destroy();assert.ok(cancelled);assert.equal(clears,2);
  } finally {Object.assign(globalThis,globals);}
});
