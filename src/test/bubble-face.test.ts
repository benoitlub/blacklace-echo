import { describe,it,expect } from 'vitest';
import { faceViewOffset } from '../lib/bubble-face';
describe('relative face camera offsets',()=>{
 it('mirrors yaw and roll, but preserves the vertical direction',()=>{
   expect(faceViewOffset(.5,-.4,.5,true)).toEqual({yaw:32.5,pitch:-14,roll:-4});
   expect(faceViewOffset(.5,-.4,.5,false)).toEqual({yaw:-32.5,pitch:-14,roll:4});
 });
 it('centers and clamps invalid or extreme values',()=>{
   expect(faceViewOffset(0,0,0)).toEqual({yaw:0,pitch:0,roll:-0});
   expect(faceViewOffset(8,-5,Infinity)).toEqual({yaw:65,pitch:-35,roll:-0});
 });
});
