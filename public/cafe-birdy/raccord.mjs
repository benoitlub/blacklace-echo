export const routeSeconds=Object.freeze({raccord:8,balade:16})
export function sourceFor(leg,direction,phase){
 if(leg==='raccord')return (direction===1?'vers-birdy-':'vers-sentier-')+(phase==='night'?'nuit':'jour')+'.webp'
 return direction===1?(phase==='night'?'nuit.webp':'aller.webp'):(phase==='night'?'retour-terrasse-nuit.webp':'retour.webp')
}
export function enterLeg(next,from,old){
 if(next==='balade'&&from==='baie'&&old?.leg==='balade')return old
 const direction=(next==='raccord'&&from==='balade')||(next==='balade'&&['terrasse','soiree','comptoir'].includes(from))?-1:1
 return {leg:next,x:direction===1?0:1,direction}
}
export const reverse=s=>({...s,direction:-s.direction})
export const stepLeg=(s,dt)=>({...s,x:Math.min(1,Math.max(0,s.x+s.direction*Math.min(.24,Math.max(0,dt))/routeSeconds[s.leg]))})
export function endAt(s){
 if(s.direction===1&&s.x>=1)return s.leg==='raccord'?'balade':'terrasse'
 if(s.direction===-1&&s.x<=0)return s.leg==='raccord'?'sentier':'raccord'
 return null
}
export function skipLeg(s){return endAt({...s,x:s.direction===1?1:0})}
