import {activeFeuchFrequency,FEUCH_FREQUENCY} from '../feuch-frequency-calendar.mjs';
import {FESTIVAL_TRACK} from '../feuch-frequency-audio.mjs';

// Art and lights share one SVG viewBox, hence crop together (portrait and landscape).
export function mountFeuchFrequency({world,stage,music,calm=()=>false,now=Date.now,startListening=()=>{}}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const rig=document.createElement('div');rig.id='feuch-frequency-rig';rig.hidden=true;
  rig.setAttribute('aria-hidden','true');
  rig.style.cssText='position:absolute;inset:0;z-index:3;pointer-events:none;overflow:hidden';
  const ns='http://www.w3.org/2000/svg';
  rig.innerHTML=`<svg viewBox="0 0 1024 576" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" xmlns="${ns}" aria-hidden="true">
  <defs><filter id="ff-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="11"/></filter>
  <filter id="ff-glow" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="4"/></filter>
  <linearGradient id="ff-console" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#334754"/><stop offset=".8" stop-color="#10212e"/><stop offset="1" stop-color="#07131c"/></linearGradient>
  <linearGradient id="ff-metal"><stop stop-color="#6c6d77"/><stop offset=".24" stop-color="#252a38"/><stop offset=".70" stop-color="#4c4561"/><stop offset="1" stop-color="#1c252d"/></linearGradient>
  <pattern id="ff-panel" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 6 6 0 12 6 6 12Z" fill="none" stroke="#b0b4dc" stroke-opacity=".27" stroke-width=".65"/></pattern>
  <clipPath id="ff-existing-decks" clipPathUnits="userSpaceOnUse"><path d="M550 293 553 287 566 287 572 284 583 284 609 285 618 287 632 287 640 293 642 326 550 326Z M665 274 680 272 724 271 717 252 758 252 767 272 791 274 791 326 665 328Z"/></clipPath>
  <filter id="ff-equipment-night" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope=".74"/><feFuncG type="linear" slope=".81"/><feFuncB type="linear" slope=".91"/></feComponentTransfer></filter></defs>
  <image data-art width="1024" height="576"/>
  <g data-beams opacity=".88" style="mix-blend-mode:screen"></g><g data-lamps></g>
  <!-- The nocturnal master stays unchanged. If the existing authored consoles
       decode, clip ONLY their silhouettes and place them on this wooden deck.
       No daylight background is visible, and the optional equipment does not gate the lights. -->
  <g data-regie><g data-regie-fallback fill="url(#ff-console)" stroke="#546174" stroke-width=".65">
   <ellipse cx="624" cy="314" rx="99" ry="6" fill="#070a15" stroke="none" opacity=".66"/>
   <path d="M534 287 617 285 621 311 529 312Z"/><path d="M534 287 617 285 610 278 541 279Z" fill="url(#ff-metal)"/>
   <path d="M638 277 697 276 711 308 636 310Z"/><path d="M638 277 697 276 688 268 642 270Z" fill="url(#ff-metal)"/>
   <path d="M534 288 617 286 621 310 529 311Z M638 278 697 277 711 307 636 309Z" fill="url(#ff-panel)"/>
   <path d="M663 272 659 258 683 258 688 270Z" fill="#142633" stroke="#75828f"/><path d="M663 260h18l3 8h-18Z" fill="#4c96bb" opacity=".7"/>
   <path d="M538 288 615 286M641 278 695 277M529 312 621 311M636 310 711 308" stroke="#71e9e3" stroke-width="1.3" opacity=".68"/>
   <ellipse cx="554" cy="282" rx="8" ry="2.2" fill="#0e1420"/><ellipse cx="596" cy="281" rx="8" ry="2.2" fill="#0e1420"/>
   <path d="M573 281h9m-8 2h7" stroke="#f2bf7f" stroke-width="1.5"/><path d="M644 274h9m32 0h8" stroke="#b4a2ff" stroke-width="1.5"/>
   <path d="M478 289h25v25h-25Z M741 289h25v25h-25Z" fill="#17212b"/><path d="M482 292h17v18h-17Z M745 292h17v18h-17Z" fill="url(#ff-panel)"/>
  </g><g data-regie-photo style="display:none" transform="translate(-20 -9)"><image data-equipment-art width="1024" height="576" clip-path="url(#ff-existing-decks)" filter="url(#ff-equipment-night)"/></g></g>
  <g data-mandala opacity=".83" fill="none" style="mix-blend-mode:screen"></g><g data-floor opacity=".85" fill="none"></g><g data-dust></g></svg>`;
  const svg=rig.querySelector('svg');
  const resize=new ResizeObserver(()=>{const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;const visible=576*w/h;const x=Math.max(0,Math.min(1024-visible,625-visible/2));svg.setAttribute('viewBox',visible<1024?`${x} 0 ${visible} 576`:'0 0 1024 576');});resize.observe(world);
  const create=(type,a,parent)=>{const el=document.createElementNS(ns,type);for(const [k,v] of Object.entries(a))el.setAttribute(k,v);parent.append(el);return el};
  const beams=rig.querySelector('[data-beams]'),lamps=rig.querySelector('[data-lamps]'),mandala=rig.querySelector('[data-mandala]'),floor=rig.querySelector('[data-floor]'),dust=rig.querySelector('[data-dust]');
  // Sources attached to actual canopy beams in the nocturnal 1024×576 projection.
  const positions=[[455,158],[560,127],[682,130],[754,156]],colors=['#37f0ff','#935cff','#ff5fdb','#ffb850','#43ffbe'];
  const sources=positions.map(([x,y],i)=>{
    const glow=create('polygon',{fill:colors[i],filter:'url(#ff-soft)',opacity:'.55'},beams);
    const ray=create('line',{x1:x,y1:y,stroke:colors[i],'stroke-width':'1.4',opacity:'.48'},beams);
    create('path',{d:`M${x} ${y-12}v7`,stroke:'#28272d','stroke-width':3},lamps);
    create('ellipse',{cx:x,cy:y-2,rx:9,ry:7,fill:'#212430',stroke:'#9ba4b2','stroke-width':'.65'},lamps);
    const lamp=create('circle',{cx:x,cy:y,r:9,fill:colors[i],filter:'url(#ff-glow)'},lamps);
    const point=create('circle',{cx:x,cy:y,r:3,fill:'#fff6d8',opacity:'.75'},lamps);
    return {x,y,glow,ray,lamp,point};
  });
  const rings=[.45,.65,.85].map((r,i)=>create('path',{stroke:colors[i],'stroke-width':2,fill:'none'},mandala));
  const floorRings=[28,49,73].map((r,i)=>create('ellipse',{cx:624,cy:308,rx:r,ry:r*.105,stroke:colors[i],'stroke-width':2},floor));
  const particles=Array.from({length:42},(_,i)=>create('circle',{cx:432+(i*47)%390,cy:191+(i*63)%118,r:.6+(i%3)*.52,fill:colors[i%5]},dust));
  const panel=document.createElement('section');panel.id='feuch-frequency-panel';panel.hidden=true;panel.setAttribute('aria-label','Feuch Frequency');
  panel.style.cssText='position:absolute;top:max(10px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:8;width:min(270px,calc(100% - 122px));padding:6px 9px;border-radius:12px;background:#10282bdf;color:#fff4d5;text-align:center;border:1px solid #6fc8c088;font:12px system-ui;pointer-events:auto;';
  panel.innerHTML=`<strong>FEUCH FREQUENCY</strong><p data-status style="margin:3px 0">Tous les jours · ${FEUCH_FREQUENCY.timeLabel}</p><button type="button" data-listen hidden style="min-height:38px;padding:4px 10px;font:inherit">Écouter</button><details data-credit hidden><summary style="cursor:pointer">Crédits musique</summary>Overdream — Ultramarine · Soundprints (Sun Station Records, 2011) · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer" style="padding:0;min-height:0;border:0;background:none">CC BY 3.0</a> · <a href="https://archive.org/details/SSTAR12" target="_blank" rel="noopener noreferrer" style="padding:0;min-height:0;border:0;background:none">source</a></details>`;
  const status=panel.querySelector('[data-status]'),listen=panel.querySelector('[data-listen]'),credit=panel.querySelector('[data-credit]');
  panel.addEventListener('pointerdown',e=>e.stopPropagation());panel.addEventListener('pointerup',e=>e.stopPropagation());
  listen.onclick=()=>startListening();
  // Only install after the real world is available. Preserve normal paths and existing event overlays.
  world.append(rig);stage.append(panel);
  const style=document.createElement('style');style.textContent='#world[data-feuch-frequency=active]::after{opacity:0!important}';document.head.append(style);
  const far=world.querySelector(':scope > img[data-layer="far"]');
  let active=null,imageReady=false,imageStarted=false,raf=0,stopped=false,smooth={bass:0,mid:0,treble:0};
  function sync(){
    if(stopped)return;
    const here=world.dataset.scene==='celestial-plateau';
    const candidate=here?activeFeuchFrequency(now()):null;
    active=candidate;music.setFestivalSession?.(active);
    if(active&&!imageStarted){
      imageStarted=true;const art=new Image(),equipment=new Image();
      art.src=new URL('../assets/coastal-walk/celestial-plateau/night/master.webp',import.meta.url);
      void art.decode().then(()=>{svg.querySelector('[data-art]').setAttribute('href',art.src);imageReady=true;sync()}).catch(()=>{});
      equipment.src=new URL('../assets/events/feuch-frequency/plateau-regie.webp',import.meta.url);
      void equipment.decode().then(()=>{
        svg.querySelector('[data-equipment-art]').setAttribute('href',equipment.src);
        svg.querySelector('[data-regie-photo]').style.display='';svg.querySelector('[data-regie-fallback]').style.display='none';
      }).catch(()=>{});
    }
    const arrived=['arrived','still'].includes(stage.dataset.walk);
    const hasPlateau=Boolean(far&&!far.hidden&&far.getAttribute('src')?.includes('/celestial-plateau/'));
    // Never hide the festival just because the astronomical scene becomes night.
    // Keep the walk camera while approaching; after arrival this registered night
    // view carries the full lighting rig. With missing art, leave the base visible.
    panel.hidden=!here;
    rig.hidden=!(active&&arrived&&hasPlateau&&imageReady);
    credit.hidden=!active;
    if(rig.hidden)delete world.dataset.feuchFrequency;else world.dataset.feuchFrequency='active';
    const playing=music.playbackSnapshot?.().track===FESTIVAL_TRACK&&music.playbackSnapshot?.().playing;
    listen.textContent=playing?'Son actif':'Écouter';listen.disabled=Boolean(playing);listen.hidden=!active||Boolean(playing);
    status.textContent=active?(!arrived?'En approche · jusqu’à 18h00':playing?'En musique · jusqu’à 18h00':'Session en cours · jusqu’à 18h00'):'Tous les jours · 17h30–18h00 (Paris)';
    if(!here){credit.open=false;}
    // Existing source receives gain adjustment only during an active session.
    const bar=document.querySelector('#walk-progress');
    const p=arrived?1:Number(bar?.value||0)/(Number(bar?.max)||1);
    music.setFestivalApproach?.(active?Math.min(1,Math.max(0,p||0)):0);
  }
  const obs=new MutationObserver(sync);obs.observe(world,{attributes:true,attributeFilter:['data-scene']});obs.observe(stage,{attributes:true,attributeFilter:['data-walk']});
  if(far)obs.observe(far,{attributes:true,attributeFilter:['src','hidden']});
  if(far)far.addEventListener('load',sync);
  function tick(){
    if(stopped)return;
    raf=requestAnimationFrame(tick);
    if(document.hidden||rig.hidden)return;
    const off=calm()||reduced.matches,playing=music.playbackSnapshot?.().track===FESTIVAL_TRACK&&music.playbackSnapshot?.().playing;
    const v=playing&&!off?music.sample()||{}:{};
    for(const k of Object.keys(smooth)){const x=Math.min(1,Math.max(0,Number(v[k])||0));smooth[k]=off?0:smooth[k]*.88+x*.12}
    const {bass,mid,treble}=smooth,t=off?0:(now()-(active?.startMs||now()))/1000;
    for(const [i,p] of sources.entries()){
      const x=620+(i-1.5)*75+75*Math.sin(t*(.33+.04*i)+i*1.6),y=314+15*Math.sin(t*.43+i),spread=17+15*bass;
      p.glow.setAttribute('points',`${p.x-3},${p.y} ${p.x+3},${p.y} ${x+spread},${y} ${x-spread},${y}`);
      p.glow.setAttribute('opacity',String(.43+.37*bass+.10*mid));p.ray.setAttribute('x2',x);p.ray.setAttribute('y2',y);p.ray.setAttribute('opacity',String(.40+.40*mid));
      p.lamp.setAttribute('r',9+4*bass);p.point.setAttribute('opacity',String(.66+.30*treble));
    }
    for(const [i,path] of rings.entries()){
      const q=(.32+.25*i)*(.72+.12*mid+.12*bass),coords=[];
      for(let j=0;j<=96;j++){const th=j*Math.PI/48,rad=q*(1+.085*Math.cos(12*th+t*.9+i));coords.push((625+155*rad*Math.cos(th+t*.065)).toFixed(2)+' '+(170+42*rad*Math.sin(th+t*.065)).toFixed(2))}
      path.setAttribute('d','M'+coords.join('L')+'Z');path.setAttribute('stroke-width',1.2+1.4*bass);path.setAttribute('opacity',.42+.48*mid);
    }
    floorRings.forEach((p,i)=>{const r=(28+i*22)*(1+.15*bass);p.setAttribute('rx',r);p.setAttribute('ry',r*.105);p.setAttribute('opacity',.36+.44*bass)});
    particles.forEach((p,i)=>{p.setAttribute('opacity',off?0:.10+.55*treble);p.setAttribute('cx',432+(i*47)%390+7*Math.sin(t*.7+i));});
  }
  const timer=setInterval(sync,500);reduced.addEventListener('change',sync);sync();tick();
  return {destroy(){if(stopped)return;stopped=true;clearInterval(timer);cancelAnimationFrame(raf);obs.disconnect();resize.disconnect();far?.removeEventListener('load',sync);reduced.removeEventListener('change',sync);music.setFestivalSession?.(null);delete world.dataset.feuchFrequency;style.remove();rig.remove();panel.remove();}};
}
