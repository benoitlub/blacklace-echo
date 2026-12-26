import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTimedRegistry,createAnnouncementProvider} from '../public/timed-event-registry.mjs';
const e=(id,startMs,endMs)=>({id,startMs,endMs,timeLabel:"18h",label:"Un autre événement"});
test('Other festivals reuse all timings, independent tracks may overlap',()=>{
 const other=e('festival-2030',100,200),talk=e('talk-2030',120,155);
 const registry=createTimedRegistry({festival:[other],talks:[talk]});
 assert.equal(registry.active('festival',120),other);
 assert.equal(registry.active('talks',120),talk);
 assert.equal(registry.active('festival',200),null);
 assert.equal(registry.active('unknown',120),null);
 assert.deepEqual(registry.remaining('unknown',120),[]);
 const campaign=createAnnouncementProvider(registry,{title:'Nouvelle fête',dayLabel:'2030',venue:'Un lieu',posterPath:'assets/events/nouveau.svg',startsMs:90,track:'festival',sideTracks:{talk:'talks'}});
 assert.equal(campaign(89),null);
 assert.equal(campaign(90).talk,talk);
 assert.equal(campaign(155).talk,undefined);
 assert.equal(campaign(200),null);
});
test('Reject duplicate IDs, overlapping same-track windows and invalid chronology',()=>{
 assert.throws(()=>createTimedRegistry({x:[e('x',10,20),e('y',19,21)]}));
 assert.throws(()=>createTimedRegistry({x:[e('x',10,20)],y:[e('x',30,40)]}));
 assert.throws(()=>createTimedRegistry({x:[e('x',20,10)]}));
});

test('The same campaign widget uses metadata and an optional late poster',()=>{
 const registry=createTimedRegistry({main:[e('first',100,110),e('later',120,130)]});
 const campaign=createAnnouncementProvider(registry,{title:'Fête',subtitle:'Deux créneaux',dayLabel:'2030',venue:'Un lieu',posterPath:'assets/events/full.svg',latePosterPath:'assets/events/late.svg',startsMs:90,track:'main'});
 assert.equal(campaign(100).subtitle,'Deux créneaux');assert.equal(campaign(100).posterPath,'assets/events/full.svg');
 assert.equal(campaign(110).posterPath,'assets/events/late.svg');assert.equal(campaign(130),null);
});
