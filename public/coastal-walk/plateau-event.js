// Reusable, silent décor layer. Mount once per world, passing the event clock
// predicate (now => {id,startMs,endMs} | null) from its calendar. Optional
// scene IDs must correspond to real master-picture routes; finale can select
// the alternate composition for any event. The default remains Plateau only.
export function mountPlateauEvent(world, activeEvent, now = Date.now, {
  scenes = ['celestial-plateau'],
  finale = event => event.endMs - event.startMs > 90000,
} = {}) {
  const destinations = new Set(scenes);
  const stage = world.closest('#stage');
  if (!stage || typeof activeEvent !== 'function') return () => {};
  const master = world.querySelector(':scope > img[data-layer="far"]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = document.createElement('div');
  sky.id = 'plateau-event-sky';
  sky.hidden = true;
  sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML = `<svg viewBox="0 0 640 330" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <radialGradient id="plateau-event-halo"><stop stop-color="#6ea6f2" stop-opacity=".16"/><stop offset="1" stop-color="#4955ba" stop-opacity="0"/></radialGradient>
      <linearGradient id="plateau-event-orbit"><stop stop-color="#72d9e8"/><stop offset=".5" stop-color="#c5a5e9"/><stop offset="1" stop-color="#efbb8f"/></linearGradient>
    </defs>
    <ellipse cx="320" cy="158" rx="190" ry="155" fill="url(#plateau-event-halo)"/>
    <g class="plateau-event-orbits" transform-origin="320 158" fill="none" stroke="url(#plateau-event-orbit)">
      <ellipse cx="320" cy="158" rx="178" ry="93" stroke-width="1.5" opacity=".66" transform="rotate(-18 320 158)"/>
      <ellipse cx="320" cy="158" rx="160" ry="110" stroke-width="1.2" opacity=".59" transform="rotate(57 320 158)"/>
      <circle cx="320" cy="158" r="115" stroke-width="1.4" opacity=".65" stroke-dasharray="31 7 3 12"/>
      <circle cx="320" cy="158" r="99" stroke-width=".8" opacity=".45"/>
      <circle cx="444" cy="104" r="3.5" fill="#bce6f2" stroke="none" opacity=".9"/>
      <circle cx="227" cy="228" r="3" fill="#eac2a0" stroke="none" opacity=".9"/>
    </g>
    <g fill="none" stroke="#dec8f1" opacity=".78" stroke-width="1.4">
      <path d="M320 77 390 199 250 199Z"/>
      <path d="M320 239 250 118 390 118Z" opacity=".5"/>
      <path d="M281 158Q320 124 359 158Q320 192 281 158Z"/>
      <circle cx="320" cy="158" r="12" stroke="#efbb8f"/>
      <circle cx="320" cy="158" r="4" fill="#efbb8f" stroke="none"/>
    </g>
    <g class="plateau-event-finale" fill="none" stroke="#e9b18b" stroke-width="1.3" opacity=".65">
      <path d="M253 67Q320 15 387 67M253 249Q320 301 387 249"/>
      <path d="M230 95Q176 158 230 221M410 95Q464 158 410 221" stroke="#7ee1e4"/>
      <circle cx="320" cy="24" r="3" fill="#e9b18b"/><circle cx="320" cy="292" r="3" fill="#7ee1e4"/>
    </g>
    <g fill="none" stroke="#bce6f2" opacity=".52" stroke-width="1.1">
      <path d="M72 190 112 151 161 164 192 121M455 91 492 146 548 128 574 169"/>
      <path d="M129 255 172 240 203 277M446 247 490 274 542 233"/>
    </g>
    <g fill="#c6e8ed" opacity=".85">
      <circle cx="72" cy="190" r="2"/><circle cx="112" cy="151" r="2.9"/><circle cx="161" cy="164" r="2"/><circle cx="192" cy="121" r="2.5"/>
      <circle cx="455" cy="91" r="2.5"/><circle cx="492" cy="146" r="2.2"/><circle cx="548" cy="128" r="3"/><circle cx="574" cy="169" r="1.8"/>
      <circle cx="129" cy="255" r="1.8"/><circle cx="172" cy="240" r="2.8"/><circle cx="203" cy="277" r="2.4"/>
      <circle cx="446" cy="247" r="2.5"/><circle cx="490" cy="274" r="1.8"/><circle cx="542" cy="233" r="2.6"/>
    </g>
  </svg>`;
  const style = document.createElement('style');
  style.textContent = `
    #plateau-event-sky {position:absolute;inset:0 2% auto; height:22%; z-index:4; pointer-events:none; user-select:none; opacity:0; transform:translate(calc(var(--x,0)*-5px),calc(var(--y,0)*-3px)); mask-image:linear-gradient(to bottom,#000 0%,#000 76%,transparent 100%)}
    #plateau-event-sky[hidden] {display:none!important}
    #plateau-event-sky svg {width:100%;height:100%; display:block;overflow:hidden}
    #plateau-event-sky:not([data-finale="true"]) .plateau-event-finale {display:none}
    #plateau-event-sky .plateau-event-orbits {transform-origin:320px 158px; animation:plateau-event-orbit 105s linear infinite; animation-delay:var(--plateau-elapsed,0s)}
    #plateau-event-sky[data-still="true"] {transform:none}
    #plateau-event-sky[data-still="true"] .plateau-event-orbits {animation:none!important}
    @media(prefers-reduced-motion:reduce){#plateau-event-sky .plateau-event-orbits{animation:none!important}}
    @keyframes plateau-event-orbit {from{transform:rotate(0)}to{transform:rotate(360deg)}}
  `;
  document.head.append(style);
  world.append(sky);
  let timer = null, previousId = null, stopped = false;
  function sync() {
    clearTimeout(timer);
    if (stopped) return;
    const scene = world.dataset.scene;
    if (!destinations.has(scene) || document.hidden || !master || master.hidden || !master.getAttribute('src')?.includes('/'+scene+'/')) {
      sky.hidden = true;
      previousId = null;
      return;
    }
    const t = now(), event = activeEvent(t);
    if (!event || !(event.startMs <= t && t < event.endMs)) {
      sky.hidden = true;
      previousId = null;
      timer = setTimeout(sync, 200);
      return;
    }
    const still = motion.matches || document.querySelector('#calm')?.getAttribute('aria-pressed') === 'true';
    sky.dataset.still = String(still);
    sky.dataset.finale = String(Boolean(finale(event)));
    if (previousId !== event.id) {
      sky.style.setProperty('--plateau-elapsed', -(t - event.startMs) / 1000 + 's');
      previousId = event.id;
    }
    // A soft ramp, never a repeated flash. Still mode keeps a single static composition.
    const fade = still ? 1 : Math.min(1, (t - event.startMs) / 4000, (event.endMs - t) / 4000);
    sky.style.opacity = String(Math.max(0, fade) * .9);
    sky.hidden = false;
    timer = setTimeout(sync, Math.max(1, Math.min(200, event.endMs - t)));
  }
  const observer = new MutationObserver(sync);
  observer.observe(world, {attributes:true, attributeFilter:['data-scene']});
  if (master) observer.observe(master,{attributes:true,attributeFilter:['src','hidden']});
  const calm = document.querySelector('#calm');
  if (calm) observer.observe(calm, {attributes:true, attributeFilter:['aria-pressed']});
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  const destroy = () => {
    stopped = true;
    clearTimeout(timer);
    observer.disconnect();
    motion.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
    sky.remove();
    style.remove();
  };
  window.addEventListener('pagehide', e => { if (!e.persisted) destroy(); });
  sync();
  return destroy;
}

// Separate entry point: absence of the optional schedule must never break the main walk.
if (typeof document !== 'undefined') {
  const world = document.querySelector('#world');
  if (world) void import('../blacklace-events.mjs').then(({activeBlacklaceEvent}) => {
    mountPlateauEvent(world, activeBlacklaceEvent);
  }).catch(() => {});
}
