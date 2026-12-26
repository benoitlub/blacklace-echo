// Optional diegetic comic effect. No resident, event or media created here.
// The caller must pass a real rendered actor from its own confirmed scene.
export const LOLO_COMIC_KIND = 'lolo-moscovium-surprise';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
const palette=['#87e6f4','#dd98f0','#ffc579'];

export function matchesLoloComicEvent(event, actorId, place, now=Date.now()){
 return !!event&&event.kind===LOLO_COMIC_KIND&&typeof actorId==='string'&&actorId.length>0&&
  typeof place==='string'&&place.length>0&&event.actorId===actorId&&event.place===place&&
  Number.isSafeInteger(event.startedAt)&&Number.isSafeInteger(event.expiresAt)&&
  event.startedAt>=0&&event.expiresAt>event.startedAt&&Number.isFinite(now)&&
  now>=event.startedAt&&now<event.expiresAt;
}

export function mountLoloMoscoviumEffect({host,actor,actorId,place,readLight,clock=Date.now}={}){
 const doc=host?.ownerDocument;
 const win=doc?.defaultView;
 if(!win||!actor||actor.ownerDocument!==doc||typeof actorId!=='string'||!actorId||
    typeof place!=='string'||!place||typeof clock!=='function')
  return {setEvent:()=>false,destroy(){}};
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)');
 let event=null,overlay=null,puffs=[],motion=null,frame=0,expiry=0,staticGuard=0;
 let light=.5,hue=0,destroyed=false;

 function visible(element){
  if(!element.isConnected||element.hidden||element.getAttribute('aria-hidden')==='true'&&element!==actor)return false;
  const style=win.getComputedStyle(element),rect=element.getBoundingClientRect();
  if(style.display==='none'||style.visibility!=='visible'||Number(style.opacity)===0||rect.width<1||rect.height<1)return false;
  if(typeof element.checkVisibility==='function'&&!element.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return false;
  return true;
 }
 function eligible(now){
  if(destroyed||doc.hidden||!matchesLoloComicEvent(event,actorId,place,now)||
    !host.contains(actor)||!visible(host)||!visible(actor)||
    win.getComputedStyle(host).position==='static'||
    actor.dataset.loloActor!==actorId||actor.dataset.loloPlace!==place||
    actor.dataset.loloReady!=='true')return false;
  if(actor.tagName==='IMG')return actor.complete&&actor.naturalWidth>0;
  if(actor.tagName==='CANVAS')return actor.width>0&&actor.height>0;
  return false;
 }
 function clear(){
  win.cancelAnimationFrame(frame);frame=0;win.clearTimeout(expiry);expiry=0;
  win.clearInterval(staticGuard);staticGuard=0;
  motion?.cancel();motion=null;overlay?.remove();overlay=null;puffs=[];event=null;
 }
 function createOverlay(){
  overlay=doc.createElement('div');
  overlay.dataset.loloMoscoviumClouds='';overlay.setAttribute('aria-hidden','true');
  Object.assign(overlay.style,{position:'absolute',pointerEvents:'none',userSelect:'none',zIndex:'3',
   transform:'translate(-50%, -50%)',mixBlendMode:'screen',opacity:'0',isolation:'isolate'});
  puffs=palette.map((color,i)=>{
   const puff=doc.createElement('span');
   Object.assign(puff.style,{position:'absolute',display:'block',width:i===1?'53%':'45%',height:i===1?'92%':'75%',
    top:i===1?'4%':'18%',left:['2%','25%','53%'][i],borderRadius:'49%',
    background:'radial-gradient(ellipse at 42% 48%, '+color+'bd 0%, '+color+'50 44%, transparent 76%)',
    filter:'blur(3px)',transformOrigin:'50% 50%'});
   overlay.append(puff);return puff;
  });
  host.append(overlay);
 }
 function createMotion(){
  if(reduced.matches||typeof actor.animate!=='function')return;
  const lift=clamp(actor.getBoundingClientRect().height*.07,5,24);
  // Additive WAAPI preserves any transform/parallax that already belongs to the actor.
  try{
   motion=actor.animate([{transform:'translateY(0px)'},{transform:'translateY(-'+lift+'px)'}],
    {duration:1000,fill:'both',easing:'linear',composite:'add'});
   motion.pause();motion.currentTime=0;
  }catch{motion?.cancel();motion=null;}
 }
 function sampleLights(staticMode){
  if(staticMode)return;
  let next={};
  try{next=readLight?.()??{};}catch{}
  // Bounded, slowly eased modulation; never follow strobing/jumps in the source.
  light+=(clamp(finite(next.intensity,.5),0,1)-light)*.045;
  hue+=(clamp(finite(next.hue,0),-45,45)-hue)*.045;
 }
 function draw(now){
  if(!eligible(now)){clear();return false;}
  const still=reduced.matches;
  const elapsed=now-event.startedAt;
  const fade=still?1:clamp(Math.min((now-event.startedAt)/650,(event.expiresAt-now)/650),0,1);
  const phase=elapsed/4800*Math.PI*2;
  if(motion)motion.currentTime=1000*fade*(.2+.8*(.5-.5*Math.cos(phase)));
  const a=actor.getBoundingClientRect(),h=host.getBoundingClientRect();
  const sx=host.clientWidth/h.width,sy=host.clientHeight/h.height;
  if(!Number.isFinite(sx)||!Number.isFinite(sy)||sx<=0||sy<=0){clear();return false;}
  // Relative to the existing actor's actual box, not to the HUD or an invented coordinate.
  const width=clamp(a.width*sx*.78,44,142),height=clamp(a.height*sy*.15,22,44);
  const center=clamp((a.left+a.width*.5-h.left)*sx-host.clientLeft+host.scrollLeft,
   host.scrollLeft+width/2,Math.max(host.scrollLeft+width/2,host.scrollLeft+host.clientWidth-width/2));
  const foot=clamp((a.bottom-h.top)*sy-host.clientTop+host.scrollTop-height*.16,
   host.scrollTop+height/2,Math.max(host.scrollTop+height/2,host.scrollTop+host.clientHeight-height/2));
  Object.assign(overlay.style,{left:center+'px',top:foot+'px',width:width+'px',height:height+'px'});
  sampleLights(still);
  overlay.style.opacity=String(fade*(.23+.22*light));
  overlay.style.filter='hue-rotate('+hue.toFixed(3)+'deg)';
  for(let i=0;i<puffs.length;i++){
   const drift=still?0:Math.sin(phase+i*1.7);
   puffs[i].style.transform='translate('+((i-1)*2+drift*4).toFixed(2)+'px,'+(-2-drift*2).toFixed(2)+'px) scale('+
    (1+drift*.07).toFixed(3)+')';
  }
  return true;
 }
 function tick(){frame=0;if(draw(clock()))frame=win.requestAnimationFrame(tick);}
 function scheduleExpiry(){
  win.clearTimeout(expiry);
  if(!event)return;
  const left=event.expiresAt-clock();
  if(left<=0){clear();return;}
  expiry=win.setTimeout(()=>{if(event&&clock()>=event.expiresAt)clear();else scheduleExpiry();},Math.min(left+1,2147483647));
 }
 function setMode(){
  if(!event)return;
  win.cancelAnimationFrame(frame);frame=0;win.clearInterval(staticGuard);staticGuard=0;
  motion?.cancel();motion=null;
  if(!reduced.matches)createMotion();
  if(!draw(clock()))return;
  if(reduced.matches){
   // Static reduced-motion visual; only revalidate life/visibility and its layout.
   staticGuard=win.setInterval(()=>{if(event)draw(clock());},150);
  }else frame=win.requestAnimationFrame(tick);
 }
 function setEvent(next){
  const now=clock();
  if(!matchesLoloComicEvent(next,actorId,place,now)){clear();return false;}
  if(event&&event.startedAt===next.startedAt&&event.expiresAt===next.expiresAt&&overlay){
   if(!eligible(now)){clear();return false;}return true;
  }
  clear();
  event={kind:next.kind,actorId:next.actorId,place:next.place,startedAt:next.startedAt,expiresAt:next.expiresAt};
  if(!eligible(now)){clear();return false;}
  light=.5;hue=0;createOverlay();setMode();scheduleExpiry();
  return !!event;
 }
 function visibility(){if(event&&!eligible(clock()))clear();}
 function destroy(){if(destroyed)return;destroyed=true;clear();
  reduced.removeEventListener?.('change',setMode);doc.removeEventListener('visibilitychange',visibility);
  win.removeEventListener('pagehide',destroy);
 }
 reduced.addEventListener?.('change',setMode);doc.addEventListener('visibilitychange',visibility);
 win.addEventListener('pagehide',destroy);
 return {setEvent,destroy};
}
