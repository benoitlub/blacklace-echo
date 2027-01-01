// Universe-neutral deterministic 3D shoal; no network, DOM, or renderer.
export const LIMITS={x:22,y:7,z:12};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function rng(seed=1){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export const presets=Object.freeze({calm:{current:.4,cohesion:.82,pace:.85},current:{current:1.75,cohesion:.65,pace:1.4},spread:{current:.55,cohesion:.22,pace:1.08}});
export function createFlock({count=120,seed=28}={}){
 if(!Number.isInteger(count)||count<1||count>600)throw RangeError('1–600 agents');
 const rand=rng(seed),p=new Float32Array(count*3),v=new Float32Array(count*3),n=new Float32Array(count*3),scale=new Float32Array(count),phase=new Float32Array(count);
 let time=0,mode='calm';const cell=4,grid=new Map();
 for(let i=0;i<count;i++){
  const k=3*i;p[k]=(rand()-.5)*24;p[k+1]=(rand()-.5)*8;p[k+2]=(rand()-.5)*15;
  v[k]=1.7+rand()*1.7;v[k+1]=(rand()-.5)*.8;v[k+2]=(rand()-.5)*1.5;
  scale[i]=.6+rand()*.65;phase[i]=rand()*Math.PI*2;
 }
 const key=(x,y,z)=>x+','+y+','+z;
 function setMode(value){if(!Object.hasOwn(presets,value))return false;mode=value;return true}
 function step(dt, disturbance=null){
  if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.05);time+=dt;
  const {current,cohesion,pace}=presets[mode];grid.clear();
  for(let i=0;i<count;i++){const k=i*3,h=key(Math.floor(p[k]/cell),Math.floor(p[k+1]/cell),Math.floor(p[k+2]/cell));let b=grid.get(h);if(!b)grid.set(h,b=[]);b.push(i)}
  for(let i=0;i<count;i++){
   const k=i*3,x=p[k],y=p[k+1],z=p[k+2],vx=v[k],vy=v[k+1],vz=v[k+2];
   const ix=Math.floor(x/cell),iy=Math.floor(y/cell),iz=Math.floor(z/cell);let cx=0,cy=0,cz=0,ax=0,ay=0,az=0,sx=0,sy=0,sz=0,m=0;
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
    const group=grid.get(key(ix+dx,iy+dy,iz+dz));if(!group)continue;
    for(const j of group){if(i===j)continue;const l=j*3,rx=p[l]-x,ry=p[l+1]-y,rz=p[l+2]-z,d2=rx*rx+ry*ry+rz*rz;if(d2>16)continue;
     m++;cx+=rx;cy+=ry;cz+=rz;ax+=v[l]-vx;ay+=v[l+1]-vy;az+=v[l+2]-vz;
     if(d2<2.8){const f=(2.8-d2)/Math.max(.15,d2);sx-=rx*f;sy-=ry*f;sz-=rz*f}
    }
   }
   const inv=1/Math.max(1,m),turn=Math.sin(time*.19+z*.06);
   let fx=cohesion*cx*inv+ax*inv*.75+sx*.75,fy=cohesion*cy*inv+ay*inv*.75+sy*.75,fz=cohesion*cz*inv+az*inv*.75+sz*.75;
   // Soft return force at the volume boundary produces turns rather than teleportation.
   const wall=(a,limit)=>-Math.sign(a)*Math.max(0,Math.abs(a)-limit*.68)*.85;
   fx+=wall(x,LIMITS.x)+turn*current+.16*Math.sin(phase[i]+time*.65);
   fy+=wall(y,LIMITS.y)-y*.09+.18*Math.sin(time*.5+phase[i]);
   fz+=wall(z,LIMITS.z)+Math.cos(time*.19+x*.03)*current*.7;
   if(disturbance&&disturbance.every(Number.isFinite)){const rx=x-disturbance[0],ry=y-disturbance[1],rz=z-disturbance[2],d2=rx*rx+ry*ry+rz*rz;if(d2<49){const f=(49-d2)/Math.max(1,d2)*.7;fx+=rx*f;fy+=ry*f;fz+=rz*f}}
   let X=vx+fx*dt,Y=vy+fy*dt,Z=vz+fz*dt,s=Math.hypot(X,Y,Z)||1;
   const desired=clamp(s,1.3*pace,4.8*pace);n[k]=X*desired/s;n[k+1]=Y*desired/s;n[k+2]=Z*desired/s;
  }
  for(let i=0;i<count;i++)for(let j=0;j<3;j++){const k=i*3+j,lim=[LIMITS.x,LIMITS.y,LIMITS.z][j];v[k]=n[k];p[k]+=v[k]*dt;if(Math.abs(p[k])>lim){p[k]=Math.sign(p[k])*lim;v[k]=-Math.sign(p[k])*Math.abs(v[k])}}
 }
 return {count,positions:p,velocities:v,scale,phase,step,setMode,get time(){return time},get mode(){return mode}};
}
