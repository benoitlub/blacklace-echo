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
reduced.addEventListener('change',sync);
document.addEventListener('visibilitychange',()=>{draw();runWeather();});
window.addEventListener('resize',fit);
window.addEventListener('pagehide',e=>{cancelAnimationFrame(frame);if(!e.persisted){detach?.();stopMotion();}});
async function open(){
  await master.decode();
  if(reduced.matches){
    // Load depth only if the visitor turns motion on in browser settings.
    await new Promise(resolve=>reduced.addEventListener('change',resolve,{once:true}));
  }
  const layerNodes=[q('#back'),q('#middle'),q('#near'),new Image()];
  const paths=['back','middle','near','water-mask'];
  await Promise.all(layerNodes.map((img,i)=>{img.src='bay/'+paths[i]+'.webp';return img.decode();}));
  if(layerNodes.some(img=>img.naturalWidth!==master.naturalWidth||img.naturalHeight!==master.naturalHeight))return;
  depth=true;fit();sync();
  void weather.source('bay/back.webp','overlook','bay/water-mask.webp').then(ok=>{if(ok&&!reduced.matches&&!userPaused)runWeather();});
  detach=host?.blacklaceSharedFace?.subscribe((fx,fy)=>{
    if(!host?.blacklaceSharedFace?.active||pointer!==null)return;
    x=clamp(fx);y=clamp(fy);draw();
  });
}
sync();void open().catch(()=>{});

