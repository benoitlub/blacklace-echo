import test from 'node:test';
import assert from 'node:assert/strict';
import {createFlock} from '../public/procedural-life/flock.mjs';
import {birdyShoal,noaButterflyHabitats,createShallowShoal,createButterflies} from '../public/procedural-life/habitats.mjs';

test('seeded fish school is deterministic, bounded and moves',()=>{
 const a=createFlock({count:20,seed:847}),b=createFlock({count:20,seed:847});
 const original=Array.from(a.positions);
 for(let i=0;i<1200;i++){a.step(.025);b.step(.025);}
 assert.deepEqual(a.positions,b.positions);assert.notDeepEqual(Array.from(a.positions),original);
 for(let i=0;i<a.positions.length;i++)assert.ok(Math.abs(a.positions[i])<=[22,7,12][i%3]);
});
test('native habitats keep fish away from foreground and Noa pool',()=>{
 assert.ok(birdyShoal.x>500&&birdyShoal.y>500);
 for(const p of birdyShoal.water)assert.ok(p[0]>=birdyShoal.x&&p[0]<=birdyShoal.x+birdyShoal.w&&p[1]>=birdyShoal.y&&p[1]<=birdyShoal.y+birdyShoal.h);
 assert.deepEqual(Object.keys(noaButterflyHabitats),['front','terrasse']);
 for(const habitat of Object.values(noaButterflyHabitats))for(const a of habitat)assert.ok(a.x-a.rx>0&&a.y-a.ry>0&&a.x+a.rx<240);
});
test('paused butterflies do not touch the renderer',()=>{
 const g=new Proxy({}, {get(){throw Error('renderer accessed');}});
 createButterflies(noaButterflyHabitats.front).draw(g,3,{active:false});
});
