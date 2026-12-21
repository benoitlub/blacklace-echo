import {mountNatashaLoft} from '../natasha-loft-live.js';
import {mountVisitorDialogue} from '../visitor-dialogue.js?v=inline-npc-1';
import {createPainter} from '../balade/paysage.js?v=raccord-lanternes-2';
import {startSound,step as footfall} from '../balade/son.js?v=marche-continue-1';

const quay='../petit-port-rotas/index.html?scene=quai';
const stages=Object.freeze({
  approche:{image:'approche',previous:quay,back:'← Le quai',next:'#seuil',action:'S’approcher →',keys:[[755,460],[813,478],[876,486],[928,472],[959,443]],z:2.28,time:5.1},
  seuil:{image:'seuil',previous:'#approche',back:'← Reculer',next:'#interieur',action:'Entrer →',keys:[[823,466],[868,480],[907,483],[952,478],[998,454]],z:1.75,time:3.9},
  interieur:{image:'interieur',previous:'#seuil',back:'← La porte'}
});
const portraits=Object.freeze({micro:'01-Natasha-au-micro.png',notes:'02-Natasha-lit-ses-notes.png',accueil:'03-Natasha-accueille.png'});
const $=selector=>document.querySelector(selector);
const root=$('#loft'), decor=$('#decor'), figure=$('#figure'), vista=$('#loft-vista');
const walk=$('#walk'), back=$('#back'), forward=$('#forward'), progress=$('#steps'), pause=$('#pause-walk');
const convo=$('#conversation'), endpoint=window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL;
const freeTalk=$('#natasha-free-dialogue');
const dialogueEndpoint='https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-dialogue';
let dialogue=null;
function updateFreeTalk(status){
  const available=status==='here';freeTalk.hidden=!available;
  if(available&&!dialogue){
    dialogue=mountVisitorDialogue(freeTalk,{
      character:()=> 'natasha',place:()=> 'rotas',endpoint:dialogueEndpoint,
      onReply:(reply)=>{const line=$('[data-loft-line]');line.textContent=reply;
        if(!figure.hidden)figure.src='assets/'+portraits.micro;
      }
    });
  }else if(!available&&dialogue){dialogue.destroy();dialogue=null;}
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
let stage, live, scene, painter, motion, raf=0, last, drag, ready=false, serial=0;
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,motion:0,phase:0,intro:0};
const frames=new Map();
for(const [id,conf] of Object.entries(stages)){
  const image=new Image();
  image.src='assets/'+conf.image+'.webp';
  frames.set(id,image);
}
for(const file of Object.values(portraits)){const image=new Image();image.src='assets/'+file;}
function controls(){
  const moving=Boolean(motion);
  document.body.dataset.loftWalking=String(moving);
  walk.hidden=stage==='interieur'&&!moving;
  progress.hidden=!moving;pause.hidden=!moving;
  progress.value=motion?.elapsed/motion?.duration||0;
  pause.textContent=motion?.paused?'▶':'Ⅱ';
  pause.setAttribute('aria-label',motion?.paused?'Reprendre la marche':'Suspendre la marche');
}
function stopFrame(){cancelAnimationFrame(raf);raf=0;last=undefined;}
function stop(){
  stopFrame();motion=undefined;drag=undefined;controls();
}
function render(t=performance.now(),dt=0){
  if(!scene||reduced.matches)return;
  try {
    document.body.dataset.loftFrame='true';
    painter??=createPainter(vista,$('#loft-air'));
    // The painter's software fallback may replace the canvas to acquire a 2D context.
    // Always use the current surface's preserved ID in the stylesheet.
    painter(scene,state,t/1000,dt);
  } catch {
    document.body.dataset.loftFrame='false';ready=false;
    const destination=motion?.destination;stop();
    if(destination)location.hash=destination;
  }
}
function schedule(){
  if(!raf&&motion&&!motion.paused&&!drag&&!document.hidden)raf=requestAnimationFrame(tick);
}
function tick(t){
  raf=0;if(!motion||motion.paused||drag||document.hidden)return;
  const dt=last===undefined?0:Math.min(.075,(t-last)/1000);last=t;
  motion.elapsed=Math.min(motion.duration,motion.elapsed+dt);
  const fraction=motion.elapsed/motion.duration;
  state.f=motion.reverse?1-fraction:fraction;
  state.motion=clamp(Math.min(fraction,1-fraction)*9,0,1);
  state.phase=motion.elapsed*5.2;
  const stride=Math.floor((state.phase-.75)/Math.PI);
  if(stride>=0&&stride>motion.stride){motion.stride=stride;footfall();}
  progress.value=fraction;
  render(t,dt);
  if(!motion)return;
  if(fraction>=1){const destination=motion.destination;stop();location.hash=destination;}
  else schedule();
}
async function start(id,destination,reverse=false){
  if(motion||reduced.matches)return;
  const current=++serial, conf=stages[id], image=frames.get(id);
  try{
    await image.decode();
    if(current!==serial||document.hidden||reduced.matches)return;
    scene={...conf,id,image,index:23,stableGeometry:true};
    Object.assign(state,{f:reverse?1:0,panX:0,panY:0,phase:0,motion:0});
    motion={destination,reverse,elapsed:0,duration:conf.time,stride:-1,paused:false};
    render();controls();schedule();
  } catch {
    if(current===serial)location.hash=destination;
  }
}
function go(event,id,destination,reverse=false){
  if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||reduced.matches)return;
  if(!ready&&!reverse)return; // Keep ordinary hash links working if the image has not loaded.
  event.preventDefault();
  // Trigger sound only on a deliberate tap, never when the loft merely loads.
  if(sessionStorage.getItem('blacklace-audio')!=='off')startSound(true);
  void start(id,destination,reverse);
}
forward.addEventListener('click',e=>{const step=stages[stage];if(step.next)go(e,stage,step.next);});
back.addEventListener('click',e=>{
  if(stage==='approche')return;
  if(motion){e.preventDefault();sync(true);return;}
  if(stage==='seuil')go(e,'approche','#approche',true);
  else go(e,'seuil','#seuil',true);
});
pause.addEventListener('click',()=>{
  if(!motion)return;
  motion.paused=!motion.paused;stopFrame();controls();schedule();
});
function sync(force=false){
  const id=location.hash.slice(1), next=Object.hasOwn(stages,id)?id:'approche';
  if(next===stage&&!force)return;
  const step=stages[next], current=++serial;
  stop();stage=next;ready=false;scene=undefined;
  document.body.dataset.loftStage=stage;document.body.dataset.loftFrame='false';
  back.href=step.previous;back.textContent=step.back;
  decor.src='assets/'+step.image+'.webp';decor.classList.remove('arrive');void decor.offsetWidth;decor.classList.add('arrive');
  walk.hidden=stage==='interieur';convo.hidden=stage!=='interieur';
  if(step.next){
    forward.href=step.next;forward.textContent=step.action;
  }
  {
    const image=frames.get(stage);
    image.decode().then(()=>{
      if(current!==serial)return;
      scene={...step,id:stage,image,index:23,stableGeometry:true};
      Object.assign(state,{f:0,panX:0,panY:0,phase:0,motion:0});
      ready=true;
    }).catch(()=>{});
  }
  live?.destroy();live=undefined;updateFreeTalk('away');figure.hidden=true;
  if(stage==='interieur'){
    const present=(status,pose)=>{
      figure.hidden=status!=='here'&&status!=='busy';
      if(!figure.hidden)figure.src='assets/'+portraits[pose];
      updateFreeTalk(status);
    };
    live=mountNatashaLoft(root,{endpoint,onPose:present});
  }
}
document.body.addEventListener('pointerdown',e=>{
  if(!scene||reduced.matches||!e.isPrimary||e.button!==0||e.target.closest('button,a,input,textarea,select,form,[role="dialog"],#conversation'))return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX:state.panX,panY:state.panY};
  document.body.setPointerCapture?.(e.pointerId);stopFrame();
});
document.body.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  state.panX=clamp(drag.panX-(e.clientX-drag.x)*1.45,-430,430);
  state.panY=clamp(drag.panY-(e.clientY-drag.y)*1.12,-210,210);
  state.motion=0;render();
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  document.body.addEventListener(event,e=>{if(drag?.id===e.pointerId){drag=undefined;schedule();}});
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){drag=undefined;stopFrame();}else schedule();
});
reduced.addEventListener('change',()=>{
  const destination=motion?.destination;
  if(reduced.matches&&destination)location.hash=destination;
  else sync(true);
});
addEventListener('resize',()=>{if(document.body.dataset.loftFrame==='true')requestAnimationFrame(()=>render());});
addEventListener('hashchange',()=>sync());
addEventListener('pagehide',event=>{stopFrame();if(!event.persisted){live?.destroy();dialogue?.destroy();dialogue=null;}});
addEventListener('pageshow',schedule);
sync();
