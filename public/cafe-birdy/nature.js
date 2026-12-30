import {createShallowShoal} from '../procedural-life/habitats.mjs';
import {createSunset} from '../island-sunset.js'
import {phaseAt} from './island-time.mjs'
import {paintBird} from './vol.mjs'
import {pose} from './motion.mjs'
import {createSpatialVoice,spatialTarget} from '../spatial-audio.js?v=studio-spatial-1'

const $=id=>document.getElementById(id)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let frameId,begin,last=-Infinity,clock=0,held=motion.matches,active=false
let atlas,painted=false,shoal,seaMotion=1
const path={scale:.68,tempo:1.04,contact:[{x:586,y:582,angle:-24},{x:438,y:650,angle:-26}],visits:[
 {id:0,arrival:1.94,stop:3.14,probes:3},{id:0,arrival:3.73,stop:4.21,probes:1},
 {id:1,arrival:6.42,stop:7.79,probes:3},{id:1,arrival:8.44,stop:9.18,probes:2}
]}
const sunset=createSunset('birdy')
Object.assign(sunset.canvas.style,{position:'absolute',inset:'0'})
sunset.canvas.hidden=true
$('flight').before(sunset.canvas)
motion.addEventListener('change',()=>{sunset.canvas.hidden=!active||motion.matches;if(active){held=motion.matches;flying(true)}})
export const setBaySky=motion=>{sunset.select(motion);seaMotion=Number.isFinite(motion?.sea)?motion.sea:1}
function flight(t){
 const g=$('flight').getContext('2d')
 if(!g)return
 g.clearRect(0,0,1536,1024)
 if(!motion.matches)sunset.draw(t)
 shoal?.draw(g,t,{active:!motion.matches,sea:seaMotion})
 // Small, slow-winged terns heading across the headland.
 for(let i=0;i<4;i++){
   let f=(t*54+118+i*1640-68*i)%1740
   let x=f-60,y=241+26*Math.sin(x*.006+i)+i*13
   let s=1.38-i*.21
   const phase=3.1*t+i*2.9,wing=5*Math.sin(phase)*(Math.sin(.9*t+i)>.1?1:.13)-3
   g.save();g.translate(x,y);g.scale(s,s);g.rotate(-.05+.095*Math.sin(.82*t+i))
   g.fillStyle='rgba(12,46,54,0.84)'
   g.beginPath();g.moveTo(-14,wing-2)
   g.quadraticCurveTo(-6,wing-5,0,0);g.quadraticCurveTo(6,wing-5,14,wing-3)
   g.quadraticCurveTo(6,wing-2,1.3,1.8);g.lineTo(-1,2.4);g.quadraticCurveTo(-6,wing-2,-14,wing-2);g.fill();g.restore()
 }
 // Reflections of the sun on the right-hand side of the water.
 for(let i=0;i<96;i++){
   const x=667+((i*113)%785),y=433+((i*91)%213)
   const a=Math.max(0,Math.sin(t*2.45+i*13.76))**8
   g.fillStyle='rgba(255,249,199,'+(a*.60)+')';g.fillRect(x+Math.cos(i+t)*3,y,1+i%6,1.6)
 }
 const u=t%14
 if(painted&&u<12){
   const p=pose(path,u)
   if(p.x>1536+140||p.y<-360)return
   // First the stamens brush the bill, then the tip slips behind the curled lip.
   paintBird(g,atlas,p,3)
   if(p.touch>.04&&p.flower===1){
     g.save();g.beginPath();g.moveTo(396,625);g.lineTo(422,625);g.quadraticCurveTo(425,654,419,654);g.lineTo(440,650);g.lineTo(461,664);g.lineTo(444,689);g.lineTo(409,693);g.closePath();g.clip()
     if(petal.complete&&petal.naturalWidth)g.drawImage(petal,389,610,90,90,389,610,90,90)
     g.restore()
   }
 }
}
const petal=new Image()
function run(now){
 if(!active||held||document.hidden)return
 if(begin==null)begin=now-clock*1000
 clock=(now-begin)/1000
 if(now-last>1000/45){flight(clock);last=now}
 frameId=requestAnimationFrame(run)
}
function button(){
 const label=held?'Reprendre le vol':'Suspendre le vol'
 $('freeze').title=label;$('freeze').setAttribute('aria-label',label)
 $('freeze').querySelector('use').setAttribute('href',held?'#play':'#pause')
}
export function flying(on,restart=false){
 active=on;sunset.canvas.hidden=!on||motion.matches;cancelAnimationFrame(frameId);begin=null
 shoal?.pause()
 if(!active)return
 if(!atlas){
   atlas=new Image();atlas.onload=()=>{painted=true;clock=held?2.54:.33;begin=null;if(active)flight(clock)}
   atlas.src='plumage.webp';petal.src='baie.webp'
   petal.onload=()=>{if(petal.naturalWidth===1536&&petal.naturalHeight===1024){try{shoal=createShallowShoal(petal)}catch{/* keep original wildlife if the optional effect fails */}}if(active&&held)flight(clock)}
 }
 if(restart)clock=held?2.54:.20
 button();flight(clock)
 if(!held&&!document.hidden)frameId=requestAnimationFrame(run)
}
$('freeze').onclick=()=>{held=!held;flying(true)}
document.addEventListener('visibilitychange',()=>{if(active)flying(true)})

let ctx,bus,enabled=false,salt=0,next,ambient,chirps=[],pulse,away=false,sceneBus,seaVoice,seaProjection=null,walkProgress=0,unsubscribe; const mediaNodes=[];
const seaURL='mer.mp3'
let hostAudio
try{if(parent!==window)hostAudio=parent.blacklaceSharedAudio}catch{}
function storeSound(on){
 if(hostAudio)hostAudio.setEnabled(on)
 else sessionStorage.setItem('blacklace-audio',on?'on':'off')
}
function source(name,loop=false){
 const clip=new Audio(name)
 clip.loop=loop;clip.volume=loop?.21:.12
 clip.preload='auto'
 return clip
}
const audible=()=>enabled&&!away&&!document.hidden&&(!hostAudio||hostAudio.playing);
function setup(){
 if(ctx)return true;
 try{
  if(hostAudio){sceneBus=hostAudio.createSceneBus?.();if(!sceneBus)return false;ctx=sceneBus.gain.context;}
  else{const CTX=window.AudioContext||window.webkitAudioContext;ctx=new CTX()}
  const output=sceneBus?.gain??ctx.destination;
  bus=ctx.createGain();bus.gain.value=.18;bus.connect(output);
  ambient=source(seaURL,true);chirps=[0,1,2].map(n=>source('chant'+n+'.mp3'));
  // Every existing recorded source stays in the same context and host bus.
  seaVoice=createSpatialVoice(ctx,output);const seaNode=ctx.createMediaElementSource(ambient);mediaNodes.push(seaNode);seaNode.connect(seaVoice.input);ambient.volume=1;
  for(const clip of [...chirps,piano,swing,...steps]){const n=ctx.createMediaElementSource(clip);mediaNodes.push(n);n.connect(output)}
  ambientMix();return true;
 }catch{return false}
}
function ambientMix(){
 if(!seaVoice)return;
 const target=seaProjection?spatialTarget('birdy-bay',{u:.5,v:.5,approach:.65*walkProgress},seaProjection.x,{reduced:seaProjection.reduced}):{gain:.18+.17*walkProgress,pan:0,mode:'ambient'};
 seaVoice.apply(target);
}
export function setBaySpatial(projection){seaProjection=projection;ambientMix()}
export function birdySpatialSnapshot(){return {sea:seaVoice?.snapshot()??null,shared:Boolean(sceneBus),mediaCount:mediaNodes.length}}
function call(){
 if(!audible()||!ctx)return
 if(phaseAt()==='night'){next=setTimeout(call,4000);return}
 let bird=chirps[salt++%3]
 bird.currentTime=0;bird.playbackRate=.92+.18*Math.random()
 bird.play().catch(()=>{})
 next=setTimeout(call,Math.random()*5800+4100)
}
function reset(){
 score()
 clearTimeout(next);ambient?.pause();chirps.forEach(s=>s.pause())
 if(!audible()){
   if(ctx&&!hostAudio)ctx.suspend().catch(()=>{})
 }else if(setup()){
   score();if(!hostAudio)ctx.resume().catch(()=>{});ambient.play().catch(()=>{})
   next=setTimeout(call,1800)
 }
}
export function noise(on){
 enabled=on;
 $('sound').querySelector('use').setAttribute('href',enabled?'#bell':'#muted')
 $('sound').title=enabled?'Couper les sons':'Activer les sons de la baie'
 $('sound').setAttribute('aria-label',$('sound').title);$('sound').setAttribute('aria-pressed',String(enabled))
 reset()
}
export function whistle(n,delay=0,answer=false){
 if(!ctx||!audible())return
 const start=ctx.currentTime+delay,f=[783.99,880,987.77][n]*(answer?1.5:1)
 const osc=ctx.createOscillator(),v=ctx.createGain()
 osc.frequency.setValueAtTime(f*.91,start);osc.frequency.exponentialRampToValueAtTime(f,start+.032)
 osc.frequency.exponentialRampToValueAtTime(f*1.012,start+.13);osc.frequency.exponentialRampToValueAtTime(f*.959,start+.23)
 v.gain.setValueAtTime(.0001,start);v.gain.exponentialRampToValueAtTime(.49,start+.028);v.gain.exponentialRampToValueAtTime(.23,start+.18);v.gain.exponentialRampToValueAtTime(.0001,start+.265)
 osc.connect(v);v.connect(bus);osc.start(start);osc.stop(start+.28)
}
export function birdcall(seq=[0,2,1],answer=false){
 $('pico').classList.add('sung');clearTimeout(pulse);pulse=setTimeout(()=>$('pico').classList.remove('sung'),seq.length*365+300)
 seq.forEach((v,i)=>whistle(v,i*(answer?.185:.365),answer))
}
$('sound').onclick=()=>{const on=!enabled;storeSound(on);noise(on);if(on&&hostAudio&&!hostAudio.playing)void hostAudio.start?.().catch(()=>{});if(enabled&&phaseAt()!=='night')birdcall()}
document.addEventListener('visibilitychange',reset)
window.addEventListener('pagehide',e=>{away=true;reset();if(!e.persisted){unsubscribe?.();mediaNodes.forEach(n=>n.disconnect());seaVoice?.disconnect();bus?.disconnect();if(sceneBus)sceneBus.release();else ctx?.close().catch(()=>{})}})
window.addEventListener('pageshow',()=>{away=false;reset()})

const piano=source('bach.mp3',true)
piano.volume=.06
const steps=[0,1,2,3].map(i=>source('pas'+i+'.mp3'))
const swing=source('birdy-swing.mp3',true)
swing.volume=.12
let index=0
function score(){
 const playing=audible()&&Boolean(ctx)
 const atNight=phaseAt()==='night'&&location.hash==='#soiree'
 if(playing&&atNight)swing.play().catch(()=>{})
 else swing.pause()
 if(playing&&!atNight&&location.hash==='#terrasse')piano.play().catch(()=>{})
 else piano.pause()
}
window.addEventListener('birdy-island-phase',reset)
export function enter(){
 distance(0)
}
export function foot(){
 if(audible()&&ctx){
  const step=steps[index++%4];step.volume=.13;step.currentTime=0;step.play().catch(()=>{})
 }
}
export function distance(x){
 piano.volume=.074-.025*x
 walkProgress=Math.max(0,Math.min(1,x));ambientMix()
}

window.addEventListener('hashchange',()=>{if(location.hash==='#soiree')chirps.forEach(c=>c.pause());score()})
score()

try{
 if(hostAudio){unsubscribe=hostAudio.subscribe?.(()=>{noise(hostAudio.enabled);score()});}
 else if(sessionStorage.getItem('blacklace-audio')==='on')noise(true);
}catch{}
