import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveIslandMotion,resolveSky,createCloudFront,skyProfiles} from '../public/island-ambience.js';

test('one sky crosses zones while local effects and time stay local',()=>{
 const updatedAt=new Date().toISOString();
 const payload={scope:'local',phase:'phase-feuch',zone:'rotas',sky:'retour',updatedAt};
 for(const place of ['rotas','coast','siestodrome']){
  const motion=resolveIslandMotion(payload,12,place);
  assert.equal(motion.sky,'retour');
  assert.equal(motion.night,false);
  assert.equal(motion.phase,place==='rotas'?'phase-feuch':'phase-signal');
 }
});
test('old, malformed, missing and stale decisions leave the sky moving',()=>{
 const now=Date.parse('2026-12-29T10:00:00Z');
 for(const record of [null,{}, {sky:'irise'}, {sky:'irise',updatedAt:'bad'},
  {sky:'toString',updatedAt:'2026-12-29 09:00:00'},{sky:'retour',updatedAt:'2026-12-29 04:00:00'}])
  assert.equal(resolveSky(record,now),'alize');
 assert.equal(resolveSky({sky:'irise',updatedAt:'2026-12-29 06:00:00'},now),'irise');
});
test('smooth reversal, coverage and iridescence do not reset position or age',()=>{
 const front=createCloudFront();
 for(const sky of Object.keys(skyProfiles)){
  const before=front.state.travel;
  front.select(sky);
  assert.equal(front.state.travel,before);
  for(let n=0;n<600;n++){
   const {travel,age}=front.state;
   front.advance(.05);
   assert.ok(Math.abs(front.state.travel-travel)<.07);
   assert.ok(front.state.age>age);
  }
  for(const key of ['speed','cover','iris'])assert.ok(Math.abs(front.state[key]-skyProfiles[sky][key])<.003);
  if(sky==='retour')assert.ok(front.state.travel<before);
 }
});
test('a clock front renews the sky without reactivating stale local effects',()=>{
 const record={scope:'local',phase:'phase-sator',zone:'rotas',updatedAt:'2026-01-01 00:00:00',
   sky:'irise',skySource:'aloisia-clock',skyUpdatedAt:new Date().toISOString()};
 const motion=resolveIslandMotion(record,17,'rotas');
 assert.equal(motion.phase,'phase-signal');
 assert.equal(motion.sky,'irise');
 assert.equal(resolveSky({...record,skyUpdatedAt:'invalid'}),'alize');
});
