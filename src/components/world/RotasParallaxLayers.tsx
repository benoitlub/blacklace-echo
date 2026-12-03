import {decodeDepthLabels,extendPlaneEdges} from '@/data/rotasDepth';
import {useEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import type {RotasSceneId} from '@/data/rotasLighting';
const OUTSIDE=new Set(['square','tea','market','stairs','coast','shop']);
const NAMES=['ciel','arrière-plan','architecture','rues et terrasses','avant-plan'];
const SPEEDS=[-.8,-2,0,3,7];
function load(url:string){return new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=url})}
export default function RotasParallaxLayers({scene,src,night,onReady}:{scene:RotasSceneId;src:string;night:boolean;onReady:(ready:boolean)=>void}){
 const root=useRef<HTMLDivElement>(null),[ready,setReady]=useState(false);
 const base=import.meta.env.BASE_URL+'assets/rotas/';
 const distant=base+(night?'distant-night.webp':'distant-day.webp');
 useEffect(()=>{
  if(!OUTSIDE.has(scene))return;
  let alive=true;onReady(false);setReady(false);
  void Promise.all([load(src),load(base+'depth/'+scene+'.webp'),load(distant)]).then(([image,matte,far])=>{
   if(!alive||!root.current)return;
   const factor=Math.min(1,1600/image.height),w=Math.round(image.width*factor),h=Math.round(image.height*factor);
   const work=document.createElement('canvas');work.width=w;work.height=h;const context=work.getContext('2d',{willReadFrequently:true});if(!context)return;
   context.drawImage(image,0,0,w,h);const pixels=context.getImageData(0,0,w,h);
   const small=document.createElement('canvas');small.width=Math.min(1024,image.width);small.height=Math.max(1,Math.round(h/w*small.width));const sc=small.getContext('2d',{willReadFrequently:true});if(!sc)return;
   sc.drawImage(matte,0,0,small.width,small.height);const labels=sc.getImageData(0,0,small.width,small.height).data;
   const ids=decodeDepthLabels(labels,small.width,small.height);
   const buffers=[1,2,3,4].map(()=>new ImageData(w,h)),nonSky=new ImageData(w,h),fullIds=new Uint8Array(w*h);
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=(y*w+x)*4,id=ids[Math.min(small.height-1,Math.floor(y/h*small.height))*small.width+Math.min(small.width-1,Math.floor(x/w*small.width))];
    fullIds[y*w+x]=id;if(!id)continue;const data=buffers[id-1].data;
    data[p]=pixels.data[p];data[p+1]=pixels.data[p+1];data[p+2]=pixels.data[p+2];data[p+3]=255;nonSky.data[p+3]=255;
   }
   extendPlaneEdges(buffers[1].data,fullIds,w,h,2);extendPlaneEdges(buffers[2].data,fullIds,w,h,3);
   const canvases=[...root.current.querySelectorAll('canvas')];
   canvases.forEach((canvas,index)=>{
    canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)return;
    if(index===0){
     // Fill revealed areas with a reconstructed rear landscape, never a repeated house.
     ctx.drawImage(far,0,0,w,h);context.putImageData(nonSky,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(work,0,0);ctx.globalCompositeOperation='source-over';
     context.putImageData(buffers[0],0,0);ctx.drawImage(work,0,0);
    }else ctx.putImageData(buffers[index],0,0);
   });
   work.width=small.width=0;
   if(alive){setReady(true);onReady(true)}
  }).catch(()=>{if(alive){setReady(false);onReady(false)}});
  return()=>{alive=false;root.current?.querySelectorAll('canvas').forEach(canvas=>{canvas.width=0;canvas.height=0})};
 },[scene,src,night,distant,base,onReady]);
 if(!OUTSIDE.has(scene))return null;
 return <div ref={root} className={`rv-five-planes ${night?'is-night':''}`} aria-hidden="true" data-scene={scene} data-background-src={distant} style={{opacity:ready?1:0}}>
  {NAMES.map((name,i)=><div key={name} data-parallax-plane={i} data-plane-name={name} className={`rv-parallax-plane rv-parallax-plane-${i}`} style={{'--plane-speed':SPEEDS[i]} as CSSProperties}>{i>0&&<canvas/>}</div>)}
 </div>;
}
