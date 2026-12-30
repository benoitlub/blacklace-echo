import {createPainter,clamp,ease,projectScenePoint} from '../balade/paysage.js?v=porsa-depth-3';
import {startSound,step,environment} from '../balade/son.js?v=studio-spatial-1';
import {loadPorsaScene,PORSA_BRANCHES} from './route.js?v=automatic-walk-1';
import {mountEnvironmentInteractions,imageFrame} from '../environment-interactions.mjs';
import {mountEyeScene} from '../rotas-eye.mjs';
import {resolveIslandAmbience} from '../island-ambience.js';
const $=id=>document.getElementById(id);
const stage=$('porsa'),art=$('porsa-art'),choices=$('porsa-choices'),title=$('porsa-title'),back=$('porsa-back'),status=$('porsa-status'),pause=$('porsa-pause'),cancel=$('porsa-cancel');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const destinations={
 quai:{art:'quai',title:'Les maisons du quai',alt:'Le chemin pavé au bord du quai de Porsa Rotas.',caption:'Continue vers le carrefour. Glisse pour regarder autour de toi.',
  places:[{id:'rond',label:'Suivre le quai',dir:'↗',x:67,y:63,nx:61,ny:62,local:'rond'}]},
 rond:{art:'rond-point',title:'Le rond-point de Porsa Rotas',alt:'Trois chemins autour d’un îlot fleuri, face aux arches de Rotas.',caption:'À gauche, l’Institut. En face, Rotas. À droite, le petit port ou la plage.',
  places:[
   {id:'institut',label:'Institut du Feuch',dir:'↖',x:18,y:47,nx:18,ny:52,href:'../route-institut/?from=porsa-rotas#lisiere'},
   {id:'rotas',label:'Rotas',dir:'↑',x:50,y:42,nx:48,ny:40,href:'../map?place=rotas&from=porsa-rotas'},
   {id:'petit-port',label:'Petit port de Rotas',dir:'↗',x:81,y:52,nx:78,ny:52,href:'../petit-port-rotas/?scene=sortie&from=porsa-rotas'},
   {id:'plage',label:'Plage de Max Liberty',dir:'↗',x:77,y:77,nx:70,ny:70,local:'plage'}]},
 plage:{art:'plage-max',title:'La plage de Porsa',alt:'La plage devant le bar Max Liberty, au bord du ressac.',caption:'Le Max Liberty est au bout du sable.',
  places:[{id:'max',label:'Longer le sable vers Max Liberty',dir:'↑',x:52,y:53,nx:50,ny:54,href:'../map?place=max&from=porsa-rotas'}]}
};
const params=new URLSearchParams(location.search);
const eye=mountEyeScene(stage,{place:'rond'});
const life=mountEnvironmentInteractions(stage,{
 enabled:()=>['idle','walking'].includes(stage.dataset.walk),
 staticFrame:()=>imageFrame(art,stage),
 redraw:()=>{if(scene&&!playing)draw()},
});
let ambience,night,scene,id,revision=0,paint,pointer,raf=0,last=0,walk=null,playing=false,panX=0,panY=0,steps=0,markerOrigin=null,holdAuto=false,pendingAuto=false;
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:1};
let host,sharedNature;try{if(parent!==window){host=parent.blacklaceImmersion;sharedNature=parent.blacklaceSharedAudio?.nature}}catch{}
function setNature(){sharedNature?.setScene?.(id==='plage'?'porsa-plage':id==='rond'?'porsa-rond':'porsa-quai',night==='night')}
function phase(){const requested=params.get('phase');return requested==='night'||requested==='day'?requested:resolveIslandAmbience(ambience).night?'night':'day'}
function current(){return Object.hasOwn(destinations,location.hash.slice(1))?location.hash.slice(1):'quai'}
function routeHref(href){const url=new URL(href,location.href);if(host?.navigate(url.href))return;location.assign(url.href)}
function local(next){if(current()===next){void render();return}location.hash=next}
function draw(now=performance.now(),dt=0){
 if(!scene)return;
 // Keep the accepted artwork intact. The same painter as the coastal paths
 // reprojects its camera along a calibrated road, independently of touch look.
 state.panX=panX;state.panY=panY;
 try{
  if(!paint&&!reduced.matches){stage.dataset.painter='true';paint=createPainter($('vista'),$('air'));}
  if(paint&&!reduced.matches){const cam=paint(scene,state,now/1000,dt);stage.dataset.cameraX=String(cam.cx);stage.dataset.painter='true';const w=stage.clientWidth,h=stage.clientHeight;life.projected({project:(u,v)=>projectScenePoint(scene,cam,u,v,w,h),source:$('vista'),screen:true});if(!walk){syncWaypoints(cam);if(id==='rond')eye.position(...projectScenePoint(scene,cam,.49,.61,stage.clientWidth,stage.clientHeight));}}
  else {stage.dataset.painter='false';life.projected(null);if(id==='rond'){const w=stage.clientWidth,h=stage.clientHeight,scale=Math.max(w/1536,h/864);eye.position(w/2-.01*1536*scale,h/2+.11*864*scale);}}
 }catch{stage.dataset.painter='false';paint=null;life.projected(null);}
 stage.dataset.progress=state.f.toFixed(3);
 stage.dataset.lookX=panX.toFixed(2);
}
function stop(){playing=false;last=0;cancelAnimationFrame(raf);raf=0;state.motion=0;pause.textContent='Reprendre';pause.setAttribute('aria-pressed','false');}
function finish(target){stop();walk=null;stage.dataset.walk='idle';if(target.local)local(target.local);else routeHref(target.href)}
function tick(now){
 if(!playing||!walk||document.hidden){stop();return}
 const dt=last?Math.min(.25,(now-last)/1000):0;last=now;
 state.f=Math.min(1,state.f+dt/scene.time);state.phase=state.f*scene.time*Math.PI*1.68;
 state.motion=ease(clamp(Math.min(state.f,1-state.f)*10));
 state.intro=1-ease(clamp(state.f/.13));draw(now,dt);
 if(!sharedNature)environment(-1,scene,state.f,dt);
 if(state.phase>.49+steps*Math.PI){step(scene.walkTerrain==='beach'?.43:.64);steps=1+Math.floor((state.phase-.49)/Math.PI);}
 if(state.f>=1&&!pointer){finish(walk);return}
 raf=requestAnimationFrame(tick);
}
function resume(){if(!walk||playing)return;playing=true;last=0;pause.textContent='Pause';pause.setAttribute('aria-pressed','true');raf=requestAnimationFrame(tick)}
function choose(target){
 if(!scene)return;
 if(walk){if(walk.id===target.id)finish(walk);return;}
 if(reduced.matches){finish(target);return}
 walk=target;scene={...scene,...(id==='rond'?(PORSA_BRANCHES[target.id]||{}):{})};
 if(target.local)void loadPorsaScene(destinations[target.local].art,night).catch(()=>{});
 setNature();stage.dataset.branch=target.id;
 stage.dataset.walk='walking';choices.hidden=false;pause.hidden=cancel.hidden=false;
 for(const marker of choices.children){
  marker.hidden=marker.dataset.target!==target.id;
  if(!marker.hidden){marker.style.setProperty('--bl-dx','0px');marker.style.setProperty('--bl-dy','0px');marker.replaceChildren(document.createTextNode('Rejoindre '+(target.id==='rond'?'le rond-point':target.id==='max'?'Max Liberty':target.label)+' maintenant'));marker.setAttribute('aria-label','Rejoindre '+(target.id==='rond'?'le rond-point':target.id==='max'?'Max Liberty':target.label)+' maintenant');}
 }
 status.textContent='En direction de '+target.label.toLowerCase()+'… Touche le repère pour aller directement.';
 state.f=0;state.phase=0;state.intro=1;steps=0;startSound(Boolean(sharedNature));resume();
}
// A touch browser can drop the synthetic click after a captured scenery
// drag (reproduced in Chromium touch emulation). Handle a stationary touch on this control at pointerup, exactly once.
// Keep native click for a mouse and keyboard (detail=0).
let pauseTouch=null,ignoreTouchClickUntil=0;
function togglePause(){if(walk)playing?stop():resume();}
pause.addEventListener('pointerdown',e=>{
 if(e.pointerType==='mouse'){ignoreTouchClickUntil=0;return;}
 if(!e.isPrimary||!walk)return;
 pauseTouch={id:e.pointerId,x:e.clientX,y:e.clientY};
 e.preventDefault();e.stopPropagation();
 pause.setPointerCapture?.(e.pointerId);
});
pause.addEventListener('pointerup',e=>{
 if(pauseTouch?.id!==e.pointerId)return;
 const stationary=Math.hypot(e.clientX-pauseTouch.x,e.clientY-pauseTouch.y)<=10;
 pauseTouch=null;ignoreTouchClickUntil=performance.now()+800;
 if(pause.hasPointerCapture?.(e.pointerId))pause.releasePointerCapture(e.pointerId);
 e.preventDefault();e.stopPropagation();
 if(stationary)togglePause();
});
for(const event of ['pointercancel','lostpointercapture'])pause.addEventListener(event,e=>{if(pauseTouch?.id===e.pointerId)pauseTouch=null});
pause.addEventListener('click',e=>{
 if(e.detail!==0&&performance.now()<ignoreTouchClickUntil){
  e.preventDefault();e.stopPropagation();return;
 }
 togglePause();
});
cancel.addEventListener('click',()=>{stop();walk=null;holdAuto=true;void render()});
back.addEventListener('click',()=>{stop();walk=null;if(id==='quai')routeHref('../port/');else if(id==='rond'){holdAuto=true;local('quai')}else local('rond')});
function syncWaypoints(cam){
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 if(!markerOrigin||markerOrigin.w!==w||markerOrigin.h!==h)markerOrigin={cam,w,h};
 for(const el of choices.children){const u=Number(el.dataset.u),v=Number(el.dataset.v),origin=projectScenePoint(scene,markerOrigin.cam,u,v,w,h),point=projectScenePoint(scene,cam,u,v,w,h);
  const dx=clamp(point[0]-origin[0],-w*.12,w*.12),dy=clamp(point[1]-origin[1],-h*.10,h*.10);
  el.style.setProperty('--bl-dx',dx+'px');el.style.setProperty('--bl-dy',dy+'px');
 }
}
function setChoices(view){
 markerOrigin=null;
 choices.replaceChildren();
 for(const target of view.places){
  const button=document.createElement('button');button.type='button';button.dataset.target=target.id;button.dataset.u=target.x/100;button.dataset.v=target.y/100;button.setAttribute('data-bl-ui-waypoint','');
  for(const [name,value] of [['left',target.x],['top',target.y],['narrow-left',target.nx],['narrow-top',target.ny]])button.style.setProperty('--'+name,value+'%');
  const direction=document.createElement('span');direction.className='dir';direction.textContent=target.dir;direction.setAttribute('aria-hidden','true');
  button.append(direction,document.createTextNode(target.label));button.addEventListener('click',()=>choose(target));choices.append(button);
 }
}
async function render({automatic}={}){
 const token=++revision;const previous=id;const next=current();const wasBack=previous==='rond'&&next==='quai';
 const comingFromMax=params.get('from')==='max'||params.get('from')==='max-liberty';
 // Keep the intended unambiguous departure across a replacement artwork
 // requested before its first decode. A real user stop/return stays idle.
 const shouldAuto=automatic??(!holdAuto&&!wasBack&&(next==='quai'||(next==='plage'&&!comingFromMax&&previous==='rond')));
 pendingAuto=shouldAuto;
 holdAuto=false;stop();walk=null;id=next;const view=destinations[id];night=phase();stage.dataset.place=id;stage.dataset.phase=night;stage.dataset.walk='loading';life.select('porsa-'+id,night);
 choices.hidden=true;pause.hidden=cancel.hidden=true;title.textContent=view.title;status.textContent='Le décor se charge…';
 back.textContent=id==='quai'?'← Retour au port':id==='rond'?'← Retour au quai':'← Retour au rond-point';
 try{
  const loaded=await loadPorsaScene(view.art,night);if(token!==revision)return;
  scene=loaded;art.src=loaded.image.src;art.alt=view.alt;panX=panY=0;delete stage.dataset.branch;setNature();
  Object.assign(state,{f:0,phase:0,motion:0,intro:1});setChoices(view);choices.hidden=false;status.textContent=view.caption;stage.dataset.walk='idle';draw();
  // A single, unambiguous path starts immediately. Crossroads retain their
  // deliberate choice; a return to the port or a cancelled walk must not loop.
  pendingAuto=false;
  if(shouldAuto&&!reduced.matches&&!document.hidden)choose(view.places[0]);
 }catch{if(token===revision){pendingAuto=false;stage.dataset.walk='error';stage.dataset.painter='false';status.textContent='Ce décor n’a pas pu être chargé. Le retour reste disponible.'}}
}
stage.addEventListener('pointerdown',e=>{
 if(reduced.matches||!scene||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button,a'))return;
 pointer={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY};stage.setPointerCapture?.(e.pointerId)
});
stage.addEventListener('pointermove',e=>{
 if(pointer?.id!==e.pointerId)return;panX=clamp(pointer.px+(pointer.x-e.clientX)*1.8,-510,510);panY=clamp(pointer.py+(pointer.y-e.clientY)*1.4,-260,260);draw()
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,e=>{
 if(pointer?.id!==e.pointerId)return;
 pointer=null;
 if(event!=='lostpointercapture'&&stage.hasPointerCapture?.(e.pointerId))stage.releasePointerCapture(e.pointerId);
});
stage.addEventListener('keydown',e=>{
 if(e.target!==stage||!scene||reduced.matches)return;const x=e.key==='ArrowRight'?-30:e.key==='ArrowLeft'?30:0,y=e.key==='ArrowDown'?-30:e.key==='ArrowUp'?30:0;
 if(x||y){e.preventDefault();panX=clamp(panX+x,-510,510);panY=clamp(panY+y,-260,260);draw()}
});
let unsubscribe;try{if(parent!==window)unsubscribe=parent.blacklaceSharedFace?.subscribe((x,y)=>{if(parent.blacklaceSharedFace.active&&!reduced.matches){panX=clamp(-x*300,-510,510);panY=clamp(-y*150,-260,260);draw()}})}catch{}
window.addEventListener('pagehide',e=>{stop();unsubscribe?.();if(!e.persisted)life.destroy()});
window.addEventListener('hashchange',()=>void render());
window.addEventListener('resize',()=>requestAnimationFrame(()=>draw()));
reduced.addEventListener('change',()=>{holdAuto=true;void render()});
let checking=false;
async function refreshClock(){
 if(checking||document.hidden||params.has('phase'))return;checking=true;
 try{const response=await fetch('https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(6000)});if(response.ok)ambience=await response.json()}catch{}finally{checking=false}
 if(phase()!==night&&!walk){
  // If the local fallback and Aloisia disagree during the first load, only
  // replace the master, not the visitor's pending departure. Once idle, a
  // lighting refresh must never restart walking; paused walks retain 'walk'.
  const automatic=stage.dataset.walk==='loading'&&pendingAuto;
  void render({automatic});
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else void refreshClock()});
void render();void refreshClock();setInterval(refreshClock,30000);

// Optional local scenic invitation; no navigation unless the visitor taps it.
void import('../arrival-guide.mjs').then(({mountCrossroadsDiscovery})=>mountCrossroadsDiscovery(stage));
