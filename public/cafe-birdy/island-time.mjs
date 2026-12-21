import {resolveIslandAmbience} from '../island-ambience.js'
let payload, pending=false
const requested=new URLSearchParams(location.search).get('phase')
let inherited=['day','night'].includes(requested)?requested:null
export function phaseAt(date){
 if(date===undefined&&inherited)return inherited
 const now=date??new Date()
 return resolveIslandAmbience(date===undefined?payload:null,now.getHours()).night?'night':'day'
}
export function tableScene(scene,date){
 return scene==='terrasse'||scene==='soiree'?(phaseAt(date)==='night'?'soiree':'terrasse'):scene
}
export async function refreshIslandClock(){
 if(pending||document.hidden)return
 pending=true
 const prior=phaseAt()
 try{
  const r=await fetch('https://blacklace-sherlock.benoitlubert.workers.dev/api/aloisia/ambience',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(6000)})
  if(!r.ok)throw Error('Horloge indisponible')
  payload=await r.json();inherited=null
 }catch{payload=null}finally{pending=false}
 if(phaseAt()!==prior)dispatchEvent(new Event('birdy-island-phase'))
}
