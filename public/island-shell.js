import { mountPresence } from './island-presence.js?v=pilot-2';
import { createCollectionSession } from './collection-session.js?v=feuchroll-roots-blobs-1';
import { mountCollectionUI } from './collection-ui.js?v=camera-souvenirs-1';
import { mountLiquidScenery } from './liquid-scenery.js?v=feuchroll-roots-blobs-1';
import { createIslandAudio } from './island-audio.js?v=feuch-frequency-1';
import { createIslandNature } from './island-nature.js?v=rotas-walk-sound-1';
import { createIslandSession, resolveIslandScene } from './island-session.js?v=feuch-frequency-1';

import { count } from './anonymous-traffic.js?v=sessions-24h-1';
import { installFaceParallax } from './face-parallax.js';

// Immersion requires the modern browser APIs used throughout the scenes.
if (typeof Object.hasOwn !== 'function' || typeof window.PointerEvent !== 'function' || typeof HTMLImageElement.prototype.decode !== 'function') {
  throw new Error('Immersive browser features unavailable.');
}
const frame = document.querySelector('#scene');
const base = new URL('../', location.href);
const presence = mountPresence({frame,base});
const sound = document.querySelector('#sound');
const full = document.querySelector('#full');
const status = document.querySelector('#status');
const resume = document.querySelector('#resume-external');
let entered = false;
const faceButton=document.createElement('button');
faceButton.hidden=true;
let portPhaseObserver, musicPhaseObserver;
faceButton.className='tool';faceButton.id='face-tool';faceButton.style.fontSize='18px';faceButton.setAttribute('aria-label','Activer ou désactiver le suivi du visage');document.body.append(faceButton);
const listeners=new Set();let pose=[0,0];
const face=installFaceParallax({button:faceButton,vendorBase:new URL('vendor/mediapipe/',base).href,onMove(x,y){pose=[x,y];for(const fn of listeners){try{fn(x,y)}catch{}}}});
const label=()=>{faceButton.textContent=faceButton.getAttribute('aria-pressed')==='true'?'◎':'○';};
const faceObserver=new MutationObserver(label);faceObserver.observe(faceButton,{attributes:true,attributeFilter:['aria-pressed']});label();
window.blacklaceSharedFace={subscribe(fn){listeners.add(fn);fn(...pose);return ()=>listeners.delete(fn)},toggle(){faceButton.click()},recenter(){face.recenter()},get active(){return face.active}};

function report(message) { status.textContent = message; status.hidden = !message; }
const session = createIslandSession(createIslandAudio(), createIslandNature(), { onChange(state) {
  sound.textContent = state.playing ? '♪' : '♩';
  sound.setAttribute('aria-pressed', String(state.playing));
  sound.setAttribute('aria-label', state.playing ? 'Couper les ambiances' : 'Reprendre les ambiances');
  resume.hidden = !state.external;
} });
window.blacklaceSharedAudio = session.shared;
const collection = createCollectionSession({ storage: localStorage });
window.blacklaceCollection = collection;
const collectionUI = mountCollectionUI(document, collection);
let scenery = null, musicProfile = '', mushroomPitch=1;
const collectionTimer = setInterval(() => {
  const state = collection.snapshot();
  const profile = state.rollMusic?'roll':state.profiles.length > 1 ? 'sator' : state.profiles[0] || null;
  const pitch=state.mushroomPitch||1;if(pitch!==mushroomPitch){mushroomPitch=pitch;session.shared.music.setMushroomPitch(pitch);}
  if (profile !== musicProfile) { musicProfile = profile; session.shared.music.setArtifact(profile); }
}, 250);
function relative(url) { return url.pathname.slice(base.pathname.length) + url.search + url.hash; }
function remember(url, push = false) {
  presence.sync(url);
  const hash = '#' + encodeURIComponent(relative(url));
  if (location.hash !== hash) history[push ? 'pushState' : 'replaceState'](null, '', hash);
}
const isCafe=url=>url.pathname.replace(/\/$/,'')===new URL('cafe-birdy',base).pathname;
function navigate(value, { push = true } = {}) {
  const url = resolveIslandScene(value, base);
  if (!url) return false;
  let current;
  try { current = new URL(frame.contentWindow.location.href); } catch { /* initial load */ }
  remember(url, push);
  if (current?.pathname === url.pathname && current.search === url.search) {
    if (current.hash !== url.hash) frame.contentWindow.location.hash = url.hash;
    return true;
  }
  scenery?.destroy();
  scenery = null;
  session.leaveScene();
  if(isCafe(url)||url.pathname.includes('/petit-port-rotas')||url.pathname.includes('/porsa-rotas')){const environment=isCafe(url)?'cafe-birdy':url.pathname.includes('/porsa-rotas')?'port':'petit-port';session.shared.nature.setScene(environment);const hour=new Date().getHours(),phase=url.searchParams.get('phase');session.shared.music.setScene(environment,phase==='night'||(phase!=='day'&&(hour<7||hour>=19)));}
  musicProfile = '';
  frame.src = url.href;
  return true;
}
window.blacklaceImmersion = { navigate, pauseForExternal: () => session.pauseForExternal() };
function fromAddress() {
  let destination = 'port/';
  try { if (location.hash) destination = decodeURIComponent(location.hash.slice(1)); } catch { /* use port */ }
  if (!navigate(destination, { push: false })) navigate('port/', { push: false });
}
frame.addEventListener('load', () => {
  const doc = frame.contentDocument;
  if (!doc) return;
  const url = resolveIslandScene(frame.contentWindow.location.href, base);
  if (!url) return;
  remember(url);
  scenery?.destroy();
  scenery = mountLiquidScenery(doc, collection, () => session.shared.music.sample());
  const atPort = url.pathname === new URL('port/', base).pathname;
  portPhaseObserver?.disconnect();
  musicPhaseObserver?.disconnect();
  const atCafe=isCafe(url);
  const atNoa=url.pathname===new URL('siestodrome/',base).pathname;
  sound.hidden=atCafe;
  const port = atPort ? doc.querySelector('#port') : null;
  const syncCameraButton = () => {
    const hash=frame.contentWindow.location.hash;
    document.documentElement.toggleAttribute('data-birdy-table',atCafe && ['#terrasse','#soiree'].includes(hash));
    document.documentElement.toggleAttribute('data-observatory',url.pathname===new URL('coastal-walk/',base).pathname && hash==='#observatory');
    faceButton.hidden = atNoa || (atCafe && !['#raccord','#balade'].includes(hash)) || Boolean(port && port.dataset.phase !== 'explore');
  };
  syncCameraButton();
  if (port) {
    portPhaseObserver = new MutationObserver(syncCameraButton);
    portPhaseObserver.observe(port, { attributes: true, attributeFilter: ['data-phase'] });
  }
  const walking = url.pathname === new URL('balade/', base).pathname;
  const cavePilot = url.pathname === new URL('grotte-splat/', base).pathname;
  const smallPort=url.pathname.includes('/petit-port-rotas');
  const crossroads=url.pathname.includes('/porsa-rotas');
  if (walking || atPort || cavePilot || smallPort || atCafe || crossroads) {
    // The film supplies its own seashore, wind and footfalls.
    const environment = walking ? 'balade' : cavePilot ? 'cave' : smallPort ? 'petit-port' : atCafe ? 'cafe-birdy' : 'port';
    session.shared.nature.setScene(environment);
    // The music follows the phase of the actual port/crossroads artwork.
    const phaseRoot=port || (crossroads ? doc.querySelector('#porsa') : null);
    const syncMusic = () => session.shared.music.setScene(environment, port ? port.dataset.night === 'true' : phaseRoot?.dataset.phase === 'night');
    syncMusic();
    if (phaseRoot) {
      musicPhaseObserver=new MutationObserver(syncMusic);
      musicPhaseObserver.observe(phaseRoot,{attributes:true,attributeFilter:[port?'data-night':'data-phase']});
    }
  } else if (url.pathname === new URL('feuch-institute/',base).pathname) {
    session.shared.music.setScene('institute');
  } else if (atNoa) {
    session.shared.music.setScene('siestodrome');
  }
  document.querySelector('#enter').hidden = entered || atPort;
  const style = doc.createElement('style');
  style.textContent = '.max-full-icon,.rv-full,#fullscreen-toggle,#fi-full,[data-island-audio-control]{display:none!important}';
  doc.head.append(style);
  doc.documentElement.dataset.islandEmbedded = 'true';
  doc.addEventListener('click', event => {
    if (atPort && event.target.closest?.('#enter, #enter-without-camera, #skip')) {
      if (event.target.closest?.('[data-face-consent]')) void face.start();
      enterIsland();
    }
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.hasAttribute('download')) return;
    const next = new URL(link.href, doc.baseURI);
    if (link.hasAttribute('data-reboot-session')) { session.pauseForExternal(); return; }
    if (next.hostname === 'open.spotify.com') { if (!link.hasAttribute('data-radio-fallback')) session.pauseForExternal(); return; }
    if (link.target && link.target !== '_self') return;
    if (resolveIslandScene(next.href, base)) { event.preventDefault(); navigate(next.href); }
  }, true);
  const child = frame.contentWindow;
  child.addEventListener('hashchange', () => {remember(new URL(child.location.href)); syncCameraButton();});
  child.addEventListener('popstate', () => {remember(new URL(child.location.href));syncCameraButton();});
  for (const method of ['pushState', 'replaceState']) {
    const original = child.history[method].bind(child.history);
    child.history[method] = (...args) => { original(...args); remember(new URL(child.location.href), method === 'pushState'); syncCameraButton(); };
  }
});
window.addEventListener('popstate', fromAddress);
window.addEventListener('hashchange', fromAddress);
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    else report('Le plein écran n’est pas disponible dans ce navigateur.');
  } catch { report('Le navigateur a refusé le plein écran. La visite reste accessible.'); }
}
document.addEventListener('fullscreenchange', () => {
  const active = Boolean(document.fullscreenElement);
  full.setAttribute('aria-pressed', String(active));
  full.setAttribute('aria-label', active ? 'Quitter le plein écran' : 'Activer le plein écran');
});
function enterIsland() {
  if (entered) return;
  entered = true;
  presence.enter();
  count("island/entry");
  document.documentElement.setAttribute("data-visitor-entered", "");
  document.querySelector('#enter').hidden = true;
  if (!document.fullscreenElement) void toggleFullscreen();
  void session.start().catch(() => report('Touchez le bouton musical pour reprendre le son.'));
}
document.querySelector('#enter').onclick = enterIsland;
full.onclick = () => void toggleFullscreen();
sound.onclick = () => void session.toggle().catch(() => report('Les ambiances n’ont pas pu démarrer. Réessayez.'));
resume.onclick = () => void session.resumeFromExternal().catch(() => report('Les ambiances n’ont pas pu reprendre.'));
document.addEventListener('visibilitychange', session.sync);
window.addEventListener('pagehide', event => { if (!event.persisted) { faceObserver.disconnect();portPhaseObserver?.disconnect();musicPhaseObserver?.disconnect();face.destroy();listeners.clear();session.destroy(); scenery?.destroy(); collectionUI.destroy(); clearInterval(collectionTimer); } });
fromAddress();
document.documentElement.setAttribute('data-modern-ready', '');


