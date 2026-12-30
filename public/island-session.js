// The host owns playback. Scene cleanup and visibility cannot close or resume it.
export function createIslandSession(music, nature, { storage = sessionStorage, hidden = () => document.hidden, onChange = () => {} } = {}) {
  let enabled = storage.getItem('blacklace-audio') !== 'off';
  let started = false, external = false, musicStart, natureStart, activeProfile = null;
  const holds = new Set(), subscribers = new Set();
  const playing = () => started && enabled && !external && holds.size === 0 && !hidden();
  function sync() {
    if (playing()) { music.resume(); nature.resume(); }
    else { music.pause(); nature.pause(); }
    onChange({ enabled, started, external, playing: playing() });
    for (const fn of subscribers) { try { fn(playing()); } catch {} }
  }
  async function startMusic() {
    if (!musicStart) musicStart = music.start({ paused: !playing() }).catch(error => { musicStart = null; throw error; });
    const stream = await musicStart;
    sync();
    return stream;
  }
  async function startNature() {
    if (!natureStart) natureStart = nature.start({ paused: !playing() }).catch(error => { natureStart = null; throw error; });
    await natureStart;
    sync();
  }
  // A scene may mix its own effects into the existing nature bus. The
  // host alone owns mute, focus, external playback and context lifetime.
  const sceneBuses = new Set();
  function clearSceneBuses() {
    for (const gain of sceneBuses) gain.disconnect();
    sceneBuses.clear();
  }
  const shared = {
    get enabled() { return enabled; },
    get playing() { return playing(); },
    subscribe(fn) { subscribers.add(fn); fn(playing()); return () => subscribers.delete(fn); },
    start: () => start(),
    setEnabled(value) { enabled = Boolean(value); storage.setItem('blacklace-audio', enabled ? 'on' : 'off'); sync(); },
    createSceneBus() {
      const gain = nature.createSceneBus?.();
      if (!gain) return null;
      sceneBuses.add(gain);
      return {
        gain, playing,
        release() { if (sceneBuses.delete(gain)) gain.disconnect(); },
      };
    },
    holdAmbience() {
      const token = Symbol('scene-audio-hold');
      holds.add(token);
      sync();
      return () => { if (holds.delete(token)) sync(); };
    },
    music: { sample: () => playing() ? music.sample?.() : undefined, playbackSnapshot: () => ({...music.playbackSnapshot?.(),playing:playing()&&Boolean(music.playbackSnapshot?.().playing)}), setScene: (...args) => music.setScene(...args), setArtifact: profile => { activeProfile=profile;music.setArtifact(profile); }, setRefugeVision: (...args) => music.setRefugeVision?.(...args), setMushroomPitch: (...args) => music.setMushroomPitch?.(...args), setFestivalSession: (...args) => music.setFestivalSession?.(...args), setFestivalApproach: (...args) => music.setFestivalApproach?.(...args), retryFestivalSession: () => music.retryFestivalSession?.(), start: startMusic, pause() {}, resume() {}, destroy() {} },
    nature: { soundscapeSnapshot: () => nature.soundscapeSnapshot?.(), setBayJourney: (...args) => nature.setBayJourney?.(...args), bayFootstep: (...args) => nature.bayFootstep?.(...args), sample: () => playing() ? nature.sample?.() : undefined, setScene: (...args) => nature.setScene(...args), setBirds: (...args) => nature.setBirds(...args), setPerspective: (...args) => nature.setPerspective(...args), setSpatialOcean: target => nature.setSpatialOcean?.(target), spatialOceanSnapshot: () => nature.spatialOceanSnapshot?.(), start: startNature, pause() {}, resume() {}, destroy() {} },
  };
  async function start() {
    started = true;
    storage.setItem('blacklace-audio', enabled ? 'on' : 'off');
    sync();
    await Promise.all([startMusic(), startNature()]);
  }
  return {
    shared, start, sync,
    async toggle() { enabled = external || !enabled; external = false; storage.setItem('blacklace-audio', enabled ? 'on' : 'off'); await start(); },
    pauseForExternal() { external = true; sync(); },
    async resumeFromExternal() { external = false; await start(); },
    leaveScene() { clearSceneBuses(); music.setFestivalSession?.(null); music.setRefugeVision?.(null); if(activeProfile!=='roll'){activeProfile=null;music.setArtifact(null);} if (holds.size) { holds.clear(); sync(); } },
    destroy() { subscribers.clear(); clearSceneBuses(); music.destroy(); nature.destroy(); },
  };
}

// Resolve only known in-world destinations, preserving query strings and fragments.
export function resolveIslandScene(value, base) {
  let url;
  try { url = new URL(value, base); } catch { return null; }
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
  const path = url.pathname.slice(base.pathname.length).replace(/\/$/, '');
  if (!['port', 'porsa-rotas', 'map', 'rotas', 'feuch-rolls', 'feuch-institute', 'coastal-walk', 'max-liberty-sortie', 'cafe-birdy', 'siestodrome', 'route-institut', 'rotas-cote', 'petit-port-rotas', 'petit-port-rotas/index.html', 'rotas-cote/overlook.html', 'balade', 'grotte-splat', 'atlas', 'control', 'aloisia'].includes(path)) return null;
  return url;
}


