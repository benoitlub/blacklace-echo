import { createIslandBands } from './island-bands.js';
import { baySoundscape, bayWalkMix, makeDistantGulls, makeCourtyard, makeCourtyardWater } from './rotas-cote/bay-soundscape.js';

// The high coastal viewpoints use the same ocean recording at a distance,
// plus the existing synthetic wind and original, sparse synthetic sea-bird calls.
export const naturalSoundscapes = {
  port: { ocean: .29, birds: .10 },
  'porsa-quai': {ocean:.26,birds:.10},'porsa-rond': {ocean:.115,birds:.13},'porsa-plage': {ocean:.34,birds:.065},
  coast: { ocean: .29, birds: .08 },
  'bay-overlook': { ocean: .18, wind: .062, gulls: .088 },
  'bay-houses': { ocean: .21, wind: .046, gulls: .060 },
  'bay-return': { ocean: .21, wind: .041, gulls: .060 },
  'coast-forest': { ocean: .09, birds: .20 }, forest: { birds: .22 },
  'hanging-forest': { birds: .18 }, 'mushroom-garden': { birds: .14 },
  'lantern-path': { ocean: .11, birds: .07 }, rotas: { birds: .09 },
  'tea-interior': { birds: .035 }, max: { ocean: .11 }, sator: { birds: .12 },
  'sator-hidden': { birds: .09 }, institute: { ocean: .08 },
  refuge: { birds: .13 }, mangrove: { birds: .15, ocean: .06 },
};

export function createIslandNature() {
  try {
    if (window.parent !== window && window.parent.blacklaceSharedAudio?.nature) return window.parent.blacklaceSharedAudio.nature;
  } catch { /* use standalone playback */ }

  let context, bus, bands, initializing, closed = false, scene = 'port', night = false, intervention = 'phase-signal';
  let look = 0, birdX = .4, lastPan = Infinity, spatialOcean = null, bayProgress=0;
  const stepBuffers=new Map(), stepSources=new Set();
  let stepsLoading, footstepCount=0;
  const voices = new Map(), pending = new Map();
  function extraVoices() {
    if (!context || closed || !baySoundscape[scene]) return;
    const names=bayWalkMix(scene,bayProgress)?['wind','gulls','courtyard','water']:['wind','gulls'];
    for (const name of names) {
      if (!voices.has(name) && !pending.has(name)) {
        const task=load(name).catch(()=>{}).finally(()=>pending.delete(name));
        pending.set(name,task);
      }
    }
  }
  function prepareSteps(){
    if(!context||closed||!bayWalkMix(scene,bayProgress)||stepsLoading)return;
    stepsLoading=Promise.allSettled([0,1,2,3].map(async i=>{
      try{const response=await fetch(new URL('balade/son/pas'+i+'.mp3',import.meta.url));if(!response.ok)return;const buffer=await context.decodeAudioData(await response.arrayBuffer());if(!closed)stepBuffers.set(i,buffer);}catch{}
    }));
  }
  function stopSteps(){for(const source of stepSources){try{source.stop()}catch{}}stepSources.clear();}
  function update(levelsChanged = true) {
    if (!context || closed) return;
    const walk=bayWalkMix(scene,bayProgress);
    const levels = walk ?? naturalSoundscapes[scene] ?? {};
    const bay=baySoundscape[scene];
    for (const [name, { gain, pan, filter }] of voices) {
      const strength=intervention==='phase-feuch'&&name==='birds'?1.35:intervention==='phase-reboot'&&name==='ocean'?.68:intervention==='phase-sator'&&name==='birds'?.72:1;
      const positioned=scene==='petit-port'&&name==='ocean'?spatialOcean:null;
      const level = positioned?positioned.gain:night && name === 'birds' ? 0 : Math.min(.38,(levels[name] ?? 0)*strength)*(night&&name==='gulls'?.18:1);
      if (filter && name==='ocean' && levelsChanged) filter.frequency.setTargetAtTime(walk?.cutoff ?? bay?.cutoff ?? context.sampleRate/2, context.currentTime, .35);
      if (levelsChanged) gain.gain.setTargetAtTime(level, context.currentTime, positioned?.mode==='spatial'?.24:.55);
      const x = name === 'birds' ? birdX : name==='ocean' ? (walk?.seaPan??bay?.pan??-.4) : name==='gulls' ? (walk?.seaPan??bay?.pan??0)*.65 : (name==='courtyard'||name==='water') ? walk?.villagePan??0 : 0;
      pan.pan.setTargetAtTime(positioned?positioned.pan:Math.max(-1, Math.min(1, x - look * .45)), context.currentTime, .24);
    }
  }

  async function load(name) {
    let buffer;
    if (name==='gulls') buffer=makeDistantGulls(context);
    else if(name==='courtyard')buffer=makeCourtyard(context);
    else if(name==='water')buffer=makeCourtyardWater(context);
    else {
      const path=name==='wind'?'balade/son/vent.mp3':'assets/audio/'+name+'.ogg';
      const response=await fetch(new URL(path,import.meta.url));
      if(!response.ok) throw new Error(`Enregistrement indisponible : ${name}`);
      buffer=await context.decodeAudioData(await response.arrayBuffer());
    }
    if (closed) return;
    const source = context.createBufferSource(), gain = context.createGain(), pan = context.createStereoPanner();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    let filter;
    if (name==='ocean') {
      filter=context.createBiquadFilter();filter.type='lowpass';filter.Q.value=-3;
      filter.frequency.value=bayWalkMix(scene,bayProgress)?.cutoff??baySoundscape[scene]?.cutoff??context.sampleRate/2;
      source.connect(filter).connect(gain);
    }else if(name==='courtyard'||name==='water'){
      filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=name==='courtyard'?1350:1800;filter.Q.value=-3;source.connect(filter).connect(gain);
    }else source.connect(gain);
    gain.connect(pan).connect(bus);
    voices.set(name, { gain, pan, filter });
    source.start();
    update();
  }

  return {
    createSceneBus() {
      if (!context || closed) return null;
      const gain = context.createGain();
      gain.connect(bus);
      return gain;
    },
    setScene(id, dark = false) { if(scene!==id){intervention='phase-signal';spatialOcean=null;if(baySoundscape[scene]||baySoundscape[id]){look=0;lastPan=Infinity;bayProgress=0;footstepCount=0;stopSteps()}}scene = id; night = dark; update();extraVoices();prepareSteps(); },
    setBayJourney(id,progress,x=0){
      if(scene!==id||!bayWalkMix(id,progress))return;
      const f=Math.round(Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0))*50)/50;
      const pan=Math.max(-1,Math.min(1,Number.isFinite(x)?x:0));
      if(f!==bayProgress){bayProgress=f;look=pan;lastPan=look+birdX;update();}
      else this.setPerspective(pan);
    },
    bayFootstep(id){
      if(scene!==id||!bayWalkMix(id,bayProgress)||context?.state!=='running'||!stepBuffers.size)return;
      const keys=[...stepBuffers.keys()].sort(),i=keys[footstepCount%keys.length];
      const source=context.createBufferSource(),gain=context.createGain(),pan=context.createStereoPanner(),soft=context.createBiquadFilter();
      source.buffer=stepBuffers.get(i);source.playbackRate.value=.95+((footstepCount*7)%9)*.012;
      gain.gain.value=.22+((footstepCount*11)%5)*.009;pan.pan.value=footstepCount%2?.075:-.075;
      soft.type='lowpass';soft.frequency.value=4400;soft.Q.value=-3;
      source.connect(soft).connect(gain).connect(pan).connect(bus);stepSources.add(source);footstepCount++;
      source.onended=()=>{stepSources.delete(source);source.disconnect();soft.disconnect();gain.disconnect();pan.disconnect();};source.start();
    },
    setSpatialOcean(target){if(scene!=='petit-port'||!target||!Number.isFinite(target.gain)||!Number.isFinite(target.pan))return;
      const next={gain:Math.max(0,Math.min(.38,target.gain)),pan:Math.max(-.85,Math.min(.85,target.pan)),distance:target.distance,mode:target.mode};
      const changed=!spatialOcean||Math.abs(next.gain-spatialOcean.gain)>.001||Math.abs(next.pan-spatialOcean.pan)>.004;
      if(changed){spatialOcean=next;update()}
    },
    spatialOceanSnapshot(){const v=voices.get('ocean');return scene==='petit-port'&&spatialOcean&&v?{...spatialOcean,actualGain:v.gain.gain.value,actualPan:v.pan.pan.value,contextState:context.state}:null;},
    setIntervention(id,phase) {if(scene!==id||intervention===phase)return;intervention=phase;update();},
    setBirds(birds) { if (birds.length) birdX = birds[0].x; },
    setPerspective(x = 0) { look = x; const next = x + birdX; if (Math.abs(next - lastPan) > .035) { lastPan = next; update(false); } },
    sample() { return bands?.(); },
    soundscapeSnapshot(){return {scene,night,state:context?.state,bayProgress,footstepCount,stepCount:stepSources.size,voices:Object.fromEntries([...voices].map(([name,v])=>[name,{gain:v.gain.gain.value,pan:v.pan.pan.value,cutoff:v.filter?.frequency.value??null}]))};},
    async start({ paused = false } = {}) {
      if (closed) return;
      if (!context) {
        context = new AudioContext();
        bus = context.createGain();
        bus.connect(context.destination);
        bands = createIslandBands(context, bus);
        initializing = Promise.allSettled(['ocean', 'birds'].map(load));extraVoices();prepareSteps();
      }
      if (paused) await context.suspend(); else await context.resume();
      await initializing;
      await Promise.allSettled([...pending.values()]);
      await stepsLoading;
    },
    pause() { context?.suspend().catch(() => {}); },
    resume() { context?.resume().catch(() => {}); },
    destroy() { closed = true; stopSteps(); context?.close().catch(() => {}); voices.clear(); },
  };
}
