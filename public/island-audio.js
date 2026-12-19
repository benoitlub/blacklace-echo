import { createIslandBands } from "./island-bands.js";

// Recorded music only. Missing tracks remain silent.
export function createIslandAudio(){
 try{if(window.parent!==window&&window.parent.blacklaceSharedAudio?.music)return window.parent.blacklaceSharedAudio.music;}catch{}
 let roll=null, ctx,bus,stream,bands,active,desired=null,revision=0,closed=false,sceneTrack=null,effectTrack=null,quietScene=false;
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
 function riddim(recipe){
 const bpm=[76,68,94,80,74,62,100,72,78][recipe]||76, beat=60/bpm, rate=ctx.sampleRate, len=Math.round(beat*16*rate), b=ctx.createBuffer(1,len,rate), a=b.getChannelData(0);
 const roots=[55,55,65.406,49]; const tau=2*Math.PI;
 for(let i=0;i<len;i++){const t=i/rate, pos=t/beat, bar=Math.floor(pos/4)%4, p=pos%4, u=(p%1)*beat, off=((p+.5)%1)*beat, bassT=(p%2)*beat, f=roots[bar]; 
 const bass=.22*Math.sin(tau*f*bassT)*Math.exp(-bassT*3);
 const kick=(Math.floor(p)===2?.32:0)*Math.sin(tau*(48*u+2*(1-Math.exp(-u*30))))*Math.exp(-u*22);
 const chord=.065*(Math.sin(tau*f*4*off)+Math.sin(tau*f*5*off)+Math.sin(tau*f*6*off))*Math.exp(-off*35);
 const hat=.018*Math.sin(i*12.9898)*Math.exp(-u*65);
 const echo=recipe===0||recipe===4?.025*Math.sin(tau*f*8*u)*Math.exp(-u*9):0;
 a[i]=bass+kick+chord+hat+echo;
 }return b;
 }
 async function load(name){if(name.startsWith('roll:'))return riddim(Number(name.split(':')[1]));if(!cache.has(name)){const p=fetch(new URL('assets/audio/'+name+'.ogg',import.meta.url)).then(r=>{if(!r.ok)throw Error('Missing recording '+name);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name)}
 function fadeOut(v){if(!v)return;const t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.5);try{v.s.stop(t+2.5)}catch{}}
 async function switchTrack(){if(!ctx||closed)return;const name=desired,token=++revision;if(active?.name===name)return;if(!name){fadeOut(active);active=null;return}try{const b=await load(name);if(closed||token!==revision)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(bus);s.onended=()=>{s.disconnect();g.disconnect()};s.start(0,name.startsWith('roll:')&&roll?Math.max(0,(Date.now()-roll.started)/1000)%b.duration:0);g.gain.setTargetAtTime(.42,ctx.currentTime,.5);fadeOut(active);active={name,s,g};}catch(e){if(token===revision){fadeOut(active);active=null;}console.warn(e)}}
 return {setRoll(value){roll=value;const next=roll?'roll:'+roll.recipe:quietScene?null:(effectTrack||sceneTrack);if(next!==desired){desired=next;void switchTrack()}},sample(){return bands?.()},setScene(id,night=false){quietScene=id==='max';sceneTrack=tracks[id]?.[night?1:0]||null;const next=roll?'roll:'+roll.recipe:quietScene?null:(effectTrack||sceneTrack);if(next===desired)return;desired=next;void switchTrack()},setArtifact(profile){effectTrack=({feuch:'liquid-flame',belette:'osmotic-memory',sator:'osmotic-memory'})[profile]||null;const next=roll?'roll:'+roll.recipe:quietScene?null:(effectTrack||sceneTrack);if(next!==desired){desired=next;void switchTrack()}},async start({paused=false}={}){if(!ctx){ctx=new AudioContext();bus=ctx.createGain();stream=ctx.createMediaStreamDestination();bus.connect(stream);bus.connect(ctx.destination);bands=createIslandBands(ctx,bus);}if(paused)await ctx.suspend();else await ctx.resume();void switchTrack();return stream.stream},pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){closed=true;revision++;ctx?.close().catch(()=>{})}};
}
