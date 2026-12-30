import {mountPanorama180} from './panorama180.mjs';
import {paintClouds} from '../island-clouds.js';

// The new master is a single generated scene. Its horizon at row 0.575 sets
// the approximate latitude calibration. No source views are stitched.
export async function createHammockPanorama(canvas){
 const texture=new Image();texture.src=new URL('./hamac-panorama.webp',import.meta.url).href;await texture.decode();
 const W=768,H=512,make=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
 const skyMask=make(),layer=make(),mask=skyMask.getContext('2d',{willReadFrequently:true}),g=layer.getContext('2d');
 mask.drawImage(texture,0,0,W,H);const data=mask.getImageData(0,0,W,H);
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,[r,bg,b]=[data.data[i],data.data[i+1],data.data[i+2]];
  const sky=ease((b-bg-4)/18)*ease((bg-r-7)/24)*ease((b-130)/75);
  data.data[i+3]=Math.round(255*sky*ease((H*.575-y)/10));
 }
 mask.putImageData(data,0,0);
 const camera=mountPanorama180({canvas,texture,overlay:layer,vertical:[-64,86],initial:{yaw:0,pitch:-12}});
 let last=-Infinity;
 return {...camera,drawFrame(t,clocks,motion,swayYaw,swayRoll){
   canvas.dataset.sky=clocks.front.sky;canvas.dataset.iris=String(clocks.front.iris);const refresh=t-last>=100||!motion&&last!==Infinity;
  if(refresh){g.clearRect(0,0,W,H);if(motion){paintClouds(g,clocks.cloud,[0,1,.46,.40],false,clocks.front);g.globalCompositeOperation='destination-in';g.drawImage(skyMask,0,0);g.globalCompositeOperation='source-over'}last=motion?t:Infinity}
  if(motion&&last===Infinity)last=-Infinity;
  camera.draw({refreshOverlay:refresh,swayYaw,swayRoll});
 }};
}
