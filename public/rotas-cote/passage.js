import {mountBaySound} from './bay-audio.js';
import {createPainter,clamp} from '../balade/paysage.js?v=raccord-lanternes-2';
import {startSound,step} from '../balade/son.js?v=marche-continue-1';

const rotas='../map?place=rotas&room=cote', coast='../coastal-walk/#coast';
const duration=14;
const returnTrip=new URLSearchParams(location.search).get('sens')==='retour';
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
if(image.getAttribute('src')!==route.id+'.webp')image.src=route.id+'.webp';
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

let render, raf=0, last, stopped=false, endOfWalk=false, active=false, footfalls=0, xn=0,yn=0,faceX=0,faceY=0;
const position={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0};
const detach=host?.blacklaceSharedFace?.subscribe((x,y)=>{faceX=x;faceY=y;if(stopped)draw(0);});
function showPause(){
  pause.hidden=!active||reduced.matches||endOfWalk;
  pause.textContent=stopped?'▶':'Ⅱ';
  pause.setAttribute('aria-label',stopped?'Reprendre la marche':'Suspendre la marche');
}
function draw(t){
  if(!render||reduced.matches)return;
  position.panX=(host?.blacklaceSharedFace?.active?0:xn*34);
  position.panY=(host?.blacklaceSharedFace?.active?0:yn*24);
  position.yaw=host?.blacklaceSharedFace?.active?faceX*.065:0;
  position.pitch=host?.blacklaceSharedFace?.active?faceY*.042:0;
  render(route,position,t/1000,0);
  baySound.setPerspective(host?.blacklaceSharedFace?.active?faceX:xn);
}
function advance(t){
  raf=0;
  const dt=last===undefined?0:Math.min(.2,(t-last)/1000);last=t;
  position.f=clamp(position.f+dt/duration);position.phase=position.f*duration*Math.PI*1.68;
  position.motion=clamp(Math.min(position.f,1-position.f)*14);
  if(position.phase>footfalls*Math.PI+.49){footfalls++;if(host?.blacklaceSharedAudio?.createSceneBus)step();}
  draw(t);
  if(position.f<1){raf=requestAnimationFrame(advance);return;}
  endOfWalk=true;showPause();
  // Stay at the junction; an explicit step leaves time to look or turn around.
  end.dataset.arrived='true';
}
function sync(){
  cancelAnimationFrame(raf);raf=0;last=undefined;
  const moving=active&&!reduced.matches;
  stage.dataset.motion=moving?'marche':'halte';showPause();
  if(!moving)return;
  draw(0);
  if(!document.hidden&&!stopped&&!endOfWalk)raf=requestAnimationFrame(advance);
}
pause.onclick=()=>{stopped=!stopped;sync();};
stage.addEventListener('pointermove',e=>{
  if(e.target.closest?.('nav,button'))return;
  if(e.pointerType!=='mouse' && e.buttons===0)return;
  xn=2*e.clientX/stage.clientWidth-1;yn=2*e.clientY/stage.clientHeight-1;
  if(stopped||endOfWalk)draw(0);
});
reduced.addEventListener('change',sync);
document.addEventListener('visibilitychange',sync);
window.addEventListener('pagehide',e=>{
  cancelAnimationFrame(raf);raf=0;last=undefined;
  if(!e.persisted)detach?.();
});
window.addEventListener('pageshow',sync);
image.decode().then(()=>{
  route.image=image;
  try {
    render=createPainter();active=true;
    if(host?.blacklaceSharedAudio) { startSound(true); }
    sync();
  } catch {
    // The full-size photograph and both directions remain available.
    active=false;sync();
  }
}).catch(()=>{});

