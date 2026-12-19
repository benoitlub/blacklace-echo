import { createIslandBands } from './island-bands.js';

// Recorded wildlife is mixed with an original procedural bed on the village square.
export const naturalSoundscapes = {
  port: { ocean: .29, birds: .10 }, coast: { ocean: .29, birds: .08 },
  'coast-forest': { ocean: .09, birds: .20 }, forest: { birds: .22 },
  'hanging-forest': { birds: .18 }, 'mushroom-garden': { birds: .14 },
  'lantern-path': { ocean: .11, birds: .07 }, rotas: { birds: .045, 'rotas-village': .44 },
  'tea-interior': { birds: .035 }, max: { ocean: .11 }, sator: { birds: .12 },
  'sator-hidden': { birds: .09 }, institute: { ocean: .08 },
  refuge: { birds: .13 }, mangrove: { birds: .15, ocean: .06 },
};

export function createIslandNature() {
  try {
    if (window.parent !== window && window.parent.blacklaceSharedAudio?.nature) return window.parent.blacklaceSharedAudio.nature;
  } catch { /* use standalone playback */ }

  let context, bus, bands, initializing, villageLoading, closed = false, scene = 'port', night = false;
  let look = 0, birdX = .4, lastPan = Infinity;
  const voices = new Map();
  function update(levelsChanged = true) {
    if (!context || closed) return;
    const levels = naturalSoundscapes[scene] ?? {};
    for (const [name, { gain, pan }] of voices) {
      const level = (levels[name] ?? 0) * (night && name === 'birds' ? 0 : night && name === 'rotas-village' ? .34 : 1);
      if (levelsChanged) gain.gain.setTargetAtTime(level, context.currentTime, .55);
      const x = name === 'birds' ? birdX : name === 'rotas-village' ? 0 : -.4;
      pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, x - look * .45)), context.currentTime, .24);
    }
  }

  async function load(name) {
    const response = await fetch(new URL("assets/audio/" + name + ".ogg", import.meta.url));
    if (!response.ok) throw new Error(`Enregistrement indisponible : ${name}`);
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (closed) return;
    addVoice(name, buffer);
  }

  function addVoice(name, buffer) {
    const source = context.createBufferSource(), gain = context.createGain(), pan = context.createStereoPanner();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = 0;
    source.connect(gain).connect(pan).connect(bus);
    voices.set(name, { gain, pan });
    source.start();
    update();
  }

  function ensureVillage() {
    if (!context || closed || scene !== 'rotas' || voices.has('rotas-village')) return;
    if (!villageLoading) {
      villageLoading = load('rotas-village').catch(() => {}).finally(() => { villageLoading = undefined; });
    }
    return villageLoading;
  }

  return {
    setScene(id, dark = false) { scene = id; night = dark; void ensureVillage(); update(); },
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
      await Promise.all([initializing, ensureVillage()]);
    },
    pause() { context?.suspend().catch(() => {}); },
    resume() { context?.resume().catch(() => {}); },
    destroy() { closed = true; context?.close().catch(() => {}); voices.clear(); },
  };
}
