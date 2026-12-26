import assert from 'node:assert/strict';
import test from 'node:test';
import { measureHeadPose, relativeHeadPose } from '../public/face-parallax.js';
const landmark=(x=.5,y=.52,tilt=0)=>{
 const f=[];f[33]={x:.35,y:.42-tilt};f[263]={x:.65,y:.42+tilt};f[1]={x,y};return f;
};
test('neutral orientation yields zero and missing face is ignored',()=>{
 const n=measureHeadPose(landmark(),4/3);
 assert.deepEqual(relativeHeadPose(n,n),{x:0,y:0,roll:0});
 assert.equal(measureHeadPose([]),null);
});
test('unmirrored selfie nose movement to left/up yields positive look yaw/pitch, and tilt is detected',()=>{
 const n=measureHeadPose(landmark(),4/3);
 const p=relativeHeadPose(n,measureHeadPose(landmark(.44,.48,.015),4/3));
 assert.ok(p.x>0&&p.y>0&&p.roll>0,JSON.stringify(p));
 const q=relativeHeadPose(n,measureHeadPose(landmark(.56,.56,-.015),4/3));
 assert.ok(q.x<0&&q.y<0&&q.roll<0,JSON.stringify(q));
});
