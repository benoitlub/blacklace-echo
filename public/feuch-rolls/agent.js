import {scenes} from './scenes.js'
export const traits=['Association','Temporalité','Sociabilité','Perception','Imagination','Contemplation','Humour','Empathie','Rémanence']
export const modes=['À jeun','Invention','Nouvel essai']
export const clear='000000000'
export function init(seed=702) {
 return {seed,n:0,due:0,tempo:42000,paused:false,load:0,trials:{},memory:Array(9).fill(0),taste:[.57,.48,.66,.42,.59,.49,.62,.56,.47],traces:[],deck:[],log:[]}
}
function mean(p,q){return p.reduce((n,x,i)=>n+x*q[i],0)/(p.reduce((a,b)=>a+b,0)||1)}
function clamp(x){return Math.max(0,Math.min(x,1))}
export function decide(s, now=Date.now(), replay=false){
 const rand=()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296)
 const index=n=>Math.floor(rand()*n)
 if(!s.deck.length){
  s.deck=scenes.map((_,i)=>i)
  for(let i=s.deck.length-1;i>0;i--){let j=index(i+1);[s.deck[j],s.deck[i]]=[s.deck[i],s.deck[j]]}
  const bad=s.n?s.log[0]?.scene:0
  if(!s.n||s.deck[0]===bad){
   let j=s.n?1:s.deck.indexOf(0); [s.deck[0],s.deck[j]]=[s.deck[j],s.deck[0]]
  }
 }
 const scene=s.deck.shift(), place=scenes[scene][0], basic=scenes[scene][1]
 const recent=s.log.slice(0,5),known=Object.keys(s.trials).filter(k=>k!==clear)
 const predicted=key=>s.trials[key]?.avg??.52
 const favorites=known.sort((a,b)=>predicted(b)-predicted(a)).slice(0,6)
 const pool=new Set([clear,...favorites])
 if(known.length)pool.add(known[index(known.length)])
 // Exploration can be a new invention or a variation on a previously good result.
 while(pool.size<14){
  let a
  if(favorites.length&&rand()<.52){
   a=[...favorites[index(favorites.length)]].map(Number)
   for(let j=0;j<2;j++){let i=index(9);a[i]=(a[i]+1+index(2))%3}
  }else a=traits.map(()=>rand()<.42?0:1+index(2))
  if(a.some(Boolean))pool.add(a.join(''))
 }
 const before=s.load
 const rank=Array.from(pool,key=>{
  const v=Array.from(key,Number),count=s.trials[key]?.count||0,mode=key===clear?0:count?2:1
  const dose=v.reduce((n,x)=>n+x,0)/18
  const affinity=mean(v,s.taste), repeat=recent.filter(e=>e.key===key).length
  const gain=predicted(key), exploration=.175/Math.sqrt(1+count)
  const score=mode===0?.34+s.load*.54+gain*.20+rand()*.16-.11*repeat:
   .48*affinity+.45*gain+exploration+.10+rand()*.16-.10*repeat-s.load*(.22+.24*dose)
  return {key,v,score,mode,count,gain,affinity,dose}
 }).sort((a,b)=>b.score-a.score)
 let {key,v,score,mode,count,gain,affinity,dose}=rank[0]
 // Select a perspective, treating already heard lines as less informative.
 let ix=-1, hi=-1
 v.forEach((v,i)=>{
  if(!v)return
  const match=s.traces.includes(scene+'-'+i)?.14:1
  const fresh=(1-.46*s.memory[i])
  const p=(.72+rand()*.32)*v*match*fresh*(.58+s.taste[i])
  if(p>hi){ix=i;hi=p}
 })
 const trace=scene+'-'+ix,discovery=!s.traces.includes(trace)
 const line=ix<0?'':scenes[scene][ix+2]
 const fresh=ix<0?before:1-s.memory[ix]
 // The reward is a design choice: new observations, variety, and enough rest.
 const reward=clamp(ix<0?.21+.77*before:
    .42*(discovery?1:0)+.34*fresh+.24*(1-Math.abs(.4-dose))-.18*before)
 const avg=(gain*count+reward)/(count+1)
 s.trials[key]={count:count+1,avg}
 if(ix>=0){
  s.taste=s.taste.map((old,j)=>v[j]?old+.135*(v[j]/2)*(reward-old):old)
 }
 s.memory=s.memory.map((x,j)=>clamp(x*.61+v[j]*.26))
 s.load=clamp(mode===0?s.load*.24:s.load*.7+.23+.62*dose)
 s.traces.unshift(trace);s.traces.length=Math.min(68,s.traces.length)
 const e={n:++s.n,t:now,scene,place,basic,line,key,ix,mode,replay,discovery,before,
  count,avg,reward,score,alt:rank[1].key,other:rank[1].score,
  since:s.log.find(a=>a.key===key)?.n||null}
 s.log.unshift(e);s.log.length=Math.min(s.log.length,180);s.due=now+s.tempo
 if(known.length>=160){
  const disposable=known.slice(70).reverse().find(k=>!s.log.slice(0,60).some(e=>e.key===k))
  if(disposable)delete s.trials[disposable]
 }
 return e
}
export function catchUp(s,now=Date.now()){
 if(s.paused||s.due>now)return 0
 let n=Math.min(12,1+Math.floor((now-s.due)/s.tempo))
 const start=s.due?s.due+Math.max(0,Math.floor((now-s.due)/s.tempo)+1-n)*s.tempo:now
 if(!s.due)n=1
 for(let i=0;i<n;i++)decide(s,start+i*s.tempo,n>1||now-start>5000)
 return n
}
export function why(e){
 const tr=traits[e.ix]?.toLocaleLowerCase('fr')
 if(!e.mode)return e.before>.45?'Les essais se sont accumulés. J’ai envie de regarder un peu ce que j’ai sous les yeux, sans rien ajouter.':'Je me demande ce que je remarque sans Feuch. Je garde cette scène comme point de comparaison.'
 const a=e.mode===2?'Je reprends une signature déjà essayée '+e.count+' fois. Je veux voir ce qu’elle donne ailleurs.':'Je n’avais encore jamais essayé ces neuf réglages ensemble.'
 return a+' '+(e.discovery?'Cette fois, c’est le trait « '+tr+' » qui me fait voir la scène autrement.':'Je reconnais cette idée. La prochaine fois, j’essaierai de la regarder sous un autre angle.')
}
