import {mountRegisteredUV} from './registered-uv.js';
// Coherent noise is advected rather than regenerated: pixels flow, UI never moves.
// A single filter per depth plane keeps parallax, night grading and image decoding native.
export function mountLiquidScenery(doc, session, {sampleMusic} = {}) {
  const uv=mountRegisteredUV(doc);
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
    #world > .layer {filter:var(--liquid-far,blur(0px)) saturate(calc(var(--sat,1) * var(--trip-sat,1))) hue-rotate(calc(var(--hue,0deg) + var(--trip-hue,0deg)))!important}
    #world > .layer[data-layer=middle] {filter:var(--liquid-middle,blur(0px)) saturate(calc(var(--sat,1) * var(--trip-sat,1))) hue-rotate(calc(var(--hue,0deg) + var(--trip-hue,0deg)))!important}
    #world > .layer[data-layer=near] {filter:var(--liquid-near,blur(0px)) saturate(calc(var(--near-sat,1) * var(--trip-sat,1))) hue-rotate(calc(var(--near-hue,0deg) + var(--trip-hue,0deg)))!important}
    #port .landscape.base,#port .depth.far {filter:var(--liquid-far,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))}
    #port .depth.mid,.scene img.backdrop {filter:var(--liquid-middle,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))}
    #port .depth.near,.scene img.furniture {filter:var(--liquid-near,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))}
    html[data-trip-active] .rotas-visit img.rv-scene:not(.rv-lantern-detail) {filter:var(--liquid-middle,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))!important}
    html[data-trip-active] .rotas-visit.rotas-visit--night img.rv-scene:not(.rv-lantern-detail) {filter:var(--liquid-middle,blur(0px)) brightness(.72) saturate(var(--trip-sat,1)) hue-rotate(calc(9deg + var(--trip-hue,0deg)))!important}
    html[data-trip-active] :is(.max-master,.max-photo) {filter:var(--liquid-middle,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))!important}
    html[data-trip-active] .max-plane {filter:var(--liquid-middle,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))!important}
    @media(pointer:coarse),(max-width:720px),(max-height:500px){html[data-trip-active] .max-world:has(.max-plane) .max-master,html[data-trip-active] .max-plane{filter:saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))!important}html[data-trip-active] .max-world--bar .max-plane:nth-of-type(4){filter:var(--liquid-middle,blur(0px)) saturate(var(--trip-sat,1)) hue-rotate(var(--trip-hue,0deg))!important}}
  `;
  doc.head.append(style);
  const visions=doc.createElement('div');visions.setAttribute('aria-hidden','true');Object.assign(visions.style,{position:'absolute',inset:'0',pointerEvents:'none',overflow:'hidden',zIndex:'3',display:'none'});
  const sheets=[0,1,2].map((i)=>{const layer=doc.createElement('div');Object.assign(layer.style,{position:'absolute',inset:'-8%',pointerEvents:'none',opacity:'0',background:i===0?'radial-gradient(circle at 20% 28%,#eacaff99 0 2px,transparent 4px),radial-gradient(circle at 70% 66%,#baffcaaa 0 2px,transparent 5px),radial-gradient(circle at 86% 22%,#ffd1f599 0 3px,transparent 6px)':i===1?'repeating-radial-gradient(circle at 38% 48%,transparent 0 24px,#d1aaff33 26px 28px,transparent 30px 44px)':'radial-gradient(ellipse at 16% 78%,#75ffb844,transparent 36%),radial-gradient(ellipse at 84% 35%,#ca65ff55,transparent 32%)',backgroundSize:i===0?'190px 160px':'100% 100%'});visions.append(layer);return layer;});
  let visualRoot=null;
  function updateVisions(amount,level){const next=doc.querySelector('#world,#port,.max-world,.rv-world,.rv-stage');if(next!==visualRoot){visualRoot=next;if(next)next.append(visions);else visions.remove();}visions.style.display=amount>.001&&next?'block':'none';if(!next||amount<=.001)return;const css=win.getComputedStyle(next);const pose=(axis)=>{for(const prefix of ['--max-look-','--rv-look-','--','--p']){const v=parseFloat(css.getPropertyValue(prefix+axis));if(Number.isFinite(v))return Math.max(-1,Math.min(1,v));}return 0;};const x=pose('x'),y=pose('y');sheets.forEach((layer,i)=>{layer.style.opacity=String(i<level?amount*(.32+i*.08):0);layer.style.transform='translate3d('+x*(12+i*24)+'px,'+y*(8+i*16)+'px,0)';});}
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, alive = true, wasActive = true, bass = 0;
  const compact = win.matchMedia('(pointer:coarse), (max-width: 720px), (max-height: 500px)');
  function tick(time) {
    if (!alive) return;
    raf = win.requestAnimationFrame(tick);
    if (time - last < (compact.matches ? 100 : 50)) return; last = time;
    const state = session.snapshot();
    const amount = doc.hidden || reduced.matches ? 0 : state.amount;
    if (!amount && !wasActive) return;
    wasActive = amount > 0;
    const root=doc.documentElement;
    const level=Math.min(3,Math.max(1,state.level||1));
    const hue=({violette:48,cosmique:95,floraison:-30,feuch:25,reboot:140})[state.palette]??(state.profiles.includes('sator')?65:24);
    if(amount>.001){root.dataset.tripActive=String(level);root.style.setProperty('--trip-hue',String(hue*amount*(.6+level*.2))+'deg');root.style.setProperty('--trip-sat',String(1+amount*level*.22));}else{delete root.dataset.tripActive;root.style.removeProperty('--trip-hue');root.style.removeProperty('--trip-sat');}
    updateVisions(amount,level);
    let measured=0;
    if(amount>.001){try{measured=Number(sampleMusic?.()?.bass)||0;}catch{}}
    bass=amount>.001?bass*.65+Math.max(0,Math.min(1,measured))*.35:0;
    uv.update(visualRoot,{amount,level,bass});
    const t = time / 1000;
    const slow = state.profiles.includes('belette'), geometric = state.profiles.includes('sator');
    planes.forEach(({ id, flow, warp, depth }) => {
      const key = ['far','middle','near'][depth];
      doc.documentElement.style.setProperty('--liquid-' + key, amount > .001 && (!compact.matches || depth===1) ? `url("#${id}")` : 'blur(0px)');
      // No random jumps or flashing. Foreground flows more strongly than the horizon.
      flow.setAttribute('dx', String(Math.sin(t * (slow ? .14 : .23) + depth * .8) * 55));
      flow.setAttribute('dy', String(Math.cos(t * (geometric ? .27 : .17) + depth) * 42));
      const breath = .82 + .18 * Math.sin(t * .65 + depth * .5);
      const size = Math.min(win.innerWidth, win.innerHeight);
      warp.setAttribute('scale', String(amount * Math.min(compact.matches?24:60, size * .08) * (.55 + depth * .32) * breath * (.65 + level*.17)));
    });
  }
  raf = win.requestAnimationFrame(tick);
  return { destroy() { alive = false; win.cancelAnimationFrame(raf); style.remove(); svg.remove(); visions.remove(); uv.destroy(); delete doc.documentElement.dataset.tripActive; doc.documentElement.style.removeProperty('--trip-hue'); doc.documentElement.style.removeProperty('--trip-sat'); for (const key of ['far','middle','near']) doc.documentElement.style.removeProperty('--liquid-' + key); } };
}
