import { createIslandBands } from "./island-bands.js";
import { createRefugeAudioEffect } from "./refuge-audio-effects.js";

// Recorded music only. Missing tracks remain silent.
const seasonalRotas = (date = new Date()) => (date.getMonth() === 11 && date.getDate() >= 21) || (date.getMonth() === 0 && date.getDate() <= 6);
export function createIslandAudio(){
 try{if(window.parent!==window&&window.parent.blacklaceSharedAudio?.music)return window.parent.blacklaceSharedAudio.music;}catch{}
 let ctx,bus,stream,bands,active,desired=null,revision=0,closed=false,sceneTrack=null,effectTrack=null,quietScene=false, sceneId=null, refugeVision=null, refugeEffect=null;
 const cache=new Map();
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
 async function load(name){if(!cache.has(name)){const p=fetch(new URL('assets/audio/'+name+'.ogg',import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing recording '+name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name)}
 function fadeOut(v){if(!v)return;const t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.5);try{v.s.stop(t+2.5)}catch{}}
 async function switchTrack(){if(!ctx||closed)return;const name=desired,token=++revision;if(active?.name===name)return;if(!name){fadeOut(active);active=null;return}try{const b=await load(name);if(closed||token!==revision)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(bus);s.onended=()=>{s.disconnect();g.disconnect()};s.start();g.gain.setTargetAtTime(name === "rotas-noel" ? .16 : .42,ctx.currentTime,.5);fadeOut(active);active={name,s,g};}catch(e){if(token===revision){fadeOut(active);active=null;}console.warn(e)}}
 return {sample(){return bands?.()},setScene(id,night=false){sceneId=id;if(id!=='refuge'){refugeVision=null;refugeEffect?.select(null)}quietScene=['max','cafe-birdy','petit-port'].includes(id);if(bus){bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setValueAtTime(quietScene?0:1,ctx.currentTime)}sceneTrack=id==="rotas"&&seasonalRotas()?"rotas-noel":(tracks[id]?.[night?1:0]||null);const next=quietScene?null:(effectTrack==='roll-pending'?null:(effectTrack||sceneTrack));if(next===desired)return;desired=next;void switchTrack()},setRefugeVision(profile){refugeVision=sceneId==='refuge'?profile:null;refugeEffect?.select(refugeVision)},setArtifact(profile){effectTrack=({roll:'roll-pending',feuch:'liquid-flame',belette:'osmotic-memory',sator:'osmotic-memory'})[profile]||null;const next=quietScene?null:(effectTrack==='roll-pending'?null:(effectTrack||sceneTrack));if(next!==desired){desired=next;void switchTrack()}},async start({paused=false}={}){if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=quietScene?0:1;stream=ctx.createMediaStreamDestination();const output=ctx.createGain();refugeEffect=createRefugeAudioEffect(ctx,bus,output);refugeEffect.select(refugeVision);output.connect(stream);output.connect(ctx.destination);bands=createIslandBands(ctx,bus);}if(paused)await ctx.suspend();else await ctx.resume();void switchTrack();return stream.stream},pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){closed=true;revision++;ctx?.close().catch(()=>{})}};
}
