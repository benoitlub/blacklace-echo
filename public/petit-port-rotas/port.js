import {createPainter,projectScenePoint,clamp} from '../balade/paysage.js?v=petit-port-marche-2';
import {startSound,step} from '../balade/son.js?v=marche-continue-1';

// Each stopping point is a position on one of the published photographs. The
// same coastal camera moves between positions before changing photograph.
const photographs={
 sortie:{keys:[[765,535],[765,520],[768,500],[770,480],[775,455]],z:1.0,water:[[.24,.58],[.28,.58],[.28,.63],[.24,.63]]},
 quai:{keys:[[765,505],[770,500],[780,495],[790,485],[800,475]],z:.8,water:[[.34,.64],[.43,.64],[.45,.69],[.34,.70]]},
 terrasse:{keys:[[760,490],[765,490],[770,485],[775,480],[780,475]],z:.7,water:[[.02,.55],[.11,.55],[.11,.62],[.02,.62]]},
 retour:{keys:[[765,505],[760,500],[755,495],[750,490],[745,485]],z:.7,water:[[.79,.71],[.94,.71],[.94,.76],[.79,.76]]}
};
// Coordinates are in the photographed scene; projectScenePoint keeps markers
// on the same paving stones while the shared coastal camera moves or turns.
const places={
 sortie:{title:'La sortie de Rotas',art:'sortie',f:0,links:[['descente','Descendre vers le quai',.52,.62],['rotas','Remonter vers Rotas',.44,.72]]},
 descente:{title:'La descente entre les maisons',art:'sortie',f:.36,links:[['approche','Continuer la descente',.53,.57],['sortie','Vers Rotas',.46,.72]]},
 approche:{title:'Les mâts du petit port',art:'sortie',f:.68,links:[['quai','Rejoindre le quai',.54,.56],['descente','Remonter la descente',.46,.72]]},
 quai:{title:'Le petit quai de Rotas',art:'quai',f:0,links:[['abords','La terrasse sous les arcades',.61,.49],['approche','Vers Rotas',.68,.74],['retour','Vers les lanternes',.84,.53],['loft','Loft de Natasha',.57,.43]]},
 abords:{title:'Au pied des arcades',art:'quai',f:.38,links:[['terrasse','Entrer sous les arcades',.61,.49],['quai','Revenir au quai',.68,.72]]},
 terrasse:{title:'Sous les arcades',art:'terrasse',f:0,links:[['abords','Revenir au quai',.65,.69],['retour','Continuer vers les lanternes',.72,.59]]},
 retour:{title:'Le chemin du retour',art:'retour',f:0,links:[['quai','Rejoindre le quai',.53,.61],['approche','Remonter vers Rotas',.46,.53],['lanternes','Revenir vers les lanternes',.60,.68]]}
};
const exits={rotas:'../map?place=rotas&room=cote',lanternes:'../coastal-walk/index.html#lantern-path',loft:'../loft-natasha/'};
const params=new URLSearchParams(location.search),requested=params.get('phase');
const readPlace=(query=new URLSearchParams(location.search))=>Object.hasOwn(places,query.get('scene'))?query.get('scene'):'sortie';
const phase=requested==='day'||requested==='night'?requested:(new Date().getHours()>=7&&new Date().getHours()<19?'day':'night');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),stage=document.querySelector('#scene'),fallback=document.querySelector('#decor'),surface=document.querySelector('#vista'),air=document.querySelector('#air'),snapshot=document.querySelector('#transition'),water=document.querySelector('#water'),markers=document.querySelector('#markers'),status=document.querySelector('#status'),title=document.querySelector('#title');
const cache=new Map(),paint=createPainter(surface,air);
let id=readPlace(params),scene,cam,drag,walk=null,frame=0,last=0,steps=0,panX=0,panY=0,revision=0,hiddenAt=0;
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0};
function load(art){
 if(!cache.has(art)){
  const image=new Image();image.src=`../assets/petit-port-rotas/provisoire/${art}-${phase==='night'?'nuit':'jour'}.webp`;
  cache.set(art,image.decode().then(()=>({id:'petit-port-'+art,index:-1,stableGeometry:true,image,...photographs[art]})).catch(error=>{cache.delete(art);throw error}));
 }
 return cache.get(art);
}
function snapshotFrame(){
 const canvas=document.querySelector('#vista');snapshot.width=canvas.width;snapshot.height=canvas.height;
 snapshot.getContext('2d').drawImage(canvas,0,0);snapshot.classList.add('fade');
}
function fadeFrame(){requestAnimationFrame(()=>requestAnimationFrame(()=>snapshot.classList.remove('fade')))}
function setURL(place){const u=new URL(location.href);u.searchParams.set('scene',place);history.pushState({place},'',u)}
function showMarkers(){
 markers.replaceChildren();
 for(const [target,label,u,v] of places[id].links){
  const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-label',label);button.dataset.target=target;button.dataset.u=u;button.dataset.v=v;
  button.addEventListener('click',()=>go(target));markers.append(button);
 }
}
function project(){
 if(!scene||!cam)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 const placed=[];
 for(const el of markers.children){
  const [x,y]=projectScenePoint(scene,cam,Number(el.dataset.u),Number(el.dataset.v),w,h);
  el.hidden=x<20||x>w-20||y<20||y>h-20;
  if(el.hidden){el.style.left=x+'px';el.style.top=y+'px';continue}
  const rx=el.offsetWidth/2,ry=el.offsetHeight/2;
  const left=clamp(x,rx+4,w-rx-4),top=clamp(y,ry+4,h-ry-4);
  const candidates=[top];
  for(const other of placed){
   if(Math.abs(left-other.left)>=rx+other.rx+4)continue;
   candidates.push(other.top-other.ry-ry-5,other.top+other.ry+ry+5);
  }
  const picked=candidates
   .filter(t=>t>=ry+4&&t<=h-ry-4&&placed.every(other=>
    Math.abs(left-other.left)>=rx+other.rx+4||Math.abs(t-other.top)>=ry+other.ry+4))
   .sort((a,b)=>Math.abs(a-y)-Math.abs(b-y))[0]??top;
  el.style.left=left+'px';el.style.top=picked+'px';placed.push({left,top:picked,rx,ry});
 }
 const points=photographs[places[id].art].water.map(([u,v])=>projectScenePoint(scene,cam,u,v,w,h)).map(([x,y])=>`${x}px ${y}px`);water.style.clipPath=`polygon(${points.join(',')})`;
}
function draw(now,dt){state.panX=panX;state.panY=panY;cam=paint(scene,state,now/1000,dt);project()}
function loop(now){
 frame=0;const dt=last?Math.min((now-last)/1000,.1):0;last=now;
 if(walk){const t=clamp((now-walk.start)/walk.duration);const smooth=t*t*(3-2*t);state.f=walk.from+(walk.to-walk.from)*smooth;panX=walk.panX*(1-smooth)+walk.lookX;panY=walk.panY*(1-smooth)+walk.lookY;state.phase=t*walk.duration/1000*Math.PI*1.68;state.motion=Math.sin(Math.PI*t);if(walk.audible&&state.phase>.49+steps*Math.PI){step();steps++}
  if(t===1){const finished=walk;walk=null;state.motion=0;draw(now,dt);finish(finished.target);return}
 }
 draw(now,dt);if(walk||!reduced.matches)frame=requestAnimationFrame(loop);
}
function resume(){if(scene&&!frame&&!document.hidden){last=0;frame=requestAnimationFrame(loop)}}
async function finish(target,fromHistory=false){
 if(exits[target]){location.href=exits[target];return}
 const token=++revision,old=scene,next=places[target];
 try{
  const loaded=await load(next.art);if(token!==revision)return;
  if(old!==loaded)snapshotFrame();id=target;scene=loaded;state.f=next.f;state.phase=0;panX=panY=0;fallback.src=loaded.image.src;fallback.alt=next.title;title.textContent=next.title;stage.dataset.place=id;stage.dataset.walk='idle';status.textContent='';showMarkers();if(!fromHistory)setURL(id);draw(performance.now(),0);if(old!==loaded)fadeFrame();resume();
 }catch{stage.dataset.walk='idle';status.textContent='Le décor suivant ne se charge pas. Réessayez.';showMarkers();resume()}
}
function go(target){
 if(walk||stage.dataset.walk!=='idle')return;
 let audible=true;
 try{audible=sessionStorage.getItem('blacklace-audio')!=='off'}catch{}
 if(audible&&!reduced.matches)startSound(true);
 steps=0;markers.replaceChildren();stage.dataset.walk='walking';
 const destination=places[target],same=destination&&destination.art===places[id].art;
 const retreat=target==='approche'||target==='descente'||target==='sortie'||target==='rotas';
 const end=same?destination.f:(retreat&&state.f>=.2?state.f-.20:clamp(state.f+.20));
 if(reduced.matches){state.f=end;draw(performance.now(),0);finish(target);return}
 walk={target,audible,from:state.f,to:end,panX,panY,lookX:0,lookY:0,start:performance.now(),duration:2300};resume();
}
let suppressClick=false;
stage.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
 drag={pointerId:e.pointerId,x:e.clientX,y:e.clientY,panX:walk?.lookX??panX,panY:walk?.lookY??panY,moved:false,onMarker:!!e.target.closest('button,a')};
 if(!drag.onMarker)stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove',e=>{
 if(!drag||drag.pointerId!==e.pointerId||!cam)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.moved&&Math.hypot(dx,dy)>8){drag.moved=true;if(drag.onMarker)stage.setPointerCapture(e.pointerId)}
 if(!drag.moved)return;
 const x=clamp(drag.panX-dx*cam.w/stage.clientWidth,-1400,1400),y=clamp(drag.panY-dy*cam.h/stage.clientHeight,-800,800);
 if(walk){walk.lookX=x;walk.lookY=y}else{panX=x;panY=y;resume()}
});
stage.addEventListener('pointerup',e=>{
 if(drag?.pointerId!==e.pointerId)return;
 if(drag.moved){suppressClick=true;setTimeout(()=>{suppressClick=false},0)}
 else if(drag.onMarker&&e.pointerType!=='mouse'){
  const marker=e.target.closest('button[data-target]');
  if(marker){
   // A stationary touch on this target is a direction even when Android
   // defers or drops the synthetic click following a camera drag.
   e.preventDefault();go(marker.dataset.target);
  }
 }
 drag=null;
});
stage.addEventListener('pointercancel',e=>{if(drag?.pointerId===e.pointerId)drag=null});
stage.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}},true);
window.addEventListener('keydown',e=>{if(walk||e.target.closest?.('button,a'))return;const delta=45;if(e.key==='ArrowLeft')panX-=delta;else if(e.key==='ArrowRight')panX+=delta;else if(e.key==='ArrowUp')panY-=delta;else if(e.key==='ArrowDown')panY+=delta;else return;e.preventDefault();resume()});
window.addEventListener('popstate',()=>{const p=readPlace();if(p!==id||stage.dataset.walk==='walking'){walk=null;drag=null;state.motion=0;stage.dataset.walk='walking';void finish(p,true)}});
addEventListener('resize',resume);
reduced.addEventListener('change',resume);
document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=performance.now();cancelAnimationFrame(frame);frame=0;last=0}else{if(walk&&hiddenAt)walk.start+=performance.now()-hiddenAt;hiddenAt=0;resume()}});
load(places[id].art).then(loaded=>{scene=loaded;state.f=places[id].f;fallback.src=loaded.image.src;fallback.alt=places[id].title;title.textContent=places[id].title;stage.dataset.place=id;stage.dataset.walk='idle';status.textContent='';showMarkers();resume()}).catch(()=>{status.textContent='Le petit port ne peut pas se charger.';stage.dataset.walk='error'});

// The social pilot projects portraits through the existing coastal camera.
window.blacklacePresenceAnchor=slot=>{
 if(!scene||!cam||stage.dataset.walk!=='idle')return null;
 const anchors={sortie:[.47,.65],descente:[.48,.65],approche:[.49,.62],quai:[.57,.64],abords:[.59,.61],terrasse:[.55,.65],retour:[.50,.65]};
 const [u,v]=anchors[id];
 const rect=stage.getBoundingClientRect();
 const [x,y]=projectScenePoint(scene,cam,u+(slot%4-1.5)*.045,v+Math.floor(slot/4)*.06,rect.width,rect.height);
 return [rect.left+x,rect.top+y];
};
