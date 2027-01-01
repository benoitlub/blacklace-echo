import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto,createHash} from 'node:crypto';
import {activeFeuchFrequency,feuchFrequencyStageLight} from '../public/feuch-frequency-calendar.mjs';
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
test('scenography is nocturnal only on the active Plateau, not an island clock change',()=>{
 for(const iso of ['2026-12-30T16:30:00Z','2026-12-30T16:57:00Z','2027-07-14T15:30:00Z']){
  assert.equal(feuchFrequencyStageLight('celestial-plateau','day',date(iso)),'night');
  assert.equal(feuchFrequencyStageLight('celestial-plateau','night',date(iso)),'night');
  for(const scene of ['coast','observatory','volcanic-descent','furnace']){
   assert.equal(feuchFrequencyStageLight(scene,'day',date(iso)),'day');
   assert.equal(feuchFrequencyStageLight(scene,'night',date(iso)),'night');
  }
 }
 for(const iso of ['2026-12-30T16:29:59.999Z','2026-12-30T17:00:00Z']){
  assert.equal(feuchFrequencyStageLight('celestial-plateau','day',date(iso)),'day');
  assert.equal(feuchFrequencyStageLight('celestial-plateau','night',date(iso)),'night');
 }
});
const dir=new URL('../public/assets/audio/feuch-frequency/',import.meta.url);
const fixture=async (url,mutate=false)=>{const path=url.pathname.split('/').pop();const bytes=await readFile(new URL(path,dir));if(mutate&&path==='part-03.bin')bytes[0]^=1;return new Response(bytes)};
test('exact authorized MP3 byte assembly and hash',async()=>{
  const b=await fetchFestivalRecording({fetcher:url=>fixture(url),digest:webcrypto.subtle});
  assert.equal(b.byteLength,11395340);
  assert.equal(createHash('sha256').update(Buffer.from(b)).digest('hex'),'ab890f2023265e46ccb19709b068e443f288862d2a3ce1960bb81516a1efc4d4');
});
test('reject modified audio part',async()=>{await assert.rejects(fetchFestivalRecording({fetcher:url=>fixture(url,true),digest:webcrypto.subtle}),/altéré/)});
test('shared island host forwards festival commands without resuming muted audio',async()=>{
  const {createIslandSession}=await import('../public/island-session.js');
  const sent=[];
  const storage={getItem:()=> 'off',setItem(){}};
  const music={setFestivalSession:v=>sent.push(['session',v]),setFestivalApproach:v=>sent.push(['approach',v]),retryFestivalSession:()=>sent.push(['retry']),setRefugeVision(){},setArtifact(){},pause(){},resume(){},destroy(){}};
  const nature={pause(){},resume(){},destroy(){}};
  const host=createIslandSession(music,nature,{storage,hidden:()=>false});
  const event={id:'daily',startMs:0};
  host.shared.music.setFestivalSession(event);host.shared.music.setFestivalApproach(.35);host.shared.music.retryFestivalSession();host.leaveScene();
  assert.deepEqual(sent,[['session',event],['approach',.35],['retry'],['session',null]]);
  assert.equal(host.shared.playing,false);
});
