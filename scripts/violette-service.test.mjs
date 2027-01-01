import test from 'node:test';
import assert from 'node:assert/strict';
import {VIOLETTE_WIDTH as W,VIOLETTE_HEIGHT as H,VIOLETTE_ATLAS_SIZE,POSES,CUP,SERVICE_DURATION,violetteAt,violetteBounds,occlusionsFor,streamOrigin,paintViolette} from '../src/components/world/violette-service.mjs';
const sample=t=>violetteAt(t,{served:true});
test('all atlas poses fit the approved image; idle is exactly at the counter',()=>{
 for(const p of POSES){assert(p.x>=0&&p.y>=0&&p.x+p.w<=VIOLETTE_ATLAS_SIZE[0]&&p.y+p.h<=VIOLETTE_ATLAS_SIZE[1]);}
 const a=violetteAt(100);assert.equal(a.pose,0);assert.equal(a.x,1472);assert.equal(a.stage,'welcome');assert.equal(a.bob,0);
});
test('the existing cup triggers a bounded, one-shot sequence of poses',()=>{
 assert.equal(sample(2).stage,'carry');assert.equal(sample(8).pose,2);assert.equal(sample(10).stage,'served');assert.equal(sample(900).t,SERVICE_DURATION);
 for(let t=0;t<=12;t+=.025){const s=sample(t),b=violetteBounds(s);assert(b.x>=0&&b.y>=0&&b.x+b.w<=W&&b.y+b.h<=H);assert(s.flow>=0&&s.flow<=1);}
 assert.equal(sample(NaN).t,0);
});
test('service stream is anchored to the fixed cup, without a moving target',()=>{
 assert.deepEqual(CUP,{x:757.5,y:647.5});assert.equal(sample(6).flow,0);assert.equal(sample(10).flow,0);
 const s=sample(8);const start=streamOrigin(s);assert(s.flow>.9);assert(Math.abs(start.x-CUP.x)<8);assert(start.y<CUP.y&&start.y>CUP.y-120);
});
test('reduced motion is static and never draws a stream',()=>{
 assert.equal(violetteAt(0,{served:false,reduced:true}).stage,'welcome');const a=violetteAt(0,{served:true,reduced:true});assert.equal(a.t,12);assert.equal(a.stage,'served');assert.equal(a.flow,0);assert.equal(a.bob,0);
});
test('furniture masks use native coordinates, including counter-chair overlap during exit',()=>{
 assert.deepEqual(occlusionsFor(1472),['counter']);assert.deepEqual(occlusionsFor(1250),['counter','chair']);assert.deepEqual(occlusionsFor(1100),['chair']);assert.deepEqual(occlusionsFor(763),['table']);
});
test('renderer draws only atlas pixels, erases local furniture and never paints a background',()=>{
 const calls=[];let state='source-over';const ctx=new Proxy({}, {get(target,key){if(key==='globalCompositeOperation')return state;return(...args)=>calls.push([key,state,...args]);},set(target,key,value){if(key==='globalCompositeOperation')state=value;return true;}});
 const atlas={id:'approved'},paths={counter:{id:'counter'},chair:{id:'chair'},table:{id:'table'}};
 paintViolette(ctx,atlas,paths,sample(8));
 assert.deepEqual(calls[0],['clearRect','source-over',0,0,W,H]);const draws=calls.filter(c=>c[0]==='drawImage');assert.equal(draws.length,1);assert.equal(draws[0][2],atlas);assert(calls.some(c=>c[0]==='fill'&&c[1]==='destination-out'&&c[2]===paths.table));assert(calls.some(c=>c[0]==='quadraticCurveTo'&&c.at(-2)===CUP.x&&c.at(-1)===CUP.y-1.5));
});
