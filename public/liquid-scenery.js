import { photismFrame } from './photism-engine.js';
// Coherent noise is advected rather than regenerated: pixels flow, UI never moves.
// A single filter per depth plane keeps parallax, night grading and image decoding native.
export function mountLiquidScenery(doc, session, sampleAudio = () => undefined) {
  const win = doc.defaultView, ns = 'http://www.w3.org/2000/svg';
  const svg = doc.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, { position: 'absolute', width: '0', height: '0', pointerEvents: 'none' });
  const defs = doc.createElementNS(ns, 'defs'); svg.append(defs); doc.body.append(svg);
  const planes = [0, 1, 2].map((depth) => {
    const filter = doc.createElementNS(ns, 'filter');
    const id = 'blacklace-liquid-' + depth;
    for (const [k,v] of Object.entries({ id, x:'-15%', y:'-15%', width:'130%', height:'130%', 'color-interpolation-filters':'sRGB' })) filter.setAttribute(k,v);
    const noise = doc.createElementNS(ns, 'feTurbulence');
    for (const [k,v] of Object.entries({ type:'fractalNoise', baseFrequency:'.006 .009', numOctaves:'2', seed:String(7 + depth), result:'noise', x:'-50%', y:'-50%', width:'200%', height:'200%' })) noise.setAttribute(k,v);
    const flow = doc.createElementNS(ns, 'feOffset'); flow.setAttribute('in','noise'); flow.setAttribute('result','flow');
    const warp = doc.createElementNS(ns, 'feDisplacementMap');
    for (const [k,v] of Object.entries({ in:'SourceGraphic', in2:'flow', scale:'0', xChannelSelector:'R', yChannelSelector:'G' })) warp.setAttribute(k,v);
    filter.append(noise, flow, warp); defs.append(filter);
    return { id, flow, warp, depth };
  });
  const style = doc.createElement('style');
  // Match scene surfaces only: no controls, portraits, hotspots or typography.
  style.textContent = `
    #world > .layer {filter:var(--liquid-far,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg))!important}
    #world > .layer[data-layer=middle] {filter:var(--liquid-middle,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg))!important}
    #world > .layer[data-layer=near] {filter:var(--liquid-near,blur(0px)) saturate(var(--near-sat,1)) hue-rotate(var(--near-hue,0deg))!important}
    #port .landscape.base,#port .depth.far {filter:var(--liquid-far,blur(0px))}
    #port .depth.mid,.scene img.backdrop {filter:var(--liquid-middle,blur(0px))}
    #port .depth.near,.scene img.furniture {filter:var(--liquid-near,blur(0px))}
    img.rv-scene,.max-master,.max-plane,.max-photo {filter:var(--liquid-middle,blur(0px))}
    .rotas-visit--night img.rv-scene {filter:var(--liquid-middle,blur(0px)) brightness(.48) saturate(.66) contrast(1.04) hue-rotate(9deg)}
    html[data-liquid-active=true] .rotas-visit[data-scene=tea-interior] .rv-canvas > img.rv-scene:not(.rv-lantern-detail) {filter:var(--liquid-middle,blur(0px)) saturate(1.13) contrast(1.025)!important}
    html[data-liquid-active=true] .rotas-visit--night[data-scene=tea-interior] .rv-canvas > img.rv-scene:not(.rv-lantern-detail) {filter:var(--liquid-middle,blur(0px)) brightness(.72) saturate(1.16) contrast(1.035)!important}
  `;
  doc.head.append(style);
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, alive = true, wasActive = true, signal = {};
  function tick(time) {
    if (!alive) return;
    raf = win.requestAnimationFrame(tick);
    if (time - last < 32) return; last = time;
    const state = session.snapshot();
    const world = doc.querySelector('#world');
    const elapsed = Date.now() - Number(world?.dataset.slobodaneStarted);
    const tasting = world?.dataset.slobodaneVision === 'photism' && elapsed >= 0 && elapsed < 25000;
    const localAmount = tasting ? state.intensity * Math.min(1, elapsed / 2800, (25000-elapsed)/3500) : 0;
    const amount = doc.hidden || reduced.matches ? 0 : Math.max(state.amount, localAmount);
    if (!amount && !wasActive) return;
    wasActive = amount > 0;
    if (wasActive) doc.documentElement.dataset.liquidActive = 'true';
    else delete doc.documentElement.dataset.liquidActive;
    const t = time / 1000;
    signal = photismFrame(sampleAudio(), (state.trance || tasting) ? amount : 0, signal);
    const trance = (state.trance || tasting) && amount > 0;
    const slow = state.profiles.includes('belette'), geometric = state.profiles.includes('sator');
    doc.documentElement.style.setProperty('--photism-spark', String(signal.spark));
    doc.documentElement.dataset.photism = trance ? 'trance' : 'off';
    planes.forEach(({ id, flow, warp, depth }) => {
      const key = ['far','middle','near'][depth];
      doc.documentElement.style.setProperty('--liquid-' + key, amount > .001 ? `url("#${id}")` : 'blur(0px)');
      // No random jumps or flashing. Foreground flows more strongly than the horizon.
      flow.setAttribute('dx', String(Math.sin(t * (slow ? .14 : .23) + depth * .8) * (55 + signal.curl * 75)));
      flow.setAttribute('dy', String(Math.cos(t * (geometric ? .27 : .17) + depth) * (42 + signal.curl * 58)));
      const breath = .82 + .18 * Math.sin(t * .65 + depth * .5);
      const size = Math.min(win.innerWidth, win.innerHeight);
      warp.setAttribute('scale', String(amount * Math.min(100, size * .14) * (.55 + depth * .32) * breath * (1 + signal.warp * .8)));
    });
  }
  raf = win.requestAnimationFrame(tick);
  return { destroy() { alive = false; win.cancelAnimationFrame(raf); style.remove(); svg.remove(); delete doc.documentElement.dataset.photism; delete doc.documentElement.dataset.liquidActive; doc.documentElement.style.removeProperty('--photism-spark'); for (const key of ['far','middle','near']) doc.documentElement.style.removeProperty('--liquid-' + key); } };
}
