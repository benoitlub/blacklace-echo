import {createHammockPanorama} from './hamac-panorama.mjs?v=life-1';
import {mountIslandReading} from '../island-reading.js';
import {chroniclesBook} from '../island-reading-book.mjs';
import {createCloudFront,watchIslandMotion} from '../island-ambience.js';
import {profiles,effectContract} from './siestodrome-profile.js';
import {createNoaEffects,waterTuning} from './siestodrome-living.js?v=v42-panorama-life';
const $=id=>document.getElementById(id);
const scene=$('scene'),pic=$('photo'),overlay=$('living'),dock=$('dock'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const params=new URLSearchParams(location.search),qaReduced=params.get('qa')==='1'&&params.get('reduced')==='1',isReduced=()=>reduced.matches||qaReduced;
const captions={approche:'Approche locale du Siestodrome depuis le sentier de pierre, piscine, bar et côte sauvage',terrasse:'Piscine naturelle à débordement, hamacs, bar et côte sauvage',front:'Vue de la côte sauvage depuis le hamac',right:'Rochers et palmiers à côté du hamac',back:'Sentier forestier derrière le hamac',up:'Canopée et ciel au-dessus du hamac'};
const images=new Map();
for(const [id,p] of Object.entries(profiles)){const im=new Image();im.src=p.src;images.set(id,im);}
let panorama=null,panoramaActive=false,panoramaToken=0;
const previewPanorama=params.get('panorama')==='1',panoCanvas=$('panorama180');
let mode='approche',angle='front',current=profiles.approche,loaded=false,effects=null,loadToken=0;
const reading=mountIslandReading({host:document.body,scene:document.body,controls:[$('hamac-book'),$('hamac-lire')],book:chroniclesBook,pagesPerVisit:2,prefix:'noa',label:'Lire dans le hamac',available:()=>mode==='hamac',onOpen(){setContemplation(false,false);}});
let lookX=0,lookY=0,drag=null,sway=!isReduced(),swayStrength=0,swayPhase=0,sound=false,raf=0,last=null,lastFx=-Infinity;
const front=createCloudFront();
let stopWeather;
function syncWeather(){
 if(isReduced()){
  stopWeather?.();stopWeather=null;
 }else if(!stopWeather){
  stopWeather=watchIslandMotion('siestodrome',({sky})=>front.select(sky));
 }
}
const clocks={front:front.state,cloud:0,sea:0,pool:0,flight:0,wind:0};
const audio=[new Audio('mer.mp3'),new Audio('eau.mp3')];audio.forEach(a=>{a.loop=true;a.preload='none'});audio[0].volume=.18;audio[1].volume=.11;
function stopSound(){audio.forEach(a=>a.pause())}
function setVolume(){audio[0].volume=mode==='hamac'?.22:.13;audio[1].volume=mode==='hamac'?.09:.18}
async function toggleSound(){sound=!sound;if(sound){setVolume();try{await Promise.all(audio.map(a=>a.play()))}catch{sound=false;stopSound()}}else stopSound();$('son').setAttribute('aria-pressed',String(sound));$('son').textContent=sound?'♫ Son actif':'♫ Son'}
$('son').addEventListener('click',toggleSound);
const clamp=v=>Math.max(-1,Math.min(1,v));
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
function draw(t){
 raf=0;const dt=last===null?0:Math.min(.10,Math.max(0,(t-last)/1000));last=t;
 const resting=mode==='hamac',w=scene.clientWidth,h=scene.clientHeight,iw=current.width,ih=current.height;
 const motion=!isReduced();
 if(motion){clocks.cloud=front.advance(dt,.86).travel;clocks.sea+=dt*waterTuning.sea.clockRate;clocks.pool+=dt*.93;clocks.flight+=dt;clocks.wind+=dt;swayPhase+=dt*Math.PI*2/effectContract.cycleSeconds;}
 const active=motion&&resting&&sway;
 if(!motion||!resting)swayStrength=0;else {swayStrength+=(Number(active)-swayStrength)*(1-Math.exp(-dt*2.7));if(!active&&swayStrength<.001)swayStrength=0;}
 if(panoramaActive){panorama.drawFrame(t,clocks,motion,swayStrength*Math.sin(swayPhase)*1.1,swayStrength*Math.sin(swayPhase)*.7,swayPhase,swayStrength>.02&&motion);if(motion)schedule();return;}
 const scale=Math.max(w/iw,h/ih)*(resting?(w<h?1.10:1.14):1.045);
 const ampX=Math.min(22,Math.max(12,w*.033)),ampY=Math.min(7,Math.max(3,h*.01)),maxRoll=effectContract.maxSweepDegrees;
 const padX=resting?ampX+h*Math.sin(maxRoll*Math.PI/180)/2+7:7;
 const padY=resting?ampY+w*Math.sin(maxRoll*Math.PI/180)/2+7:7;
 const roomX=Math.max(0,(iw*scale-w)/2-padX),roomY=Math.max(0,(ih*scale-h)/2-padY);
 // The tall phone shows a little more of the woven hammock, rather than
 // cropping it out in favour of the exact centre of the wider master.
 const biasX=resting&&w<h&&angle==='front'?-Math.min(w*.35,roomX*.24):0,tx=Math.max(0,roomX-Math.abs(biasX));
 // Retain a little hammock in the first-person portrait view without cropping
 // past the safe camera bounds. Movement is not just a global zoom loop.
 const bias=resting?-Math.min(w<h?22:14,roomY*(w<h?.72:.34)):0,ty=Math.max(0,roomY-Math.abs(bias));
 const a=Math.sin(swayPhase)*swayStrength,lift=(1-Math.cos(swayPhase*2))*.5*swayStrength;
 const sx=a*ampX,sy=-lift*ampY,roll=a*maxRoll;
 // Clamp in the rotated texture's own axes. All four viewport corners
 // remain strictly inside the master, even at extreme look + pendulum.
 const desiredX=lookX*tx+biasX+sx,desiredY=lookY*ty+bias+sy,rad=roll*Math.PI/180,co=Math.cos(rad),si=Math.sin(rad);
 const capX=Math.max(0,iw*scale/2-(w*co+h*Math.abs(si))/2-2),capY=Math.max(0,ih*scale/2-(h*co+w*Math.abs(si))/2-2);
 const u=Math.max(-capX,Math.min(capX,desiredX*co+desiredY*si)),v=Math.max(-capY,Math.min(capY,-desiredX*si+desiredY*co));
 const screenX=u*co-v*si,screenY=u*si+v*co;
 // The marker is tied to a real detail of the master, not to the HUD.
 const marker=$('sceneAnchor'),point=mode==='approche'?[507,482]:mode==='terrasse'?[742,425]:null;
 if(point&&loaded){
   const mx=(point[0]-iw/2)*scale,my=(point[1]-ih/2)*scale;
   const px=w/2+screenX+mx*co-my*si,py=h/2+screenY+mx*si+my*co;
   marker.style.left=px+'px';marker.style.top=py+'px';
   const panel=dock.getBoundingClientRect();marker.hidden=px<32||px>w-32||py<64||py>h-64||dock.dataset.open==='true'||(px>panel.left-26&&px<panel.right+26&&py+26>panel.top);
   marker.textContent=mode==='approche'?'→':'Hamac';marker.setAttribute('aria-label',mode==='approche'?'Avancer sur le chemin':'M’allonger dans le hamac');
 }else marker.hidden=true;
 const transform='translate(-50%, -50%) translate('+screenX+'px,'+screenY+'px) scale('+scale+') rotate('+roll+'deg)';
 pic.style.transform=overlay.style.transform=transform;
 scene.dataset.lookX=lookX.toFixed(3);scene.dataset.lookY=lookY.toFixed(3);scene.dataset.cameraX=screenX.toFixed(3);scene.dataset.cameraY=screenY.toFixed(3);scene.dataset.swayAngle=roll.toFixed(3);scene.dataset.swayX=sx.toFixed(3);
 // One small native surface, max 24 fps for water / sky; camera is independent.
 if(effects&&loaded&&(!motion||t-lastFx>=41)){effects.draw(clocks,swayPhase,resting&&swayStrength>.02&&motion,motion);lastFx=t;}
 if(motion)schedule();
}
async function loadView(id){
 const token=++loadToken,p=profiles[id],im=images.get(id);scene.dataset.frameReady='false';loaded=false;
 try{
  await im.decode();if(token!==loadToken||panoramaActive)return;
  // Crop only the stored black margin in the canopy reference, not its art.
  pic.width=p.width;pic.height=p.height;overlay.width=p.width;overlay.height=p.height;
  for(const layer of [pic,overlay]){layer.style.width=p.width+'px';layer.style.height=p.height+'px';}
  const g=pic.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;
  if(p.crop)g.drawImage(im,...p.crop,0,0,p.width,p.height);else g.drawImage(im,0,0,p.width,p.height);
  pic.setAttribute('aria-label',captions[id]);current=p;effects=null;
  try{effects=createNoaEffects(pic,overlay,p);}catch{delete overlay.dataset.ready;}
  scene.dataset.viewKind='illustration';scene.dataset.panorama='false';scene.dataset.frameReady='true';loaded=true;lastFx=-Infinity;last=null;schedule();
 }catch{if(token===loadToken){scene.dataset.frameReady='false';$('hint').textContent='Cette vue ne se charge pas. Reviens à la terrasse.';}}
}
scene.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button!==0||e.target.closest?.('button'))return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY};scene.setPointerCapture(e.pointerId)});
scene.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(panoramaActive){panorama.nudge(-(e.clientX-drag.x)*.18,(e.clientY-drag.y)*.18);drag.x=e.clientX;drag.y=e.clientY;schedule();return;}lookX=clamp(lookX+(e.clientX-drag.x)/Math.max(120,scene.clientWidth*.55));lookY=clamp(lookY+(e.clientY-drag.y)/Math.max(120,scene.clientHeight*.55));drag.x=e.clientX;drag.y=e.clientY;schedule()});
for(const k of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(k,e=>{if(drag?.id===e.pointerId)drag=null});
scene.addEventListener('keydown',e=>{const key=e.key;if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(key))return;e.preventDefault();if(panoramaActive){if(key==='Home')panorama.look(0,-12);else panorama.nudge(key==='ArrowLeft'?-5:key==='ArrowRight'?5:0,key==='ArrowUp'?5:key==='ArrowDown'?-5:0);schedule();return;}if(key==='Home'){lookX=0;lookY=0}else if(key==='ArrowLeft')lookX=clamp(lookX+.15);else if(key==='ArrowRight')lookX=clamp(lookX-.15);else if(key==='ArrowUp')lookY=clamp(lookY+.15);else lookY=clamp(lookY-.15);schedule()});
function closeTalk(){$('welcome').hidden=true;dock.dataset.open='false';schedule()}
function choice(label,fn){const b=document.createElement('button');b.textContent=label;b.addEventListener('click',fn);return b}
function turn(text,options){dock.dataset.open='true';schedule();$('welcome').hidden=false;$('quote').textContent=text;$('choices').replaceChildren(...options.map(([label,fn])=>choice(label,fn)))}
function openTalk(){turn('Si vous voulez quelque chose, faites-moi signe, je serai sûrement couché.',[['Tu viens de te lever ?',()=>turn('Non, non, je me prépare pour demain matin.',[['Un hamac est libre ?',restInvitation],['Au fait, à bientôt.',closeTalk]])],['Je viens pour une sieste.',restInvitation]])}
function restInvitation(){turn('Prends celui au bord de la côte. Si tu perds la notion du temps, surtout ne la cherche pas.',[['Je m’installe.',()=>setMode('hamac')],['Je profite de la terrasse.',closeTalk]])}
function setAngle(next){if(mode!=='hamac'||!['front','right','back','up'].includes(next))return;angle=next;scene.dataset.angle=next;lookX=0;lookY=0;for(const b of $('angles').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.angle===next));void loadView(next);}
for(const b of $('angles').querySelectorAll('button'))b.addEventListener('click',()=>setAngle(b.dataset.angle));
async function startPanorama(token){try{if(!panorama)panorama=await createHammockPanorama(panoCanvas);if(token!==panoramaToken||mode!=='hamac')return;panoramaActive=true;panoCanvas.hidden=false;panorama.look(0,-12);pic.hidden=overlay.hidden=true;$('angles').hidden=true;scene.dataset.panorama='true';scene.dataset.viewKind='spherical-180-preview';scene.dataset.frameReady='true';$('note').textContent='Panorama 180° · aperçu à valider';$('hint').textContent='Glisse pour regarder autour de toi, jusqu’au ciel.';schedule()}catch{if(token===panoramaToken)$('note').textContent='Panorama indisponible · vues originales conservées.';}}
function setMode(next){panoramaToken++;panoramaActive=false;panoCanvas.hidden=true;pic.hidden=overlay.hidden=false;$('hamac-book').hidden=next!=='hamac';reading.close(false);setContemplation(false,false);mode=next;scene.dataset.mode=next;angle='front';lookX=0;lookY=0;swayPhase=0;closeTalk();$('mainActions').hidden=next!=='terrasse';$('approachActions').hidden=next!=='approche';$('quiet').hidden=next!=='hamac';$('angles').hidden=next!=='hamac';
 if(next==='hamac'){setAngle('front');if(previewPanorama){const token=panoramaToken;void startPanorama(token);}}else{scene.dataset.angle=next;void loadView(next);}
 $('hint').textContent=next==='hamac'?'Glisse dans cette vue, ou change de regard.':'Glisse pour regarder autour de toi.';
 $('note').textContent=next==='hamac'?'Quatre regards distincts · le panorama continu reste à produire.':next==='approche'?'':'Dialogue scénarisé · présence de Noa non synchronisée.';$('note').hidden=next==='approche';setVolume();schedule();
}
function setContemplation(enabled,focus=true){document.body.dataset.contemplation=String(enabled);$('restore').hidden=!enabled; if(focus)(enabled?$('restore'):$('contempler')).focus();}
$('contempler').onclick=()=>setContemplation(true);$('restore').onclick=()=>setContemplation(false);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.dataset.contemplation==='true')setContemplation(false)});
// Explicit allowlisted origin, never an arbitrary redirect or inferred road.
if(new URLSearchParams(location.search).get('from')==='birdy'){
 $('sortir').href='../cafe-birdy/#sentier';$('sortir').textContent='← Birdy';$('sortir').setAttribute('aria-label','Sortir vers le sentier de Birdy');
}
$('sceneAnchor').onclick=()=>setMode(mode==='approche'?'terrasse':'hamac');$('entrer').onclick=()=>setMode('terrasse');$('retourApproche').onclick=()=>setMode('approche');$('rencontre').onclick=openTalk;$('allonger').onclick=()=>setMode('hamac');$('relever').onclick=()=>setMode('terrasse');
function updateSway(){$('balancement').setAttribute('aria-pressed',String(sway&&!isReduced()));$('balancement').disabled=isReduced();$('balancement').textContent=sway&&!isReduced()?'Bercement : actif':'Bercement : arrêté'}
$('balancement').onclick=()=>{if(isReduced())return;sway=!sway;updateSway();schedule()};
function syncMotion(){syncWeather();if(isReduced()){sway=false;swayStrength=0;effects?.clear();}updateSway();last=null;lastFx=-Infinity;schedule();}
reduced.addEventListener('change',syncMotion);syncMotion();
$('plein').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
addEventListener('resize',schedule);document.addEventListener('fullscreenchange',schedule);
document.addEventListener('visibilitychange',()=>{last=null;if(document.hidden){stopSound();if(raf)cancelAnimationFrame(raf);raf=0;drag=null;}else{if(sound)audio.forEach(a=>a.play().catch(()=>{}));schedule()}});
panoCanvas.addEventListener('webglcontextlost',e=>{e.preventDefault();panorama?.dispose();panorama=null;panoramaActive=false;panoCanvas.hidden=true;pic.hidden=overlay.hidden=false;if(mode==='hamac'){$('angles').hidden=false;setAngle('front');$('note').textContent='Panorama indisponible · vues originales conservées.';}});
window.addEventListener('pagehide',()=>{stopWeather?.();stopWeather=null;stopSound();cancelAnimationFrame(raf);raf=0;});
window.addEventListener('pageshow',()=>{syncWeather();last=null;schedule();});
void loadView('approche');schedule();

