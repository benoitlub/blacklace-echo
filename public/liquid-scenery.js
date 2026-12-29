import { photismFrame } from './photism-engine.js';
// Coherent noise is advected rather than regenerated: pixels flow, UI never moves.
// A single filter per depth plane keeps parallax, night grading and image decoding native.
export function mountLiquidScenery(doc, session, sampleAudio = () => undefined) {
  const win = doc.defaultView, ns = 'http://www.w3.org/2000/svg';
  const filmedTrail = Boolean(doc.querySelector('#stage[data-filmed-trail]'));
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
  // The roll has one sparse, feathered mask: only little pockets of scenery
  // bend. The original, unchanged pixels fill every other part of the image.
  const blob=doc.createElementNS(ns,'filter');
  for(const [k,v] of Object.entries({id:'blacklace-roll-blobs',x:'-10%',y:'-10%',width:'120%',height:'120%','color-interpolation-filters':'sRGB'}))blob.setAttribute(k,v);
  const primitive=(tag,attrs)=>{const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);blob.append(n);return n};
  primitive('feTurbulence',{type:'fractalNoise',baseFrequency:'.009 .014',numOctaves:'1',seed:'32',result:'field'});
  const blobShift=primitive('feOffset',{in:'field',dx:'0',dy:'0',result:'warping'});
  const blobWarp=primitive('feDisplacementMap',{in:'SourceGraphic',in2:'warping',scale:'0',xChannelSelector:'R',yChannelSelector:'G',result:'bent'});
  primitive('feTurbulence',{type:'fractalNoise',baseFrequency:'.005 .007',numOctaves:'1',seed:'71',result:'pockets'});
  const maskShift=primitive('feOffset',{in:'pockets',dx:'0',dy:'0',result:'pocketMotion'});
  primitive('feColorMatrix',{in:'pocketMotion',type:'matrix',values:'0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  3.2 3.2 3.2 0 -5.3',result:'sparseMask'});
  primitive('feGaussianBlur',{in:'sparseMask',stdDeviation:'8',result:'softMask'});
  primitive('feComposite',{in:'bent',in2:'softMask',operator:'in',result:'localWarp'});
  primitive('feComposite',{in:'SourceGraphic',in2:'softMask',operator:'out',result:'untouched'});
  primitive('feComposite',{in:'localWarp',in2:'untouched',operator:'arithmetic',k1:'0',k2:'1',k3:'1',k4:'0'});defs.append(blob);
  const style = doc.createElement('style');
  // Match scene surfaces only: no controls, portraits, hotspots or typography.
  style.textContent = `
    #world > .layer {filter:var(--roll-warm,brightness(1)) var(--liquid-far,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg))!important}
    #world > .layer[data-layer=far] {filter:var(--roll-warm,brightness(1)) var(--roll-blob,blur(0px)) var(--liquid-far,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg))!important}
    #world > .layer[data-layer=middle] {filter:var(--roll-warm,brightness(1)) var(--liquid-middle,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg))!important}
    #world > .layer[data-layer=near] {filter:var(--roll-warm,brightness(1)) var(--liquid-near,blur(0px)) saturate(var(--near-sat,1)) hue-rotate(var(--near-hue,0deg))!important}
    #stage[data-filmed-trail] #vista {filter:var(--film-bag-filter,none)}
    html[data-feuchroll-blobs] #stage[data-filmed-trail] #vista {filter:var(--film-bag-filter,brightness(1)) var(--roll-blob,blur(0px))}
    html[data-feuchroll-active] #world[data-semantic-interior]:not([data-slobodane-vision=photism]) .semantic-interior-stack {filter:var(--roll-warm,brightness(1)) var(--roll-blob,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg));transition:none}
    #port .landscape.base,#port .depth.far {filter:var(--roll-warm,brightness(1)) var(--roll-blob,blur(0px)) var(--liquid-far,blur(0px))}
    #port .depth.mid,.scene img.backdrop {filter:var(--roll-warm,brightness(1)) var(--liquid-middle,blur(0px))}
    #port .depth.near,.scene img.furniture {filter:var(--roll-warm,brightness(1)) var(--liquid-near,blur(0px))}
    img.rv-scene,.max-master {filter:var(--roll-warm,brightness(1)) var(--roll-blob,blur(0px)) var(--liquid-middle,blur(0px))}
    /* The reader is a sibling of these scenery surfaces. Text, controls,
       bookmark and the physical-looking book remain in the stable plane. */
    #baie #panorama, body[data-bl-ui-page=siesto] #scene #photo, body[data-bl-ui-page=siesto] #scene #living {filter:var(--roll-warm,brightness(1)) var(--roll-blob,blur(0px)) var(--liquid-middle,blur(0px))}
    .max-plane,.max-photo {filter:var(--roll-warm,brightness(1)) var(--liquid-middle,blur(0px))}
    .rotas-visit--night img.rv-scene {filter:var(--roll-warm,brightness(1)) var(--roll-blob,blur(0px)) var(--liquid-middle,blur(0px)) brightness(.48) saturate(.66) contrast(1.04) hue-rotate(9deg)}
  `;
  doc.head.append(style);
  const dust=doc.createElement('canvas'); dust.setAttribute('aria-hidden','true');
  Object.assign(dust.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'3',display:'none'});
  doc.body.append(dust); const dc=dust.getContext('2d');
  const motes=Array.from({length:44},(_,i)=>({x:(i*.61803398875)%1,y:(i*.41421356)%1,p:i*2.39996,r:1+i%3*.45}));
  function rollDust(t,amount,bass){
    if(!dc)return;
    dust.style.display=amount>.001?'block':'none'; if(amount<=.001)return;
    const w=win.innerWidth,h=win.innerHeight;
    if(dust.width!==w||dust.height!==h){dust.width=w;dust.height=h;}
    dc.clearRect(0,0,w,h);
    for(const m of motes){const x=(m.x+.018*Math.sin(t*.23+m.p))*w,y=((m.y-t*.009)%1+1)%1*h;
      dc.globalAlpha=amount*(.18+.36*(.5+.5*Math.sin(t*.8+m.p))+.22*bass);
      dc.fillStyle='#ffdc91';dc.beginPath();dc.arc(x,y,m.r*(1+bass*.3),0,Math.PI*2);dc.fill();}
    dc.globalAlpha=1;
  }
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, alive = true, wasActive = true, signal = {}, trebleSmooth=0, blobPhase=0;
  function tick(time) {
    if (!alive) return;
    raf = win.requestAnimationFrame(tick);
    if (time - last < 32) return; last = time;
    const state = session.snapshot();
    const world = doc.querySelector('#world');
    const elapsed = Date.now() - Number(world?.dataset.slobodaneStarted);
    const tasting = world?.dataset.scene === 'refuge' && world.dataset.slobodaneVision === 'photism' && elapsed >= 0 && elapsed < 25000 && !doc.querySelector('#stage.no-night-flicker');
    const localAmount = tasting ? state.intensity * Math.min(1, elapsed / 2800, (25000-elapsed)/3500) : 0;
    const roll = state.profiles.includes('roll') && !tasting;
    const amount = doc.hidden || reduced.matches ? 0 : Math.max(state.amount, localAmount);
    if (!amount && !wasActive) return;
    wasActive = amount > 0;
    const t = time / 1000;
    const bands=sampleAudio()||{}; const bass=Math.max(0,Math.min(1,Number(bands.bass)||0));
    rollDust(t,roll?amount:0,bass);
    const treble=Math.max(0,Math.min(1,Number(bands.treble)||0));
    // The local blobs follow the real upper frequency band; no motion in silence.
    trebleSmooth=roll&&amount>0?trebleSmooth*.85+treble*.15:0;
    blobPhase+=trebleSmooth*.085;
    const blobOn=roll&&amount>.001&&trebleSmooth>.008;
    doc.documentElement.toggleAttribute('data-feuchroll-active',roll&&amount>.001);
    doc.documentElement.toggleAttribute('data-feuchroll-blobs',blobOn);
    doc.documentElement.style.setProperty('--roll-blob',blobOn?'url("#blacklace-roll-blobs")':'blur(0px)');
    blobWarp.setAttribute('scale',String(blobOn?Math.min(18,Math.min(win.innerWidth,win.innerHeight)*.042)*amount*Math.min(1,trebleSmooth*3):0));
    if(blobOn){
      blobShift.setAttribute('dx',String(Math.sin(blobPhase*.8)*22));blobShift.setAttribute('dy',String(Math.cos(blobPhase*.65)*16));
      maskShift.setAttribute('dx',String(Math.sin(blobPhase*.5)*35));maskShift.setAttribute('dy',String(Math.sin(blobPhase*.35)*28));
    }
    signal = photismFrame(sampleAudio(), (state.trance || tasting) ? amount : 0, signal);
    const trance = (state.trance || tasting) && amount > 0;
    const slow = state.profiles.includes('belette'), geometric = state.profiles.includes('sator');
    doc.documentElement.style.setProperty('--photism-spark', String(signal.spark));
    doc.documentElement.dataset.photism = trance ? 'trance' : 'off';
    if (filmedTrail) {
      // Only the decor canvas moves; touch controls, headings and the particle layer stay stable.
      const tone = roll ? `sepia(${amount*.24}) saturate(${1+amount*.18}) brightness(${1+amount*(.025+.075*bass)})`
        : `url("#blacklace-liquid-1") saturate(${1+amount*.28})`;
      doc.documentElement.style.setProperty('--film-bag-filter', amount > .001 ? tone : 'none');
    }
    doc.documentElement.style.setProperty('--roll-warm', roll ? `sepia(${amount*.24}) saturate(${1+amount*.18}) brightness(${1+amount*(.025+.075*bass)})` : 'brightness(1)');
    planes.forEach(({ id, flow, warp, depth }) => {
      const key = ['far','middle','near'][depth];
      doc.documentElement.style.setProperty('--liquid-' + key, amount > .001 && !roll ? `url("#${id}")` : 'blur(0px)');
      // No random jumps or flashing. Foreground flows more strongly than the horizon.
      flow.setAttribute('dx', String(Math.sin(t * (slow ? .14 : .23) + depth * .8) * (55 + signal.curl * 75)));
      flow.setAttribute('dy', String(Math.cos(t * (geometric ? .27 : .17) + depth) * (42 + signal.curl * 58)));
      const breath = .82 + .18 * Math.sin(t * .65 + depth * .5);
      const size = Math.min(win.innerWidth, win.innerHeight);
      warp.setAttribute('scale', String(amount * Math.min(100, size * .14) * (.55 + depth * .32) * breath * (1 + signal.warp * .8)));
    });
  }
  raf = win.requestAnimationFrame(tick);
  return { destroy() { alive = false; win.cancelAnimationFrame(raf); style.remove(); svg.remove(); dust.remove(); doc.documentElement.style.removeProperty('--roll-warm'); doc.documentElement.style.removeProperty('--roll-blob'); doc.documentElement.removeAttribute('data-feuchroll-active'); doc.documentElement.removeAttribute('data-feuchroll-blobs'); doc.documentElement.style.removeProperty('--film-bag-filter'); delete doc.documentElement.dataset.photism; doc.documentElement.style.removeProperty('--photism-spark'); for (const key of ['far','middle','near']) doc.documentElement.style.removeProperty('--liquid-' + key); } };
}

