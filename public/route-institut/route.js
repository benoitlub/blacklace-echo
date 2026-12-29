import {mountRbsStation} from '../rbs-station.js?v=ground-anchor-1';
import {resolveIslandAmbience} from '../island-ambience.js';
import {assetFor, normalizeStop, STOPS, routeIsReady, nextStep, ROTAS_STAIRS} from './contract.mjs?v=automatic-walk-1';
const $=id=>document.getElementById(id);
const stage=$('route'), art=$('scene-art'), title=$('stop-name'), status=$('status'), walk=$('walk'), back=$('back'), door=$('door'),forwardLink=$('next-stop');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fromPorsa=new URLSearchParams(location.search).get('from')==='porsa-rotas';
if(fromPorsa)door.href='../feuch-institute/?from=parvis&return=porsa-rotas#hall';
let stop=null, scene, draw, raf=0, last=0, serial=0, payload, night=null, look=null, playing=false,holdAuto=false;
const camera={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0};
const clamp=(x,low,hi)=>Math.max(low,Math.min(hi,x));
let host;try{if(parent!==window)host=parent.blacklaceImmersion}catch{}
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',event=>{
 if(event.button===0&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!event.shiftKey&&host?.navigate(a.href))event.preventDefault();
}));
function updateControls(){
 const forward=stop&&nextStep(stop);
 walk.hidden=!scene||!forward||(!reduced.matches&&camera.f>=1);
 walk.textContent=playing?'Pause':camera.f?'Reprendre':'Avancer';
 walk.setAttribute('aria-pressed',String(playing));
 forwardLink.hidden=!scene||!forward||reduced.matches;
 if(forward){forwardLink.href='#'+forward;forwardLink.textContent=forward==='parvis'?'Rejoindre le parvis':'Rejoindre le virage';}
 door.hidden=!scene||!!forward;
 const previous=stop&&nextStep(stop,-1);
 back.href=previous?'#'+previous:fromPorsa?'../porsa-rotas/#rond':ROTAS_STAIRS;
 back.textContent=previous?'Demi-tour':fromPorsa?'Revenir au rond-point':'Revenir aux escaliers';
}
function paint(now=performance.now(),dt=0){
 if(!scene)return;
 stage.dataset.progress=camera.f.toFixed(3);
 stage.dataset.lookX=camera.panX.toFixed(2);
 stage.style.setProperty('--look-x',clamp(camera.panX/15,-38,38)+'px');
 stage.style.setProperty('--look-y',clamp(camera.panY/15,-25,25)+'px');
 if(draw&&!reduced.matches){
  try{
   const cam=draw(scene,camera,now/1000,dt);
   stage.dataset.cameraZ=String(cam.z);
   if(station&&cam&&cachedProject)station.project((u,v)=>cachedProject(scene,cam,u,v,stage.clientWidth,stage.clientHeight),stage.clientWidth,stage.clientHeight);
  }catch{draw=null;station?.project(null);stage.querySelectorAll('canvas').forEach(x=>{x.hidden=true});}
 }else station?.project(null);
}
function stopWalk(){playing=false;last=0;cancelAnimationFrame(raf);raf=0;camera.motion=0;stage.dataset.walk='idle';updateControls();}
function tick(now){
 if(!playing||document.hidden||!scene){stopWalk();return;}
 const dt=last?Math.min(.25,(now-last)/1000):0;last=now;
 camera.f=Math.min(1,camera.f+dt/scene.time);
 camera.phase+=dt*5.2;camera.motion=Math.min(1,camera.f*10,(1-camera.f)*10);
 camera.intro=1-Math.min(1,camera.f/.13);
 paint(now,dt);
 if(camera.f>=1){stopWalk();if(nextStep(stop))location.hash=nextStep(stop);return;}
 raf=requestAnimationFrame(tick);
}
function resume(){
 if(!scene||!nextStep(stop)||camera.f>=1)return;
 if(reduced.matches){if(nextStep(stop))location.hash=nextStep(stop);return;}
 if(!playing&&!document.hidden&&draw){playing=true;last=0;stage.dataset.walk='walking';updateControls();raf=requestAnimationFrame(tick);}
}
walk.addEventListener('click',()=>playing?stopWalk():resume());
 back.addEventListener('click',()=>{holdAuto=true;stopWalk();});
stage.addEventListener('pointerdown',e=>{
 if(reduced.matches||!scene||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button,a'))return;
 look={id:e.pointerId,x:e.clientX,y:e.clientY,px:camera.panX,py:camera.panY,resume:playing};
 stage.setPointerCapture?.(e.pointerId);stopWalk();camera.motion=0;
});
stage.addEventListener('pointermove',e=>{
 if(look?.id!==e.pointerId)return;
 camera.panX=clamp(look.px-(e.clientX-look.x)*1.8,-510,510);
 camera.panY=clamp(look.py-(e.clientY-look.y)*1.4,-260,260);paint();
});
function endLook(e){
 if(look?.id!==e.pointerId)return;
 const resumeAfter=look.resume;look=null;if(resumeAfter)resume();
}
['pointerup','pointercancel','lostpointercapture'].forEach(name=>stage.addEventListener(name,endLook));
stage.addEventListener('keydown',e=>{
 if(e.target!==stage||!scene||reduced.matches)return;
 const x=e.key==='ArrowRight'?-24:e.key==='ArrowLeft'?24:0;
 const y=e.key==='ArrowDown'?-24:e.key==='ArrowUp'?24:0;
 if(x||y){e.preventDefault();camera.panX=clamp(camera.panX+x,-510,510);camera.panY=clamp(camera.panY+y,-260,260);paint();}
});
let cachedPainter,cachedProject,station,stationHost;
function clearStation(){station?.destroy();stationHost?.remove();station=stationHost=null;}
async function render(){
 const token=++serial;
 const previous=stop;
 stop=normalizeStop(location.hash.slice(1));const returning=previous&&STOPS.findIndex(s=>s.id===stop)<STOPS.findIndex(s=>s.id===previous);
 const auto=!holdAuto&&!returning&&stop!=='parvis';holdAuto=false;stage.dataset.stop=stop;look=null;stopWalk();clearStation();
 const info=STOPS.find(s=>s.id===stop);const light=resolveIslandAmbience(payload).night;
 night=light;title.textContent=info.title;scene=null;updateControls();
 const img=new Image();img.src=assetFor(stop,light);
 try{await img.decode()} catch {
  if(token===serial){art.hidden=true;stage.querySelectorAll('canvas').forEach(x=>{x.hidden=true});status.textContent='Ce passage n’est pas encore ouvert.';}
  return;
 }
 if(token!==serial)return;
 art.alt=info.alt;art.src=img.src;art.hidden=false;
 scene={image:img,index:22,keys:info.keys,z:info.z,time:info.time,walkTerrain:'paved',stride:1.12};
 Object.assign(camera,{f:0,panX:0,panY:0,phase:0,motion:0,intro:stop==='parvis'?0:1});
 status.textContent='';
 if(!reduced.matches){
  stage.querySelectorAll('canvas').forEach(x=>{x.hidden=false});
  try{if(!cachedPainter){const mod=await import('../balade/paysage.js');if(token!==serial)return;cachedPainter=mod.createPainter($('vista'),$('air'));cachedProject=mod.projectScenePoint;}draw=cachedPainter; }catch{draw=null;stage.querySelectorAll('canvas').forEach(x=>{x.hidden=true});}
 }else stage.querySelectorAll('canvas').forEach(x=>{x.hidden=true});
 if(stop==='parvis'){stationHost=document.createElement('div');stage.insertBefore(stationHost,stage.querySelector('.foot'));station=mountRbsStation(stationHost,{site:'institut',night:light,x:.48,y:.64,height:.15,cover:[1536,864,reduced.matches?1:1.09]});}
 updateControls();paint();
 if(auto&&!reduced.matches&&!document.hidden)resume();
}
let live=false, checking=false;
const initialPhase = new URLSearchParams(location.search).get('phase');
if(initialPhase==='night'||initialPhase==='day')payload={phase:'phase-reboot',night:initialPhase==='night'};
async function refreshClock(){
 if(checking||document.hidden||initialPhase==='day'||initialPhase==='night')return;
 checking=true;
 try{
  const endpoint='https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience';
  const response=await fetch(endpoint,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6000)});
  if(response.ok)payload=await response.json();
 } catch {}
 finally {checking=false;}
 if(live&&resolveIslandAmbience(payload).night!==night&&!playing){holdAuto=true;void render();}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWalk();else if(live)void refreshClock();});
window.addEventListener('resize',()=>requestAnimationFrame(()=>paint()));
window.addEventListener('hashchange',()=>{if(live)void render();});
reduced.addEventListener('change',()=>{if(live){holdAuto=true;void render();}});
try{
 const response=await fetch('./ready.json',{cache:'no-store'});
 live=response.ok&&routeIsReady(await response.json());
}catch{}
if(live){void render();void refreshClock();setInterval(refreshClock,30000);}
