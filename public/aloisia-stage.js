import {createIslandNature} from './island-nature.js';
import {createIslandAudio} from './island-audio.js';
import {createLivingScene} from './living-scene.js';
import {createSunset} from './island-sunset.js';
import {resolveIslandMotion} from './island-ambience.js';
export function mountAloisiaStage(root,place,{gestureRoot=root,onMusicFrame}={}){
 const nature=createIslandNature(),music=createIslandAudio(),living=createLivingScene(root);
 const sunset=place==='max'?createSunset('max'):null;
 let soundScene=place;
 let shared;try{shared=window.parent!==window ? window.parent.blacklaceSharedAudio : undefined;}catch{} const hosted=Boolean(shared);
 const quietHost=gestureRoot.closest('.rotas-visit,.max-clean');let quietTimer;function reveal(){if(!quietHost)return;quietHost.dataset.quiet='false';clearTimeout(quietTimer);quietTimer=setTimeout(()=>{if(!quietHost.querySelector('details[open]')&&!quietHost.matches(':has(.rv-note),.max-panel-open,:has([data-interacting])'))quietHost.dataset.quiet='true';},8000);}quietHost?.addEventListener('pointerdown',reveal,{capture:true});quietHost?.addEventListener('keydown',reveal);reveal();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const glow=document.createElement('div');Object.assign(glow.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'3',background:'radial-gradient(ellipse at 55% 60%,#ffcf83,transparent 70%)',mixBlendMode:'screen',opacity:'0'});root.append(glow);
 const holds=new Set();
 let alive=true,started=false,muted=sessionStorage.getItem('blacklace-audio')==='off',starting=false,raf=0,phase='phase-signal',night=false;let motion=resolveIslandMotion(undefined,undefined,place);const abort=new AbortController();
 function apply(){music.setScene(soundScene,night);nature.setScene(soundScene,night);nature.setIntervention?.(soundScene,reduced.matches?'phase-signal':phase);living.setScene(place,night);living.setIntervention(phase);living.setInfluence(phase==='phase-feuch'?[.65,0,.2]:phase==='phase-reboot'?[0,.55,.1]:phase==='phase-sator'?[0,0,.65]:[0,0,0]);root.dataset.aloisiaNight=String(night);root.dispatchEvent(new CustomEvent('blacklace:ambience',{detail:{...motion,phase,night}}));}
 async function sync(){let payload;try{const r=await fetch('https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience',{cache:'no-store',signal:abort.signal});if(r.ok)payload=await r.json();}catch{}if(alive){motion=resolveIslandMotion(payload,undefined,place);({night,phase}=motion);sunset?.select(motion);apply();}}
 async function start(){if(hosted||!alive||started||starting||muted||holds.size)return;starting=true;try{const natural= nature.start().catch(()=>{});await music.start();await natural;if(!alive)return;started=true;visibility();if(window.parent===window)sessionStorage.setItem('blacklace-audio','on');}catch{}finally{starting=false;}}
 function visibility(){if(!alive||hosted)return;if(document.hidden||muted||holds.size){music.pause();nature.pause();}else if(started){music.resume();nature.resume();}}
 function frame(timestamp=0){if(!alive)return;raf=requestAnimationFrame(frame);if(document.hidden)return;
  if(sunset){
    const beach=root.classList.contains('max-world--plage')&&!reduced.matches;
    const canvas=sunset.canvas;
    if(!beach){if(canvas.parentNode)canvas.remove();}
    else{
      const set=root.querySelector('.max-set');
      if(set&&canvas.parentNode!==set)set.querySelector('.max-master')?.after(canvas);
      if(set)sunset.draw(timestamp/1000);
    }
  }
  const a=music.sample(),b=nature.sample();onMusicFrame?.(muted&&!hosted?undefined:(place==='max'?b:a),timestamp,reduced.matches);const level=key=>muted&&!hosted?0:Math.min(1,(a?.[key]??0)+(b?.[key]??0));const v={bass:level("bass"),mid:level("mid"),treble:level("treble"),energy:level("energy")};const style=getComputedStyle(root);const x=parseFloat(style.getPropertyValue('--rv-look-x')||style.getPropertyValue('--max-look-x')||style.getPropertyValue('--px')||style.getPropertyValue('--x'))||0;nature.setBirds(living.getBirds());nature.setPerspective(x,place==='waterfall'?1.8:1);living.setAudio(reduced.matches?{bass:0,mid:0,treble:0}:v);root.style.setProperty('--island-music-bass',String(reduced.matches?0:v.bass));glow.style.opacity=String(reduced.matches?0:Math.min(.10,v.bass*.25));}
 const h=new Date().getHours();night=h<7||h>=19;apply();void sync();const timer=setInterval(sync,30000);const button=document.createElement('button');button.type='button';button.dataset.islandAudioControl='';button.hidden=hosted;button.textContent='♪';button.setAttribute('aria-label','Activer ou couper les ambiances');Object.assign(button.style,{position:'absolute',right:'12px',bottom:'12px',zIndex:'30',background:'#17232199',color:'#fff',border:'1px solid #ffffff55',borderRadius:'50%',width:'44px',height:'44px',cursor:'pointer'});gestureRoot.append(button);button.addEventListener('click',()=>{if(!started){muted=false;void start();return;}muted=!muted;sessionStorage.setItem('blacklace-audio',muted?'off':'on');button.textContent=muted?'♩':'♪';button.setAttribute('aria-pressed',String(!muted));visibility();});const retry=event=>{if(!event.target.closest?.('.max-beach-radio-control,.max-beach-radio-panel')&&!muted&&!started)void start();};gestureRoot.addEventListener('pointerdown',retry,{passive:true});if(sessionStorage.getItem('blacklace-audio')==='on')void start();const external=event=>{const link=event.target.closest?.('a[href]');if(!link||link.hasAttribute('data-radio-fallback')||new URL(link.href).hostname!=='open.spotify.com'||window.parent!==window)return;muted=true;music.pause();nature.pause();button.textContent='♩';button.setAttribute('aria-pressed','false');};gestureRoot.addEventListener('click',external);document.addEventListener('visibilitychange',visibility);frame();
 return {holdAmbience(){if(shared?.holdAmbience)return shared.holdAmbience();const token=Symbol('scene-audio-hold');holds.add(token);visibility();return()=>{if(holds.delete(token))visibility();};},setSoundScene(id){if(id===soundScene)return;soundScene=id;music.setScene(id,night);nature.setScene(id,night);nature.setIntervention?.(id,reduced.matches?'phase-signal':phase);},destroy(){alive=false;clearTimeout(quietTimer);quietHost?.removeEventListener('pointerdown',reveal,true);quietHost?.removeEventListener('keydown',reveal);if(quietHost)delete quietHost.dataset.quiet;abort.abort();clearInterval(timer);cancelAnimationFrame(raf);button.remove();gestureRoot.removeEventListener('click',external);gestureRoot.removeEventListener('pointerdown',retry);document.removeEventListener('visibilitychange',visibility);sunset?.canvas.remove();living.destroy();music.destroy();nature.destroy();glow.remove();delete root.dataset.aloisiaNight;root.style.removeProperty('--island-music-bass');}};
}

