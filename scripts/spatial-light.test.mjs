import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cloudShadow,materialLight} from '../public/spatial-light.mjs';
const clouds=[{x:0,y:0,height:100,radius:50,vx:2,opacity:.4}];
const sample={x:0,y:0,sun:[0,0,1],clouds};
test('shared coordinates give identical shadow',()=>assert.equal(cloudShadow(sample),cloudShadow({...sample})));
test('shadow follows signed travel',()=>{assert.equal(cloudShadow({...sample,x:20,travel:10}),cloudShadow(sample));assert.equal(cloudShadow({...sample,x:-20,travel:-10}),cloudShadow(sample));});
test('sun projection and distance',()=>{assert.equal(cloudShadow({...sample,x:-100,sun:[1,0,1]}),cloudShadow(sample));assert.equal(cloudShadow({...sample,x:100}),0);});
test('night and emissive surfaces unaffected',()=>{assert.equal(cloudShadow({...sample,night:true}),0);assert.equal(materialLight(.4,'sky'),1);assert.equal(materialLight(.4,'emissive'),1);assert.ok(materialLight(.4,'water')>materialLight(.4,'ground'));});
