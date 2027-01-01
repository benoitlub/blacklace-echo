import {mountDialogueBubbles} from '../conversation-bubbles.mjs?v=shared-2';
import {mountNatashaLoft} from '../natasha-loft-live.js?v=letter-1';
import {photographLayers} from '../coastal-walk/photo-compositor.mjs';
import {hasCamera} from '../island-camera-album.mjs';
import {mountLoftAppointment,appointmentState} from './loft-appointment.mjs';
import {drawLoftLetters} from './loft-letter.js?v=letter-1';
import {mountLoftLetterInspector} from './loft-letter-inspector.js';
import {mountVisitorDialogue} from '../visitor-dialogue.js?v=inline-npc-1';
import {createPainter} from '../balade/paysage.js?v=raccord-lanternes-2';
import {createLoftLiving,sourceViewport} from './loft-living.js?v=night-6';
import {loftProfile} from './loft-profile.js?v=night-6';
import {watchIslandMotion} from '../island-ambience.js';
import {startSound,step as footfall} from '../balade/son.js?v=marche-continue-1';

// The return is an independent sequence of photographs, facing the quay.
const quay='../petit-port-rotas/index.html?scene=retour&arrival=loft';
const directQuay='../petit-port-rotas/index.html?scene=quai';
const stages=Object.freeze({
  approche:{image:'approche',previous:'#retour-quai',back:'↶ Vers le quai',next:'#seuil',action:'S’approcher →',heading:'loft',keys:[[755,460],[813,478],[876,486],[928,472],[959,443]],z:2.28,time:5.1},
  seuil:{image:'seuil',previous:'#retour-seuil',back:'↶ Se retourner',next:'#interieur',action:'Entrer →',heading:'loft',keys:[[823,466],[868,480],[907,483],[952,478],[998,454]],z:1.75,time:3.9},
  interieur:{image:'interieur',previous:'#retour-interieur',back:'↶ Se retourner',heading:'bureau'},
  'retour-interieur':{image:'retour-interieur',previous:'#interieur',back:'↶ Le bureau',next:'#retour-seuil',action:'Vers la porte →',heading:'quai',keys:[[775,470],[780,495],[778,520],[776,540],[776,558]],z:1.75,time:4.7},
  'retour-seuil':{image:'retour-seuil',previous:'#seuil',back:'↶ Vers le loft',next:'#retour-quai',action:'Descendre les marches →',heading:'quai',keys:[[765,585],[774,570],[781,532],[785,486],[786,443]],z:1.55,time:5.6},
  'retour-quai':{image:'retour-quai',previous:'#approche',back:'↶ Vers le loft',next:quay,action:'Rejoindre le petit port →',heading:'quai',keys:[[716,560],[735,534],[751,506],[769,476],[799,440]],z:2.15,time:8.3}
});
const portraits=Object.freeze({micro:'01-Natasha-au-micro.png',notes:'02-Natasha-lit-ses-notes.png',accueil:'03-Natasha-accueille.png'});
const $=selector=>document.querySelector(selector);
const root=$('#loft'), decor=$('#decor'), figure=$('#figure'), vista=$('#loft-vista');
const walk=$('#walk'), back=$('#back'), forward=$('#forward'), progress=$('#steps'), pause=$('#pause-walk');
const convo=$('#conversation'), endpoint=window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL;
const freeTalk=$('#natasha-free-dialogue');
const bubbles=mountDialogueBubbles(convo,{line:$('[data-loft-line]'),choices:$('[data-loft-choices]')});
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
let pendingReturn=false;
let living, livingRaf=0, stopWeather, livingClock=0, lastMotion;
let interiorPhase='day',phaseTimer=0,phaseLoading=null,phaseSerial=0;
const parisHour=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',hour:'numeric',hourCycle:'h23'});
const localPhase=()=>{const h=Number(parisHour.formatToParts(new Date()).find(p=>p.type==='hour').value);return h<7||h>=19?'night':'day';};
// Preserve the same authentic phase when entering the port's oriented return scene.
function targetLink(destination){
 if(destination.startsWith('#'))return destination;
 const url=new URL(destination,location.href);url.searchParams.set('phase',localPhase());
 return url.href;
}
function finishNavigation(destination){
 if(stage==='retour-seuil'&&destination==='#retour-quai'){
   if(reduced.matches){location.href=targetLink(directQuay);return;}
   // Only the completed descent chains automatically. An explicit turn to R2 stays put.
   pendingReturn=true;
   location.hash=destination;
 }else if(destination.startsWith('#'))location.hash=destination;
 else location.href=targetLink(reduced.matches&&destination===quay?directQuay:destination);
}
const livingSurface=$('#loft-living'),look=$('#loft-look');
function lookControl(){const focused=stage==='interieur'&&state.panX>160;look.hidden=stage!=='interieur'||!living||reduced.matches;look.setAttribute('aria-pressed',String(focused));look.textContent=focused?'↙ Revenir au bureau':'Regarder la baie ↗';}
function stopLiving(){ cancelAnimationFrame(livingRaf);livingRaf=0;livingClock=0;stopWeather?.();stopWeather=undefined;lastMotion=undefined;living?.clear();living=undefined;delete livingSurface.dataset.ready;document.body.style.removeProperty('--loft-look-x');document.body.style.removeProperty('--loft-look-y'); }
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
function startLiving(original=getFrame('interieur',interiorPhase),phase=interiorPhase){if(reduced.matches||!scene||stage!=='interieur')return;
 cancelAnimationFrame(livingRaf);livingRaf=0;livingClock=0;living?.clear();
 try{living=createLoftLiving(livingSurface,original,{nightMaster:phase==='night'});livingSurface.dataset.ready='true';
  if(lastMotion)living.setMotion(lastMotion);
  if(!stopWeather)stopWeather=watchIslandMotion('rotas',v=>{lastMotion=v;living?.setMotion(v);});
  drawLiving();resumeLiving();
 }catch{living?.clear();living=undefined;delete livingSurface.dataset.ready;lookControl();}
}
const state={f:0,panX:0,panY:0,yaw:0,pitch:0,motion:0,phase:0,intro:0};
// The photograph opportunity belongs to the already authored appointment, not
// to the autonomous presence feed (whose snapshots have no freshness timestamp).
const portraitFigure=$('#appointment-figure');
const photoAvailable=()=>Boolean(hasCamera(localStorage)&&stage==='interieur'&&ready&&!motion&&!document.hidden&&
 appointmentState()==='open'&&document.body.dataset.loftRendezvousOpen==='true'&&
 !portraitFigure.hidden&&portraitFigure.complete&&portraitFigure.naturalWidth===1672&&
 /\/03-Natasha-accueille\.png$/.test(portraitFigure.src)&&decor.complete&&decor.naturalWidth===1672&&
 getComputedStyle(portraitFigure).display!=='none'&&getComputedStyle(portraitFigure).visibility!=='hidden');
window.blacklaceCameraCapture={isSupported:photoAvailable,async capture(){
 if(!photoAvailable())throw Error('La pose scénarisée n’est plus disponible.');
 const result=await photographLayers($('.scene'),{scene:'natasha-loft-photo',title:'Natasha · portrait scénarisé',phase:interiorPhase});
 if(!result.layers.includes('appointment-figure'))throw Error('Le portrait de Natasha n’est pas visible.');
 return result;
}};
const appointment=mountLoftAppointment({root:$('#loft-rendezvous'),figure:$('#appointment-figure'),presence:$('[data-loft-presence]'),
 canEnter:()=>stage==='interieur'&&ready&&!motion,
 onStart:()=>{state.panX=0;state.panY=0;drawLiving();lookControl();}
});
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
  'retour-interieur':[
    [[646,229],[662,198],[689,171],[718,156],[748,144],[780,138],[811,135]],
    [[992,221],[999,252],[1006,285],[1012,320],[1016,356]]
  ],
  'retour-seuil':[
    [[119,22],[113,56],[106,92],[99,128],[93,162]],
    [[1516,128],[1512,161],[1503,195],[1493,228]]
  ],
  'retour-quai':[
    [[316,89],[332,128],[344,171],[360,212],[373,254],[387,295],[390,336]]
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
// Each stage has its own registered night photograph. Fetch only the selected phase.
const frameKey=(id,phase)=>phase==='night'?id+'-nuit':id;
function getFrame(id,phase='day'){
 const key=frameKey(id,phase);
 if(!frames.has(key)){const image=new Image();image.src=key==='interieur-nuit'?loftProfile.nightMaster:'assets/'+key+'.webp';frames.set(key,image);}
 return frames.get(key);
}
function prepareFrame(id,phase='day'){
 const key=frameKey(id,phase);
 if(!preparedFrames.has(key)){
    const original=getFrame(id,phase);
    const preparation=original.decode().then(()=>decorateImage(id,original)).catch(error=>{
      if(preparedFrames.get(key)===preparation){preparedFrames.delete(key);frames.delete(key);}
      throw error;
    });
    preparedFrames.set(key,preparation);
 }
 return preparedFrames.get(key);
}
async function loadFrame(id,phase){
 try{return {image:await prepareFrame(id,phase),phase};}
 catch(error){if(phase!=='night')throw error;return {image:await prepareFrame(id,'day'),phase:'day'};}
}
function showStaticFrame(image){
  $('#loft-christmas')?.remove();
  if(image instanceof HTMLCanvasElement){$('#decor').after(image);}
}
for(const file of Object.values(portraits)){const image=new Image();image.src='assets/'+file;}
// Switch independently of the resident feed. Static crop, drag and walking
// progress share the same source geometry; changing light must never reset them.
function revealPhase(id,phase,image){
 scene={...scene,image,phase};document.body.dataset.loftMaster=phase;
 if(stages[stage]?.next)forward.href=targetLink(stages[stage].next);
 if(motion){render();return;}
 decor.src=getFrame(id,phase).src;showStaticFrame(image);
 if(stage==='interieur'){
   interiorPhase=phase;startLiving(getFrame('interieur',phase),phase);lookControl();letterInspector.project();
 }else if(document.body.dataset.loftFrame==='true'){render();}
}
async function checkScenePhase(){
 if(!ready||!scene||document.hidden)return;
 const desired=localPhase();if(desired===scene.phase||phaseLoading===desired)return;
 const token=++phaseSerial,current=serial,id=scene.id;phaseLoading=desired;
 try{const image=await prepareFrame(id,desired);
  if(token!==phaseSerial||current!==serial||scene?.id!==id||localPhase()!==desired)return;
  revealPhase(id,desired,image);
 }catch{/* Leave the last authentic master visible if the new one cannot load. */}
 finally{if(token===phaseSerial)phaseLoading=null;}
}
function stopPhaseWatch(){clearInterval(phaseTimer);phaseTimer=0;phaseSerial++;phaseLoading=null;}
function watchPhase(){stopPhaseWatch();phaseTimer=setInterval(()=>void checkScenePhase(),30000);}
function controls(){
  const moving=Boolean(motion||pendingReturn&&stage==='retour-quai');
  document.body.dataset.loftWalking=String(moving);
  if(stages[stage])back.textContent=moving?'Interrompre la marche':stages[stage].back;
  walk.hidden=stage==='interieur'&&!moving;
  if(!moving)delete document.body.dataset.loftTravel;
  letterInspector.project();
  progress.hidden=!moving;pause.hidden=!moving;pause.disabled=!motion;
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
    if(destination)finishNavigation(destination);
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
  state.f=fraction;document.body.dataset.loftTravel=fraction.toFixed(5);
  state.motion=clamp(Math.min(fraction,1-fraction)*9,0,1);
  state.phase=motion.elapsed*5.2;
  const stride=Math.floor((state.phase-.75)/Math.PI);
  if(stride>=0&&stride>motion.stride){motion.stride=stride;footfall();}
  progress.value=fraction;
  render(t,dt);
  if(!motion)return;
  if(fraction>=1){const destination=motion.destination;stop();finishNavigation(destination);}
  else schedule();
}
async function start(id,destination,continuing=false){
  if(motion||reduced.matches)return;
  const current=++serial, conf=stages[id];phaseSerial++;phaseLoading=null;
  try{
    const {image,phase}=await loadFrame(id,localPhase());
    if(current!==serial)return;
    if(reduced.matches){if(continuing)finishNavigation(destination);return;}
    if(document.hidden&&!continuing)return;
    if(stage==='interieur')stopLiving();
    scene={...conf,id,image,phase,index:23,stableGeometry:true};document.body.dataset.loftMaster=phase;
    Object.assign(state,{f:0,panX:0,panY:0,phase:0,motion:0});
    pendingReturn=false;motion={destination,elapsed:0,duration:conf.time,stride:-1,paused:false};document.body.dataset.loftTravel='0';
    render();controls();schedule();void checkScenePhase();
  } catch {
    if(current===serial){pendingReturn=false;finishNavigation(destination);}
  }
}
function go(event,id,destination){
  if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(reduced.matches&&id==='retour-seuil'){event.preventDefault();finishNavigation(destination);return;}
  if(reduced.matches)return;
  if(!ready&&id!=='retour-seuil')return; // Preserve ordinary links except the explicit continuous descent.
  event.preventDefault();
  // Trigger sound only on a deliberate tap, never when the loft merely loads.
  if(sessionStorage.getItem('blacklace-audio')!=='off')startSound(true);
  if(id==='retour-seuil')void prepareFrame('retour-quai',localPhase()).catch(()=>{});
  void start(id,destination);
}
forward.addEventListener('click',e=>{const step=stages[stage];if(step.next)go(e,stage,step.next);});
// An explicit turn changes to the photographed counter-view at the same
// stopping point. It is not a reversed animation, a mirror, or a simulated
// continuous 180° sweep through unphotographed surroundings.
back.addEventListener('click',e=>{if(motion||pendingReturn){e.preventDefault();pendingReturn=false;sync(true);}});

look.addEventListener('click',()=>{if(stage!=='interieur'||!living||motion||reduced.matches)return;const focused=state.panX>160;state.panX=focused?0:310;state.panY=0;drawLiving();});
pause.addEventListener('click',()=>{
  if(!motion)return;
  motion.paused=!motion.paused;stopFrame();controls();schedule();
});
function sync(force=false){
  const id=location.hash.slice(1), next=Object.hasOwn(stages,id)?id:'approche';
  if(next===stage&&!force)return;
  const step=stages[next], current=++serial;
  if(next!=='retour-quai')pendingReturn=false;
  stop();stopPhaseWatch();stopLiving();stage=next;ready=false;scene=undefined;look.hidden=true;look.setAttribute('aria-pressed','false');look.textContent='Regarder la baie ↗';
  $('#loft-christmas')?.remove();
  document.body.dataset.loftStage=stage;appointment.stageChanged(stage);document.body.dataset.loftHeading=step.heading;document.body.dataset.loftFrame='false';letterInspector.project();
  back.href=targetLink(step.previous);back.textContent=step.back;
  const requestedPhase=localPhase();delete document.body.dataset.loftMaster;
  decor.src=getFrame(step.image,requestedPhase).src;decor.classList.remove('arrive');void decor.offsetWidth;decor.classList.add('arrive');
  walk.hidden=stage==='interieur';convo.hidden=stage!=='interieur';
  controls();
  if(step.next){
    forward.href=targetLink(step.next);forward.textContent=step.action;
  }
  {
    const id=stage;
    loadFrame(id,requestedPhase).then(({image,phase})=>{
      if(current!==serial)return;
      scene={...step,id:stage,image,phase,index:23,stableGeometry:true};
      Object.assign(state,{f:0,panX:0,panY:0,phase:0,motion:0});
      ready=true;revealPhase(id,phase,image);watchPhase();appointment.refresh();
      // The clock may have crossed a boundary while the photograph was decoding.
      if(localPhase()!==requestedPhase)void checkScenePhase();
      if(id==='retour-quai'&&pendingReturn)void start(id,step.next,true);
    }).catch(()=>{if(current===serial&&pendingReturn){pendingReturn=false;controls();}});
  }
  live?.destroy();live=undefined;updateFreeTalk('away');figure.hidden=true;
  if(stage==='interieur'){
    const present=(status,pose)=>{
      figure.hidden=status!=='here'&&status!=='busy';
      if(!figure.hidden)figure.src='assets/'+portraits[pose];
      updateFreeTalk(status);appointment.refresh();
    };
    live=mountNatashaLoft(root,{endpoint,onPose:present,onLetters:showLetters});
  }
}
document.body.addEventListener('pointerdown',e=>{
  if(!scene||reduced.matches||!e.isPrimary||e.button!==0||e.target.closest('button,a,input,textarea,select,form,[role="dialog"],#conversation,#loft-rendezvous'))return;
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
  if(document.hidden){drag=undefined;stopFrame();cancelAnimationFrame(livingRaf);livingRaf=0;}else{schedule();resumeLiving();void checkScenePhase();}
});
reduced.addEventListener('change',()=>{
  const destination=motion?.destination;
  if(reduced.matches&&pendingReturn){pendingReturn=false;finishNavigation(quay);}
  else if(reduced.matches&&destination)finishNavigation(destination);
  else sync(true);
});
addEventListener('resize',()=>{if(document.body.dataset.loftFrame==='true')requestAnimationFrame(()=>render());});
addEventListener('hashchange',()=>sync());
addEventListener('pagehide',event=>{stopFrame();cancelAnimationFrame(livingRaf);livingRaf=0;if(!event.persisted){stopPhaseWatch();stopLiving();live?.destroy();appointment.destroy();letterInspector.destroy();bubbles.destroy();dialogue?.destroy();dialogue=null;}});
addEventListener('pageshow',()=>{schedule();resumeLiving();void checkScenePhase();});
sync();
