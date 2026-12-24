import {paths,getScene,master,clamp,mix,ease,calm,createPainter,projectScenePoint} from './paysage.js?v=raccord-lanternes-2'
import {startSound,toggle,step,environment,chime,fallsSea} from './son.js?v=studio-spatial-1'
import {anchors,walkListener} from '../spatial-audio.js?v=studio-spatial-1'
import {coastalAssets} from '../coastal-assets.js?v=masters-nuit-1'
import {createCollectionSession} from '../collection-session.js?v=pepin-roll-2'
import {mountCollectionUI} from '../collection-ui.js?v=poche-cotiere-1'
import {mountLiquidScenery} from '../liquid-scenery.js?v=poche-cotiere-1'
const $=id=>document.getElementById(id)
const {PI,abs,sin,cos,min,max,exp}=Math
const paint=createPainter(),stage=$('stage'),view=$('view'),guide=$('guide')
const css=document.body.classList
const params=new URLSearchParams(location.search)
const phaseFor=s=>params.get('phase')==='night'&&coastalAssets[s.id==='lantern-return'?'lantern-path':s.id]?.night?.master?'night':'day'
const loadScene=i=>getScene(i,phaseFor(paths[i]))
const entry=Math.max(0,paths.findIndex(s=>s.id===params.get('depart')))
const initialView=0, returnView=paths.findIndex(s=>s.id==='lantern-return')
// The main itinerary ends at the falls. Do not follow the two return links in a loop.
const route=['lantern-path','coast','coast-forest','sator','waterfall']
function onward(){
 const pos=route.indexOf(scene.id)
 return pos<0?undefined:scene.to.find(i=>paths[i].id===route[pos+1])
}
const rotasPort='../port/'
let host
try{if(parent!==window&&parent.blacklaceImmersion)host=parent}catch{}
if(host){
 document.documentElement.dataset.islandEmbedded='true'
 $('full').hidden=true
 $('son').hidden=true
}
// The island already mounts the effects in its iframe. Direct visits need the same bag.
const ownCollection=host?.blacklaceCollection?null:createCollectionSession({storage:localStorage})
if(ownCollection)document.documentElement.dataset.filmBagStandalone='true'
const ownBag=ownCollection?mountCollectionUI(document,ownCollection):null
const ownLiquid=ownCollection?mountLiquidScenery(document,ownCollection):null
const sharedFace=host?.blacklaceSharedFace
const reducedLook=matchMedia('(prefers-reduced-motion: reduce)')
let headX=0,headY=0
// The existing island tracker provides two normalized numbers, not camera data.
const turnInput=n=>Number.isFinite(n)?Math.sign(n)*clamp((abs(n)-.075)/.925):0
const disconnectFace=sharedFace?.subscribe((x,y)=>{
 headX=turnInput(x)
 headY=turnInput(y)
})
window.addEventListener('pagehide',e=>{
 if(e.persisted)return
 disconnectFace?.()
 ownBag?.destroy()
 ownLiquid?.destroy()
 stopTilt()
})
const fresh=()=>({f:0,panX:0,panY:0,yaw:0,pitch:0,phase:0,motion:0,intro:0})
let state=fresh(),scene,index=0,mode='welcome',moving=false,holding=null,keys=new Set()
let at=0,aimX=0,aimY=0,lastX=0,lastY=0,speed=0,stepCount=0,singleStep=0
let tout,notice,oldTime,seconds=0,camera,ring=0,helped=false
let generation=0,changing=false,tilt=null,deltaX=0,deltaY=0
const pause=ms=>new Promise(done=>setTimeout(done,ms))
function label(id,icon,name){
 const b=$(id)
 b.title=name;b.setAttribute('aria-label',name)
 b.querySelector('use').setAttribute('href','#'+icon)
}
function note(text,delay=2400){
 clearTimeout(notice)
 $('note').textContent=text
 $('note').classList.add('visible')
 notice=setTimeout(()=>$('note').classList.remove('visible'),delay)
}
function setMode(m){
 mode=m
 css.toggle('welcome',m==='welcome');css.toggle('choosing',m==='fork')
 $('intro').inert=m!=='welcome'
 $('hud').hidden=m!=='walk'
 $('fork').hidden=m!=='fork'
 $('place').textContent=paths[index].name
 $('trail').href='../coastal-walk/?halte=1#'+paths[index].id
 $('turn').hidden=m!=='walk'||(index!==initialView&&index!==returnView)
 $('turn').textContent=index===returnView?'↶ Revenir vers les lanternes':'↶ Demi-tour vers Rotas'
 stage.dataset.scene=paths[index].id
 document.title='Blacklace Island · '+paths[index].name
 wake()
}
function wake(){
 clearTimeout(tout)
 css.remove('playing')
 if(mode==='walk')tout=setTimeout(()=>{if(mode==='walk'&&(moving||holding||keys.size))css.add('playing')},2000)
}
function auto(walk){
 moving=walk
 label('auto',walk?'pause':'play',walk?'Suspendre la marche':'Marche automatique')
 wake()
}
function halt(){
 generation++
 auto(false);holding=null;singleStep=0;keys.clear();speed=0
}
function resume(){
 if(mode==='fork'||!scene||changing)return false
 startSound()
 if(mode==='welcome')setMode('walk')
 if(!helped){
  helped=true
  note('Glisse pour regarder autour de toi',2600)
 }
 return true
}
function toggleWalk(){
 if(!scene){at=1;return}
 if(!resume())return
 if(moving){halt();return}
 auto(true)
}
$('start').onclick=toggleWalk
$('auto').onclick=toggleWalk
$('turn').onclick=()=>travel(index===returnView?initialView:returnView,moving)
$('son').onclick=()=>{
 const enabled=toggle()
 label('son',enabled?'speaker':'muted',enabled?'Couper le son':'Activer le son')
 wake()
}
function center(){
 aimX=aimY=deltaX=deltaY=0
 if(tilt)tilt.base=null
 headX=headY=0
 sharedFace?.recenter()
}
$('compass').onclick=()=>{center();wake()}
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement)
   await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
  else
   await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen).call(document.documentElement)
 }catch{note('Le plein écran est indisponible dans cette fenêtre.')}
}
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,()=>{
 const on=!!(document.fullscreenElement||document.webkitFullscreenElement)
 label('full',on?'contract':'expand',on?'Quitter le plein écran':'Plein écran')
})
function orientation(e){
 if(!tilt||e.beta===null||e.gamma===null)return
 const angle=(screen.orientation?.angle||window.orientation||0)*PI/180
 const {beta,gamma}=e
 const b=beta*PI/180,g=gamma*PI/180
 // Gravity vector is continuous across the beta/gamma wrap in landscape.
 const gx=sin(g)*cos(b),gy=sin(b)
 const u=cos(angle)*gx+sin(angle)*gy,v=-sin(angle)*gx+cos(angle)*gy
 if(!tilt.base){tilt.base=[u,v];note('Incline doucement le téléphone')}
 deltaX=clamp((u-tilt.base[0])*470,-245,245)
 deltaY=clamp((v-tilt.base[1])*290,-115,115)
}
const mobile=$('mobile')
if('DeviceOrientationEvent'in window && navigator.maxTouchPoints>0)mobile.hidden=false
function stopTilt(){
 tilt=null;deltaX=deltaY=0
 removeEventListener('deviceorientation',orientation)
 mobile.setAttribute('aria-pressed','false')
}
mobile.onclick=async()=>{
 if(tilt){stopTilt();return}
 try{
  if(typeof DeviceOrientationEvent.requestPermission==='function'&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error()
  tilt={base:null}
  mobile.setAttribute('aria-pressed','true')
  addEventListener('deviceorientation',orientation)
  setTimeout(()=>{if(tilt&&!tilt.base){stopTilt();note('Capteur indisponible. Glisse sur le décor.')}},2400)
 }catch{stopTilt();note('Capteur indisponible. Glisse sur le décor.')}
}
window.addEventListener('resize',()=>{if(tilt)tilt.base=null})
function fork(){
 halt();setMode('fork')
 $('note').classList.remove('visible')
 $('choices').replaceChildren()
 if(index===returnView){
  const port=document.createElement('a')
  port.href=rotasPort
  port.textContent='Entrer au port de Rotas'
  $('choices').append(port)
 }
 if(index===initialView){
  const turn=document.createElement('button')
  turn.textContent='↶ Demi-tour vers Rotas'
  turn.onclick=()=>travel(returnView,true)
  $('choices').append(turn)
 }
 for(const next of scene.to){
  const btn=document.createElement('button')
  btn.textContent=index===returnView?'↶ Revenir vers les lanternes':paths[next].name
  btn.onclick=()=>travel(next,true)
  $('choices').append(btn)
 }
 chime(index===3?329.63:440)
}
async function travel(i,walk=false,home=false){
 if(changing)return
 changing=true;halt()
 const ticket=generation
 startSound()
 if(guide.open)guide.close()
 const transition=$('transition')
 const loading=setTimeout(()=>note('Le sentier se dessine…',6500),490)
 try{
  const next=await loadScene(i)
  clearTimeout(loading);$('note').classList.remove('visible')
  transition.classList.add('active')
  await pause(calm?0:450)
  scene=next;index=i;state=fresh();stepCount=0;ring=0;center()
  state.intro=home?1:0
  setMode(home?'welcome':'walk')
  if(walk&&ticket===generation&&!document.hidden)auto(true)
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  scene.to.forEach(k=>loadScene(k).catch(()=>{}))
  transition.classList.remove('active')
 }catch{
  clearTimeout(loading)
  transition.classList.remove('active')
  if(state.f>=1&&mode==='walk')fork()
  note('Décor indisponible. Tu peux réessayer.',3600)
 }finally{changing=false}
}
paths.forEach((s,i)=>{
 if(i===returnView)return // The countershot is a direction, not a sixth stop in the atlas.
 const b=document.createElement('button'),image=new Image()
 image.src=master(s,phaseFor(s));image.alt='';image.loading='lazy'
 b.append(image,s.name)
 b.onclick=()=>travel(i,!reducedLook.matches)
 $('places').append(b)
})
$('atlas').onclick=()=>{
 if(!scene)return
 halt()
 Array.from($('places').children).forEach((b,i)=>b.setAttribute('aria-current',i===index?'true':'false'))
 guide.showModal()
}
$('quit').onclick=()=>guide.close()
$('home').onclick=()=>travel(0,false,true)
guide.addEventListener('click',e=>{
 const r=guide.getBoundingClientRect()
 if(e.target===guide&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))guide.close()
})
const down=e=>{
 if(!e.isPrimary||e.button!==0||changing||!scene)return
 e.preventDefault();startSound()
 view.setPointerCapture(e.pointerId)
 const fromAuto=moving
 holding={id:e.pointerId,x:e.clientX,y:e.clientY,fromAuto,when:performance.now(),drag:false,forward:false}
 lastX=e.clientX;lastY=e.clientY
 wake()
}
view.addEventListener('pointerdown',down)
view.addEventListener('pointermove',e=>{
 const h=holding
 if(!h||e.pointerId!==h.id){if(e.pointerType==='mouse'&&e.movementX)wake();return}
 if(Math.hypot(e.clientX-h.x,e.clientY-h.y)>7)h.drag=true
 if(h.drag&&camera){
  const sx=camera.w/view.clientWidth,sy=camera.h/view.clientHeight
  aimX=clamp(aimX-(e.clientX-lastX)*sx*1.14,-680,680)
  aimY=clamp(aimY-(e.clientY-lastY)*sy*1.16,-350,350)
  if(mode==='welcome'&&scene){setMode('walk');helped=true}
 }
 lastX=e.clientX;lastY=e.clientY
})
function endPointer(e){
 const h=holding
 if(!h||e.pointerId!==h.id)return
 holding=null
 if(e.type==='pointerup'&&!h.drag&&!h.forward){
  if(h.fromAuto)halt()
  else if(mode==='fork'){
   if(!calm)chime()
  }else if(resume())singleStep=.64
 }
 if(!moving)wake()
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(ev,endPointer)
view.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('keydown',e=>{
 if(guide.open||document.querySelector('#bag-dialog[open]')||changing||!scene||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code==='Escape'){halt();center();return}
 if(e.code==='Space'&&(!e.target.closest('button')||e.target.matches('#auto,#start'))){
  e.preventDefault();if(!e.repeat)toggleWalk();return
 }
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyZ','KeyS','KeyA','KeyQ','KeyD'].includes(e.code)){
  e.preventDefault()
  if(mode==='fork'&&(e.code==='ArrowDown'||e.code==='KeyS'))setMode('walk')
  if(mode==='welcome')resume()
  if(e.code==='ArrowDown'||e.code==='ArrowUp'||e.code==='KeyS')auto(false)
  keys.add(e.code);wake()
 }
})
document.addEventListener('keyup',e=>{keys.delete(e.code);if(!moving)wake()})
window.addEventListener('blur',halt)
reducedLook.addEventListener('change',()=>{if(reducedLook.matches)halt()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();oldTime=null})
function bagOpen(){return !!(host?.document??document).querySelector('#bag-dialog[open]')}
function tick(now){
 const dt=oldTime?clamp((now-oldTime)/1000,0,.68):0
 oldTime=now;seconds+=dt
 const h=holding
 if(h&&!h.drag&&!h.forward&&!h.fromAuto&&mode!=='fork'&&now-h.when>155)h.forward=resume()
 const right=keys.has('ArrowRight')||keys.has('KeyD'),left=keys.has('ArrowLeft')||keys.has('KeyA')||keys.has('KeyQ')
 const back=keys.has('ArrowDown')||keys.has('KeyS'),ahead=keys.has('ArrowUp')||keys.has('KeyZ')||keys.has('KeyW')
 if(right||left)aimX+=dt*370*(Number(right)-Number(left))
 const target=mode!=='walk'||changing||guide.open||bagOpen()?0:back?-1:(h?.forward||moving||ahead||singleStep>0)?1:0
 singleStep=max(0,singleStep-dt)
 const previousSpeed=speed
 const drag=target?8:23
 speed=mix(speed,target,1-exp(-dt*drag))
 if(!target&&abs(speed)<.02)speed=0
 const prev=state.f
 state.f=clamp(state.f+(target*dt+(previousSpeed-speed)/drag)/scene.time)
 const traveled=abs(state.f-prev)*scene.time
 state.motion=mix(state.motion,abs(traveled/max(.001,dt)),1-exp(-dt*12))
 state.phase+=traveled*PI*1.68
 if(target&&traveled>0&&state.phase>.49+stepCount*PI){stepCount=1+Math.floor((state.phase-.49)/PI);step()}
 if(!changing&&mode==='walk'&&state.f>=1&&target>=0&&!guide.open&&!bagOpen()&&!h?.drag){
  const next=moving?onward():undefined
  if(next===undefined)fork()
  else void travel(next,true)
 }
 if(index===0&&state.f>.52&&ring===0){ring++;chime(587)}
 if(index===3&&state.f>.46&&ring===0){ring++;chime(261.6)}
 const look=1-exp(-dt*(calm?26:h?.drag?16:6))
 state.panX=mix(state.panX,aimX+deltaX,look)
 state.panY=mix(state.panY,aimY+deltaY,look)
 // Independently rotate the view; head movement never advances the walk or
 // changes scenes. Tilt and active dragging take priority over the tracker.
 const faceLook=!tilt&&!h?.drag&&!reducedLook.matches&&sharedFace?.active&&mode==='walk'&&!changing&&!guide.open
 const turn=1-exp(-dt*8)
 state.yaw=reducedLook.matches?0:mix(state.yaw,faceLook?headX*PI/36:0,turn)
 state.pitch=reducedLook.matches?0:mix(state.pitch,faceLook?headY*PI/60:0,turn)
 state.intro=mix(state.intro,mode==='welcome'?1:0,1-exp(-dt*(calm?12:2.55)))
 camera=paint(scene,state,seconds,dt)
 if(scene.id==='waterfall'){
  const day=phaseFor(scene)==='day',w=view.clientWidth,h=view.clientHeight;
  const x=day&&w?projectScenePoint(scene,camera,...anchors.waterfall.uv,w,h)[0]/w:null;
  fallsSea(day?'waterfall':null,walkListener(scene.keys,state.f,state.f*.45),x,reducedLook.matches,.36+state.f*.23);
 }else fallsSea(null,null,null,false,0)
 // Unwind panning overshoot at the edge for an immediate return swipe.
 if(h?.drag||left||right){
  aimX=clamp(aimX,camera.panX-250,camera.panX+250)
  aimY=clamp(aimY,camera.panY-170,camera.panY+170)
 }
 $('dial').setAttribute('transform','rotate('+(768-camera.cx)*.066+')')
 $('line').style.transform='scaleX('+state.f+')'
 environment(index,scene,state.f,dt)
 requestAnimationFrame(tick)
}
async function initialize(){
 try{
  index=entry
  scene=await loadScene(index)
  const play=at||(!reducedLook.matches&&params.get('auto')!=='0')
  state.intro=index||play?0:1
  setMode(index||play?'walk':'welcome')
  requestAnimationFrame(tick)
  if(play){
   const begin=()=>{if(!document.hidden&&!guide.open&&generation===0)toggleWalk()}
   // A deep link into the shell can still be behind the island's entrance.
   const curtain=host?.document.getElementById('enter')
   if(curtain&&!curtain.hidden)curtain.addEventListener('click',begin,{once:true})
   else begin()
  }
  scene.to.forEach(k=>loadScene(k).catch(()=>{}))
 }catch{
  setMode('welcome')
  $('start').textContent='Réessayer'
  $('start').onclick=()=>location.reload()
  note('Le chemin n’a pas pu se charger.')
 }
}
initialize()

