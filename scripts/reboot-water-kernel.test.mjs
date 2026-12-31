import test from 'node:test';
import assert from 'node:assert/strict';
import {poolWaterTuning,ripplePoolPixel,sampleMaskedPixel} from '../public/procedural-life/water-ripple.mjs';
import {coastalNightGain} from '../public/coastal-walk/night-softness.mjs';
const original={ax:.116,ay:.176,bx:.054,by:.158,dx1:1.02,dx2:.53,dy1:1.2,dy2:.50,light:25};
test('Noa V4.1 pool defaults remain pixel-identical',()=>{
 assert.deepEqual(poolWaterTuning,original);
 const W=60,H=60,pixels=Uint8ClampedArray.from({length:W*H*4},(_,i)=>(i*31+Math.floor(i/17)*11)%256);
 for(const t of [0,.45,4.2,19.5])for(const x of [3,20,45])for(const y of [5,23,48]){
  const i=(y*W+x)*4,ref=Uint8ClampedArray.from(pixels),actual=Uint8ClampedArray.from(pixels),fade=.82,limit=.64;
  const a=x*original.ax+y*original.ay-t*2+Math.sin(x*.031-y*.025)*.8,b=x*original.bx-y*original.by+t*1.45;
  sampleMaskedPixel(pixels,W,H,x,y,(Math.sin(a)*original.dx1+Math.sin(b)*original.dx2)*fade,(Math.cos(b)*original.dy1+Math.sin(a)*original.dy2)*fade,limit,ref,i);
  const light=(Math.max(0,Math.cos(a)*Math.cos(b))**5)*fade*(.2+.8*(ref[i]+ref[i+1]+ref[i+2])/765)*original.light;
  ref[i]=Math.min(255,ref[i]+light*.67);ref[i+1]=Math.min(255,ref[i+1]+light);ref[i+2]=Math.min(255,ref[i+2]+light*.92);
  ripplePoolPixel(pixels,W,H,x,y,t,fade,limit,actual,i);
  assert.deepEqual(actual.slice(i,i+4),ref.slice(i,i+4));
 }
});
test('softness restricted to the two requested night detours',()=>{
 for(const id of ['mangrove-inner','sator-hidden']){assert.equal(coastalNightGain(id,'night'),.31);assert.equal(coastalNightGain(id,'day'),1)}
 for(const id of ['waterfall','mangrove','sator','forest','coast','celestial-plateau'])assert.equal(coastalNightGain(id,'night'),1)
});
