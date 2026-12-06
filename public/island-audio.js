// Recorded music only. Missing tracks remain silent.
export function createIslandAudio(){
 try{if(window.parent!==window&&window.parent.blacklaceSharedAudio?.music)return window.parent.blacklaceSharedAudio.music;}catch{}
 let ctx,bus,stream,active,desired=null,revision=0,closed=false,sceneTrack=null,effectTrack=null;
 const cache=new Map();
 const tracks={}; // Nature-first until curated recordings are approved.
 async function load(name){if(!cache.has(name)){const p=fetch(new URL('assets/audio/'+name+'.ogg',import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing recording '+name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name)}
 function fadeOut(v){if(!v)return;const t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.5);try{v.s.stop(t+2.5)}catch{}}
 async function switchTrack(){if(!ctx||closed)return;const name=desired,token=++revision;if(active?.name===name)return;if(!name){fadeOut(active);active=null;return}try{const b=await load(name);if(closed||token!==revision)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(bus);s.start();g.gain.setTargetAtTime(.65,ctx.currentTime,.5);fadeOut(active);active={name,s,g};}catch(e){if(token===revision){fadeOut(active);active=null;}console.warn(e)}}
 return {setScene(id,night=false){sceneTrack=tracks[id]?.[night?1:0]||null;const next=effectTrack||sceneTrack;if(next===desired)return;desired=next;void switchTrack()},setArtifact(profile){effectTrack=null;const next=effectTrack||sceneTrack;if(next!==desired){desired=next;void switchTrack()}},async start({paused=false}={}){if(!ctx){ctx=new AudioContext();bus=ctx.createGain();stream=ctx.createMediaStreamDestination();bus.connect(stream);bus.connect(ctx.destination);}if(paused)await ctx.suspend();else await ctx.resume();void switchTrack();return stream.stream},pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){closed=true;revision++;ctx?.close().catch(()=>{})}};
}
