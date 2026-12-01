import {createIslandNature} from './island-nature.js';
import {createIslandAudio} from './island-audio.js';
import {createFeuchFrequencies} from './feuch-frequencies.js';
import {createLivingScene} from './living-scene.js';
export function mountAloisiaStage(root,place,{gestureRoot=root}={}){
 const nature=createIslandNature(),music=createIslandAudio(),freq=createFeuchFrequencies(),living=createLivingScene(root);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const glow=document.createElement('div');Object.assign(glow.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'1',background:'radial-gradient(ellipse at 55% 60%,#ffcf83,transparent 70%)',mixBlendMode:'screen',opacity:'0'});root.append(glow);
 let alive=true,started=false,starting=false,raf=0,phase='phase-signal',night=false;const abort=new AbortController();
 function apply(){music.setScene(place,night);nature.setScene(place,night);living.setScene(place,night);living.setInfluence(phase==='phase-feuch'?[.65,0,.2]:phase==='phase-reboot'?[0,.55,.1]:phase==='phase-sator'?[0,0,.65]:[0,0,0]);root.dataset.aloisiaNight=String(night);}
 async function sync(){const h=new Date().getHours();let dark=h<7||h>=19,p='phase-signal';try{const r=await fetch('https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience',{cache:'no-store',signal:abort.signal});if(r.ok){const d=await r.json();if(['phase-signal','phase-feuch','phase-reboot','phase-sator'].includes(d.phase)){p=d.phase;if(p!=='phase-signal'&&typeof d.night==='boolean')dark=d.night;}}}catch{}if(alive){night=dark;phase=p;apply();}}
 async function start(){if(!alive||started||starting)return;starting=true;try{const natural= nature.start().catch(()=>{});const stream=await music.start();await natural;if(!alive)return;await freq.connect(stream);started=true;}catch{}finally{starting=false;}}
 function visibility(){if(document.hidden){music.pause();nature.pause();}else if(started){music.resume();nature.resume();}}
 function frame(){if(!alive)return;raf=requestAnimationFrame(frame);if(document.hidden)return;const v=freq.sample();const style=getComputedStyle(root);const x=parseFloat(style.getPropertyValue('--x')||style.getPropertyValue('--rv-face-x')||style.getPropertyValue('--max-look-x'))||0;nature.setBirds(living.getBirds());nature.setPerspective(x,place==='waterfall'?1.8:1);living.setAudio(reduced.matches?{bass:0,mid:0,treble:0}:v);glow.style.opacity=String(reduced.matches?0:Math.min(.12,v.bass*.3));}
 const h=new Date().getHours();night=h<7||h>=19;apply();void sync();const timer=setInterval(sync,30000);gestureRoot.addEventListener('pointerdown',start,{passive:true});document.addEventListener('visibilitychange',visibility);frame();
 return {destroy(){alive=false;abort.abort();clearInterval(timer);cancelAnimationFrame(raf);gestureRoot.removeEventListener('pointerdown',start);document.removeEventListener('visibilitychange',visibility);living.destroy();music.destroy();nature.destroy();void freq.destroy();glow.remove();delete root.dataset.aloisiaNight;}};
}
