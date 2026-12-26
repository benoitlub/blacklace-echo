import {mountBaySound} from './bay-audio.js';
import {watchIslandMotion} from "../island-ambience.js";
import {createBayWeather,inverseDepth} from '../bay-weather.js?v=bay-motion-3';
const q=selector=>document.querySelector(selector);
const root=q('#overlook'), view=q('#view'), master=q('#master'), still=q('#still');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const returnTrip=new URLSearchParams(location.search).get('sens')==='retour';
if(returnTrip){
  q('#exit-link').href='./?sens=retour&segment=maisons';
  q('#exit-link').textContent='Continuer vers Rotas →';
  q('#back-link').href='../coastal-walk/#coast';
  q('#back-link').textContent='↶ Revenir au sentier';
}
let host;
try{ if(parent!==window && parent.blacklaceImmersion)host=parent; }catch{}
if(host){
  document.documentElement.dataset.islandEmbedded='true';
}
const baySound=mountBaySound('bay-overlook',host);
const clamp=v=>Math.max(-1,Math.min(1,v));
let depth=false,userPaused=false,x=0,y=0,pointer=null,detach,frame=0,last=0,time=0;
let visiblePhase=null,layerPhase=null,pendingKey=null,failedKey=null,phaseEpoch=0,phaseTimer=0;
const phaseHour=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'numeric',hourCycle:'h23'});
const localPhase=()=>{const h=Number(phaseHour.formatToParts(new Date()).find(p=>p.type==='hour').value);return h<7||h>=19?'night':'day';};
const phaseAsset=(name,phase)=>'bay/'+name+(phase==='night'?'-nuit':'')+'.webp';
const decoded=new Map();
function prepare(name,phase){
  const key=phaseAsset(name,phase);
  if(!decoded.has(key)){
    const picture=new Image();picture.src=key;
    decoded.set(key,picture.decode().then(()=>picture).catch(error=>{decoded.delete(key);throw error;}));
  }
  return decoded.get(key);
}
const weather=createBayWeather(q('#bay-weather'));
const stopMotion=watchIslandMotion('coast',motion=>weather.setMotion(motion));
function animate(now){
  if(!depth||reduced.matches||userPaused||document.hidden)return;
  if(!last||now-last>=50){if(last)time+=Math.min(.1,(now-last)/1000);weather.draw(time);last=now;}
  frame=requestAnimationFrame(animate);
}
function runWeather(){cancelAnimationFrame(frame);last=0;if(depth&&!reduced.matches&&!userPaused&&!document.hidden)frame=requestAnimationFrame(animate);}
function draw(){
  const moving=depth&&!reduced.matches&&!userPaused;
  const px=moving?x:0,py=moving?y:0;
  baySound.setPerspective(px);
  for(const [name,[dx,dy]] of Object.entries(inverseDepth(px,py))){
    root.style.setProperty('--'+name+'-x',dx+'px');
    root.style.setProperty('--'+name+'-y',dy+'px');
  }
  root.dataset.paused=String(!moving||document.hidden);
}
function fit(){
  if(!master.naturalWidth)return;
  // Same crop and registration at every ratio. Extra margin prevents exposed edges.
  const scale=Math.max((view.clientWidth+62)/master.naturalWidth,(view.clientHeight+38)/master.naturalHeight);
  root.style.setProperty('--scene-w',master.naturalWidth*scale+'px');
  root.style.setProperty('--scene-h',master.naturalHeight*scale+'px');
}
function sync(){
  root.dataset.depth=String(depth&&!reduced.matches);
  still.hidden=!depth||reduced.matches;
  q('#look').hidden=!depth||reduced.matches;
  view.tabIndex=depth&&!reduced.matches?0:-1;
  draw();runWeather();
}
still.onclick=()=>{
  userPaused=!userPaused;
  still.setAttribute('aria-pressed',String(userPaused));
  still.textContent=userPaused?'Reprendre':'Pause';draw();runWeather();
};
view.addEventListener('pointerdown',e=>{
  if(!depth||reduced.matches||userPaused||pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,oldX:x,oldY:y};view.setPointerCapture(e.pointerId);
});
view.addEventListener('pointermove',e=>{
  if(!depth||reduced.matches||userPaused)return;
  if(pointer?.id===e.pointerId){
    x=clamp(pointer.oldX+(e.clientX-pointer.x)/100);
    y=clamp(pointer.oldY+(e.clientY-pointer.y)/105);
  }else if(e.pointerType==='mouse'&&pointer===null){
    const r=view.getBoundingClientRect();x=clamp(2*(e.clientX-r.left)/r.width-1);y=clamp(2*(e.clientY-r.top)/r.height-1);
  }else return;
  draw();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,e=>{if(pointer?.id!==e.pointerId)return;pointer=null;if(event!=='lostpointercapture'&&view.hasPointerCapture(e.pointerId))view.releasePointerCapture(e.pointerId);});
view.addEventListener('keydown',e=>{
  if(!depth||reduced.matches||userPaused)return;
  const keys={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2],Home:[-x,-y]};
  if(!keys[e.key])return;
  e.preventDefault();x=clamp(x+keys[e.key][0]);y=clamp(y+keys[e.key][1]);draw();
});
reduced.addEventListener('change',()=>{sync();void refreshPhase();});
document.addEventListener('visibilitychange',()=>{draw();runWeather();if(!document.hidden)void refreshPhase();});
window.addEventListener('resize',fit);
window.addEventListener('pagehide',e=>{
  cancelAnimationFrame(frame);clearInterval(phaseTimer);phaseTimer=0;phaseEpoch++;pendingKey=null;
  if(!e.persisted){detach?.();stopMotion();weather.invalidate();}
});
window.addEventListener('pageshow',e=>{if(e.persisted){watchPhase();void refreshPhase();sync();}});
function watchPhase(){clearInterval(phaseTimer);phaseTimer=setInterval(()=>void refreshPhase(),30000);}
function displayPhase(phase,hasLayers,token){
  // Clear a previous phase's canvas before replacing its registered plates.
  cancelAnimationFrame(frame);weather.invalidate();delete root.dataset.weatherPhase;
  master.src=phaseAsset('master',phase);
  visiblePhase=phase;root.dataset.masterPhase=phase;
  if(hasLayers){
    for(const name of ['back','middle','near'])q('#'+name).src=phaseAsset(name,phase);
    layerPhase=phase;depth=true;
    fit();void master.decode().then(fit).catch(()=>{});
    if(!detach)detach=host?.blacklaceSharedFace?.subscribe((fx,fy)=>{
      if(!host?.blacklaceSharedFace?.active||pointer!==null)return;
      x=clamp(fx);y=clamp(fy);draw();
    });
    sync();
    void weather.source(phaseAsset('back',phase),'overlook','bay/water-mask.webp').then(ok=>{
      if(!ok||token!==phaseEpoch||visiblePhase!==phase)return;
      root.dataset.weatherPhase=phase;
      if(!reduced.matches&&!userPaused)runWeather();
    });
  }else{
    depth=false;layerPhase=null;
    for(const name of ['back','middle','near'])q('#'+name).removeAttribute('src');
    root.style.removeProperty('--scene-w');root.style.removeProperty('--scene-h');
    sync();
  }
}
async function refreshPhase(){
  if(document.hidden)return;
  const phase=localPhase(),hasLayers=!reduced.matches,key=phase+'|'+hasLayers;
  if(key!==failedKey)failedKey=null;
  if(pendingKey===key||failedKey===key)return;
  if(visiblePhase===phase&&(!hasLayers||layerPhase===phase))return;
  const token=++phaseEpoch;pendingKey=key;
  try{
    const art=await prepare('master',phase);
    let layersReady=false;
    if(hasLayers){
      try{
        const layers=await Promise.all(['back','middle','near','water-mask'].map(name=>name==='water-mask'?prepareMask():prepare(name,phase)));
        layersReady=layers.every(img=>img.naturalWidth===art.naturalWidth&&img.naturalHeight===art.naturalHeight);
      }catch{}
      if(!layersReady)failedKey=key;
    }
    if(token===phaseEpoch&&localPhase()===phase&&!document.hidden)displayPhase(phase,hasLayers&&layersReady&&!reduced.matches,token);
  }catch{
    if(token===phaseEpoch){
      failedKey=key;
      if(!visiblePhase&&phase==='night'){
        await prepare('master','day').then(()=>{if(token===phaseEpoch)displayPhase('day',false,token);}).catch(()=>{});
      }
    }
  }finally{if(token===phaseEpoch)pendingKey=null;}
}
function prepareMask(){
  const key='bay/water-mask.webp';
  if(!decoded.has(key)){
    const mask=new Image();mask.src=key;
    decoded.set(key,mask.decode().then(()=>mask).catch(error=>{decoded.delete(key);throw error;}));
  }
  return decoded.get(key);
}
sync();watchPhase();void refreshPhase();
