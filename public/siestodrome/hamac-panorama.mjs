import {mountPanorama180} from './panorama180.mjs';
import {paintClouds} from '../island-clouds.js';
import {createNoaEffects} from './siestodrome-living.js?v=v42-panorama-life';
import {createButterflies} from '../procedural-life/habitats.mjs';

// Coordinates calibrated against the actual 1536x1024 master at half scale.
// The islands of sky, ocean and pool do not overlap the cliffs or the hammock.
const profile=Object.freeze({
 width:768,height:512,horizon:295,clouds:false,skyWarp:false,
 sky:[[[251,191],[282,198],[304,203],[345,221],[368,218],[391,207],[419,206],[444,219],[469,211],[481,219],[500,209],[520,206],[542,194],[574,193],[594,205],[614,215],[628,239],[615,273],[595,291],[356,292],[333,266],[308,247],[286,221]]],
 sea:[[[359,298],[617,297],[612,311],[603,327],[591,340],[582,353],[559,357],[544,348],[518,343],[497,335],[469,329],[438,324],[419,328],[400,328],[385,327],[369,331],[355,324],[346,310]],
 [[525,355],[543,345],[562,350],[566,361],[552,370],[535,363]]],
 pool:[[[179,366],[211,359],[224,354],[238,358],[253,351],[277,353],[311,356],[346,361],[376,368],[399,372],[414,382],[413,395],[400,406],[388,419],[383,425],[365,425],[349,424],[331,419],[313,420],[300,414],[282,411],[265,405],[259,390],[243,383],[218,380],[201,378],[185,377]]],
 net:[[[0,489],[768,489],[768,511],[0,511]]],
 flight:{x:481,y:259,rx:75,ry:19}
});
const habitats=[{x:91,y:284,rx:26,ry:26},{x:112,y:345,rx:22,ry:25},{x:264,y:330,rx:16,ry:14},{x:686,y:371,rx:30,ry:28}];
// The exact same front and cloud mask as panorama v1 are preserved. Other
// life is drawn into the same equirectangular atlas, BEFORE projection.
export async function createHammockPanorama(canvas){
 const texture=new Image();texture.src=new URL('./hamac-panorama.webp',import.meta.url).href;await texture.decode();
 const W=profile.width,H=profile.height,make=()=>Object.assign(document.createElement('canvas'),{width:W,height:H});
 const base=make(),life=make(),skyMask=make(),cloudLayer=make(),butterflyLayer=make(),layer=make();
 const bg=base.getContext('2d',{willReadFrequently:true}),mask=skyMask.getContext('2d',{willReadFrequently:true}),cg=cloudLayer.getContext('2d'),bf=butterflyLayer.getContext('2d',{willReadFrequently:true}),g=layer.getContext('2d');
 bg.drawImage(texture,0,0,W,H);mask.drawImage(base,0,0);const data=mask.getImageData(0,0,W,H);
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,[r,bg,b]=[data.data[i],data.data[i+1],data.data[i+2]];
  const sky=ease((b-bg-4)/18)*ease((bg-r-7)/24)*ease((b-130)/75);
  data.data[i+3]=Math.round(255*sky*ease((H*.575-y)/10));
 }
 mask.putImageData(data,0,0);
 const effects=createNoaEffects(base,life,profile),butterflies=createButterflies(habitats);
 const camera=mountPanorama180({canvas,texture,overlay:layer,vertical:[-64,86],initial:{yaw:0,pitch:-12}});
 const qa=new URLSearchParams(location.search).get('qa')==='1';
 let last=-Infinity,lastCloud=-Infinity,lastProbe=-Infinity;
 if(qa)canvas.dataset.lifeMasks=JSON.stringify(effects.counts);
 return {...camera,drawFrame(t,clocks,motion,swayYaw,swayRoll,phase=0,rocking=false){
  canvas.dataset.sky=clocks.front.sky;canvas.dataset.iris=String(clocks.front.iris);
  const refresh=motion?(last===Infinity||t-last>=66):last!==Infinity;
  if(refresh){
   g.clearRect(0,0,W,H);
   if(motion){
    if(t-lastCloud>=100){
     cg.clearRect(0,0,W,H);paintClouds(cg,clocks.cloud,[0,1,.46,.40],false,clocks.front);
     cg.globalCompositeOperation='destination-in';cg.drawImage(skyMask,0,0);cg.globalCompositeOperation='source-over';lastCloud=t;
    }
    effects.draw(clocks,phase,rocking,true);
    bf.clearRect(0,0,W,H);butterflies.draw(bf,clocks.wind);
    g.drawImage(cloudLayer,0,0);g.drawImage(life,0,0);g.drawImage(butterflyLayer,0,0);
    canvas.dataset.lifeFrame='living';
    if(qa){
     canvas.dataset.lifeDelta=life.dataset.qaDelta??'{}';canvas.dataset.flightPixels=life.dataset.qaFlightPixels??'0';
     if(t-lastProbe>=300){
      let count=0;for(const {x,y,rx,ry} of habitats){
       const a=bf.getImageData(x-rx-14,y-ry-14,2*rx+28,2*ry+28).data;
       for(let i=3;i<a.length;i+=4)if(a[i]>8)count++;
      }
      canvas.dataset.butterflyPixels=String(count);lastProbe=t;
     }
    }
   }else{
    effects.clear();cg.clearRect(0,0,W,H);bf.clearRect(0,0,W,H);lastCloud=-Infinity;lastProbe=-Infinity;
    canvas.dataset.lifeFrame='static';delete canvas.dataset.lifeDelta;delete canvas.dataset.flightPixels;delete canvas.dataset.butterflyPixels;
   }
   last=motion?t:Infinity;
  }
  camera.draw({refreshOverlay:refresh,swayYaw,swayRoll});
 }};
}
