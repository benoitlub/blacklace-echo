import { createIslandBands } from "./island-bands.js";
import { createRefugeAudioEffect } from "./refuge-audio-effects.js";

// Recorded music only. Missing tracks remain silent.
export const FEUCHROLL_TRACK = 'feuchroll-roots-original';
const seasonalRotas = (date = new Date()) => (date.getMonth() === 11 && date.getDate() >= 21) || (date.getMonth() === 0 && date.getDate() <= 6);
export function createIslandAudio(){
 try{if(window.parent!==window&&window.parent.blacklaceSharedAudio?.music)return window.parent.blacklaceSharedAudio.music;}catch{}
 let ctx,bus,stream,bands,active,desired=null,revision=0,closed=false,sceneTrack=null,effectTrack=null,quietScene=false, sceneId=null, refugeVision=null, refugeEffect=null,mushroomPitch=1;
 const cache=new Map();
 const FESTIVAL_PREVIEW='festival-ultramarine-local';
 const FESTIVAL_SHA='ab890f2023265e46ccb19709b068e443f288862d2a3ce1960bb81516a1efc4d4';
 let festivalBuffer=null,festivalApproach=0,festivalOffset=0,festivalRequest=0;
 function festivalGain(){return .12+.30*festivalApproach;}
 function targetGain(name){return name===FESTIVAL_PREVIEW?festivalGain():name==='rotas-noel'?.16:name===FEUCHROLL_TRACK?.34:.42;}
 // The credited recordings below are temporary matches. Specific compositions are tracked in the manifest.
 const tracks = {
  'brumeux-library': ['osmotic-memory', 'osmotic-memory'],
  'underwater-cave': ['osmotic-memory', 'osmotic-memory'],
  'sator-hidden': ['osmotic-memory', 'osmotic-memory'],
  'celestial-plateau': ['osmotic-memory', 'osmotic-memory'],
  'mushroom-garden': ['osmotic-memory', 'osmotic-memory'],
  'lantern-path': ['osmotic-memory', 'osmotic-memory'],
  'eye-interior': ['osmotic-memory', 'osmotic-memory'],
  'hanging-forest': ['osmotic-memory', 'osmotic-memory'],
  forest: ['osmotic-memory', 'osmotic-memory'],
  refuge: ['osmotic-memory', 'osmotic-memory'],
 };
 async function load(name){if(name===FESTIVAL_PREVIEW){if(!festivalBuffer)throw Error('Missing local festival recording');return festivalBuffer;}if(!cache.has(name)){const decode=extension=>fetch(new URL('assets/audio/'+name+'.'+extension,import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing recording '+name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));const p=name===FEUCHROLL_TRACK?decode('ogg').catch(()=>decode('mp3')):decode('ogg');cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name)}
 function fadeOut(v){if(!v)return;const t=ctx.currentTime;if(v.name===FESTIVAL_PREVIEW&&festivalBuffer)festivalOffset=(v.offset+Math.max(0,t-v.startedAt))%festivalBuffer.duration;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.5);try{v.s.stop(t+2.5)}catch{}}
 async function switchTrack(){if(!ctx||closed)return;const name=desired,token=++revision;if(active?.name===name)return;if(!name){fadeOut(active);active=null;return}try{const b=await load(name);if(closed||token!==revision)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=mushroomPitch;g.gain.value=0;s.connect(g).connect(bus);s.onended=()=>{s.disconnect();g.disconnect()};const offset=name===FESTIVAL_PREVIEW?festivalOffset:0;s.start(0,offset);g.gain.setTargetAtTime(targetGain(name),ctx.currentTime,.5);fadeOut(active);active={name,s,g,offset,startedAt:ctx.currentTime};}catch(e){if(token===revision){fadeOut(active);active=null;}console.warn(e)}}
 function musicEnabled(){return !quietScene||effectTrack===FEUCHROLL_TRACK}
 function selectTrack(){
  if(bus){const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(musicEnabled()?1:0,t,.08);}
  const next=effectTrack===FEUCHROLL_TRACK?effectTrack:quietScene?null:(sceneId==='celestial-plateau'&&festivalBuffer?FESTIVAL_PREVIEW:(effectTrack||sceneTrack));
  if(next!==desired){desired=next;void switchTrack();}
 }
 return {
  sample(){return bands?.()},
  async setFestivalPreviewFile(file){
   if(sceneId!=='celestial-plateau'||!ctx||!file||file.size!==11395340)throw Error('Sélectionne le MP3 Ultramarine original.');
   const ticket=++festivalRequest, bytes=await file.arrayBuffer();
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   if(digest!==FESTIVAL_SHA)throw Error('Ce fichier ne correspond pas au MP3 Ultramarine vérifié.');
   const decoded=await ctx.decodeAudioData(bytes);if(closed||ticket!==festivalRequest)return false;
   festivalBuffer=decoded;festivalOffset=0;selectTrack();return true;
  },
  setFestivalApproach(value){const next=Math.max(0,Math.min(1,Number(value)||0));if(Math.abs(next-festivalApproach)<.015)return;festivalApproach=next;if(active?.name===FESTIVAL_PREVIEW&&ctx){active.g.gain.cancelScheduledValues(ctx.currentTime);active.g.gain.setTargetAtTime(festivalGain(),ctx.currentTime,.18);}},
  clearFestivalPreview(){festivalRequest++;festivalBuffer=null;festivalOffset=0;selectTrack();},
  playbackSnapshot(){return {track:active?.name||null,desired,playing:ctx?.state==='running'&&Boolean(active),roll:effectTrack===FEUCHROLL_TRACK,pitch:mushroomPitch,actualPitch:active?.s.playbackRate.value??1,startedAt:active?.startedAt??null,offset:active?.offset??null,festivalGain:active?.name===FESTIVAL_PREVIEW?festivalGain():null}},
  setScene(id,night=false){sceneId=id;if(id!=='refuge'){refugeVision=null;refugeEffect?.select(null)}
   quietScene=['max','cafe-birdy','petit-port'].includes(id);
   sceneTrack=id==="rotas"&&seasonalRotas()?"rotas-noel":(tracks[id]?.[night?1:0]||null);selectTrack();},
  setMushroomPitch(value){const next=Math.max(1,Math.min(1.15,Number(value)||1));if(next===mushroomPitch)return;mushroomPitch=next;if(active&&ctx){active.s.playbackRate.cancelScheduledValues(ctx.currentTime);active.s.playbackRate.setTargetAtTime(next,ctx.currentTime,.25)}},
  setRefugeVision(profile){refugeVision=sceneId==='refuge'?profile:null;refugeEffect?.select(refugeVision)},
  setArtifact(profile){effectTrack=({roll:FEUCHROLL_TRACK,feuch:'liquid-flame',belette:'osmotic-memory',sator:'osmotic-memory'})[profile]||null;selectTrack()},
  async start({paused=false}={}){if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=musicEnabled()?1:0;stream=ctx.createMediaStreamDestination();const output=ctx.createGain();refugeEffect=createRefugeAudioEffect(ctx,bus,output);refugeEffect.select(refugeVision);output.connect(stream);output.connect(ctx.destination);bands=createIslandBands(ctx,bus);}if(paused)await ctx.suspend();else await ctx.resume();void switchTrack();return stream.stream},
  pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){closed=true;revision++;ctx?.close().catch(()=>{})}
 };
}
