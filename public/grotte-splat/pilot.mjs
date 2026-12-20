const $=id=>document.getElementById(id);
const view=$('view'),status=$('status'),button=$('load'),face=$('face');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let viewer,localTracking,unsubscribe,repeat=null,follow=false,manual=0,pose=[0,0],drag;
let host;try{if(parent!==window)host=parent.blacklaceSharedFace;}catch{}
const clamp=n=>Math.max(-1,Math.min(1,Number.isFinite(n)?n:0));
function update(){viewer?.look(follow?clamp(pose[0]+manual):manual,follow?pose[1]:0,motion.matches);}
function setFollow(value){
 follow=value&&!motion.matches;face.setAttribute('aria-pressed',String(follow));
 face.textContent=follow?'Désactiver le suivi de tête':'Activer le suivi de tête';
 if(!follow){
  clearInterval(repeat);repeat=null;unsubscribe?.();unsubscribe=null;
  localTracking?.destroy();localTracking=undefined;pose=[0,0];
 }
 update();
}
function fail(message){
 setFollow(false);viewer?.dispose();viewer=undefined;$('controls').hidden=true;$('overlay').hidden=false;
 button.hidden=true;status.textContent=message+' Le décor actuel reste accessible avec le lien en haut.';
}
button.addEventListener('click',async()=>{
 if(button.disabled||viewer)return;
 button.disabled=true;status.textContent='Chargement du décor d’essai…';
 try{
  const {start}=await import('./viewer.bundle.mjs');
  viewer=await start(view,()=>fail('Le rendu 3D a été interrompu.'));
  $('overlay').hidden=true;$('controls').hidden=false;face.disabled=motion.matches;
  status.textContent='Décale-toi à gauche pour voir les gravures derrière le pilier.';
  update();
 }catch(error){console.warn('Pilote Gaussian:',error);fail('Le rendu Gaussian ne peut pas démarrer sur cet appareil.');}
});
function manualLook(x){manual=clamp(x);update();}
$('left').onclick=()=>manualLook(manual-.34);
$('right').onclick=()=>manualLook(manual+.34);
$('center').onclick=()=>{pose=[0,0];manual=0;if(follow){if(host)host.recenter();else localTracking?.recenter();}update();};
face.onclick=async()=>{
 if(follow){setFollow(false);status.textContent='Suivi coupé. Les flèches et le toucher restent disponibles.';return;}
 if(motion.matches)return;
 setFollow(true);
 const accept=(x,y)=>{pose=[clamp(x),clamp(y)];update();};
 if(host){
  // The island owns the camera; do not activate or stop it from this scene.
  if(!host.active){setFollow(false);status.textContent='Active d’abord la caméra avec le bouton Visage de l’île, puis reviens ici.';return;}
  unsubscribe=host.subscribe(accept);status.textContent='Suivi de l’île raccordé à l’essai.';return;
 }
 try{
  const {installFaceParallax}=await import('../face-parallax.js');
  if(!follow)return;
  // A separate control avoids installing a second click handler on the visible button.
  const helper=document.createElement('button');
  localTracking=installFaceParallax({button:helper,onMove:accept,vendorBase:new URL('../vendor/mediapipe/',location.href).href,reduced:motion});
  void localTracking.start();
  status.textContent='Autorise la caméra si tu veux essayer le suivi de tête. Le toucher reste disponible.';
  repeat=setInterval(()=>{
    if(localTracking?.active){clearInterval(repeat);repeat=null;status.textContent='Suivi actif. Décale légèrement la tête.';}
    else if(helper.textContent.includes('Réessayer')){setFollow(false);status.textContent='Caméra indisponible. Le toucher et les flèches restent disponibles.';}
  },250);
 }catch{setFollow(false);status.textContent='Suivi indisponible. Le toucher reste disponible.';}
};
view.addEventListener('pointerdown',e=>{if(!viewer||e.target.closest('button'))return;drag={id:e.pointerId,x:e.clientX,from:manual};view.setPointerCapture(e.pointerId);});
view.addEventListener('pointermove',e=>{if(drag?.id===e.pointerId)manualLook(drag.from+(e.clientX-drag.x)/Math.max(100,view.clientWidth*.55));});
for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
document.addEventListener('keydown',e=>{if(!viewer||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();manualLook(manual+(e.key==='ArrowRight'?.2:-.2));});
motion.addEventListener('change',()=>{if(motion.matches)setFollow(false);face.disabled=motion.matches;update();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)setFollow(false);});
window.addEventListener('pagehide',e=>{setFollow(false);if(!e.persisted)viewer?.dispose();});
