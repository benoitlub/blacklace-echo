import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto,createHash} from 'node:crypto';
import {activeFeuchFrequency} from '../public/feuch-frequency-calendar.mjs';
import {fetchFestivalRecording} from '../public/feuch-frequency-audio.mjs';
const date=s=>Date.parse(s);
test('Paris daily session: launch, exact start/end and summer time',()=>{
  assert.equal(activeFeuchFrequency(date('2026-12-29T16:30:00Z')),null);
  assert.equal(activeFeuchFrequency(date('2026-12-30T16:29:59.999Z')),null);
  const event=activeFeuchFrequency(date('2026-12-30T16:30:00Z'));
  assert.equal(event.startMs,date('2026-12-30T16:30:00Z'));
  assert.equal(event.endMs,date('2026-12-30T17:00:00Z'));
  assert.equal(activeFeuchFrequency(date('2026-12-30T16:44:21.123Z')).startMs,event.startMs);
  assert.ok(activeFeuchFrequency(date('2026-12-30T16:59:59.999Z')));
  assert.equal(activeFeuchFrequency(date('2026-12-30T17:00:00Z')),null);
  assert.equal(activeFeuchFrequency(date('2027-07-14T15:30:00Z')).startMs,date('2027-07-14T15:30:00Z'));
  assert.equal(activeFeuchFrequency(date('2027-07-14T16:00:00Z')),null);
  assert.equal(activeFeuchFrequency(NaN),null);
});
const dir=new URL('../public/assets/audio/feuch-frequency/',import.meta.url);
const fixture=async (url,mutate=false)=>{const path=url.pathname.split('/').pop();const bytes=await readFile(new URL(path,dir));if(mutate&&path==='part-03.bin')bytes[0]^=1;return new Response(bytes)};
test('exact authorized MP3 byte assembly and hash',async()=>{
  const b=await fetchFestivalRecording({fetcher:url=>fixture(url),digest:webcrypto.subtle});
  assert.equal(b.byteLength,11395340);
  assert.equal(createHash('sha256').update(Buffer.from(b)).digest('hex'),'ab890f2023265e46ccb19709b068e443f288862d2a3ce1960bb81516a1efc4d4');
});
test('reject modified audio part',async()=>{await assert.rejects(fetchFestivalRecording({fetcher:url=>fixture(url,true),digest:webcrypto.subtle}),/altéré/)});
