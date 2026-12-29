import {createPainter,clamp} from '../balade/paysage.js?v=walking-feel-2';
import {startSound,step} from '../balade/son.js?v=port-level-1';
import {watchIslandMotion} from '../island-ambience.js';
import {mountCelebrationSky} from '../blacklace-fireworks.mjs';
import {mountPartyFilter} from '../blacklace-party.mjs';
let fetePhase='phase-signal';

const root=document.querySelector('#stage'),view=document.querySelector('#view'),decor=document.querySelector('#decor'),fill=document.querySelector('#fill'),markers=document.querySelector('#markers'),status=document.querySelector('#status');
const phaseOverride=new URLSearchParams(location.search).get('phase');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let night=phaseOverride==='night'||(phaseOverride!=='day'&&(new Date().getHours()<7||new Date().getHours()>=19));
let phase=night?'night':'day',id,scene,walk=null,revision=0,frame=0,last=0,stepIndex=0,head=[0,0],look=[0,0],cam,drag=null;
const portrait=matchMedia('(orientation: portrait)');
const horizontalCrop=matchMedia('(max-aspect-ratio:16/9)');
const directions={cote:'↖',plage:'↑',port:'↗','coast-exit':'↗','port-exit':'↗','beach-walk':'↗',return:'↶'};
let gaze=0;
function defaultGaze(){return portrait.matches ? (id==='plage' ? .5 : id==='port' ? .25 : 0) : 0}
function shiftGaze(value){gaze=clamp(value,-1,1);view.style.setProperty('--gaze',String(gaze));}
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0};
// Controls stay above the photographic canvas, clear of the shared island HUD.
const walkControls=document.createElement('div'),walkPause=document.createElement('button'),walkReturn=document.createElement('button');
walkControls.setAttribute('role','group');walkControls.setAttribute('aria-label','Contrôles de marche');
Object.assign(walkControls.style,{position:'absolute',top:'max(12px,env(safe-area-inset-top))',left:'max(12px,env(safe-area-inset-left))',zIndex:'6',display:'flex',gap:'8px'});
for(const b of [walkPause,walkReturn]){b.type='button';Object.assign(b.style,{minHeight:'44px',minWidth:'44px',padding:'8px 12px',background:'#10282bd9',color:'#ffe7bd',border:'1px solid #ffe6ad99',borderRadius:'24px',font:'600 14px system-ui',touchAction:'manipulation'});walkControls.append(b)}
walkReturn.textContent='Retour à la bifurcation';root.append(walkControls);walkControls.hidden=true;walkControls.style.display='none';
function controls(){walkControls.hidden=!walk;walkControls.style.display=walk?'flex':'none';walkReturn.hidden=walk?.target!=='beach-walk';
 walkPause.textContent=walk?.finished?'Rejouer':walk?.paused?'Reprendre':'Pause';walkPause.setAttribute('aria-pressed',String(Boolean(walk)&&!walk.paused&&!walk.finished));root.dataset.paused=String(Boolean(walk?.paused));root.dataset.walkFinished=String(Boolean(walk?.finished));}
const paths={
 junction:{title:'La bifurcation du Max Liberty',links:[['cote','Sentier côtier',.23,.69],['plage','Plage',.50,.69],['port','Petit port',.77,.69],['return','Retour au Max',.5,.92]]},
 cote:{title:'Le sentier côté mer',links:[['coast-exit','Suivre le sentier',.56,.54],['return','Retour à la bifurcation',.50,.91]]},
 plage:{title:'Au bord des vagues',links:[['beach-walk','Longer le sable',.76,.58],['return','Retour à la bifurcation',.72,.87]]},
 port:{title:'Vers les maisons blanches de Rotas',links:[['port-exit','Continuer vers le petit port',.64,.52],['return','Retour à la bifurcation',.50,.91]]}
};
// Five points for each visible route, in the painter's native scene coordinates.
// Forward travel uses a bounded smooth perspective envelope over the original picture.
const keys={
 'junction:cote':[[765,565],[665,553],[550,517],[420,474],[362,435]],
 'junction:plage':[[765,565],[763,534],[760,505],[758,459],[758,416]],
 'junction:port':[[765,565],[860,550],[980,514],[1110,474],[1175,431]],
 'junction:return':[[765,450],[765,472],[765,510],[765,554],[765,607]],
 'cote:return':[[742,480],[752,510],[765,550],[770,582],[776,625]],
 'cote:coast-exit':[[766,565],[748,520],[711,484],[678,443],[645,420]],
 'plage:return':[[805,485],[845,526],[888,557],[940,583],[982,609]],
 'plage:beach-walk':[[1160,708],[1200,644],[1240,582],[1280,529],[1310,480]],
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
  {
   const arrow=document.createElement('span');arrow.className='direction';arrow.setAttribute('aria-hidden','true');arrow.textContent=directions[target]||'→';
   const title=document.createElement('span');title.className='direction-label';title.textContent=label;b.append(arrow,title);
  }
  if(reduced.matches&&target==='beach-walk')continue;b.addEventListener('click',()=>go(target));markers.append(b)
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
  id=target;root.dataset.scene=id;root.dataset.phase=phase;state.f=state.motion=state.phase=0;drag=null;look=[0,0];shiftGaze(defaultGaze());root.dataset.walkProgress='0';controls();
  decor.src=loaded.src;decor.alt=paths[id].title;fill.src=loaded.src;document.querySelector('#wave').src=loaded.src;document.querySelector('#cloud').src=loaded.src;root.dataset.walk='idle';status.textContent='';
  showMarkers();if(!fromHistory)updateAddress(id)
 }catch{root.dataset.walk='error';status.textContent='Ce décor ne se charge pas. Revenir au bar et réessayer.';markers.replaceChildren();let b=document.createElement('button');b.type='button';b.dataset.target='return';b.style.left='50%';b.style.top='80%';b.textContent='Retour au Max';b.onclick=()=>navigateExit('../map?place=max');markers.append(b)}
}
function draw(now,dt){
 state.panX=look[0]+(drag?0:head[0]);state.panY=look[1]+(drag?0:head[1]);cam=paint(scene,state,now/1000,dt);root.dataset.walkProgress=String(state.f);root.dataset.cameraX=String(cam.cx)
}
function tick(now){
 frame=0;if(!walk)return;
 const dt=last?Math.min((now-last)/1000,.25):0;last=now;
 if(walk.paused||walk.finished)return;
 walk.elapsed=Math.min(walk.duration,walk.elapsed+dt*1000);
 const t=clamp(walk.elapsed/walk.duration);
 state.f=t;state.motion=clamp(Math.min(t,1-t)*12);state.phase=walk.elapsed/1000*Math.PI*1.68;
 if(state.phase>.49+stepIndex*Math.PI){step(.62);stepIndex=1+Math.floor((state.phase-.49)/Math.PI)}
 draw(now,dt);
 if(t>=1&&!drag){
  if(walk.target==='beach-walk'){walk.finished=true;state.motion=0;controls();return}
  const destination=walk.target;walk=null;state.motion=0;controls();void finish(destination);return
 }
 frame=requestAnimationFrame(tick)
}
function go(target){
 if(walk||root.dataset.walk!=='idle')return;
 const destination=targetFor(target),path=keys[id+':'+target];if(!path)return;
 if(reduced.matches){if(target==='beach-walk')return;root.dataset.walk='loading';markers.replaceChildren();void finish(destination);return}
 startSound(true);if(!exit(destination)&&target!=='beach-walk')void load(destination).catch(()=>{});
 scene.keys=path;state.f=state.motion=state.phase=0;stepIndex=0;last=0;look=[0,0];drag=null;
 // Forward walking has a deeper but bounded camera field. Do not invent a
 // reverse image where one is missing: preserve the old return transition.
 const returning=target==='return';
 scene.walkTerrain=returning?null:id==='plage'||target==='plage'?'beach':'paved';
 scene.z=returning?1.55:target==='beach-walk'?2.9:2.8;scene.stride=returning?1:1.12;
 const duration=returning?2400:target==='beach-walk'?14000:id==='junction'?13000:12000;
 walk={target:destination,elapsed:0,duration,paused:false,finished:false};root.dataset.walk='walking';markers.replaceChildren();controls();frame=requestAnimationFrame(tick)
}
// The same source-space camera convention as the little port: progress
// never depends on the finger, and dragging only changes the viewpoint.
root.addEventListener('pointerdown',e=>{
 if((!walk&&(root.dataset.walk!=='idle'||reduced.matches))||(walk&&!cam)||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button,a'))return;
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,idle:!walk,gaze,startX:look[0]+head[0],startY:look[1]+head[1]};
 look=[drag.startX,drag.startY];root.setPointerCapture?.(e.pointerId)
});
root.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(drag.idle){const delta=horizontalCrop.matches?(drag.x-e.clientX)/Math.max(1,root.clientWidth*.44):(drag.y-e.clientY)/Math.max(1,root.clientHeight*.44);shiftGaze(drag.gaze+delta);return;}
 if(!cam||!walk)return;
 look=[clamp(drag.startX-(e.clientX-drag.x)*cam.w/root.clientWidth,-1400,1400),clamp(drag.startY-(e.clientY-drag.y)*cam.h/root.clientHeight,-800,800)];if(walk.paused||walk.finished)draw(performance.now(),.12)
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,e=>{
 if(drag?.id===e.pointerId){if(!drag.idle)look=[look[0]-head[0],look[1]-head[1]];drag=null}
});
view.addEventListener('keydown',e=>{
 if(e.target!==view||root.dataset.walk!=='idle'||reduced.matches)return;
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;
 e.preventDefault();shiftGaze(e.key==='Home'?defaultGaze():gaze+(['ArrowRight','ArrowDown'].includes(e.key)?.2:-.2));
});
portrait.addEventListener('change',()=>shiftGaze(defaultGaze()));
horizontalCrop.addEventListener('change',()=>shiftGaze(defaultGaze()));
reduced.addEventListener('change',()=>shiftGaze(defaultGaze()));
addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0}else if(walk&&!walk.paused&&!walk.finished){last=0;frame=requestAnimationFrame(tick)}});
addEventListener('popstate',()=>{walk=null;drag=null;cancelAnimationFrame(frame);frame=0;controls();void finish(current(),true)});
function toggleWalk(){
 if(!walk)return;
 if(walk.finished){walk.finished=false;walk.elapsed=0;state.f=state.phase=state.motion=0;stepIndex=0;walk.paused=false}
 else walk.paused=!walk.paused;
 cancelAnimationFrame(frame);frame=0;last=0;controls();
 if(!walk.paused)frame=requestAnimationFrame(tick);
}
let pauseTouch=null,ignoreUntil=0;
walkPause.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){ignoreUntil=0;return}if(e.isPrimary&&walk){pauseTouch={id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault();walkPause.setPointerCapture?.(e.pointerId)}});
walkPause.addEventListener('pointerup',e=>{if(pauseTouch?.id!==e.pointerId)return;const stayed=Math.hypot(e.clientX-pauseTouch.x,e.clientY-pauseTouch.y)<=10;pauseTouch=null;ignoreUntil=performance.now()+800;e.preventDefault();if(walkPause.hasPointerCapture?.(e.pointerId))walkPause.releasePointerCapture?.(e.pointerId);if(stayed)toggleWalk()});
for(const event of ['pointercancel','lostpointercapture'])walkPause.addEventListener(event,e=>{if(pauseTouch?.id===e.pointerId)pauseTouch=null});
walkPause.addEventListener('click',e=>{if(e.detail!==0&&performance.now()<ignoreUntil){e.preventDefault();return}toggleWalk()});
walkReturn.addEventListener('click',()=>{if(walk?.target==='beach-walk'){walk=null;drag=null;cancelAnimationFrame(frame);frame=0;controls();void finish('junction')}});
reduced.addEventListener('change',()=>{if(reduced.matches&&walk){const destination=walk.target==='beach-walk'?'plage':walk.target;walk=null;drag=null;cancelAnimationFrame(frame);frame=0;controls();void finish(destination,true)}else if(id&&!walk)showMarkers()});
try{const shared=parent.blacklaceSharedAudio;shared?.nature?.setScene('coast',night);shared?.music?.setScene('coast',night);
 parent.blacklaceSharedFace?.subscribe((x,y)=>{head=[clamp(x,-1,1)*18,clamp(y,-1,1)*11]})}catch{}
watchIslandMotion('coast',m=>{
 fetePhase=m.phase;
 root.style.setProperty('--sea-time',(9/Math.max(.5,m.sea)).toFixed(1)+'s');root.style.setProperty('--cloud-time',(46/Math.max(.4,m.cloud)).toFixed(1)+'s');
 if(phaseOverride==='day'||phaseOverride==='night'||walk||!id)return;
 const next=m.night?'night':'day';if(next!==phase){phase=next;night=m.night;root.dataset.walk='loading';void finish(id,true)}
});
mountCelebrationSky(document.querySelector('#celebration-sky'),()=>id==='plage'&&phase==='night'&&root.dataset.walk==='idle');
mountPartyFilter(document.querySelector('#party-filter'),()=>({place:'max',scene:id,night:phase==='night',phase:fetePhase,enabled:root.dataset.walk==='idle'}));
void finish(current(),true);
