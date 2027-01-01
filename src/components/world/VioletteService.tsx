import {useEffect,useRef,useState} from 'react';
import {OCCLUSIONS,VIOLETTE_WIDTH,VIOLETTE_HEIGHT,VIOLETTE_ATLAS_SIZE,SERVICE_DURATION,paintViolette,violetteAt} from './violette-service.mjs';
import '@/styles/violette-service.css';

/** A local authored scene, not a Sherlock presence or conversation. */
export default function VioletteService({served,night,onReady}:{served:boolean;night:boolean;onReady:(ready:boolean)=>void}){
 const ref=useRef<HTMLCanvasElement>(null);
 const [atlas,setAtlas]=useState<HTMLImageElement|null>(null);
 useEffect(()=>{
  let alive=true;
  const image=new Image();image.src=`${import.meta.env.BASE_URL}assets/rotas/violette-service.webp`;
  void image.decode().then(()=>{if(alive&&image.naturalWidth===VIOLETTE_ATLAS_SIZE[0]&&image.naturalHeight===VIOLETTE_ATLAS_SIZE[1])setAtlas(image)}).catch(()=>{/* Original tea scene is the fallback. */});
  return()=>{alive=false;onReady(false)};
 },[onReady]);
 useEffect(()=>{
  const out=ref.current,ctx=out?.getContext('2d');if(!out||!ctx||!atlas)return;
  let paths:Record<string,Path2D>;
  try{paths=Object.fromEntries(Object.entries(OCCLUSIONS).map(([name,d])=>[name,new Path2D(d)]));}catch{return;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let alive=true,raf=0,elapsed=0,last:number|undefined;
  const draw=()=>{
   if(!alive)return;
   if(served&&reduced.matches)elapsed=SERVICE_DURATION;
   const sample=violetteAt(elapsed,{reduced:reduced.matches,served});
   paintViolette(ctx,atlas,paths,sample);
   out.dataset.violetteStage=sample.stage;out.dataset.violettePose=String(sample.pose);out.dataset.violetteX=String(sample.x);
   out.dataset.violetteReady='true';
  };
  const stop=()=>{cancelAnimationFrame(raf);raf=0;last=undefined};
  const frame=(now:number)=>{
   raf=0;if(!alive||document.hidden)return;
   if(last!==undefined){const dt=now-last;if(dt<33){raf=requestAnimationFrame(frame);return;}elapsed=Math.min(SERVICE_DURATION,elapsed+dt/1000);}
   last=now;draw();
   if(served&&elapsed<SERVICE_DURATION&&!reduced.matches)raf=requestAnimationFrame(frame);
  };
  const resume=()=>{stop();if(!alive)return;if(reduced.matches&&served)elapsed=SERVICE_DURATION;draw();if(served&&elapsed<SERVICE_DURATION&&!document.hidden)raf=requestAnimationFrame(frame)};
  const visibility=()=>{if(document.hidden)stop();else resume()};
  try{resume();onReady(true);}catch{delete out.dataset.violetteReady;onReady(false);stop();return;}
  document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',resume);
  return()=>{alive=false;stop();document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',resume);delete out.dataset.violetteReady;};
 },[atlas,served,onReady]);
 return <canvas ref={ref} className="rv-scene rv-violette-service" width={VIOLETTE_WIDTH} height={VIOLETTE_HEIGHT} data-violette-night={night} aria-hidden="true"/>;
}
