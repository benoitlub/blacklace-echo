import {mountBaySound} from './bay-audio.js?v=maisons-walk-2';
import {createPainter,clamp} from '../balade/paysage.js?v=raccord-lanternes-2';

const rotas='../map?place=rotas&room=cote', coast='../coastal-walk/#coast';
const duration=14;
const params=new URLSearchParams(location.search),returnTrip=params.get('sens')==='retour';
const origin=returnTrip?(params.get('segment')==='maisons'?'overlook.html?sens=retour':coast):rotas;
const route=returnTrip
 ? {id:'rotas-retour',name:'Retour vers Rotas',keys:[[728,566],[775,530],[827,465],[868,421],[880,394]],z:2.45,index:5,stableGeometry:true,sea:.89,birds:.83,end:rotas}
 : {id:'rotas-maisons',name:'Les dernières maisons de Rotas',keys:[[766,572],[786,560],[837,512],[914,475],[968,416]],z:2.45,index:1,stableGeometry:true,waterMask:6,sea:.75,birds:.75,end:coast};
const bay=new Image();
bay.src='bay/master.webp';
bay.decode().then(()=>{
  if(returnTrip){
    const optionalBay=document.querySelector('#vue-baie');
    optionalBay.hidden=false;
  }else{
    end.href='overlook.html';
    end.textContent='Découvrir la baie →';
  }
}).catch(()=>{});
const image=document.querySelector('#paysage-fixe'), stage=document.querySelector('#promenade');
const pause=document.querySelector('#pause'), end=document.querySelector('#sortie'), turn=document.querySelector('#demi-tour');
stage.dataset.route=returnTrip?'retour':'aller';
if(returnTrip) image.alt='Escalier côtier fleuri, lanternes et plage du village à l’horizon';
document.querySelector('#titre').textContent=route.name;
end.href=route.end;
end.textContent=returnTrip?'Revenir à Rotas →':'Suivre le sentier →';
turn.href=returnTrip?'./':'?sens=retour';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let host;
try{ if(parent!==window && parent.blacklaceImmersion)host=parent; }catch{}
if(host) {
  document.documentElement.dataset.islandEmbedded='true';
}
const baySound=mountBaySound(returnTrip?'bay-return':'bay-houses',host);

// These are the two authored views, not synthetic extra stops. The projected
// trajectory is reversible inside each view; only its far threshold can
// select the separately photographed counterview.
let renderScene,phaseTimer=0,phaseSerial=0,pendingPhase=null,failedPhase=null;
const clockHour=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'numeric',hourCycle:'h23'});
const localPhase=()=>{const h=Number(clockHour.formatToParts(new Date()).find(part=>part.type==='hour').value);return h<7||h>=19?'night':'day';};
const source=phase=>route.id+(phase==='night'?'-nuit.webp':'.webp');
const prepared=new Map();
function prepare(phase){
  if(!prepared.has(phase)){
    const loaded=new Image();
    loaded.src=source(phase);
    prepared.set(phase,loaded.decode().then(()=>loaded).catch(error=>{prepared.delete(phase);throw error;}));
  }
  return prepared.get(phase);
}
function displayPhase(phase,loaded){
  // A fresh object is essential: both WebGL and software painters cache their last scene.
  renderScene={...route,image:loaded};
  image.src=source(phase);
  stage.dataset.masterPhase=phase;
  if(active)draw(performance.now());
}
async function checkPhase(){
  if(document.hidden)return;
  const phase=localPhase();
  if(phase!==failedPhase)failedPhase=null;
  if(phase===stage.dataset.masterPhase||phase===pendingPhase||phase===failedPhase)return;
  const serial=++phaseSerial;pendingPhase=phase;
  try{
    const loaded=await prepare(phase);
    if(serial===phaseSerial&&localPhase()===phase)displayPhase(phase,loaded);
  }catch{
    if(serial===phaseSerial)failedPhase=phase;
  }finally{if(serial===phaseSerial)pendingPhase=null;}
}
function watchPhase(){clearInterval(phaseTimer);phaseTimer=setInterval(()=>void checkPhase(),30000);}
let render,cam,raf=0,last,stopped=false,endOfWalk=false,active=false,direction=1,intent=null,footfalls=0,panX=0,panY=0,faceX=0,faceY=0,drag=null,leaving=false;
const position={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0};
const lookHint=document.querySelector('#look'),optionalBay=document.querySelector('#vue-baie');
const detach=host?.blacklaceSharedFace?.subscribe((x,y)=>{faceX=x;faceY=y;if(stopped||endOfWalk)draw(performance.now());});
function showPause(){
  pause.hidden=!active||reduced.matches||endOfWalk;
  pause.textContent=stopped?'▶':'Ⅱ';
  pause.setAttribute('aria-label',stopped?'Reprendre la marche':'Suspendre la marche');
  pause.setAttribute('aria-pressed',String(stopped));
}
function controls(){
  const walking=active&&!reduced.matches;
  // In reduced motion or image fallback preserve both ordinary links.
  if(!walking){turn.textContent='↶ Demi-tour';turn.href=returnTrip?'./':'?sens=retour';}
  else if(direction<0){turn.textContent='→ Reprendre le chemin';turn.href=returnTrip?route.end:(end.getAttribute('href')||coast);}
  else if(position.f>=.999){turn.textContent='↶ Demi-tour';turn.href=returnTrip?'./':'?sens=retour';}
  else{turn.textContent='↶ Revenir sur ses pas';turn.href=origin;}
  lookHint.hidden=!walking;
  stage.dataset.walk=!walking?'static':stopped?'paused':endOfWalk?'arrived':direction<0?'reversing':'walking';
  // Announce a selected exit while preserving all branch links and pause.
  if(intent)stage.dataset.destination=intent.url;else delete stage.dataset.destination;
  if(endOfWalk&&position.f>=.999)end.dataset.arrived='true';else delete end.dataset.arrived;
  showPause();
}
function draw(t,dt=0){
  if(!render||!renderScene||reduced.matches)return;
  const face=host?.blacklaceSharedFace?.active&&!drag;
  position.panX=panX;position.panY=panY;
  position.yaw=face?faceX*.065:0;position.pitch=face?faceY*.042:0;
  cam=render(renderScene,position,t/1000,dt);
  const look=face?faceX:Math.max(-1,Math.min(1,panX/380));
  baySound.setJourney(position.f,look);
  stage.dataset.progress=position.f.toFixed(5);
  stage.dataset.cameraX=cam.cx.toFixed(3);stage.dataset.cameraY=cam.cy.toFixed(3);stage.dataset.cameraZ=cam.z.toFixed(4);
  stage.dataset.lookX=panX.toFixed(2);stage.dataset.lookY=panY.toFixed(2);
}
function navigate(url){
  if(leaving)return;leaving=true;position.motion=0;
  const destination=new URL(url,location.href).href;
  if(!host?.blacklaceImmersion?.navigate(destination))location.href=destination;
}
function advance(t){
  raf=0;if(!active||reduced.matches||document.hidden||stopped||endOfWalk||leaving)return;
  const dt=last===undefined?0:Math.min(.2,(t-last)/1000);last=t;
  const next=clamp(position.f+direction*dt/duration);
  const moved=Math.abs(next-position.f);position.f=next;position.phase+=moved*duration*Math.PI*1.68;
  position.motion=clamp(Math.min(position.f,1-position.f)*14);
  const crossed=Math.floor((position.phase+.49)/Math.PI);
  if(crossed>footfalls&&moved){footfalls=crossed;
    baySound.footstep();
  }
  const arrived=direction>0?position.f===1:position.f===0;
  if(arrived)position.motion=0;
  draw(t,dt);
  if(!arrived){raf=requestAnimationFrame(advance);return;}
  endOfWalk=true;controls();
  if(intent){const target=intent;intent=null;navigate(target.url);}
}
function sync(){
  cancelAnimationFrame(raf);raf=0;last=undefined;
  const moving=active&&!reduced.matches;
  stage.dataset.motion=moving?'marche':'halte';controls();
  if(!moving)return;
  if(stopped||endOfWalk)position.motion=0;
  draw(performance.now());
  if(!document.hidden&&!stopped&&!endOfWalk&&!leaving)raf=requestAnimationFrame(advance);
}
function startToward(url,dir){
  if(leaving)return;
  if(dir>0&&position.f>=.999||dir<0&&position.f<=.001){navigate(url);return;}
  direction=dir;intent={url};stopped=false;endOfWalk=false;sync();
}
function turnAround(){
  if(direction<0){direction=1;intent=null;stopped=false;endOfWalk=false;sync();return;}
  if(position.f>=.999){navigate(returnTrip?'./':'?sens=retour');return;}
  // Midway the countershot doesn't exist. Retrace the actual camera path to
  // its source instead of teleporting to the beginning of the opposite art.
  startToward(origin,-1);
}
function action(control){
  if(control===pause){stopped=!stopped;sync();return;}
  if(control===turn)turnAround();
  else startToward(control.getAttribute('href'),control===optionalBay?-1:1);
}
const controlOf=target=>target.closest?.('#pause,#demi-tour,#sortie,#vue-baie');
let controlTouch=null,suppressedControl=null,suppressUntil=0;
// Android occasionally drops the synthesized click just after a look drag.
// A stationary touch activates its actual control once. Mouse and keyboard
// still take the native click route, and drag/cancel cannot select a path.
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'){suppressedControl=null;return;}
  const control=controlOf(e.target);
  if(active&&!reduced.matches&&e.isPrimary&&control)controlTouch={id:e.pointerId,x:e.clientX,y:e.clientY,control};
},true);
document.addEventListener('pointermove',e=>{if(controlTouch?.id===e.pointerId&&Math.hypot(e.clientX-controlTouch.x,e.clientY-controlTouch.y)>9)controlTouch=null;},true);
document.addEventListener('pointercancel',e=>{if(controlTouch?.id===e.pointerId)controlTouch=null;},true);
document.addEventListener('pointerup',e=>{
  if(controlTouch?.id!==e.pointerId)return;
  const touch=controlTouch;controlTouch=null;
  if(!active||reduced.matches||controlOf(e.target)!==touch.control||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>9)return;
  e.preventDefault();suppressedControl=touch.control;suppressUntil=performance.now()+800;action(touch.control);
},true);
// The island shell also intercepts anchor navigation at document capture.
// Register during module load, before the shell load handler, to defer only
// explicit paths until the physical threshold has been reached.
document.addEventListener('click',e=>{
  const control=controlOf(e.target);
  if(!control||e.defaultPrevented)return;
  if(e.detail!==0&&control===suppressedControl&&performance.now()<suppressUntil){e.preventDefault();return;}
  if(!active||reduced.matches||leaving||e.button!==0||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
  e.preventDefault();action(control);
},true);
stage.addEventListener('pointerdown',e=>{
  if(!active||reduced.matches||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest?.('nav,button'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,oldX:panX,oldY:panY};stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||!cam)return;
  // Identical independent look mapping to the existing petit-port walk;
  // looking left/right never changes the progression or selects a link.
  panX=clamp(drag.oldX-(e.clientX-drag.x)*cam.w/stage.clientWidth,-1400,1400);
  panY=clamp(drag.oldY-(e.clientY-drag.y)*cam.h/stage.clientHeight,-800,800);
  if(stopped||endOfWalk)draw(performance.now());
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(type,e=>{if(drag?.id!==e.pointerId)return;drag=null;if(type!=='lostpointercapture'&&stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);});
stage.addEventListener('keydown',e=>{
  if(!active||reduced.matches||e.target.closest?.('nav,button'))return;
  const delta=50;if(e.key==='ArrowLeft')panX-=delta;else if(e.key==='ArrowRight')panX+=delta;else if(e.key==='ArrowUp')panY+=delta;else if(e.key==='ArrowDown')panY-=delta;else if(e.key==='Home')panX=panY=0;else return;
  e.preventDefault();panX=clamp(panX,-1400,1400);panY=clamp(panY,-800,800);if(stopped||endOfWalk)draw(performance.now());
});
reduced.addEventListener('change',()=>{if(reduced.matches&&intent){const target=intent;intent=null;sync();navigate(target.url);}else sync();});
document.addEventListener('visibilitychange',()=>{sync();if(!document.hidden)void checkPhase();});
window.addEventListener('resize',()=>{if(active&&(stopped||endOfWalk))draw(performance.now());});
window.addEventListener('pagehide',e=>{
  cancelAnimationFrame(raf);raf=0;last=undefined;clearInterval(phaseTimer);phaseTimer=0;phaseSerial++;pendingPhase=null;
  if(!e.persisted)detach?.();
});
window.addEventListener('pageshow',e=>{if(e.persisted){leaving=false;watchPhase();void checkPhase();}sync();});
async function open(){
  let phase=localPhase(),loaded;
  try{loaded=await prepare(phase);}
  catch{failedPhase=phase;phase='day';loaded=await prepare(phase);}
  displayPhase(phase,loaded);watchPhase();void checkPhase();
  try {
    render=createPainter();active=true;
    sync();
  } catch {
    // The full-size photograph and both directions remain available.
    active=false;sync();
  }
}
void open().catch(()=>{});
