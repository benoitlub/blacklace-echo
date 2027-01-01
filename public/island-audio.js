import { FESTIVAL_TRACK, fetchFestivalRecording } from "./feuch-frequency-audio.mjs";
import { createIslandBands } from "./island-bands.js";
import { createRefugeAudioEffect } from "./refuge-audio-effects.js";

// Recorded music only. Missing tracks remain silent.
export const FEUCHROLL_TRACK = 'feuchroll-roots-original';
const seasonalRotas = (date = new Date()) => (date.getMonth() === 11 && date.getDate() >= 21) || (date.getMonth() === 0 && date.getDate() <= 6);
// Restored from the previous credited programme. No new recordings or external streams.
const dayNight = ['space-ranger', 'osmotic-memory'];
const calm = ['osmotic-memory', 'osmotic-memory'];
const trance = ['trance-adventure', 'trance-adventure'];
const tracks = {
  port: dayNight, rotas: dayNight, coast: dayNight, 'coast-forest': dayNight,
  mangrove: dayNight, 'lantern-path': dayNight,
  sator: trance, 'sator-hidden': trance,
  forest: calm, refuge: calm, gateway: calm, cave: calm, waterfall: calm, institute: calm,
  'volcanic-descent': calm, 'brumeux-library': calm, 'underwater-cave': calm,
  'celestial-plateau': calm, 'mushroom-garden': calm, 'eye-interior': calm, 'hanging-forest': calm,
};
export function programmeTrack(id, night = false, date = new Date()) {
  if (id === 'rotas' && seasonalRotas(date)) return 'rotas-noel';
  return Object.hasOwn(tracks, id) ? tracks[id][night ? 1 : 0] : null;
}
export function createIslandAudio(){
 try{if(window.parent!==window&&window.parent.blacklaceSharedAudio?.music)return window.parent.blacklaceSharedAudio.music;}catch{}
 let ctx,bus,stream,bands,active,desired=null,revision=0,closed=false,sceneTrack=null,effectTrack=null,quietScene=false, sceneId=null, refugeVision=null, refugeEffect=null,mushroomPitch=1, festivalSession=null, festivalApproach=0;
 const cache=new Map();
 async function load(name){if(!cache.has(name)){const decode=extension=>fetch(new URL('assets/audio/'+name+'.'+extension,import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing recording '+name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));const p=name===FESTIVAL_TRACK?fetchFestivalRecording().then(b=>ctx.decodeAudioData(b)):name===FEUCHROLL_TRACK?decode('ogg').catch(()=>decode('mp3')):decode('ogg');cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name)}
 function fadeOut(v){if(!v)return;const t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.5);try{v.s.stop(t+2.5)}catch{}}
 async function switchTrack(){if(!ctx||closed)return;const name=desired,token=++revision;if(active?.name===name)return;if(!name){fadeOut(active);active=null;return}try{const b=await load(name);if(closed||token!==revision)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=mushroomPitch;g.gain.value=0;s.connect(g).connect(bus);s.onended=()=>{s.disconnect();g.disconnect()};s.start(0,name===FESTIVAL_TRACK&&festivalSession?Math.max(0,(Date.now()-festivalSession.startMs)/1000)%b.duration:0);g.gain.setTargetAtTime(name===FESTIVAL_TRACK?.12+.30*festivalApproach:name === "rotas-noel" ? .16 : name===FEUCHROLL_TRACK ? .34 : .42,ctx.currentTime,.5);fadeOut(active);active={name,s,g,startedAt:ctx.currentTime};}catch(e){if(token===revision){fadeOut(active);active=null;}console.warn(e)}}
 function musicEnabled(){return !quietScene||effectTrack===FEUCHROLL_TRACK}
 function selectTrack(){
  if(bus){const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setTargetAtTime(musicEnabled()?1:0,t,.08);}
  const next=effectTrack===FEUCHROLL_TRACK?effectTrack:quietScene?null:(sceneId==='celestial-plateau'&&festivalSession?FESTIVAL_TRACK:effectTrack||sceneTrack);
  if(next!==desired){desired=next;void switchTrack();}
 }
 return {
  sample(){return bands?.()},
  playbackSnapshot(){return {track:active?.name||null,desired,playing:ctx?.state==='running'&&Boolean(active),roll:effectTrack===FEUCHROLL_TRACK,pitch:mushroomPitch,actualPitch:active?.s.playbackRate.value??1,startedAt:active?.startedAt??null}},
  setScene(id,night=false){sceneId=id;if(id!=='celestial-plateau')festivalSession=null;if(id!=='refuge'){refugeVision=null;refugeEffect?.select(null)}
   quietScene=['max','cafe-birdy','petit-port','siestodrome'].includes(id);
   sceneTrack=programmeTrack(id,night);selectTrack();},
  setFestivalSession(event){const next=sceneId==='celestial-plateau'&&event&&Number.isFinite(event.startMs)?event:null;if((next?.id||null)===(festivalSession?.id||null))return;festivalSession=next;selectTrack()},
  retryFestivalSession(){if(desired===FESTIVAL_TRACK&&active?.name!==FESTIVAL_TRACK)void switchTrack()},
  setFestivalApproach(value){const next=Math.max(0,Math.min(1,Number(value)||0));if(Math.abs(next-festivalApproach)<.015)return;festivalApproach=next;if(active?.name===FESTIVAL_TRACK&&ctx)active.g.gain.setTargetAtTime(.12+.30*next,ctx.currentTime,.25)},
  setMushroomPitch(value){const next=Math.max(1,Math.min(1.15,Number(value)||1));if(next===mushroomPitch)return;mushroomPitch=next;if(active&&ctx){active.s.playbackRate.cancelScheduledValues(ctx.currentTime);active.s.playbackRate.setTargetAtTime(next,ctx.currentTime,.25)}},
  setRefugeVision(profile){refugeVision=sceneId==='refuge'?profile:null;refugeEffect?.select(refugeVision)},
  setArtifact(profile){effectTrack=({roll:FEUCHROLL_TRACK,feuch:'liquid-flame',belette:'osmotic-memory',sator:'osmotic-memory'})[profile]||null;selectTrack()},
  async start({paused=false}={}){if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=musicEnabled()?1:0;stream=ctx.createMediaStreamDestination();const output=ctx.createGain();refugeEffect=createRefugeAudioEffect(ctx,bus,output);refugeEffect.select(refugeVision);output.connect(stream);output.connect(ctx.destination);bands=createIslandBands(ctx,bus);}if(paused)await ctx.suspend();else await ctx.resume();void switchTrack();return stream.stream},
  pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){closed=true;revision++;ctx?.close().catch(()=>{})}
 };
}

