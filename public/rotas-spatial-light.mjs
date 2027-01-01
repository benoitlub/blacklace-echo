import {cloudShadow,materialLight} from './spatial-light.mjs';
import {skyProfiles} from './island-ambience.js';

// Private pilot: the square's photograph is the reference. These are local,
// art-directed receiver coordinates, not surveyed Eddy/world coordinates.
export const WIDTH=160, HEIGHT=120;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f)=>Number.isFinite(v)?v:f;
const wrap=(v,p)=>((v%p)+p)%p;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const polygons=[
  // Water beyond the left-hand buildings; do not touch the tower or railings.
  {material:'water',points:[[0,.26],[.14,.26],[.16,.33],[.12,.36],[.10,.35],[.065,.34],[.04,.39],[.085,.45],[.03,.49],[0,.49]],z:0},
  // Background hillside and distant roofs. Keep the far upper edge gentle.
  {material:'vegetation',points:[[0,0],[1,0],[1,.23],[.91,.27],[.78,.23],[.67,.20],[.59,.08],[.40,.10],[.29,.19],[.24,.15],[.13,.22],[0,.26]],z:32},
  // Main dôme and side buildings; penumbra fades at uncertain silhouettes.
  {material:'facade',points:[[.16,.54],[.16,.38],[.20,.32],[.19,.25],[.205,.18],[.25,.16],[.30,.19],[.33,.24],[.33,.31],[.40,.35],[.40,.23],[.44,.15],[.47,.085],[.56,.055],[.63,.085],[.68,.17],[.69,.29],[.73,.34],[.77,.32],[.78,.27],[.82,.25],[.86,.27],[.89,.33],[.93,.36],[.97,.44],[.97,.62],[.76,.61],[.64,.55],[.53,.50],[.42,.51],[.31,.55]],z:13},
  // Open plaza, fountain and foreground path: exclude near-frame foliage and
  // the bottom-most near plate, which has an independent parallax transform.
  {material:'ground',points:[[.13,.59],[.28,.53],[.41,.51],[.52,.51],[.66,.56],[.83,.60],[.90,.64],[.83,.72],[.72,.77],[.65,.84],[.58,.85],[.50,.84],[.45,.85],[.37,.82],[.28,.75],[.18,.71]],z:1},
];
function inside(x,y,points){
  let hit=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j];
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
  }
  return hit;
}
function edgeDistance(x,y,points){
  let min=Infinity;
  for(let i=0;i<points.length;i++){
    const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
    const u=c-a,v=d-b,t=clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1);
    min=Math.min(min,Math.hypot(x-a-u*t,y-b-v*t));
  }
  return min;
}
export function receiverAt(u,v){
  let best=null, weight=0;
  for(const p of polygons){
    if(!inside(u,v,p.points))continue;
    const w=smooth(edgeDistance(u,v,p.points)/.018);
    if(w>weight){weight=w;best=p}
  }
  if(!best)return null;
  // Perspective: distant pixels represent more metres than near pixels.
  return {x:(u-.5)*(360-150*v),y:(.80-v)*300,z:best.z,material:best.material,weight};
}
const receivers=[];
for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const r=receiverAt((x+.5)/WIDTH,(y+.5)/HEIGHT);
  if(r)receivers.push({...r,i:(y*WIDTH+x)*4});
}
const PERIOD=960, EPOCH=Date.UTC(2026,0,1);
const skyTarget=motion=>{
  const sky=Object.hasOwn(skyProfiles,motion?.sky)?skyProfiles[motion.sky]:skyProfiles.alize;
  return {speed:sky.speed*clamp(finite(motion?.wind,1),.35,1.8)*clamp(finite(motion?.cloud,1),.35,1.8),cover:sky.cover};
};
// Shared by square mounts in this document; advances with wall time, not
// pointer events. Analytic easing is independent of frame rate. A returning
// view does not restart the pattern. No network or storage.
export function createShadowClock(now=Date.now(),motion={}){
  const first=skyTarget(motion);
  let speed=first.speed,cover=first.cover,travel=wrap((now-EPOCH)/1000,PERIOD/4),last=now,target=first;
  function advance(time,next=motion){
    const t=Math.max(last,finite(time,last)),dt=(t-last)/1000, decay=Math.exp(-dt/4);
    travel=wrap(travel+target.speed*dt+(speed-target.speed)*4*(1-decay),PERIOD/4);
    speed=target.speed+(speed-target.speed)*decay;
    cover=target.cover+(cover-target.cover)*decay;
    last=t; target=skyTarget(next);motion=next;
    return {travel,cover,speed,night:!!motion.night};
  }
  return {advance};
}
const cloudBands=[
  {x:-270,y:20,height:115,radius:170,opacity:.37},
  {x:110,y:-5,height:145,radius:200,opacity:.40},
  {x:420,y:120,height:155,radius:175,opacity:.35},
];
export function renderRotasShadowFrame(data,{travel=0,cover=1,night=false}={}){
  data.fill(0);
  if(night||cover<=0)return data;
  // Match the source's baked upper-left light. A fixed direction is more
  // honest than a fake real-time solar position on a single painted master.
  const sun=[-.72,.32,.88];
  const clouds=cloudBands.flatMap(c=>{
    const x=wrap(c.x+travel*4+PERIOD/2,PERIOD)-PERIOD/2;
    return [-PERIOD,0,PERIOD].map(offset=>({...c,x:x+offset}));
  });
  for(const r of receivers){
    const shadow=cloudShadow({x:r.x,y:r.y,z:r.z,sun,clouds,cover});
    const opacity=(1-materialLight(shadow,r.material))*r.weight*.69;
    data[r.i]=24;data[r.i+1]=35;data[r.i+2]=45;
    data[r.i+3]=Math.round(255*Math.min(.24,opacity));
  }
  return data;
}
let sharedClock;
export function mountRotasShadow(canvas,{getMotion=()=>({})}={}){
  const ctx=canvas.getContext('2d',{alpha:true});
  if(!ctx)return {destroy(){}};
  canvas.width=WIDTH;canvas.height=HEIGHT;
  const image=ctx.createImageData(WIDTH,HEIGHT),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  sharedClock??=createShadowClock(Date.now(),getMotion());
  let raf=0,last=-Infinity,alive=true,active=false;
  const clear=()=>{if(active){ctx.clearRect(0,0,WIDTH,HEIGHT);active=false;}if(canvas.dataset.cloudShadow!=='off')canvas.dataset.cloudShadow='off';};
  function frame(t){
    if(!alive)return;
    const motion=getMotion();
    if(document.hidden||motion.night||reduced.matches){
      clear();
      if(t-last>=150){last=t;sharedClock.advance(Date.now(),motion);}
    } else if(t-last>=150){
      last=t;
      const state=sharedClock.advance(Date.now(),motion);
      renderRotasShadowFrame(image.data,state);
      ctx.putImageData(image,0,0);active=true;
      canvas.dataset.cloudShadow='on';
    }
    raf=requestAnimationFrame(frame);
  }
  frame(0);
  return {destroy(){alive=false;cancelAnimationFrame(raf);clear();}};
}
