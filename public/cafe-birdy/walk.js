import {createPainter} from './paysage.js'
import {foot,distance,enter} from './nature.js?v=studio-spatial-1'
import {phaseAt} from './island-time.mjs'
import {enterLeg,sourceFor,reverse,stepLeg,endAt,skipLeg} from './raccord.mjs'
const $=id=>document.getElementById(id)
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
const deck=$('deck'), pics=new Map()
let state=enterLeg('balade'),moving=false,active=false,frame=0,last=0,pan=0,tilt=0,drag=null,step=0,draw,journeyPhase='day'
let sharedFace,headX=0,headY=0
try{if(parent!==window)sharedFace=parent.blacklaceSharedFace}catch{}
const disconnect=sharedFace?.subscribe((x,y)=>{headX=x;headY=y;if(active&&!drag&&!moving&&!calm)paint()})
window.addEventListener('pagehide',e=>{if(!e.persisted)disconnect?.()})
const coastURL=new URL('../coastal-walk/#coast',location.href)
const hop=id=>{
 if(id!=='sentier'){location.replace('#'+id);return}
 let routed=false
 try{routed=parent!==window&&parent.blacklaceImmersion?.navigate(coastURL.href)===true}catch{}
 if(!routed)location.replace(coastURL.href)
}
function getArt(){
 const src=sourceFor(state.leg,state.direction,journeyPhase)
 if(!pics.has(src)){
  const image=new Image()
  const stairs=state.leg==='raccord',back=state.direction===-1
  const scene={image,index:stairs?(back?9:8):(back?7:6),z:stairs?2.45:2.55,
   keys:stairs?[[768,566],[768,552],[768,520],[768,492],[768,462]]:[[768,512],[764,499],[751,480],[back?768:728,470],[back?778:710,450]]}
  pics.set(src,scene)
  image.onload=()=>{if(active&&getArt()===scene){paint();if(moving)schedule()}}
  image.onerror=()=>{if(active&&getArt()===scene){deck.dataset.art='fallback';paintFallback();if(moving)schedule()}}
  image.src=src
 }
 return pics.get(src)
}
function paintFallback(){
 const id=state.direction===1?'out':'in', el=$(id)
 el.src=sourceFor(state.leg,state.direction,journeyPhase)
 $('out').style.opacity=id==='out'?'1':'0'
 $('in').style.opacity=id==='in'?'1':'0'
}
function paint(){
 const d=state.direction===1?state.x:1-state.x,scene=getArt()
 if(scene.image.naturalWidth&&deck.clientWidth){
  if(!draw){const surface=document.createElement('canvas');deck.append(surface);draw=createPainter(surface,document.createElement('canvas'))}
  deck.dataset.art='ready'
  const useHead=!drag&&sharedFace?.active
  draw(scene,{f:calm?0:d,phase:calm?0:d*16*Math.PI,motion:moving&&!calm?1:0,intro:0,panX:calm?0:-pan*490+(useHead?headX*90:0),panY:calm?0:tilt*155+(useHead?headY*40:0)},performance.now()/1000,.016)
 }else if(!draw){paintFallback()}
 $('position').value=Math.round(state.x*1000)
 distance(state.leg==='raccord'?state.x*.2:.2+state.x*.8)
}
function labels(){
 const up=state.direction===1,stairs=state.leg==='raccord'
 const label=calm?'Continuer':moving?'Pause':'Marcher'
 $('stride').setAttribute('aria-label',label);$('stride').title=label
 $('stride').querySelector('use').setAttribute('href',moving?'#pause':'#play')
 $('direction').textContent=stairs?(up?'Du sentier vers la terrasse':'De la terrasse vers le sentier'):(up?'Vers Birdy':'Vers les marches')
 $('walk-place').textContent=stairs?'Les marches du café':'La terrasse'
 $('walk-bay').hidden=stairs
 $('walk-continue').hidden=!calm
 $('walk-continue').textContent=up?'Continuer':'Revenir'
}
function schedule(){
 cancelAnimationFrame(frame)
 if(active&&moving&&!document.hidden)frame=requestAnimationFrame(tick)
}
function arrive(){
 const target=endAt(state)
 if(!target)return false
 play(false);hop(target);return true
}
function tick(t){
 if(!active||!moving||document.hidden)return
 const dt=last?Math.min(.24,(t-last)/1000):0;last=t
 const image=getArt().image
 if(!image.complete){schedule();return}
 state=stepLeg(state,dt);step+=dt
 if(step>.95){step-=.95;foot()}
 paint()
 if(!arrive())schedule()
}
function play(run){moving=run&&!calm;last=0;labels();schedule()}
function turn(){
 state=reverse(state);pan=0;tilt=0;paint()
 if(!calm)deck.animate([{opacity:.55},{opacity:1}],300)
 play(!endAt(state))
}
$('turn').onclick=turn
$('stride').onclick=()=>calm?hop(skipLeg(state)):play(!moving)
$('walk-continue').onclick=()=>hop(skipLeg(state))
$('step').addEventListener('click',()=>enter())
$('fork-steps').addEventListener('click',()=>enter())
deck.onpointerdown=e=>{
 if(!active||calm||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return
 deck.setPointerCapture(e.pointerId);drag={id:e.pointerId,u:e.clientX,v:e.clientY,pan,tilt,run:moving}
 play(false)
}
deck.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const dx=e.clientX-drag.u,dy=e.clientY-drag.v
 pan=Math.max(-1,Math.min(1,drag.pan+dx*2/innerWidth))
 tilt=Math.max(-1,Math.min(1,drag.tilt+dy*2/innerHeight))
 paint();labels()
}
function endLook(e){
 if(drag?.id!==e.pointerId)return
 const resume=drag.run;drag=null
 if(resume)play(true)
}
deck.onlostpointercapture=endLook
deck.onpointercancel=endLook
deck.onpointerup=endLook
window.addEventListener('keydown',e=>{
 if(!active||$('book').open||e.target.matches('input,button,a'))return
 if(e.key==='ArrowDown')turn()
 else if(e.key==='ArrowUp')$('stride').click()
 else return
 e.preventDefault()
})
window.addEventListener('resize',()=>{if(active)requestAnimationFrame(paint)})
document.addEventListener('visibilitychange',()=>{if(active){last=0;schedule()}})
export function walk(next,from){
 cancelAnimationFrame(frame);drag=null
 if(!['raccord','balade'].includes(next)){
  active=false;moving=false
  if(next==='sentier'||next==='lisiere')journeyPhase=phaseAt()
  document.documentElement.dataset.birdyPhase=journeyPhase
  distance(next==='terrasse'||next==='soiree'||next==='baie'?1:0)
  return
 }
 if(!['raccord','balade','baie'].includes(from))journeyPhase=phaseAt()
 document.documentElement.dataset.birdyPhase=journeyPhase
 active=true;state=enterLeg(next,from,state);pan=0;tilt=0;step=0
 paint();play(from!=='baie'&&!endAt(state))
}
