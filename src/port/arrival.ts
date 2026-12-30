import { parsePublicFeed } from '../blacklace/sherlock-feed';
import { installFaceParallax } from './face-parallax.js';
import { installNavigation } from './navigation.js';
import { installDocking } from './docking';
import { MARIE_JEANNE_WELCOME } from '../sherlock/arrival';
import { mountPortPresentation } from './presentation';
import { boothPresence, BOOTH_MESSAGES, type BoothPresence } from './booth-presence';

const root = document.querySelector<HTMLElement>('#port')!;
const get = (id: string) => document.getElementById(id)!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
mountPortPresentation(document, new URL('../',location.href), reduced);
let phase = 'quay', line = 0;
const landmarks = document.querySelector<HTMLElement>('.landmarks')!;
const dockCard = get('dock-path') as HTMLElement;
const welcomeCard = get('welcome') as HTMLElement;
const booth = get('mj-scene');
const exterior = get('mj-exterior');
const exteriorArt = get('mj-exterior-art') as HTMLImageElement;
const nightExteriorArt = get('mj-exterior-art-night') as HTMLImageElement;
const talk = get('talk-mj');
const actor = get('mj-actor-plane');
let presence: BoothPresence = 'unknown';
let presenceTimer = 0;
const boothArt = get('mj-art') as HTMLImageElement;
const bell = get('ring-mj');
const prompt = get('mj-prompt');
function syncBooth() {
  const here = presence === 'here';
  booth.dataset.presence = presence;
  prompt.textContent = BOOTH_MESSAGES[presence];
  prompt.hidden = phase === 'welcome';
  bell.hidden = !here || phase === 'welcome';
  talk.hidden = !here || phase === 'welcome';
  actor.hidden = !here;
}
const status = get('landing-status');
let boardRequest = 0;
async function refreshEntranceBoard() {
  const request = ++boardRequest;
  try {
    const url = new URL(import.meta.env.BASE_URL + "anonymous-traffic.js?v=sessions-24h-1", window.location.origin).href;
    const {readTrafficTotals,formatEntranceTotal} = await import(/* @vite-ignore */ url);
    const totals = await readTrafficTotals();
    if (request !== boardRequest) return;
    const label = totals === null ? "Compteur indisponible" :
      (totals.sessions === null ? "Sessions indisponibles" : totals.sessions + " sessions anonymes de 24 h") +
      ", " + totals.entries + " entrées sur les 30 derniers jours (non uniques)";
    for (const board of document.querySelectorAll<SVGElement>('.mj-visitor-board')) {
      board.querySelector('.mj-visitor-value')!.textContent = formatEntranceTotal(totals?.sessions ?? null);
      board.querySelector('.mj-visitor-period')!.textContent = totals ? totals.entries + " entrées / 30 j" : "entrées / 30 j";
      board.setAttribute('aria-label', label);
    }
  } catch { /* leave the neutral dash, never invent a count */ }
}
function setPhase(next: string) {
  phase = next;
  root.dataset.phase = next;
  landmarks.inert = next !== 'explore';
  dockCard.inert = next !== 'dock';
  exterior.hidden = next !== 'exterior';
  booth.hidden = next !== 'kiosk' && next !== 'welcome';
  welcomeCard.hidden = next !== 'welcome';
  syncBooth();
  if (next === 'dock') {
    sessionStorage.setItem('blacklace-port-arrived', 'yes');
    get('walk-to-mj').focus({ preventScroll: true });
  }
  if (next === 'exterior') {
    void refreshEntranceBoard();
    get(root.dataset.night === 'true' && root.dataset.nightArtReady !== 'true' ? 'mj-night-door' : 'mj-door').focus({ preventScroll: true });
  }
  if (next === 'kiosk') {
    get('leave-kiosk').focus({ preventScroll: true });
    void refreshResidents();
  }
  if (next === 'welcome') {
    line = 0; updateLine(); get('next').focus({ preventScroll: true });
  }
  if (next === 'explore') {
    sessionStorage.setItem('blacklace-port-arrived', 'yes');
    document.querySelector<HTMLButtonElement>('.landmark[data-place="roundabout"]')!.focus({ preventScroll: true });
  }
}
function updateLine() {
  get('dialogue').textContent = MARIE_JEANNE_WELCOME[line];
  get('next').textContent = line === 2 ? 'Merci, Marie-Jeanne' : 'Continuer →';
}
const docking = installDocking({ root, reduced, setPhase, status });
get('arrival-intro').onclick = () => {
  get('arrival-greeting').hidden = true;
  get('arrival-camera').hidden = false;
  get('enter-without-camera').focus();
};
function embark(cameraAllowed: boolean) {
  if (phase !== 'quay') return;
  if (cameraAllowed && window.parent === window) void face.start();
  docking.arrive();
}
get('enter').onclick = () => embark(true);
get('enter-without-camera').onclick = () => embark(false);
get('skip').onclick = docking.skip;
function updateNightExterior() {
  const ready = nightExteriorArt.complete && nightExteriorArt.naturalWidth > 0;
  root.dataset.nightArtReady = String(ready);
  if (ready && phase === 'exterior' && root.dataset.night === 'true' && document.activeElement === get('mj-night-door')) {
    get('mj-door').focus({ preventScroll: true });
  }
}
// The festive overlay must never appear over a failed/unavailable master.
function updateDayExterior() { root.dataset.dayArtReady = String(exteriorArt.complete && exteriorArt.naturalWidth > 0); }
exteriorArt.addEventListener('load', updateDayExterior);
exteriorArt.addEventListener('error', updateDayExterior);
updateDayExterior();
nightExteriorArt.addEventListener('load', updateNightExterior);
nightExteriorArt.addEventListener('error', updateNightExterior);
updateNightExterior();
function walkToMj() { exteriorArt.loading = 'eager'; nightExteriorArt.loading = 'eager'; boothArt.loading = 'eager'; docking.walk(); }
get('walk-to-mj').onclick = walkToMj;
function enterBooth() {
  if (phase !== 'exterior') return;
  applyPresence('unknown');
  setPhase('kiosk');
}
get('mj-door').onclick = get('mj-night-door').onclick = enterBooth;
get('mj-back-pontoon').onclick = () => setPhase('dock');
function greet() {
  if (phase !== 'kiosk' || presence !== 'here') return;
  docking.sound('bell');
  setPhase('welcome');
}
bell.onclick = talk.onclick = greet;
get('next').onclick = () => { if (line < MARIE_JEANNE_WELCOME.length - 1) { line++; updateLine(); } else setPhase('kiosk'); };
get('close-mj').onclick = () => setPhase('kiosk');
get('leave-kiosk').onclick = () => setPhase('exterior');
function explorePort() { docking.cancel(); setPhase('explore'); }
get('mj-explore').onclick = explorePort;
get('mj-exterior-explore').onclick = explorePort;
const mj = get('mj-landmark');
mj.onclick = walkToMj;
function syncIslandLight() {
  const now = new Date();
  const hour = now.getHours();
  root.dataset.christmas = String((now.getMonth() === 11 && now.getDate() >= 21) || (now.getMonth() === 0 && now.getDate() <= 6));
  root.dataset.night = String(hour < 7 || hour >= 19);
}
syncIslandLight();
const lightTimer = window.setInterval(syncIslandLight, 30000);
window.addEventListener('pagehide', () => clearInterval(lightTimer));
let pointer: { x: number; y: number; id: number } | undefined;
function parallax(x: number, y: number) {
  if (reduced.matches || ['crossing','berth','step','walking'].includes(phase)) return;
  x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
  root.style.setProperty('--px', String(x)); root.style.setProperty('--py', String(y));
}
// Ambient drift keeps the harbour alive even before the visitor touches the screen.
// Manual movement temporarily takes precedence. Reduced-motion preference is respected.
let lastManualParallax = 0;
const face = installFaceParallax({button:document.createElement('button'),vendorBase:new URL('../vendor/mediapipe/',location.href).href,reduced,onMove:(x:number,y:number)=>{
  lastManualParallax=performance.now();
  parallax(x,y);
}});
let ambientFrame = 0;
function ambientParallax(now: number) {
  if (!reduced.matches && !['crossing','berth','step','walking'].includes(phase) && document.visibilityState === 'visible' && !face.active && now - lastManualParallax > 3500) {
    parallax(Math.sin(now / 11000) * .22, Math.cos(now / 14000) * .12);
  }
  ambientFrame = requestAnimationFrame(ambientParallax);
}
ambientFrame = requestAnimationFrame(ambientParallax);
window.addEventListener('pagehide', () => cancelAnimationFrame(ambientFrame));
root.onpointerdown = e => {
  if ((e.target as Element).closest('a,button,summary')) return;
  pointer = { x: e.clientX, y: e.clientY, id: e.pointerId }; root.setPointerCapture(e.pointerId);
};
root.onpointermove = e => {
  if(face.active)return;
  lastManualParallax = performance.now();
  if (e.pointerType === 'mouse') parallax(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
  else if (pointer?.id === e.pointerId) parallax((pointer.x - e.clientX) / 150, (pointer.y - e.clientY) / 150);
};
root.onpointerup = root.onpointercancel = () => { pointer = undefined; };
window.onkeydown = e => {
  if (e.key !== 'Escape') return;
  if (phase === 'welcome') setPhase('kiosk');
  else if (phase === 'kiosk') setPhase('exterior');
  else if (phase === 'exterior') setPhase('dock');
  else if (['quay','crossing','berth','step','walking'].includes(phase)) docking.skip();
};
landmarks.inert = true; dockCard.inert = true;
installNavigation(root, reduced, () => phase, setPhase);
if (window.parent !== window && sessionStorage.getItem('blacklace-port-arrived') === 'yes') setPhase('explore');

// Only project verified inhabitants onto the existing places. Movement remains
// authoritative in Sherlock and its existing Rotas/HoloMap renderer.
const endpoint = import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL;
let poll = 0, checking = false;
function applyPresence(next: BoothPresence) {
  clearTimeout(presenceTimer);
  presence = next;
  if (next === 'here') presenceTimer = window.setTimeout(() => applyPresence('unknown'), 25000);
  if (phase === 'welcome' && presence !== 'here') setPhase('kiosk');
  else syncBooth();
}
async function refreshResidents() {
  if (!endpoint || document.hidden || checking) return;
  checking = true;
  try {
    const response = await fetch(endpoint, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('Sherlock unavailable');
    const payload: unknown = await response.json();
    if (document.hidden) { applyPresence('unknown'); return; }
    const entries = parsePublicFeed(payload);
    applyPresence(boothPresence(payload));
    const inhabitants = new Map<string, {place: string; moving: boolean}>();
    for (const entry of entries) {
      if (entry.kind === 'waited') inhabitants.set(entry.actor, {place: entry.place, moving: false});
      if (entry.kind === 'moved') inhabitants.set(entry.actor, {place: entry.to, moving: true});
    }
    for (const landmark of document.querySelectorAll<HTMLElement>('.landmark')) {
      let residents = landmark.querySelector<HTMLElement>('.residents');
      if (!residents) { residents = document.createElement('span'); residents.className = 'residents'; landmark.append(residents); }
      residents.textContent = [...inhabitants].filter(([,value]) => value.place === landmark.dataset.place)
        .map(([name, value]) => `${name === 'marie-jeanne' ? 'Marie Jeanne' : name}${value.moving ? ' · en route' : ''}`).join(' · ');
    }
  } catch { applyPresence('unknown'); document.querySelectorAll('.residents').forEach(element => element.textContent = ''); }
  finally { checking = false; }
}
if (endpoint) { void refreshResidents(); poll = window.setInterval(refreshResidents, 15000); }
function resumeResidents() {
  if (document.hidden) applyPresence('unknown');
  else if (endpoint) void refreshResidents();
}
document.addEventListener('visibilitychange', resumeResidents);
window.addEventListener('pagehide', () => { clearTimeout(presenceTimer); applyPresence('unknown'); clearInterval(poll); });
window.addEventListener('pageshow', event => {
  if (event.persisted && endpoint) { clearInterval(poll); poll = window.setInterval(refreshResidents, 15000); resumeResidents(); }
});
syncBooth();

// Optional scenic invitation after landing, not a blocking quest; no resident fetch.
void import(/* @vite-ignore */ new URL('arrival-guide.mjs',new URL(import.meta.env.BASE_URL,location.origin)).href).then(({mountPortDiscovery}) => mountPortDiscovery(root,{presence:()=>presence,onWalkToBooth:walkToMj,onExplore:explorePort,onRoundabout:()=>document.querySelector<HTMLButtonElement>('.landmark[data-place="roundabout"]')?.click()}));

// Optional physical token after disembarking; no change to the entry sequence.
void import(/* @vite-ignore */ new URL('rotas-eye.mjs',new URL(import.meta.env.BASE_URL,location.origin)).href).then(({mountEyeScene})=>mountEyeScene(root,{place:'port'}));

// Native artwork coordinates: an independent local scenery reaction, no PNJ.
void import(/* @vite-ignore */ new URL('environment-interactions.mjs',new URL(import.meta.env.BASE_URL,location.origin)).href).then(({mountEnvironmentInteractions,backgroundFrame})=>{
 const life=mountEnvironmentInteractions(root,{enabled:()=>['dock','explore'].includes(root.dataset.phase||'')&&!root.querySelector('#institute-portal:not([hidden])'),
  staticFrame:()=>backgroundFrame(root.querySelector('.landscape.base.'+(root.dataset.night==='true'?'night':'day')),root,{width:1536,height:864})});
 const sync=()=>life.select('port',root.dataset.night==='true'?'night':'day');
 const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-night','data-phase']});sync();
 window.addEventListener('pagehide',e=>{if(!e.persisted){observer.disconnect();life.destroy()}});
});
