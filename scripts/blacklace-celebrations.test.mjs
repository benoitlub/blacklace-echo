import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activeBlacklaceEvent,activeCarnivalEvent,getAnnouncement,celebrations,carnival} from '../public/blacklace-events.mjs';
test('Owner-approved Paris times are exact UTC instants; windows do not leak',()=>{
 assert.equal(celebrations.length,4);
 const [first,second]=celebrations;
 assert.equal(new Date(first.startMs).toISOString(),'2026-12-31T21:00:00.000Z');
 assert.equal(new Date(second.startMs).toISOString(),'2026-12-31T22:59:00.000Z');
 for(const event of celebrations){
  assert.equal(activeBlacklaceEvent(event.startMs-1),null);
  assert.equal(activeBlacklaceEvent(event.startMs),event);
  assert.equal(activeBlacklaceEvent(event.endMs-1),event);
  assert.equal(activeBlacklaceEvent(event.endMs),null);
 }
 assert.equal(activeBlacklaceEvent(NaN),null);
});
test('Announcements start at midnight on 26 and expire after last window',()=>{
 const start=Date.parse('2026-12-25T23:00:00Z');
 assert.equal(getAnnouncement(start-1),null);
 assert.deepEqual(getAnnouncement(start).slots.map(x=>x.timeLabel),['22h00','23h59']);
 assert.deepEqual(getAnnouncement(celebrations[0].endMs).slots.map(x=>x.timeLabel),['23h59']);
 assert.equal(getAnnouncement(celebrations[1].endMs),null);
});

test('The parade has an independent, bounded window and drops from the announcement',()=>{
 assert.equal(new Date(carnival.startMs).toISOString(),'2026-12-31T19:30:00.000Z');
 assert.equal(activeCarnivalEvent(carnival.startMs-1),null);
 assert.equal(activeCarnivalEvent(carnival.startMs),carnival);
 assert.equal(activeCarnivalEvent(carnival.endMs),null);
 assert.equal(activeBlacklaceEvent(carnival.startMs),null);
 assert.equal(getAnnouncement(carnival.startMs).carnival,carnival);
 assert.equal(getAnnouncement(carnival.endMs).carnival,undefined);
});

test('The 2027 edition announces only its two fireworks and crosses midnight in Paris',()=>{
 const at = iso => Date.parse(iso);
 const opening = at('2027-12-26T00:00:00+01:00');
 assert.equal(getAnnouncement(opening - 1), null);
 const listing = getAnnouncement(opening);
 assert.equal(listing.dayLabel, '31 décembre 2027');
 assert.equal(listing.venue, 'Plage de Max Liberty');
 assert.equal(listing.carnival, undefined);
 assert.deepEqual(listing.slots.map(e => [e.label,e.startMs,e.endMs]), [
  ['Naissance du Feuch',at('2027-12-31T22:00:00+01:00'),at('2027-12-31T22:01:30+01:00')],
  ['Passage en 2028',at('2027-12-31T23:59:00+01:00'),at('2028-01-01T00:01:00+01:00')]
 ]);
 assert.equal(listing.posterPath,'assets/events/feux-du-31-2027.svg');
 const midnight = at('2028-01-01T00:00:00+01:00');
 assert.equal(activeBlacklaceEvent(midnight).label,'Passage en 2028');
 assert.equal(getAnnouncement(midnight).posterPath,'assets/events/feux-du-31-2027-minuit.svg');
 assert.equal(getAnnouncement(midnight + 60000),null);
});
