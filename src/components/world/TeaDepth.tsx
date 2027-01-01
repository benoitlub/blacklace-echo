import {useEffect,useRef} from 'react';
import '@/styles/tea-depth.css';

// Native coordinate plane shared by the two registered 1672×941 masters.
// Masks are deliberately conservative around the arch, masonry, flowers and door.
const W=1672,H=941;
export const TEA_FAR_APERTURES=[
 'M 116 255 Q 164 203 194 255 Q 212 285 212 344 L 207 391 L 176 414 L 118 393 Z',
 'M 321 278 Q 343 215 375 226 Q 398 238 411 287 L 410 397 L 389 417 L 322 414 Z',
 'M 814 541 L 814 350 Q 818 274 854 241 Q 899 211 941 239 Q 985 273 996 336 L 997 445 L 982 453 L 963 475 L 955 516 L 963 551 L 980 566 L 826 568 Z',
];
const FAR_RECTS=[[92,190,135,245],[306,203,119,229],[799,210,215,373]] as const;
const NEAR_RECTS=[[0,380,168,561],[1520,510,152,431]] as const;
const SHELF_RECT=[1460,270,205,170] as const;
type Rect=readonly [number,number,number,number];
const SHELF='M 1474 297 L 1626 283 L 1645 311 L 1645 415 L 1474 422 Z';
// Close plants at the picture edges, separate from the immovable table/cup plane.
// The polygons trace their outer silhouettes; a small edge repair covers the revealed strip.
const NEAR=[
 'M 0 399 Q 23 399 40 410 L 82 389 L 120 400 L 137 419 L 108 450 L 128 469 L 110 486 L 82 499 L 92 520 L 101 548 L 116 568 L 108 590 L 124 612 L 108 637 L 101 665 L 126 685 L 153 723 L 141 750 L 92 749 L 84 770 L 105 798 L 115 837 L 100 882 L 88 941 L 0 941 Z',
 'M 1672 520 L 1649 522 L 1624 531 L 1612 541 L 1580 547 L 1564 568 L 1549 575 L 1535 596 L 1530 623 L 1553 647 L 1570 652 L 1566 682 L 1545 711 L 1555 741 L 1539 761 L 1557 787 L 1563 820 L 1568 857 L 1588 891 L 1580 941 L 1672 941 Z',
];
const limit=(v:number)=>Math.max(-1,Math.min(1,Number.isFinite(v)?v:0));
export function teaOffsets(x:number,y:number){return {far:[-18*limit(x),-10*limit(y)],middle:[-5*limit(x),-3*limit(y)],near:[6*limit(x),4*limit(y)],table:[0,0]} as const;}
export function orientTeaTilt(beta:number,gamma:number,neutral:{beta:number;gamma:number},angle:number){
 const dx=gamma-neutral.gamma,dy=beta-neutral.beta,a=angle*Math.PI/180;
 return [limit((dx*Math.cos(a)+dy*Math.sin(a))/18),limit((dy*Math.cos(a)-dx*Math.sin(a))/18)] as const;
}
function canvas(w=W,h=H){const el=document.createElement('canvas');el.width=w;el.height=h;return el;}
function paths(items:string[]){const result=new Path2D();for(const d of items)result.addPath(new Path2D(d));return result;}
function mask(items:string[],soft=0,rect:Rect=[0,0,W,H]){const [x,y,w,h]=rect,c=canvas(w,h),ctx=c.getContext('2d')!;ctx.translate(-x,-y);ctx.fillStyle='white';if(soft)ctx.filter=`blur(${soft}px)`;ctx.fill(paths(items));return c;}
function layer(src:CanvasImageSource,m:HTMLCanvasElement){const c=canvas(),ctx=c.getContext('2d')!;ctx.drawImage(src,0,0,W,H);ctx.globalCompositeOperation='destination-in';ctx.drawImage(m,0,0);return c;}
// At most 12 native pixels of background are needed by the 6×4px near shift.
// Propagate the nearest actual neighbouring source colour into that band only;
// do not invent a hidden room or reconstruct a missing master.
function repairNear(src:HTMLImageElement,m:HTMLCanvasElement){
 const c=canvas(),ctx=c.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(src,0,0,W,H);
 const art=ctx.getImageData(0,0,W,H),a=m.getContext('2d',{willReadFrequently:true})!.getImageData(0,0,W,H).data;
 const n=W*H,distance=new Uint8Array(n),origins=new Int32Array(n),queue=new Int32Array(n);let head=0,end=0;
 function queuePixel(i:number,source:number,d:number){distance[i]=d;origins[i]=source;queue[end++]=i;}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(a[4*i+3]<32)continue;const outside=[x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1].find(j=>j>=0&&a[4*j+3]<32);if(outside!==undefined)queuePixel(i,outside,1);}
 while(head<end){const i=queue[head++],d=distance[i],j=origins[i];for(let k=0;k<4;k++)art.data[4*i+k]=art.data[4*j+k];if(d>=12)continue;const x=i%W,y=(i-x)/W;for(const k of [x>0?i-1:-1,x<W-1?i+1:-1,y>0?i-W:-1,y<H-1?i+W:-1])if(k>=0&&!distance[k]&&a[k*4+3]>=32)queuePixel(k,j,d+1);}
 ctx.putImageData(art,0,0);return c;
}
function load(url:string){const img=new Image();img.src=url;return img.decode().then(()=>img)}

/** A local, read-only compositor. No permission prompts, service calls or visit changes. */
export default function TeaDepth({art}:{art:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const out=ref.current,viewport=out?.closest<HTMLElement>('.rv-viewport');if(!out||!viewport)return;
  const ctx=out.getContext('2d',{alpha:false});if(!ctx)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let dead=false,raf=0,source:HTMLImageElement|undefined;
  let cleaned:HTMLCanvasElement|undefined,near:HTMLCanvasElement|undefined;let farMasks:HTMLCanvasElement[]=[],middleMask:HTMLCanvasElement|undefined,painted=false;
  const scratch=canvas(215,373),g=scratch.getContext('2d')!;
  let neutral:{beta:number;gamma:number}|undefined,tilt=[0,0] as readonly number[],lastPointer=0,previous=[NaN,NaN],current=[0,0],last=0;
  const reset=()=>{neutral=undefined;tilt=[0,0];previous=[NaN,NaN];};
  const pointer=()=>{lastPointer=performance.now();};
  const orientation=(e:DeviceOrientationEvent)=>{if(reduced.matches||e.beta===null||e.gamma===null||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;neutral??={beta:e.beta,gamma:e.gamma};tilt=orientTeaTilt(e.beta,e.gamma,neutral,screen.orientation?.angle||0);};
  function restore(img:CanvasImageSource,r:Rect){const [x,y,w,h]=r;ctx!.drawImage(img,x,y,w,h,x,y,w,h);}
  function shifted(img:HTMLImageElement,m:HTMLCanvasElement,r:Rect,dx:number,dy:number){const [x,y,w,h]=r;g.clearRect(0,0,scratch.width,scratch.height);g.globalCompositeOperation='source-over';g.drawImage(img,x-dx,y-dy,w,h,0,0,w,h);g.globalCompositeOperation='destination-in';g.drawImage(m,0,0);g.globalCompositeOperation='source-over';ctx!.drawImage(scratch,0,0,w,h,x,y,w,h);}
  function paint(x:number,y:number){if(!source)return;const o=teaOffsets(x,y),moving=Math.abs(x)+Math.abs(y)>.006&&!reduced.matches;
   if(!painted){ctx!.drawImage(source,0,0,W,H);painted=true;}
   // Only the moving regions are repainted, not a 1.6M-pixel full frame each tick.
   FAR_RECTS.forEach((rect,i)=>{restore(source!,rect);if(moving&&farMasks[i])shifted(source!,farMasks[i],rect,...o.far);});
   restore(source,SHELF_RECT);if(moving&&middleMask)shifted(source,middleMask,SHELF_RECT,...o.middle);
   for(const rect of NEAR_RECTS)restore(moving&&cleaned?cleaned:source,rect);
   if(moving&&near){for(const [x,y,w,h] of NEAR_RECTS){ctx!.save();ctx!.beginPath();ctx!.rect(x,y,w,h);ctx!.clip();ctx!.drawImage(near,x,y,w,h,x+o.near[0],y+o.near[1],w,h);ctx!.restore();}}
   out!.dataset.teaDepthReady='true';out!.dataset.teaDepthMotion=moving?'active':'still';out!.dataset.teaDepthOffsets=JSON.stringify(o);
  }
  function loop(t:number){if(dead)return;raf=requestAnimationFrame(loop);if(!source||document.hidden||t-last<33)return;last=t;
    const style=viewport!.style,lookX=style.getPropertyValue('--rv-look-x'),lookY=style.getPropertyValue('--rv-look-y');const hasLook=lookX!==''&&lookY!=='';
    const target=reduced.matches?[0,0]:hasLook?[limit(Number(lookX)),limit(Number(lookY))]:t-lastPointer>1000?tilt:[0,0];
    current=reduced.matches?[0,0]:current.map((v,i)=>Math.abs(v-target[i])<.007?target[i]:v+(target[i]-v)*.28);
    if(Math.abs(current[0]-previous[0])+Math.abs(current[1]-previous[1])>.005||!Number.isFinite(previous[0])){if(current[0]!==previous[0]||current[1]!==previous[1]||!out!.dataset.teaDepthReady){paint(current[0],current[1]);previous=[...current];}}
  }
  window.addEventListener('deviceorientation',orientation);window.addEventListener('orientationchange',reset);viewport.addEventListener('pointermove',pointer,{passive:true});reduced.addEventListener('change',reset);
  void load(art).then(img=>{if(dead||img.naturalWidth!==W||img.naturalHeight!==H)return;source=img;farMasks=TEA_FAR_APERTURES.map((path,i)=>mask([path],3,FAR_RECTS[i]));middleMask=mask([SHELF],3,SHELF_RECT);const nearMask=mask(NEAR);near=layer(img,nearMask);cleaned=repairNear(img,nearMask);
    if(dead)return;paint(0,0);raf=requestAnimationFrame(loop);
  }).catch(()=>{/* Original master remains visible */});
  return()=>{dead=true;cancelAnimationFrame(raf);window.removeEventListener('deviceorientation',orientation);window.removeEventListener('orientationchange',reset);viewport.removeEventListener('pointermove',pointer);reduced.removeEventListener('change',reset);delete out.dataset.teaDepthReady;};
 },[art]);
 return <canvas ref={ref} className="rv-scene rv-tea-depth" width={W} height={H} aria-hidden="true"/>;
}
