import { createSpatialVoice, spatialTarget } from '../spatial-audio.js?v=studio-spatial-1';
// Loops, isolated footsteps and birds are synthesised for this walk.
let engine,master,enabled=true,layers={},cache={},sequence=0,chirp=1.2,activeMode=false
let hostAudio,sceneBus,disposed=false
try{if(window.parent!==window)hostAudio=parent.blacklaceSharedAudio;if(!hostAudio)enabled=sessionStorage.getItem('blacklace-audio')!=='off'}catch{}
const sources=new Set(),pending=new Map();let shore,shoreSource,shoreTarget={gain:0,pan:0,mode:'ambient'},waterfall,waterfallTarget=null;
const audible=()=>enabled&&!disposed&&(!hostAudio||sceneBus?.playing())
const tracks=['mer','vent','eau','pas0','pas1','pas2','pas3','chant0','chant1','chant2']
const soundURL=n=>new URL('son/'+n+'.mp3',import.meta.url)
function play(name,volume,rate,loop=false){
 if(!engine||!cache[name]||disposed)return
 const src=engine.createBufferSource(),gain=engine.createGain()
 gain.gain.value=volume;src.buffer=cache[name];src.playbackRate.value=rate
 src.loop=loop;src.connect(gain);
 if(name==='eau'&&loop){waterfall=createSpatialVoice(engine,master);src.disconnect();src.connect(waterfall.input);waterfall.apply(waterfallTarget??{gain:volume,pan:0,mode:'ambient'});}
 else gain.connect(master)
 sources.add(src);src.onended=()=>sources.delete(src)
 src.start()
 return gain
}
async function loadClip(name,url=soundURL(name)){
 if(cache[name])return cache[name];
 if(!pending.has(name))pending.set(name,fetch(url).then(r=>{if(!r.ok)throw Error('Piste indisponible '+name);return r.arrayBuffer()}).then(b=>engine.decodeAudioData(b)).then(c=>{if(!disposed)cache[name]=c;return c}).finally(()=>pending.delete(name)));
 return pending.get(name);
}
function startShore(){
 if(!engine||shore||shoreSource)return;
 shore=createSpatialVoice(engine,master);shore.apply(shoreTarget);
 loadClip('port-ocean',new URL('../assets/audio/ocean.ogg',import.meta.url)).then(buffer=>{
  if(disposed||!shore)return;const s=engine.createBufferSource();s.buffer=buffer;s.loop=true;s.connect(shore.input);sources.add(s);s.onended=()=>sources.delete(s);shoreSource=s;s.start();
 }).catch(()=>{shore?.disconnect();shore=null});
}
export function portSea(view,listener,screenX,reduced){
 // The port bus already exists for the footsteps. No independent context.
 shoreTarget=spatialTarget(view,listener,screenX,{reduced});if(hostAudio)hostAudio.nature.setSpatialOcean?.(shoreTarget);else shore?.apply(shoreTarget);
}
export function fallsSea(view,listener,screenX,reduced,level){
 waterfallTarget=spatialTarget(view,listener,screenX,{reduced,level});waterfall?.apply(waterfallTarget);
}
export function spatialSnapshot(){return {shore:hostAudio?hostAudio.nature.spatialOceanSnapshot?.()??null:shore?.snapshot()??null,waterfall:waterfall?.snapshot()??null,sourceCount:sources.size,shared:Boolean(hostAudio)}}
export function startSound(stepsOnly=false){
 if(!enabled||disposed)return
 try{
  activeMode=stepsOnly;
  if(!engine){
   if(hostAudio){
    sceneBus=hostAudio.createSceneBus?.()
    if(!sceneBus)return
    master=sceneBus.gain
    engine=master.context
   }else{
    engine=new (window.AudioContext||window.webkitAudioContext)()
    master=engine.createGain()
    master.connect(engine.destination)
   }
   master.gain.value=0
   // Only initialize the context here; individual media sources are idempotent.
  }
  tracks.forEach(async(name,i)=>{
   if(stepsOnly&&!name.startsWith('pas')&&!(stepsOnly==='falls'&&name==='eau'))return;
   if(cache[name]||pending.has(name))return;
   try{await loadClip(name);if(!disposed&&i<3&&!layers[name])layers[name]=play(name,0,1,true)}catch{/* missing stays silent */}
  });
  if(stepsOnly==='port'&&!hostAudio)startShore();
  if(!hostAudio&&engine.state!=='running')engine.resume().catch(()=>{})
  master.gain.setTargetAtTime(.73,engine.currentTime,.11)
  return true;
 }catch{}
}
export function toggle(){
 enabled=!enabled
 if(enabled)startSound(activeMode)
 else if(master)master.gain.setTargetAtTime(0,engine.currentTime,.045)
 return enabled
}
document.addEventListener('visibilitychange',()=>{
 if(!engine||hostAudio||disposed)return
 if(document.hidden)engine.suspend().catch(()=>{})
 else if(enabled)startSound(activeMode)
})
// The route may lower its own footsteps without changing the shared sound bus.
export function step(level=1){
 if(engine&&audible())play('pas'+(sequence++%4),(.52+Math.random()*.15)*Math.max(0,Math.min(1,level)),.91+Math.random()*.19)
}
export function environment(i,s,f,dt){
 if(!engine||!audible())return
 const target=[.53*s.sea*(1-.46*f),.099+s.birds*.067,i===4?.36+f*.23:0]
 for(let j=0;j<3;j++){
  const node=layers[tracks[j]]
  if(j===2){if(i!==4)fallsSea(null,null,null,false,0);}
  else if(node)node.gain.setTargetAtTime(target[j],engine.currentTime,.49)
 }
 chirp-=dt
 if(chirp<0){
  play('chant'+Math.floor(Math.random()*3),.05+.053*s.birds,.76+.34*Math.random())
  chirp=(3.6+Math.random()*5.5)/s.birds
 }
}
export function chime(base=523){
 if(!engine||!audible())return
 for(const [ratio,delay] of [[1,0],[1.5,.18],[2.003,.045]]){
  const osc=engine.createOscillator(),gain=engine.createGain(),now=engine.currentTime+delay
  osc.frequency.value=base*ratio
  osc.connect(gain);gain.connect(master)
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.047/ratio,now+.03)
  gain.gain.exponentialRampToValueAtTime(.0001,now+2.95)
  sources.add(osc);osc.onended=()=>sources.delete(osc)
  osc.start(now);osc.stop(now+3)
 }
}

window.addEventListener('pagehide',event=>{
 if(event.persisted||disposed)return
 disposed=true
 for(const source of sources){try{source.stop()}catch{}}
 sources.clear()
 shore?.disconnect();waterfall?.disconnect();
 if(sceneBus)sceneBus.release()
 else if(engine)engine.close().catch(()=>{})
})
