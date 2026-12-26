import {createPainter,clamp} from './balade/paysage.js?v=port-tour-1';
import {buildPortTour} from './port-tour-route.js?v=port-tour-1';
import {STEP_RATE,STEP_LEVEL} from './petit-port-rotas/route.js?v=port-tour-1';

export function mountPortTour(doc,reduced){
 const get=id=>doc.getElementById('port-presentation-'+id);
 const view=doc.querySelector('#port-presentation'),world=get('world'),air=get('air'),transition=get('transition');
 const title=get('title'),caption=get('caption'),count=get('count'),status=get('status'),play=get('play'),close=get('close'),center=get('center');
 const meter=get('meter').querySelector('i');
 let hostDoc;try{if(parent!==window)hostDoc=parent.document;}catch{}
 const busy=()=>doc.hidden||Boolean(doc.querySelector('#bag-dialog[open]')||hostDoc?.querySelector('#bag-dialog[open]'));
 let route=[],scene,paint,cam,state,index=0,elapsed=0,raf=0,last=null,ticket=0,finishTimer=0,fadeTimer=0;
 let open=false,running=false,loading=false,failed=null,arrived=false,drag=null,trigger,face,detachFace;
 let headX=0,headY=0,pendingBoundary=false,footsteps,audio,stepCount=0;
 const still=()=>({f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0});
 function stopFrame(){cancelAnimationFrame(raf);raf=0;last=null;}
 function update(){
  play.textContent=arrived?'Arrivée':failed!==null?'Réessayer':running?'Pause':elapsed>0?'Reprendre':'Marche';
  play.disabled=arrived;
  play.setAttribute('aria-pressed',String(running));
  play.setAttribute('aria-label',running?'Pause':failed!==null?'Réessayer la marche':elapsed>0?'Reprendre la marche':'Commencer la marche');
  caption.setAttribute('aria-live',running?'off':'polite');
  view.dataset.tourMotion=arrived?'arrived':failed!==null?'error':loading?'loading':running?'walking':'paused';
 }
 function showStatus(message){status.textContent=message;status.hidden=!message;}
 function draw(now,dt){
  if(!scene||!paint||!state||!view.open)return;
  state.yaw=face?.active&&!drag&&!reduced.matches?headX*.065:0;
  state.pitch=face?.active&&!drag&&!reduced.matches?headY*.042:0;
  cam=paint(scene,state,now/1000,dt);
  view.dataset.tourProgress=String(state.f);
  view.dataset.tourCameraX=String(cam.cx);
  view.dataset.tourCameraY=String(cam.cy);
  view.dataset.tourCameraZ=String(cam.z);
  view.dataset.tourLookX=String(cam.panX);
  view.dataset.tourLookY=String(cam.panY);
  view.dataset.tourScene=scene.id;
  meter.style.transform='scaleX('+clamp(elapsed/route[index].seconds)+')';
 }
 function capture(){
  const source=get('vista');
  if(!source?.width||reduced.matches)return;
  transition.width=source.width;transition.height=source.height;
  transition.getContext('2d').drawImage(source,0,0);
  clearTimeout(fadeTimer);transition.classList.add('visible');
 }
 function fade(){
  if(!transition.classList.contains('visible'))return;
  // Same transition used between filmed sections of the existing walk.
  fadeTimer=setTimeout(()=>transition.classList.remove('visible'),60);
 }
 function arm(){
  if(open&&running&&!loading&&!arrived&&!busy()&&!raf&&!pendingBoundary&&scene)raf=requestAnimationFrame(frame);
 }
 async function select(i){
  if(!open)return;
  const request=++ticket;
  stopFrame();loading=true;failed=null;update();
  if(!scene)showStatus('Le sentier se dessine…');
  const leg=route[i],same=scene?.id===leg.sceneId;
  try{
   const next=await leg.load();
   if(request!==ticket||!open)return;
   index=i;scene=next;elapsed=0;stepCount=0;pendingBoundary=false;
   const look=same?{panX:state.panX,panY:state.panY}:{};
   state={...still(),...look,f:leg.from};loading=false;
   title.textContent=leg.title;caption.textContent=leg.caption+' Glisse pour regarder autour de toi.';
   count.textContent=(index+1)+' / '+route.length;
   view.dataset.tourLeg=leg.id;
   paint??=createPainter(get('vista'),air);
   paint.resize?.();
   view.dataset.tourArt=scene.image.src;
   draw(performance.now(),0);showStatus('');fade();update();
   // Only the next real route leg is preloaded, not the entire island.
   route[index+1]?.load().catch(()=>{});
   arm();
  }catch{
   if(request!==ticket||!open)return;
   transition.classList.remove('visible');loading=false;running=false;failed=i;update();
   showStatus('Ce raccord ne se charge pas. Reprends la marche pour réessayer ou retourne au port.');
  }
 }
 function advance(){
  if(!open||!running||loading||drag||busy()||!pendingBoundary)return;
  pendingBoundary=false;
  if(index+1===route.length){
   stopFrame();running=false;arrived=true;update();showStatus('Retour au port de Rotas.');
   finishTimer=setTimeout(stop,950);return;
  }
  // Capture while the current projected frame is still in the canvas.
  if(scene.id!==route[index+1].sceneId){draw(performance.now(),0);capture();}
  void select(index+1);
 }
 function maybeFootstep(){
  if(!audio?.playing||reduced.matches)return;
  if(state.phase>.49+stepCount*Math.PI){
   stepCount=1+Math.floor((state.phase-.49)/Math.PI);
   footsteps?.step(STEP_LEVEL);
  }
 }
 function frame(now){
  raf=0;if(!open||!running||loading||busy()||arrived||!scene){last=null;return;}
  const dt=last===null?0:clamp((now-last)/1000,0,.25);last=now;
  const leg=route[index];elapsed=Math.min(leg.seconds,elapsed+dt);
  const t=clamp(elapsed/leg.seconds),smooth=t*t*(3-2*t);
  // Follow the same calibrated points and steady-paced interpolation as the
  // manual small-port walk. The projection's depth and optical gaze are shared.
  state.f=leg.from+(leg.to-leg.from)*(t*.78+smooth*.22);
  state.phase=elapsed*Math.PI*STEP_RATE;
  state.motion=reduced.matches?0:clamp(Math.min(t,1-t)*9);
  maybeFootstep();draw(now,dt);
  if(t===1){state.motion=0;pendingBoundary=true;last=null;advance();return;}
  arm();
 }
 function refresh(){
  if(!open||!scene)return;paint?.resize?.();draw(performance.now(),0);
 }
 function toggle(){
  if(!open||arrived)return;
  if(failed!==null){running=true;void select(failed);return;}
  running=!running;
  if(!running){stopFrame();if(state)state.motion=0;draw(performance.now(),0);}
  update();if(running){advance();arm();}
 }
 function recenter(){if(!state)return;state.panX=state.panY=0;draw(performance.now(),0);}
 function stop(){
  if(!open)return;
  open=false;running=false;loading=false;failed=null;arrived=false;drag=null;pendingBoundary=false;
  ticket++;stopFrame();clearTimeout(finishTimer);clearTimeout(fadeTimer);
  transition.classList.remove('visible');detachFace?.();detachFace=null;face=null;headX=headY=0;
  if(view.open)view.close();trigger?.focus({preventScroll:true});
  scene=null;cam=null;update();
 }
 function begin(button){
  if(open)return;
  trigger=button;open=true;running=!reduced.matches;loading=true;failed=null;arrived=false;
  elapsed=0;index=0;scene=null;cam=null;state=still();pendingBoundary=false;
  for(const key of ['tourScene','tourLeg','tourProgress','tourArt','tourCameraX','tourCameraY','tourCameraZ','tourLookX','tourLookY'])delete view.dataset[key];
  // Preserve the actual phase, not a series of forced day/night slides.
  const phase=doc.querySelector('#port').dataset.night==='true'?'night':'day';
  view.dataset.tourPhase=phase;
  view.showModal();close.focus();
  title.textContent='Porsa Rotas';count.textContent='';showStatus('Le sentier se dessine…');update();
  try{route=buildPortTour(phase);}catch{route=[];loading=false;running=false;showStatus('Le trajet guidé est momentanément indisponible.');update();play.disabled=true;return;}
  // Existing footsteps only if the island already has consented shared sound.
  try{
   audio=parent!==window?parent.blacklaceSharedAudio:null;
   face=parent!==window?parent.blacklaceSharedFace:null;
   detachFace=face?.subscribe((x,y)=>{headX=x;headY=y;if(open&&!running&&!loading)draw(performance.now(),0);});
   if(audio?.playing)void import('./balade/son.js?v=studio-spatial-1').then(module=>{
    if(!open||!audio.playing)return;footsteps=module;footsteps.startSound(true);
   }).catch(()=>{});
  }catch{}
  void select(0);
 }
 close.addEventListener('click',stop);
 center.addEventListener('click',recenter);
 play.addEventListener('click',toggle);
 view.addEventListener('cancel',e=>{e.preventDefault();stop();});
 view.addEventListener('close',()=>{if(!view.open)stop();});
 world.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||!scene)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX:cam?.panX??0,panY:cam?.panY??0};
  world.setPointerCapture(e.pointerId);
 });
 world.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||!cam||!state)return;
  state.panX=clamp(drag.panX-(e.clientX-drag.x)*cam.w/world.clientWidth,-1400,1400);
  state.panY=clamp(drag.panY-(e.clientY-drag.y)*cam.h/world.clientHeight,-800,800);
  draw(performance.now(),0);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(event,e=>{
  if(drag?.id!==e.pointerId)return;drag=null;advance();arm();
 });
 view.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();stop();return;}
  if(e.key===' '&&!e.target.closest('button')){e.preventDefault();e.stopPropagation();if(!e.repeat)toggle();return;}
  if(!state||e.target.closest('button'))return;
  const delta=50;
  if(e.key==='ArrowLeft')state.panX-=delta;
  else if(e.key==='ArrowRight')state.panX+=delta;
  else if(e.key==='ArrowUp')state.panY-=delta;
  else if(e.key==='ArrowDown')state.panY+=delta;
  else return;
  e.preventDefault();e.stopPropagation();draw(performance.now(),0);
 });
 // Keep the arrival page's gaze handlers from also responding to this walk.
 ['pointerdown','pointermove','pointerup','pointercancel'].forEach(event=>view.addEventListener(event,e=>e.stopPropagation()));
 const resume=()=>{if(busy())stopFrame();else{advance();arm();}};
 doc.addEventListener('visibilitychange',resume);
 const delayedResume=()=>queueMicrotask(resume);
 doc.addEventListener('close',delayedResume,true);
 hostDoc?.addEventListener('close',delayedResume,true);
 reduced.addEventListener('change',()=>{if(reduced.matches&&running)toggle();});
 window.addEventListener('resize',()=>{if(open)refresh();});
 window.addEventListener('pagehide',e=>{stop();if(!e.persisted)hostDoc?.removeEventListener('close',delayedResume,true);});
 return {begin};
}
