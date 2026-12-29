import test from 'node:test';
import assert from 'node:assert/strict';
import {welcomeProgramme as buildProgramme} from '../src/port/welcome-programme.mjs';
import {getAnnouncement} from '../public/blacklace-events.mjs';
const welcomeProgramme=now=>buildProgramme(now,getAnnouncement);
test('official slots come from actual calendar and expire',()=>{
 const programme=welcomeProgramme(Date.parse('2026-12-29T21:00:00Z'));
 assert.deepEqual(programme.official.map(row=>row.time),['20h30','22h00','23h59']);
 assert.deepEqual(welcomeProgramme(Date.parse('2026-12-31T21:02:00Z')).official.map(row=>row.time),['23h59']);
 assert.deepEqual(welcomeProgramme(Date.parse('2027-01-01T00:01:00Z')).official,[]);
 assert.deepEqual(welcomeProgramme(Date.parse('2026-12-25T00:00:00Z')).official,[]);
});
test('festival proposal never implies confirmed date, live music, attendance or teleport',()=>{
 const data=welcomeProgramme(Date.parse('2026-12-29T21:00:00Z'));
 assert.match(data.next.status,/dates à confirmer/);
 assert.match(data.next.description,/48 heures.*en préparation/);
 assert.match(data.next.directions,/rond-point.*Max Liberty.*cascade.*Plateau Céleste/);
});

test('board remains available without the calendar or live feed',()=>{
 const result=buildProgramme(Date.now());
 assert.equal(result.officialAvailable,false);
 assert.equal(result.next.title,'Feuch Frequency');
});
