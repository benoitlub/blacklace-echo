import { createIslandBands } from './island-bands.js';

// These are the only two environmental recordings shipped with the island.
export const naturalSoundscapes = {
  port: { ocean: .29, birds: .10 }, coast: { ocean: .29, birds: .08 },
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
  let look = 0, birdX = .4, lastPan = Infinity;
  const voices = new Map();
  function update(levelsChanged = true) {
    if (!context || closed) return;
    const levels = naturalSoundscapes[scene] ?? {};
    for (const [name, { gain, pan }] of voices) {
      const strength=intervention==='phase-feuch'&&name==='birds'?1.35:intervention==='phase-reboot'&&name==='ocean'?.68:intervention==='phase-sator'&&name==='birds'?.72:1;
      const level = night && name === 'birds' ? 0 : Math.min(.38,(levels[name] ?? 0)*strength);
      if (levelsChanged) gain.gain.setTargetAtTime(level, context.currentTime, .55);
      const x = name === 'birds' ? birdX : -.4;
      pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, x - look * .45)), context.currentTime, .24);
    }
  }

  async function load(name) {
    const response = await fetch(new URL("assets/audio/" + name + ".ogg", import.meta.url));
    if (!response.ok) throw new Error(`Enregistrement indisponible : ${name}`);
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (closed) return;
    const source = context.createBufferSource(), gain = context.createGain(), pan = context.createStereoPanner();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(pan).connect(bus);
    voices.set(name, { gain, pan });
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
    setScene(id, dark = false) { if(scene!==id)intervention='phase-signal';scene = id; night = dark; update(); },
    setIntervention(id,phase) {if(scene!==id||intervention===phase)return;intervention=phase;update();},
    setBirds(birds) { if (birds.length) birdX = birds[0].x; },
    setPerspective(x = 0) { look = x; const next = x + birdX; if (Math.abs(next - lastPan) > .035) { lastPan = next; update(false); } },
    sample() { return bands?.(); },
    async start({ paused = false } = {}) {
      if (closed) return;
      if (!context) {
        context = new AudioContext();
        bus = context.createGain();
        bus.connect(context.destination);
        bands = createIslandBands(context, bus);
        initializing = Promise.allSettled(['ocean', 'birds'].map(load));
      }
      if (paused) await context.suspend(); else await context.resume();
      await initializing;
    },
    pause() { context?.suspend().catch(() => {}); },
    resume() { context?.resume().catch(() => {}); },
    destroy() { closed = true; context?.close().catch(() => {}); voices.clear(); },
  };
}
