import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spatialTarget,walkListener,anchors,createSpatialVoice} from '../public/spatial-audio.js';
test('distance changes level independently of gaze; mono and unknown geometry',()=>{
 const far=spatialTarget('waterfall',{u:.65,v:.8,approach:0},.2);
 const near=spatialTarget('waterfall',{u:.35,v:.29,approach:.45},.2);
 assert.ok(far.gain<near.gain);assert.equal(near.gain,.43);
 const turn=spatialTarget('waterfall',{u:.35,v:.29,approach:.45},.8);
 assert.equal(turn.gain,near.gain);assert.ok(turn.pan>0&&near.pan<0);
 assert.equal(spatialTarget('waterfall',{u:.35,v:.29,approach:.45},.8,{reduced:true}).pan,0);
 assert.equal(spatialTarget('unregistered',null,null,{level:.2}).gain,.2);
 assert.equal(spatialTarget('unregistered',null,null,{level:.2}).pan,0);
 assert.deepEqual(walkListener([[0,0],[1536,870]],.5),{u:.5,v:.5,approach:0});
 assert.deepEqual(anchors.waterfall.uv,[.35,.29]);
});
test('existing voice connected once, actual AudioParam APIs used, no new context',()=>{
 const writes=[],node=()=>({connect(n){return n},disconnect(){}});
 const param=(name)=>({value:0,setTargetAtTime(v,t,s){writes.push([name,v,t,s]);this.value=v}});
 const c={currentTime:3,state:'running',createGain(){return {...node(),gain:param('gain')}},createStereoPanner(){return {...node(),pan:param('pan')}}};
 const v=createSpatialVoice(c,node());v.apply({gain:.2,pan:.5,mode:'spatial'});
 assert.deepEqual(writes,[['gain',.2,3,.24],['pan',.5,3,.24]]);assert.equal(v.snapshot().actualPan,.5);
 v.apply({gain:.2,pan:.5,mode:'spatial'});assert.equal(writes.length,2);
});
