import {createPainter,clamp} from '../balade/paysage.js?v=max-sortie-1';
import {startSound,step} from '../balade/son.js?v=port-level-1';
import {watchIslandMotion} from '../island-ambience.js';

const root=document.querySelector('#stage'),view=document.querySelector('#view'),decor=document.querySelector('#decor'),fill=document.querySelector('#fill'),markers=document.querySelector('#markers'),status=document.querySelector('#status');
const phaseOverride=new URLSearchParams(location.search).get('phase');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let night=phaseOverride==='night'||(phaseOverride!=='day'&&(new Date().getHours()<7||new Date().getHours()>=19));
let phase=night?'night':'day',id,scene,walk=null,revision=0,frame=0,last=0,stepIndex=0,head=[0,0],look=[0,0],cam,drag=null;
const portrait=matchMedia('(orientation: portrait)');
const directions={cote:'↖',plage:'↑',port:'↗','coast-exit':'↗','port-exit':'↗',return:'↶'};
const horizontalCrop=matchMedia('(max-aspect-ratio:16/9)');
const framed=()=>!portrait.matches||id==='junction'||id==='cote';
let gaze=0;
function shiftGaze(value){gaze=clamp(value,-1,1);view.style.setProperty('--gaze',String(gaze));}
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0};
const paths={
 junction:{title:'La bifurcation du Max Liberty',links:[['cote','Sentier côtier',.23,.69],['plage','Plage',.50,.69],['port','Petit port',.77,.69],['return','Retour au Max',.5,.92]]},
 cote:{title:'Le sentier côté mer',links:[['coast-exit','Suivre le sentier',.56,.54],['return','Retour à la bifurcation',.50,.91]]},
 plage:{title:'Au bord des vagues',links:[['return','Retour à la bifurcation',.72,.87]]},
 port:{title:'Vers les maisons blanches de Rotas',links:[['port-exit','Continuer vers le petit port',.64,.52],['return','Retour à la bifurcation',.50,.91]]}
};
// Five points for each visible route, in the painter's native scene coordinates.
// Stable plane travel uses the original picture; no synthetic depth deformation.
const keys={
 'junction:cote':[[765,565],[665,553],[550,517],[420,474],[362,435]],
 'junction:plage':[[765,565],[763,534],[760,505],[758,459],[758,416]],
 'junction:port':[[765,565],[860,550],[980,514],[1110,474],[1175,431]],
 'junction:return':[[765,450],[765,472],[765,510],[765,554],[765,607]],
 'cote:return':[[742,480],[752,510],[765,550],[770,582],[776,625]],
 'cote:coast-exit':[[766,565],[748,520],[711,484],[678,443],[645,420]],
 'plage:return':[[805,485],[845,526],[888,557],[940,583],[982,609]],
 'port:return':[[785,475],[780,511],[778,543],[775,585],[774,620]],
 'port:port-exit':[[765,553],[776,516],[800,478],[828,443],[879,417]]
};
const cache=new Map(),paint=createPainter(document.querySelector('#vista'),document.querySelector('#air'));
function current(){const s=new URLSearchParams(location.search).get('scene');return Object.hasOwn(paths,s)?s:'junction'}
const url=target=>new URL('../assets/max-liberty-sortie/'+target+'-'+phase+'.webp',import.meta.url).href;
function load(target){
 const src=url(target);
 if(!cache.has(src)){
  const image=new Image();image.src=src;
  cache.set(src,image.decode().then(()=>image).catch(e=>{cache.delete(src);throw e}));
 }
 return cache.get(src)
}
function updateAddress(target){const u=new URL(location.href);u.searchParams.set('scene',target);history.pushState(null,'',u)}
function showMarkers(){
 markers.replaceChildren();
 for(const [target,label,x,y] of paths[id].links){
  const b=document.createElement('button');b.type='button';b.dataset.target=target;b.style.setProperty('--marker-x',(x*100)+'%');b.style.setProperty('--marker-y',(y*100)+'%');
  if(id==='junction'||id==='cote'){
   const arrow=document.createElement('span');arrow.className='direction';arrow.setAttribute('aria-hidden','true');arrow.textContent=directions[target]||'→';
   const title=document.createElement('span');title.className='direction-label';title.textContent=label;b.append(arrow,title);
  }else b.textContent=label;
  b.addEventListener('click',()=>go(target));markers.append(b)
 }
}
function targetFor(target){
 if(target==='return')return id==='junction'?'max':'junction';
 return target;
}
function exit(target){
 if(target==='max')return '../map?place=max';
 if(target==='coast-exit')return '../coastal-walk/?from=max-junction#coast';
 if(target==='port-exit')return '../petit-port-rotas/index.html?scene=sortie&phase='+phase+'&from=max-junction';
}
function navigateExit(href){
 try{if(window.parent!==window&&parent.blacklaceImmersion?.navigate?.(new URL(href,location.href).href))return}catch{}
 location.href=href
}
async function finish(target,fromHistory=false){
 const href=exit(target);if(href){navigateExit(href);return}
 const token=++revision;
 try{
  const loaded=await load(target);if(token!==revision)return;
  scene={id:'max-sortie-'+target,index:-1,stableGeometry:true,image:loaded,keys:keys[target+':return'],z:1.55};
  id=target;root.dataset.scene=id;root.dataset.phase=phase;state.f=state.motion=state.phase=0;drag=null;look=[0,0];shiftGaze(0);root.dataset.walkProgress='0';
  decor.src=loaded.src;decor.alt=paths[id].title;fill.src=loaded.src;document.querySelector('#wave').src=loaded.src;document.querySelector('#cloud').src=loaded.src;root.dataset.walk='idle';status.textContent='';
  showMarkers();if(!fromHistory)updateAddress(id)
 }catch{root.dataset.walk='error';status.textContent='Ce décor ne se charge pas. Revenir au bar et réessayer.';markers.replaceChildren();let b=document.createElement('button');b.type='button';b.dataset.target='return';b.style.left='50%';b.style.top='80%';b.textContent='Retour au Max';b.onclick=()=>navigateExit('../map?place=max');markers.append(b)}
}
function draw(now,dt){
 state.panX=look[0]+(drag?0:head[0]);state.panY=look[1]+(drag?0:head[1]);cam=paint(scene,state,now/1000,dt);root.dataset.walkProgress=String(state.f);root.dataset.cameraX=String(cam.cx)
}
function tick(now){
 frame=0;if(!walk)return;
 const dt=last?Math.min((now-last)/1000,.1):0;last=now;
 const t=clamp((now-walk.start)/walk.duration),s=t*t*(3-2*t);
 state.f=t*.78+s*.22;state.motion=clamp(Math.min(t,1-t)*8);state.phase=t*walk.duration/1000*Math.PI*1.7;
 if(state.phase>.5+stepIndex*Math.PI){step(.62);stepIndex=1+Math.floor((state.phase-.5)/Math.PI)}
 draw(now,dt);
 if(t>=1&&!drag){const destination=walk.target;walk=null;state.motion=0;void finish(destination);return}
 frame=requestAnimationFrame(tick)
}
function go(target){
 if(walk||root.dataset.walk!=='idle')return;
 const destination=targetFor(target),path=keys[id+':'+target];if(!path)return;
 if(reduced.matches){root.dataset.walk='loading';markers.replaceChildren();void finish(destination);return}
 startSound(true);if(!exit(destination))void load(destination).catch(()=>{});
 scene.keys=path;state.f=state.motion=state.phase=0;stepIndex=0;last=0;look=[0,0];drag=null;
 walk={target:destination,start:performance.now(),duration:target==='return'?2400:3600};root.dataset.walk='walking';markers.replaceChildren();frame=requestAnimationFrame(tick)
}
// The same source-space camera convention as the little port: progress
// never depends on the finger, and dragging only changes the viewpoint.
root.addEventListener('pointerdown',e=>{
 if((!walk&&(!framed()||root.dataset.walk!=='idle'||reduced.matches))||(walk&&!cam)||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button,a'))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,idle:!walk,gaze,startX:look[0]+head[0],startY:look[1]+head[1]};
 look=[drag.startX,drag.startY];root.setPointerCapture?.(e.pointerId)
});
root.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.idle){const delta=horizontalCrop.matches?(drag.x-e.clientX)/Math.max(1,root.clientWidth*.44):(drag.y-e.clientY)/Math.max(1,root.clientHeight*.44);shiftGaze(drag.gaze+delta);return;}
 if(!cam||!walk)return;
 look=[clamp(drag.startX-(e.clientX-drag.x)*cam.w/root.clientWidth,-1400,1400),clamp(drag.startY-(e.clientY-drag.y)*cam.h/root.clientHeight,-800,800)]
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
 if(drag?.id===e.pointerId){if(!drag.idle)look=[look[0]-head[0],look[1]-head[1]];drag=null}
});
view.addEventListener('keydown',e=>{
 if(e.target!==view||!framed()||root.dataset.walk!=='idle'||reduced.matches)return;
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
 e.preventDefault();shiftGaze(e.key==='Home'?0:gaze+(['ArrowRight','ArrowDown'].includes(e.key)?.2:-.2));
});
portrait.addEventListener('change',()=>shiftGaze(0));
horizontalCrop.addEventListener('change',()=>shiftGaze(0));
reduced.addEventListener('change',()=>shiftGaze(0));
let hidden=0;
addEventListener('visibilitychange',()=>{if(document.hidden){hidden=performance.now();cancelAnimationFrame(frame);frame=0}else if(walk){walk.start+=performance.now()-hidden;last=0;frame=requestAnimationFrame(tick)}});
addEventListener('popstate',()=>{walk=null;drag=null;cancelAnimationFrame(frame);frame=0;void finish(current(),true)});
try{const shared=parent.blacklaceSharedAudio;shared?.nature?.setScene('coast',night);shared?.music?.setScene('coast',night);
 parent.blacklaceSharedFace?.subscribe((x,y)=>{head=[clamp(x,-1,1)*18,clamp(y,-1,1)*11]})}catch{}
watchIslandMotion('coast',m=>{
 root.style.setProperty('--sea-time',(9/Math.max(.5,m.sea)).toFixed(1)+'s');root.style.setProperty('--cloud-time',(46/Math.max(.4,m.cloud)).toFixed(1)+'s');
 if(phaseOverride==='day'||phaseOverride==='night'||walk||!id)return;
 const next=m.night?'night':'day';if(next!==phase){phase=next;night=m.night;root.dataset.walk='loading';void finish(id,true)}
});
void finish(current(),true);
