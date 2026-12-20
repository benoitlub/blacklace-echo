import {Color,PerspectiveCamera,Quaternion,Scene,SRGBColorSpace,Vector3,WebGLRenderer} from 'three';
import {PackedSplats,SparkRenderer,SplatMesh} from '@sparkjsdev/spark';
import {alcoveAsset} from '../../public/grotte-splat/scene.mjs';

// A repeatable 3D test fixture: actual Gaussian primitives, not a reconstruction.
function testAlcove(){
 const packed=new PackedSplats({maxSplats:26000});
 const p=new Vector3(),s=new Vector3(),q=new Quaternion(),color=new Color();
 let seed=12768931;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const add=(x,y,z,rx,ry,rz,r,g,b,alpha=1)=>{
  p.set(x,y,z);s.set(rx,ry,rz);color.setRGB(r,g,b);
  packed.pushSplat(p,s,q,alpha,color);
 };
 const spread=(n,fn)=>{for(let i=0;i<n;i++)fn(rand(),rand(),rand());};
 const rock=(x,y,z)=>.56+.21*Math.sin(x*5+y*3)*Math.sin(z*5)+.28*rand();
 const stone=(x,y,z,sz)=>{
  const t=rock(x,y,z),warm=Math.max(0,1-Math.hypot((x+.85)*.65,(y-1.6)*.55,(z+6.5)*.49));
  add(x,y,z,sz*(.7+rand()*.4),sz*(.7+rand()*.4),sz,.11*t+.54*warm,.18*t+.22*warm,.21*t+.061*warm,.97);
 };
 // Arched side walls and a dark ceiling.
 spread(3700,(a,b,c)=>{
  const z=1.8-10*a,t=b*Math.PI;
  const r=3+Math.sin(z*.9)*.22+Math.sin(t*21+z*2)*.11+.15*c;
  stone(r*Math.cos(t),.1+r*Math.sin(t),z,.072);
 });
 // Far alcove and ceiling inside the recess.
 spread(3300,(a,b,c)=>{
  const x=(a-.5)*6.3,y=b*3.4,z=-7.65+.15*Math.sin(x*8+y*2)+c*.11;
  if(y<3.12-.25*x*x)stone(x,y,z,.056);
 });
 spread(2500,(a,b,c)=>{
  const x=(a-.5)*6.2,z=2-10*b,y=(c-.5)*.16+Math.sin(z*2.7+x*4)*.03;
  if(x>.95&&z<-2){const tint=rand();add(x,y+.10,z,.082,.021,.085,.023+tint*.07,.23+tint*.18,.28+tint*.21,.91);}
  else stone(x,y,z,.075);
 });
 // Opaque foreground pillar. Its screen position changes against the far wall.
 spread(3700,(a,b,c)=>{
  const t=a*6.283,y=b*3.45,r=.57+.095*Math.sin(y*4+t*3)+.075*c;
  const k=.48+rand()*.31;
  add(.03+r*Math.cos(t),y,-1.92+r*Math.sin(t),.072,.083,.073,.052*k,.109*k,.13*k);
 });
 // Engraving on the far wall: an amber spiral with a rim.
 for(let i=0;i<460;i++){
  const t=i/460*4.85*Math.PI,r=.022+.59*i/460; 
  add(.055+Math.cos(t)*r,1.56+Math.sin(t)*r,-7.16,.024,.024,.025,1,.56,.14,.97);
 }
 for(let i=0;i<230;i++){
  const t=i/230*6.283;
  add(.055+Math.cos(t)*.67,1.56+Math.sin(t)*.67,-7.20,.021,.021,.022,.78,.34,.06,.94);
 }
 spread(230,(a,b,c)=>{add(-1.36+(a-.5)*.60,.14+b*.28,-6.78+(c-.5)*.5,.035,.038,.033,.98,.17+.39*a,.03,.87);});
 return packed;
}
export async function start(host,onLost){
 let renderer,spark,mesh,observer;
 const canvas=document.createElement('canvas');
 const scene=new Scene();scene.background=new Color('#081215');
 const camera=new PerspectiveCamera(60,1,.12,35);
 const context=canvas.getContext('webgl2',{antialias:false,alpha:false});
 if(!context)throw new Error('WebGL2 indisponible');
 let disposed=false,frame=0,x=0,y=0,targetX=0,targetY=0,paintUntil=0,lastPaint=0;
 function dispose(){
  if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();
  canvas.removeEventListener('webglcontextlost',lost);
  mesh?.dispose();scene.clear();spark?.dispose();renderer?.dispose();canvas.remove();
 }
 function lost(event){event.preventDefault();onLost();}
 function request(ms=280){
  if(disposed)return;paintUntil=Math.max(paintUntil,performance.now()+ms);
  if(!frame)frame=requestAnimationFrame(draw);
 }
 function draw(now){
  frame=0;if(disposed)return;
  const blend=lastPaint?1-Math.exp(-Math.max(16,now-lastPaint)/62):1;lastPaint=now;
  x+=(targetX-x)*blend;y+=(targetY-y)*blend;
  if(Math.abs(targetX-x)<.004)x=targetX;if(Math.abs(targetY-y)<.004)y=targetY;
  camera.position.set(x,1.58+y,1.88);
  camera.lookAt(.02,1.54,-6.6);
  renderer.render(scene,camera);
  if(now<paintUntil&&(x!==targetX||y!==targetY)&&!frame)frame=requestAnimationFrame(draw);
 }
 try{
  renderer=new WebGLRenderer({canvas,context,antialias:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));
  renderer.outputColorSpace=SRGBColorSpace;
  spark=new SparkRenderer({renderer,onDirty:()=>{if(!disposed&&!frame)frame=requestAnimationFrame(draw);}});scene.add(spark);
  let source; if(alcoveAsset!==null){source=new URL(alcoveAsset,document.baseURI);if(source.origin!==location.origin||!source.pathname.startsWith(new URL('.',document.baseURI).pathname)||!/\.(spz|ply|splat)$/.test(source.pathname))throw new Error('Fichier Gaussian local attendu');}
  mesh=new SplatMesh(source?{url:source.href}:{packedSplats:testAlcove()});
  scene.add(mesh);await mesh.initialized;
  host.prepend(canvas);
  function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h||disposed)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request(450);}
  observer=new ResizeObserver(resize);observer.observe(host);resize();
  canvas.addEventListener('webglcontextlost',lost);
  return {look(nx,ny,instant=false){targetX=nx*1.52;targetY=ny*.28;if(instant){x=targetX;y=targetY;}request();},dispose};
 }catch(error){dispose();throw error;}
}
