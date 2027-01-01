import {createFishMesh,posedVertex} from './fish-mesh.mjs';
import {rng} from './flock.mjs';
const mesh=createFishMesh(),rand=rng(6431),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const motes=Array.from({length:110},()=>[rand(),rand(),rand(),rand()]);
const reef=Array.from({length:44},()=>[rand(),rand(),rand(),rand()]);
function project(x,y,z,w,h){const d=39-z, f=Math.min(w*.90,h*1.65);return [w*.5+x*f/d,h*.49-y*f/d,d]}
function contour(ctx,points){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath()}
function background(ctx,w,h,t){
 let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#136c81');g.addColorStop(.21,'#095269');g.addColorStop(.56,'#073347');g.addColorStop(1,'#041721');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 g=ctx.createRadialGradient(w*.30,-h*.06,0,w*.30,0,w*.73);g.addColorStop(0,'rgba(172,246,218,.56)');g.addColorStop(.31,'rgba(60,189,190,.22)');g.addColorStop(1,'rgba(0,70,98,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 // Refracted sunlight. No photographic layers or generated video.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<15;i++){const start=w*(.12+i*.044)+Math.sin(t*.21+i)*w*.024, end=start+(i-5)*w*.047, width=w*(.015+.025*Math.sin(i*3+.4)**2);let ray=ctx.createLinearGradient(0,0,0,h*.88);ray.addColorStop(0,'rgba(134,240,220,.065)');ray.addColorStop(1,'rgba(134,240,220,0)');ctx.fillStyle=ray;contour(ctx,[[start-width,0],[start+width,0],[end+width*4,h*.9],[end-width*4,h*.9]]);ctx.fill();}
 ctx.restore();
 // Fine surface ripples and soft refraction, procedural and time-continuous.
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let i=0;i<11;i++){const Y=h*(.012+i*.011);ctx.beginPath();for(let j=0;j<=60;j++){const X=j*w/60,v=Y+Math.sin(j*.37+t*.72+i*.55)*h*.007+Math.cos(j*.81-t*.5+i)*h*.003;j?ctx.lineTo(X,v):ctx.moveTo(X,v)}ctx.strokeStyle='rgba(151,230,202,'+(.065-i*.003)+')';ctx.lineWidth=1.3;ctx.stroke()}
 ctx.restore();
 // Distant irregular reef silhouettes, separated by water haze.
 for(let l=0;l<3;l++){ctx.beginPath();ctx.moveTo(0,h);for(let i=0;i<=64;i++){const x=i/64,y=.85+l*.045+Math.sin(x*11+l*1.6)*.035+Math.cos(x*21+l*3)*.035+Math.sin(x*49)*.012;ctx.lineTo(x*w,y*h)}ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=['#113c46','#0a2b35','#071d26'][l];ctx.fill();}
 for(const [x,y,a,b] of reef){let X=x*w,Y=h*(.89+y*.13),H=h*(.018+a*.10);ctx.strokeStyle=b>.5?'#16474a88':'#27585c66';ctx.lineWidth=1+a*1.8;ctx.beginPath();ctx.moveTo(X,Y);ctx.quadraticCurveTo(X+Math.sin(t*.6+x*6)*H*.4,Y-H*.55,X+H*.18,Y-H);ctx.stroke();}
 // Drifting plankton at distinct depths.
 for(const [x,y,z,s] of motes){const X=((x+t*(.002+z*.002))%1)*w,Y=((y+.013*Math.sin(t*.19+x*7)+1)%1)*h;ctx.fillStyle='rgba(170,222,210,'+(.06+z*.22)+')';ctx.beginPath();ctx.arc(X,Y,.35+s*1.6,0,7);ctx.fill()}
}
export function renderShoal(ctx,flock,w,h,t=flock.time,{backgroundEnabled=true,detail=true,palette}={}){
 if(backgroundEnabled)background(ctx,w,h,t);else ctx.clearRect(0,0,w,h);
 const p=flock.positions,v=flock.velocities;const order=Array.from({length:flock.count},(_,i)=>i).sort((a,b)=>p[a*3+2]-p[b*3+2]);
 for(const i of order){
  const k=i*3,x=p[k],y=p[k+1],z=p[k+2],len=Math.hypot(v[k],v[k+1],v[k+2])||1,fx=v[k]/len,fy=v[k+1]/len,fz=v[k+2]/len;
  const horizontal=Math.hypot(fx,fz)||1,sx=-fz/horizontal,sz=fx/horizontal,ux=-fy*sz,uy=horizontal,uz=fy*sx,sc=flock.scale[i];
  const phase=t*(5.2+len*.6)+flock.phase[i];
  const world=(vertex,bend=true)=>{const [a,b,c]=bend?posedVertex(vertex,phase):vertex;return [x+sc*(fx*a+ux*b+sx*c),y+sc*(fy*a+uy*b),z+sc*(fz*a+uz*b+sz*c)]};
  const verts=mesh.vertices.map(vertex=>world(vertex)),projected=verts.map(([a,b,c])=>project(a,b,c,w,h));
  const radius=sc*Math.min(w*.90,h*1.65)*1.8/(39-z),center=project(x,y,z,w,h);if(center[0]+radius<0||center[0]-radius>w||center[1]+radius<0||center[1]-radius>h)continue;
  const fog=clamp((z+12)/24,0,1),ordered=mesh.faces.map(face=>({face,depth:face.indices.reduce((sum,j)=>sum+verts[j][2],0)/face.indices.length})).sort((a,b)=>a.depth-b.depth);
  for(const {face} of ordered){
   const pts=face.indices.map(j=>projected[j]);const A=verts[face.indices[0]],B=verts[face.indices[1]],C=verts[face.indices[2]];const ab=B.map((n,j)=>n-A[j]),ac=C.map((n,j)=>n-A[j]);let nx=ab[1]*ac[2]-ab[2]*ac[1],ny=ab[2]*ac[0]-ab[0]*ac[2],nz=ab[0]*ac[1]-ab[1]*ac[0];const norm=Math.hypot(nx,ny,nz)||1;nx/=norm;ny/=norm;nz/=norm;
   // The opaque body only draws outward-facing facets. Fins are two-sided.
   if(face.material==='body'&&nz*(39-z)-nx*x-ny*y<=0)continue;
   const shade=clamp(.25+.68*Math.max(0,nx*.28+ny*.84+nz*.43)+.12*Math.sin(phase*.42+z*.23+x*.13),.19,1);
   const isFin=face.material!=='body',a=isFin?(palette?.fin??[91,162,150]):(palette?.body??[179,218,191]),b=palette?.shadow??[22,79,99];const amount=(.40+.60*fog)*shade;
   ctx.fillStyle='rgb('+a.map((c,j)=>Math.round(b[j]+(c-b[j])*amount)).join(',')+')';
   contour(ctx,pts);ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.32;ctx.stroke();
  }
  if(detail&&fog>.22){for(const eye of mesh.eyes){const point=world(eye,false);if(point[2]<z)continue;const [px,py]=project(...point,w,h),radius=Math.max(.65,sc*Math.min(w*.90,h*1.65)/(39-z)*.035);ctx.beginPath();ctx.fillStyle='#badcd1';ctx.arc(px,py,radius*1.55,0,7);ctx.fill();ctx.beginPath();ctx.fillStyle='#08242a';ctx.arc(px,py,radius,0,7);ctx.fill();}}
 }
}
export function screenToWater(x,y,w,h){const f=Math.min(w*.90,h*1.65);return [(x-w*.5)*39/f,-(y-h*.49)*39/f,0]}
