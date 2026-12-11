import { createIslandBands } from "./island-bands.js";

// Recorded music only. Missing tracks remain silent.
export function createIslandAudio(){
 try{if(window.parent!==window&&window.parent.blacklaceSharedAudio?.music)return window.parent.blacklaceSharedAudio.music;}catch{}
 let ctx,bus,stream,bands,active,desired=null,revision=0,closed=false,sceneTrack=null,effectTrack=null;
 const cache=new Map();
 // The credited recordings below are temporary matches. Specific compositions are tracked in the manifest.
 const tracks = {
  "port": [
    "space-ranger",
    "osmotic-memory"
  ],
  "rotas": [
    "space-ranger",
    "liquid-flame"
  ],
  "tea-interior": [
    "osmotic-memory",
    "osmotic-memory"
  ],
  "eye-interior": [
    "osmotic-memory",
    "space-ranger"
  ],
  "shop-interior": [
    "space-ranger",
    "liquid-flame"
  ],
  "max": [
    "liquid-flame",
    "space-ranger"
  ],
  "nikolas": [
    "trance-adventure",
    "trance-adventure"
  ],
  "feuch-institute": [
    "space-ranger",
    "osmotic-memory"
  ],
  "coast": [
    "space-ranger",
    "osmotic-memory"
  ],
  "coast-forest": [
    "osmotic-memory",
    "osmotic-memory"
  ],
  "sator": [
    "osmotic-memory",
    "liquid-flame"
  ],
  "forest": [
    "osmotic-memory",
    "space-ranger"
  ],
  "hanging-forest": [
    "osmotic-memory",
    "space-ranger"
  ],
  "refuge": [
    "osmotic-memory",
    "osmotic-memory"
  ],
  "gateway": [
    "space-ranger",
    "osmotic-memory"
  ],
  "cave": [
    "liquid-flame",
    "osmotic-memory"
  ],
  "waterfall": [
    "space-ranger",
    "osmotic-memory"
  ],
  "mangrove": [
    "liquid-flame",
    "osmotic-memory"
  ],
  "furnace": [
    "trance-adventure",
    "trance-adventure"
  ],
  "volcanic-descent": [
    "liquid-flame",
    "trance-adventure"
  ],
  "celestial-plateau": [
    "space-ranger",
    "osmotic-memory"
  ],
  "observatory": [
    "space-ranger",
    "osmotic-memory"
  ],
  "mushroom-garden": [
    "liquid-flame",
    "osmotic-memory"
  ],
  "lantern-path": [
    "space-ranger",
    "liquid-flame"
  ],
  "brumeux-library": [
    "osmotic-memory",
    "osmotic-memory"
  ],
  "underwater-cave": [
    "osmotic-memory",
    "osmotic-memory"
  ],
  "sator-hidden": [
    "osmotic-memory",
    "liquid-flame"
  ]
};
 async function load(name){if(!cache.has(name)){const p=fetch(new URL('assets/audio/'+name+'.ogg',import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing recording '+name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name)}
 function fadeOut(v){if(!v)return;const t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.5);try{v.s.stop(t+2.5)}catch{}}
 async function switchTrack(){if(!ctx||closed)return;const name=desired,token=++revision;if(active?.name===name)return;if(!name){fadeOut(active);active=null;return}try{const b=await load(name);if(closed||token!==revision)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(bus);s.onended=()=>{s.disconnect();g.disconnect()};s.start();g.gain.setTargetAtTime(.42,ctx.currentTime,.5);fadeOut(active);active={name,s,g};}catch(e){if(token===revision){fadeOut(active);active=null;}console.warn(e)}}
 return {sample(){return bands?.()},setScene(id,night=false){sceneTrack=tracks[id]?.[night?1:0]||null;const next=effectTrack||sceneTrack;if(next===desired)return;desired=next;void switchTrack()},setArtifact(profile){effectTrack=({feuch:'trance-adventure',belette:'osmotic-memory',sator:'osmotic-memory'})[profile]||null;const next=effectTrack||sceneTrack;if(next!==desired){desired=next;void switchTrack()}},async start({paused=false}={}){if(!ctx){ctx=new AudioContext();bus=ctx.createGain();stream=ctx.createMediaStreamDestination();bus.connect(stream);bus.connect(ctx.destination);bands=createIslandBands(ctx,bus);}if(paused)await ctx.suspend();else await ctx.resume();void switchTrack();return stream.stream},pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){closed=true;revision++;ctx?.close().catch(()=>{})}};
}
