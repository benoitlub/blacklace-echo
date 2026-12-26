import {mountNatashaLoft} from '../natasha-loft-live.js?v=letter-1';
import {drawLoftLetters} from './loft-letter.js?v=letter-1';
import {mountLoftLetterInspector} from './loft-letter-inspector.js';
import {mountVisitorDialogue} from '../visitor-dialogue.js?v=inline-npc-1';
import {createPainter} from '../balade/paysage.js?v=raccord-lanternes-2';
import {createLoftLiving,sourceViewport} from './loft-living.js?v=depth-5';
import {watchIslandMotion} from '../island-ambience.js';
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
const letterCanvas=$('#loft-letter'),letterNote=$('[data-loft-letter-note]');
const letterInspector=mountLoftLetterInspector(letterCanvas);
function showLetters(recipients){
 drawLoftLetters(letterCanvas,recipients);letterInspector.update(recipients);
 letterNote.hidden=!recipients.length;
 letterNote.textContent=recipients.length===2?'Deux enveloppes Frunch sur le bureau, dont une à remettre à Marty.':recipients[0]==='marty'?'Une enveloppe Frunch pour Marty, à remettre en main propre.':recipients.length?'Une enveloppe Frunch attend Natasha.':'';
}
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
let living, livingRaf=0, stopWeather, livingClock=0;
const livingSurface=$('#loft-living'),look=$('#loft-look');
function lookControl(){const focused=stage==='interieur'&&state.panX>160;look.hidden=stage!=='interieur'||!living||reduced.matches;look.setAttribute('aria-pressed',String(focused));look.textContent=focused?'↙ Revenir au bureau':'Regarder la baie ↗';}
function stopLiving(){ cancelAnimationFrame(livingRaf);livingRaf=0;livingClock=0;stopWeather?.();stopWeather=undefined;living?.clear();living=undefined;delete livingSurface.dataset.ready;document.body.style.removeProperty('--loft-look-x');document.body.style.removeProperty('--loft-look-y'); }
function drawLiving(t=performance.now()){
  if(!living||stage!=='interieur'||motion||document.hidden||reduced.matches)return;
  const x=state.panX/430,y=state.panY/210;
  const xp=45+x*36,yp=50+y*38;
  document.body.style.setProperty('--loft-look-x',`${xp}%`);
  document.body.style.setProperty('--loft-look-y',`${yp}%`);
  const viewport=sourceViewport(window.innerWidth,window.innerHeight,xp,yp);
  living.draw(t,{x,y,animate:true,viewport});lookControl();letterInspector.project();
}
function livingTick(t){livingRaf=0;if(!living||stage!=='interieur'||motion||document.hidden||reduced.matches)return;
  if(t-livingClock>=(innerWidth<600?50:34)){livingClock=t;drawLiving(t);}
  livingRaf=requestAnimationFrame(livingTick);
}
function resumeLiving(){if(living&&!livingRaf&&!motion&&!document.hidden&&!reduced.matches)livingRaf=requestAnimationFrame(livingTick);}
function startLiving(){if(reduced.matches||!scene||stage!=='interieur')return;
 try{living=createLoftLiving(livingSurface,frames.get('interieur'));livingSurface.dataset.ready='true';stopWeather=watchIslandMotion('rotas',v=>living?.setMotion(v));drawLiving();resumeLiving();}catch{stopLiving();}
}
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,motion:0,phase:0,intro:0};
// The lights are drawn directly into a temporary copy of each original photograph.
 // This keeps their anchors on the bougainvillea, timber and window even when
 // the immersive painter pans or zooms. No decorations are added to the masters.
const festiveAnchors=Object.freeze({
  approche:[
    [[802,204],[795,243],[786,282],[772,321],[763,358],[748,397],[744,432],[733,462]],
    [[850,242],[893,232],[934,222],[976,205],[1019,190],[1062,174],[1100,172]],
    [[1148,239],[1162,274],[1165,311],[1158,345],[1155,383],[1149,421],[1144,455]]
  ],
  seuil:[
    [[481,73],[467,112],[457,152],[447,190],[440,229],[425,262],[419,301],[411,342],[401,377]],
    [[785,545],[786,505],[787,465],[789,425],[789,385],[790,345],[797,304],[809,267],[829,231],[851,202],[880,178],[912,161]],
    [[1209,116],[1223,155],[1236,193],[1241,233],[1246,270],[1242,308],[1244,348],[1235,385],[1225,421]]
  ],
  interieur:[
    [[790,237],[808,205],[830,171],[854,141],[882,112],[914,89],[947,68],[980,53],[1018,38]],
    [[1212,28],[1251,37],[1288,51],[1324,69],[1355,91],[1386,118],[1414,150]]
  ]
});
const christmasNow=(date=new Date())=>(date.getMonth()===11&&date.getDate()>=21)||(date.getMonth()===0&&date.getDate()<=6);
function decorateImage(id,image){
  if(!christmasNow()||!festiveAnchors[id])return image;
  try {
    const canvas=document.createElement('canvas');
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    const c=canvas.getContext('2d');if(!c)return image;
    c.drawImage(image,0,0);
    c.scale(canvas.width/1672,canvas.height/941);
    c.lineCap='round';c.lineJoin='round';
    for(const strand of festiveAnchors[id]){
      c.beginPath();c.moveTo(...strand[0]);
      for(let j=1;j<strand.length;j++){
        const [x,y]=strand[j],next=strand[j+1];
        if(next)c.quadraticCurveTo(x,y,(x+next[0])/2,(y+next[1])/2);
        else c.lineTo(x,y);
      }
      c.lineWidth=1.5;c.strokeStyle='#80673bba';c.stroke();
      for(const [x,y] of strand){
        const halo=c.createRadialGradient(x,y,0,x,y,10);
        halo.addColorStop(0,'#ffe7aab0');halo.addColorStop(.4,'#ffc45c65');halo.addColorStop(1,'#ffb34e00');
        c.fillStyle=halo;c.fillRect(x-10,y-10,20,20);
        c.beginPath();c.arc(x,y,3.8,0,Math.PI*2);c.fillStyle='#ffdda0';c.fill();
        c.beginPath();c.arc(x-.55,y-.65,1.7,0,Math.PI*2);c.fillStyle='#fff9e3';c.fill();
      }
    }
    canvas.id='loft-christmas';canvas.setAttribute('aria-hidden','true');
    return canvas;
  }catch{return image;} // Holiday decoration never blocks the original route.
}
const frames=new Map(),preparedFrames=new Map();
function prepareFrame(id){
  if(!preparedFrames.has(id)){
    const original=frames.get(id);
    preparedFrames.set(id,original.decode().then(()=>decorateImage(id,original)));
  }
  return preparedFrames.get(id);
}
function showStaticFrame(image){
  $('#loft-christmas')?.remove();
  if(image instanceof HTMLCanvasElement){$('#decor').after(image);}
}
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
  if(stage==='interieur'&&!motion){drawLiving(t);return;}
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
  const current=++serial, conf=stages[id];
  try{
    const image=await prepareFrame(id);
    if(current!==serial||document.hidden||reduced.matches)return;
    if(stage==='interieur')stopLiving();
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
look.addEventListener('click',()=>{if(stage!=='interieur'||!living||motion||reduced.matches)return;const focused=state.panX>160;state.panX=focused?0:310;state.panY=0;drawLiving();});
pause.addEventListener('click',()=>{
  if(!motion)return;
  motion.paused=!motion.paused;stopFrame();controls();schedule();
});
function sync(force=false){
  const id=location.hash.slice(1), next=Object.hasOwn(stages,id)?id:'approche';
  if(next===stage&&!force)return;
  const step=stages[next], current=++serial;
  stop();stopLiving();stage=next;ready=false;scene=undefined;look.hidden=true;look.setAttribute('aria-pressed','false');look.textContent='Regarder la baie ↗';
  $('#loft-christmas')?.remove();
  document.body.dataset.loftStage=stage;document.body.dataset.loftFrame='false';
  back.href=step.previous;back.textContent=step.back;
  decor.src='assets/'+step.image+'.webp';decor.classList.remove('arrive');void decor.offsetWidth;decor.classList.add('arrive');
  walk.hidden=stage==='interieur';convo.hidden=stage!=='interieur';
  if(step.next){
    forward.href=step.next;forward.textContent=step.action;
  }
  {
    prepareFrame(stage).then(image=>{
      if(current!==serial)return;
      showStaticFrame(image);
      scene={...step,id:stage,image,index:23,stableGeometry:true};
      Object.assign(state,{f:0,panX:0,panY:0,phase:0,motion:0});
      ready=true;if(stage==='interieur'){startLiving();lookControl();}
    }).catch(()=>{});
  }
  live?.destroy();live=undefined;updateFreeTalk('away');figure.hidden=true;
  if(stage==='interieur'){
    const present=(status,pose)=>{
      figure.hidden=status!=='here'&&status!=='busy';
      if(!figure.hidden)figure.src='assets/'+portraits[pose];
      updateFreeTalk(status);
    };
    live=mountNatashaLoft(root,{endpoint,onPose:present,onLetters:showLetters});
  }
}
document.body.addEventListener('pointerdown',e=>{
  if(!scene||reduced.matches||!e.isPrimary||e.button!==0||e.target.closest('button,a,input,textarea,select,form,[role="dialog"],#conversation'))return;
  if(stage==='interieur')e.preventDefault();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,panX:state.panX,panY:state.panY};
  document.body.setPointerCapture?.(e.pointerId);stopFrame();
});
document.body.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  if(stage==='interieur')e.preventDefault();
  state.panX=clamp(drag.panX-(e.clientX-drag.x)*1.45,-430,430);
  state.panY=clamp(drag.panY-(e.clientY-drag.y)*1.12,-210,210);
  state.motion=0;render();
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  document.body.addEventListener(event,e=>{if(drag?.id===e.pointerId){drag=undefined;schedule();}});
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){drag=undefined;stopFrame();cancelAnimationFrame(livingRaf);livingRaf=0;}else{schedule();resumeLiving();}
});
reduced.addEventListener('change',()=>{
  const destination=motion?.destination;
  if(reduced.matches&&destination)location.hash=destination;
  else sync(true);
});
addEventListener('resize',()=>{if(document.body.dataset.loftFrame==='true')requestAnimationFrame(()=>render());});
addEventListener('hashchange',()=>sync());
addEventListener('pagehide',event=>{stopFrame();cancelAnimationFrame(livingRaf);livingRaf=0;if(!event.persisted){stopLiving();live?.destroy();letterInspector.destroy();dialogue?.destroy();dialogue=null;}});
addEventListener('pageshow',()=>{schedule();resumeLiving();});
sync();
