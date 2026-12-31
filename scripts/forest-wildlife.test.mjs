import test from 'node:test';
import assert from 'node:assert/strict';
import {forestWildlifeScenes,forestWildlifeHabitat,coverProjection,seededWildlife,flightPoint} from '../public/coastal-walk/forest-wildlife.mjs';
test('only the two validated forest scenes, both real day and night',()=>{
 assert.deepEqual(forestWildlifeScenes,['sator','forest']);
 for(const scene of forestWildlifeScenes)for(const light of ['day','night']){
  const z=forestWildlifeHabitat(scene,light);assert.equal(z.eyes.length,2);
  assert.ok(z.eyes.some(v=>v.kind==='pair')&&z.eyes.some(v=>v.kind==='single'&&v.mask.length>3));
 }
 for(const scene of ['coast','waterfall','mangrove','refuge','rotas','furnace'])assert.equal(forestWildlifeHabitat(scene,'day'),null);
});
test('projection matches cover cropping and parallax, never fixed screen percentage',()=>{
 assert.deepEqual(coverProjection({left:0,top:0,width:400,height:800},1600,800,.5,.5),[200,400,1600,800]);
 assert.deepEqual(coverProjection({left:-15,top:3,width:400,height:800},1600,800,.5,.5),[185,403,1600,800]);
 assert.equal(coverProjection({left:0,top:0,width:10,height:10},0,0,.5,.5),null);
});
test('seeded per-visit variety and continuous hide/flight trajectory',()=>{
 const a=seededWildlife(5),b=seededWildlife(6),v=Array.from({length:20},a),w=Array.from({length:20},b);assert.notDeepEqual(v,w);assert.equal(new Set(v).size,20);
 const f={start:[.3,.5],control1:[.4,.4],control2:[.5,.4],end:[.6,.5],from:2,duration:4,hiding:true,initial:false};
 assert.deepEqual(flightPoint(f,2).point,f.start);assert.deepEqual(flightPoint(f,6).point,f.end);assert.equal(flightPoint(f,6).alpha,0);assert.equal(flightPoint(f,6).hidden,true);assert.ok(flightPoint(f,4).alpha>.99);
});

