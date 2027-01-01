import { paths, sidePaths, getScene, createPainter, clamp, projectScenePoint } from '../balade/paysage.js?v=camera-souvenirs-1'
import { startSound, step, fallsSea } from '../balade/son.js?v=studio-spatial-1'
import { anchors,walkListener } from '../spatial-audio.js?v=studio-spatial-1'
import { coastalAssets } from '../coastal-assets.js?v=terrasses-moscovium-1'

// The trail keeps its own navigation, ambient sound, encounters and collectibles.
// The film only supplies the moving background. Never skip an unfilmed stop.
export function mountWalk({world,stage,scenes,face,host,projectNight,projectFoliage,projectRiver,projectWater,hasWater}) {
 const controls=document.querySelector('#walk-controls')
 const pause=document.querySelector('#walk-pause')
 const link=document.querySelector('#film-walk')
 const surface=document.querySelector('#walk-surface')
 const bar=document.querySelector('#walk-progress')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const allLegs=[...paths,...sidePaths]
 const stops=new Map(allLegs.map((p,i)=>[p.id,i]))
 // Only existing verified continuous coastal legs auto-advance. A new local
 // walking master is an actual stop, not proof of the intervening geography.
 const autoNext={coast:'coast-forest','coast-forest':'sator'}
 const localStart=document.querySelector('#local-walk-start')
 let paint,scene,state,raf=0,token=0,last,previousStep,place,leg,phase,next
 let running=false,paused=false,finished=false,looking=false,pendingAdvance=false
 let firstHold=new URLSearchParams(location.search).get('halte')==='1'
 const originalHash=location.hash
 const shell=host?.document
 const curtain=shell?.getElementById('enter')
 function busy(){
  return document.hidden || (curtain&&!curtain.hidden) ||
   shell?.querySelector('#bag-dialog[open]') || document.querySelector('#bag-dialog[open],dialog[open]') ||
   document.activeElement?.matches('input,textarea,select,[contenteditable=true]')
 }
 function update(){
  const title=finished?'Rejouer la marche':paused?'Reprendre la marche':'Suspendre la marche'
  pause.setAttribute('aria-label',title)
  pause.title=title
  pause.textContent=finished?'↻':paused?'▶':'Ⅱ'
  controls.hidden=!scene
  stage.dataset.walk=!scene?'still':finished?'arrived':paused?'paused':'walking'
 }
 function stop(){
  cancelAnimationFrame(raf);raf=0;last=undefined;running=false
 }
 function play(){
  if(!scene||running||paused||finished||busy())return
  running=true
  // Use the shared bus for footsteps and the existing waterfall recording.
  if(host?.blacklaceSharedAudio)startSound(scene.id==='waterfall'?'falls':true)
  raf=requestAnimationFrame(frame)
 }
 function reset(){
  state={f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0}
  previousStep=0;pendingAdvance=false
  bar.style.transform='scaleX(0)'
 }
 function draw(now,dt){
  const k=1-Math.exp(-dt*6)
  const x=Number(stage.style.getPropertyValue('--x'))||0
  const y=Number(stage.style.getPropertyValue('--y'))||0
  const track=face.active&&!looking
  const overlook=leg==='moscovium-return'
  const terraces=leg.startsWith('moscovium-')
  state.yaw+=((track?x*(overlook?.15:.087):0)-state.yaw)*k
  state.pitch+=((track?y*.052:0)-state.pitch)*k
  state.panX+=((track?0:x*(overlook?440:terraces?280:360))-state.panX)*k
  state.panY+=((track?0:y*125)-state.panY)*k
  const cam=paint(scene,state,now/1000,dt)
  stage.dataset.cameraX=String(cam.cx)
  if(projectRiver||projectWater){const w=surface.clientWidth,h=surface.clientHeight;const point=(u,v)=>projectScenePoint(scene,cam,u,v,w,h);projectRiver?.(scene.id,phase,point);projectWater?.(scene.id,phase,point)}
  if(scene.id==='waterfall'){const w=surface.clientWidth,h=surface.clientHeight;const project=(u,v)=>projectScenePoint(scene,cam,u,v,w,h);window.dispatchEvent(new CustomEvent('blacklace-rbs-projection',{detail:{project,width:w,height:h}}));
   const day=phase==='day',x=day&&w?project(...anchors.waterfall.uv)[0]/w:null;
   fallsSea(day?'waterfall':null,walkListener(scene.keys,state.f,state.f*.45),x,reduced.matches,.36+state.f*.23);
  }
  if(scene.lanternNight||scene.id==='mushroom-garden'||scene.id.startsWith('moscovium-')||(phase==='night'&&['volcanic-descent','celestial-plateau'].includes(scene.id))){
   const w=surface.clientWidth,h=surface.clientHeight
   const project=(u,v)=>projectScenePoint(scene,cam,u,v,w,h);
   if(scene.lanternNight||phase==='night'&&['volcanic-descent','celestial-plateau'].includes(scene.id))projectNight?.(project);
   else projectFoliage?.(project,w,h);
  }
  bar.style.transform='scaleX('+state.f+')'
 }
 function frame(now){
  if(busy()){stop();return}
  const dt=last===undefined?0:clamp((now-last)/1000,0,.25)
  last=now
  state.f=clamp(state.f+dt/scene.time)
  state.phase=state.f*scene.time*Math.PI*1.68
  state.motion=clamp(Math.min(state.f,1-state.f)*12)
  if(state.phase>.49+previousStep*Math.PI){step();previousStep++}
  draw(now,dt)
  if(state.f<1){raf=requestAnimationFrame(frame);return}
  stop()
  finished=true;pendingAdvance=!!next;update()
  advanceIfPossible()
 }
 // Let the camera keep moving while a finger is down. At the end of a
 // leg, stay in the current photograph until the gesture is released.
 function advanceIfPossible(){
  if(!pendingAdvance||!next||looking||paused||busy()||world.dataset.scene!==place||
    (location.hash&&location.hash.slice(1).replace(/\/+$/,'')!==place))return
  pendingAdvance=false
  location.replace('#'+next)
 }
 function toggle(){
  if(!scene)return
  if(finished){reset();finished=false;paused=false}
  else paused=!paused
  if(paused)stop()
  else play()
  update()
 }
 pause.onclick=toggle
 function key(e){
  if(!scene||busy()||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('button,a'))return
  if(e.code==='Space'){e.preventDefault();toggle()}
  else if(e.code==='Escape'&&running)toggle()
 }
 function resume(){if(!busy()){advanceIfPossible();play()}}
 function refresh(){if(scene&&!running)draw(performance.now(),0)}
 function select(id,light,animation=id){
  if(place===id&&phase===light&&leg===animation)return
  const changed=id!==place||leg!==animation
  if(location.hash!==originalHash)firstHold=false
  if(changed){paused=false;finished=false;reset()}
  place=id;phase=light;leg=animation
  const request=++token
  stop();scene=null
  fallsSea(null,null,null,false,0);
  window.dispatchEvent(new CustomEvent('blacklace-rbs-projection'));
  surface.classList.remove('visible');projectNight?.(null)
  const index=stops.get(leg)
  if(index===undefined)delete stage.dataset.walkLeg
  else stage.dataset.walkLeg=leg
  const sideWalk=index>=paths.length
  const localStop=Boolean(allLegs[index]?.localStop)
  localStart.hidden=!(firstHold&&localStop&&!reduced.matches)
  link.hidden=index===undefined||sideWalk||(!firstHold&&!reduced.matches)
  if(index!==undefined&&!sideWalk)link.href='../balade/?depart='+encodeURIComponent(leg)+(light==='night'?'&phase=night':'')
  update()
  if(index===undefined||firstHold||reduced.matches)return
  const following=autoNext[id]
  next=!localStop&&stops.has(following)?following:null
  const variant=key=>coastalAssets[key]?.[light]?.master?light:'day'
  getScene(index,variant(leg==='lantern-return'?'lantern-path':leg)).then(loaded=>{
   if(request!==token)return
   paint??=createPainter(document.querySelector('#walk-vista'),document.querySelector('#walk-air'),{externalWater:hasWater})
   scene=loaded
   surface.classList.toggle('dusk',light==='night'&&variant(id)==='day')
   draw(performance.now(),0)
   surface.classList.add('visible')
   link.hidden=true
   if(next)getScene(stops.get(next),variant(next)).catch(()=>{})
   update();play()
  }).catch(()=>{
   if(request!==token)return
   stop();scene=null;update();link.hidden=sideWalk
   surface.classList.remove('visible');projectNight?.(null)
  })
 }
 localStart.onclick=()=>{firstHold=false;const id=place;place=null;select(id,phase,leg)}
 function preference(){const id=place;place=null;select(id,phase,leg)}
 function visibility(){if(document.hidden)stop();else resume()}
 function leave(){stop()}
 function afterControl(){queueMicrotask(resume)}
 window.addEventListener('keydown',key)
 window.addEventListener('resize',refresh)
 window.addEventListener('pageshow',resume)
 window.addEventListener('pagehide',leave)
 document.addEventListener('visibilitychange',visibility)
 document.addEventListener('focusout',afterControl)
 document.addEventListener('close',afterControl,true)
 shell?.addEventListener('close',afterControl,true)
 curtain?.addEventListener('click',afterControl)
 reduced.addEventListener('change',preference)
 return {select,canSnapshot:()=>Boolean(scene&&paint?.canSnapshot?.()),snapshot:()=>scene&&paint?.snapshot?.(),holdLook(on){looking=on;if(!on)resume()},refreshLook(){if(scene&&looking&&!running)draw(performance.now(),.12)},destroy(){
  token++;stop();fallsSea(null,null,null,false,0)
  window.removeEventListener('keydown',key)
  window.removeEventListener('resize',refresh)
  window.removeEventListener('pageshow',resume)
  window.removeEventListener('pagehide',leave)
  document.removeEventListener('visibilitychange',visibility)
  document.removeEventListener('focusout',afterControl)
  document.removeEventListener('close',afterControl,true)
  shell?.removeEventListener('close',afterControl,true)
  curtain?.removeEventListener('click',afterControl)
  reduced.removeEventListener('change',preference)
 }}
}
