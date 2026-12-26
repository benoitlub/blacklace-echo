import assert from 'node:assert/strict';
import { sourceViewport } from '../public/loft-natasha/loft-living.js';
import { loftProfile } from '../public/loft-natasha/loft-profile.js';
const desk=sourceViewport(390,844,45,50),window=sourceViewport(390,844,71,50),land=sourceViewport(844,390,45,50);
assert(desk.left<650&&desk.right>900&&window.left>800&&window.right>1250);
assert(Math.abs(land.left)<1e-6&&Math.abs(land.right-1672)<1e-6);
assert.equal(loftProfile.nightMaster,null);
assert.deepEqual(loftProfile.maxOffset,[25,9]);
for(const [x,y] of [[9,12],[81,88]]){const v=sourceViewport(390,844,x,y);assert(v.left>=0&&v.right<=1672&&v.top>=0&&v.bottom<=941)}
console.log('PASS viewport bureau/baie portrait, paysage, bornes du master, source nocturne absente');
