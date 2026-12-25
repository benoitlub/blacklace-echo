import { createIslandBands } from './island-bands.js';
import { baySoundscape, makeDistantGulls } from './rotas-cote/bay-soundscape.js';

// The high coastal viewpoints use the same ocean recording at a distance,
// plus the existing synthetic wind and original, sparse synthetic sea-bird calls.
export const naturalSoundscapes = {
  port: { ocean: .29, birds: .10 }, coast: { ocean: .29, birds: .08 },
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
  let look = 0, birdX = .4, lastPan = Infinity, spatialOcean = null;
  const voices = new Map(), pending = new Map();
  function extraVoices() {
    if (!context || closed || !baySoundscape[scene]) return;
    for (const name of ['wind','gulls']) {
      if (!voices.has(name) && !pending.has(name)) {
        const task=load(name).catch(()=>{}).finally(()=>pending.delete(name));
        pending.set(name,task);
      }
    }
  }
  function update(levelsChanged = true) {
    if (!context || closed) return;
    const levels = naturalSoundscapes[scene] ?? {};
    const bay=baySoundscape[scene];
    for (const [name, { gain, pan, filter }] of voices) {
      const strength=intervention==='phase-feuch'&&name==='birds'?1.35:intervention==='phase-reboot'&&name==='ocean'?.68:intervention==='phase-sator'&&name==='birds'?.72:1;
      const positioned=scene==='petit-port'&&name==='ocean'?spatialOcean:null;
      const level = positioned?positioned.gain:night && name === 'birds' ? 0 : Math.min(.38,(levels[name] ?? 0)*strength)*(night&&name==='gulls'?.18:1);
      if (filter && levelsChanged) filter.frequency.setTargetAtTime(bay?.cutoff ?? context.sampleRate/2, context.currentTime, .35);
      if (levelsChanged) gain.gain.setTargetAtTime(level, context.currentTime, positioned?.mode==='spatial'?.24:.55);
      const x = name === 'birds' ? birdX : name==='ocean' ? (bay?.pan??-.4) : name==='gulls' ? (bay?.pan??0)*.65 : 0;
      pan.pan.setTargetAtTime(positioned?positioned.pan:Math.max(-1, Math.min(1, x - look * .45)), context.currentTime, .24);
    }
  }

  async function load(name) {
    let buffer;
    if (name==='gulls') buffer=makeDistantGulls(context);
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
      filter.frequency.value=baySoundscape[scene]?.cutoff??context.sampleRate/2;
      source.connect(filter).connect(gain);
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
    setScene(id, dark = false) { if(scene!==id){intervention='phase-signal';spatialOcean=null;if(baySoundscape[scene]||baySoundscape[id]){look=0;lastPan=Infinity}}scene = id; night = dark; update();extraVoices(); },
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
    soundscapeSnapshot(){return {scene,night,state:context?.state,voices:Object.fromEntries([...voices].map(([name,v])=>[name,{gain:v.gain.gain.value,pan:v.pan.pan.value,cutoff:v.filter?.frequency.value??null}]))};},
    async start({ paused = false } = {}) {
      if (closed) return;
      if (!context) {
        context = new AudioContext();
        bus = context.createGain();
        bus.connect(context.destination);
        bands = createIslandBands(context, bus);
        initializing = Promise.allSettled(['ocean', 'birds'].map(load));extraVoices();
      }
      if (paused) await context.suspend(); else await context.resume();
      await initializing;
      await Promise.allSettled([...pending.values()]);
    },
    pause() { context?.suspend().catch(() => {}); },
    resume() { context?.resume().catch(() => {}); },
    destroy() { closed = true; context?.close().catch(() => {}); voices.clear(); },
  };
}
