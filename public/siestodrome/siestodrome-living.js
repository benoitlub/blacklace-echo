import {createButterflies} from '../procedural-life/habitats.mjs';
import {paintClouds} from '../island-clouds.js';

// The overhead opening is threaded with fine leaves. Only the blue daylight
// behind them should receive clouds. Never advect these branch pixels.
function cloudMask(w,h,source,profile,sky){
 const mask=canvas(w,h),g=mask.getContext('2d'),image=g.createImageData(w,h);
 for(let i=0;i<w*h;i++){
  const p=i*4;
  if(profile.canopy){
   const r=source[p],green=source[p+1],b=source[p+2];
   image.data[p+3]=255*smooth((b-green-5)/26)*smooth((green-r-4)/28)*smooth((b-105)/75);
  }else{
   image.data[p+3]=255*smooth(sky.dist[i]/12);
  }
 }
 g.putImageData(image,0,0);
 return mask;
}
// Native-pixel 2.5D treatment derived from the verified loft pilot.
// No texture is invented behind occlusions. Source and animated layer share
// one camera transform; all movement is bounded by the local mask clearance.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const names=['sky','sea','pool','net'];
// V4.1: distant calm swell, finer close pool ripples. Keep silhouettes,
// light source, masks and the bird flight clock untouched.
export const waterTuning=Object.freeze({
 sea:Object.freeze({clockRate:.44,phaseRate:2.8,x1:.55,x2:.40,yBase:.65,yNear:1.35,crestBase:22,crestNear:10}),
 pool:Object.freeze({ax:.116,ay:.176,bx:.054,by:.158,dx1:1.02,dx2:.53,dy1:1.2,dy2:.50,light:25})
});
const seaTune=waterTuning.sea,poolTune=waterTuning.pool;
function makeMask(w,h,polys,source,name){
 const c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='white';g.filter='blur(.8px)';
 for(const points of polys){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
 g.filter='none';g.resetTransform();
 const data=g.getImageData(0,0,w,h),a=data.data;
 if(name!=='net')for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;
   const r=source[i],gr=source[i+1],b=source[i+2];
   // In addition to the hand-calibrated silhouette, keep pale clouds/foam
   // and blue water, not yellow vegetation, rope, timber or rock.
   const blue=smooth((b-r+4)/30)*smooth((Math.max(gr,b)-r+3)/24);
   const white=smooth((Math.min(r,gr,b)-145)/46)*smooth((b-r+13)/18);
   a[i+3]=Math.round(a[i+3]*Math.max(blue,white));
 }
 g.putImageData(data,0,0);
 return {canvas:c,alpha:a};
}
function clearance(a,w,h){
 const dist=new Uint16Array(w*h);
 for(let i=0;i<dist.length;i++)dist[i]=a[i*4+3]>220?65535:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;dist[i]=Math.min(dist[i],x?dist[i-1]+1:0,y?dist[i-w]+1:0);
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
  const i=y*w+x;dist[i]=Math.min(dist[i],x<w-1?dist[i+1]+1:0,y<h-1?dist[i+w]+1:0);
 }
 return dist;
}
function sample(source,w,h,x,y,u,v,limit,output,p,blend=1){
 const dist=Math.hypot(u,v);if(dist>limit){const f=limit/dist;u*=f;v*=f;}
 const sx=clamp(x-u,0,w-2),sy=clamp(y-v,0,h-2),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
 const a=(iy*w+ix)*4,b=a+4,k=a+w*4,l=k+4;
 for(let j=0;j<3;j++){
  const rgb=(source[a+j]*(1-fx)+source[b+j]*fx)*(1-fy)+(source[k+j]*(1-fx)+source[l+j]*fx)*fy;
  output[p+j]=output[p+j]*(1-blend)+rgb*blend;
 }
}
function gull(g,x,y,scale,bank,wing,alpha){
 g.save();g.translate(x,y);g.rotate(bank);g.scale(scale,scale);g.globalAlpha=alpha;g.fillStyle='#213845';
 g.beginPath();g.moveTo(-.5,1.3);g.bezierCurveTo(-3,0,-6,-2-wing,-10,-1.7-wing);g.bezierCurveTo(-7,-3.3-wing,-3,-3,-.25,-.6);
 g.bezierCurveTo(3,-2.8,7,-2.8-wing,10,-1.1-wing);g.bezierCurveTo(6,-1.8-wing,3,.0,.55,1.2);g.lineTo(1.05,3);g.lineTo(-1.25,2.1);g.closePath();g.fill();
 g.fillStyle='#b9c9c3';g.fillRect(-.65,-.25,1.3,1);g.restore();
}
function flyingSquirrel(g,x,y,scale,bank,alpha){
 // Fictional far-distance glider silhouette: no mechanical construction.
 g.save();g.translate(x,y);g.rotate(bank);g.scale(scale,scale);g.globalAlpha=alpha;
 g.fillStyle='#855e42';g.beginPath();g.moveTo(6,0);g.quadraticCurveTo(3,-2.4,2,-1.2);g.lineTo(-3,-4.5);g.quadraticCurveTo(-1,-1.5,-4,1.2);g.lineTo(1,4.1);g.quadraticCurveTo(2,1.4,6,0);g.fill();
 g.strokeStyle='#6b4935';g.lineCap='round';g.lineWidth=1.6;g.beginPath();g.moveTo(-3,1.5);g.bezierCurveTo(-7,2.4,-9,4.8,-12,.2);g.stroke();
 g.fillStyle='#e7c186';g.beginPath();g.arc(4,-.7,.7,0,Math.PI*2);g.fill();g.restore();
}
export function createNoaEffects(base,overlay,profile){
 const w=profile.width,h=profile.height;
 if(base.width!==w||base.height!==h)throw Error('Master / mask mismatch');
 overlay.width=w;overlay.height=h;
 const g=overlay.getContext('2d',{willReadFrequently:true});
 const source=base.getContext('2d').getImageData(0,0,w,h).data;
 const out=g.createImageData(w,h),masks={},active={};let counts={};
 for(const n of names){
  const polys=profile[n]??[];if(!polys.length){counts[n]=0;continue;}
  const mask=makeMask(w,h,polys,source,n);masks[n]=mask;
  const d=clearance(mask.alpha,w,h),indices=[];
  for(let i=0;i<w*h;i++)if(mask.alpha[i*4+3]>20)indices.push(i);
  active[n]={indices:Int32Array.from(indices),dist:d};counts[n]=indices.length;
  if(indices.length<200)throw Error('Calibrated mask unexpectedly empty: '+n);
 }
 for(const key of ['frame','qaDelta','qaFlightPixels','clock','squirrel'])delete overlay.dataset[key];
 overlay.dataset.ready='true';overlay.dataset.masks=JSON.stringify(counts);
 const butterflies=profile.butterflies?createButterflies(profile.butterflies):null;
 const opening=profile.clouds!==false&&(profile.canopy||active.sky)?cloudMask(w,h,source,profile,active.sky):null;
 const layout=profile.canopy?[0,1,.43,.85]:profile.flight?.x<300?
   [-.02,.68,.212,.38]:[.32,.64,(profile.horizon-56)/h,.246];
 const flight=canvas(w,h),fg=flight.getContext('2d',{willReadFrequently:true});
 const qa=new URLSearchParams(location.search).get('qa')==='1';if(qa)overlay.dataset.qaWaterTuning=JSON.stringify(waterTuning);let previous=null,probeClock=-Infinity;
 function drawClouds(t,front){
  if(!opening)return;
  fg.clearRect(0,0,w,h);
  paintClouds(fg,t,layout,false,front);
  fg.globalCompositeOperation='destination-in';
  fg.drawImage(opening,0,0);
  fg.globalCompositeOperation='source-over';
  g.drawImage(flight,0,0);
 }
 function drawFlights(t){
  if(!profile.flight||!masks.sky)return;
  const f=profile.flight;fg.clearRect(0,0,w,h);
  for(let i=0;i<3;i++){
   const a=t*.22+i*1.98, x=f.x+Math.sin(a)*f.rx*(1-i*.17),y=f.y+Math.cos(a)*f.ry*(.9-i*.12)-i*8;
   // Thermal spiral, bank changes gradually, long gliding intervals.
   const flap=Math.sin(t*5+i*2)*Math.pow(Math.max(0,Math.sin(t*.72+i)),8)*.9;
   gull(fg,x,y,.53+i*.085,Math.sin(a)*.35,flap,.75);
  }
  const p=((t+2)%28)/28;
  if(p>.20&&p<.48){
   const u=(p-.20)/.28,alpha=Math.sin(u*Math.PI)*.82;
   flyingSquirrel(fg,f.x-f.rx*1.1+u*f.rx*2.35,f.y-14-Math.sin(u*Math.PI)*32,.67,Math.sin(u*Math.PI-1.6)*.17,alpha);
  }
  fg.globalCompositeOperation='destination-in';fg.drawImage(masks.sky.canvas,0,0);fg.globalCompositeOperation='source-over';g.drawImage(flight,0,0);
  if(qa){const a=fg.getImageData(0,0,w,h).data;let pixels=0;for(let i=3;i<a.length;i+=4)if(a[i]>8)pixels++;overlay.dataset.qaFlightPixels=String(pixels);}
 }
 function sun(t){if(!profile.sun)return;const {x,y,r}=profile.sun,grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(255,230,167,'+(.018+.028*(.5+.5*Math.sin(t*.66)))+')');grad.addColorStop(1,'rgba(255,230,167,0)');g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);}
 function draw(clocks,phase,rocking,animate=true){
  if(!animate){g.clearRect(0,0,w,h);overlay.dataset.frame='static';delete overlay.dataset.qaDelta;delete overlay.dataset.qaFlightPixels;return;}
  const d=out.data;d.fill(0);
  overlay.dataset.sky=clocks.front?.sky??'alize';
  const cphase=((clocks.cloud/9)%1+1)%1,other=(cphase+.5)%1,cloudA=(cphase-.5)*18,cloudB=(other-.5)*18,blend=smooth(1-Math.abs(2*cphase-1));
  for(const name of names){const layer=active[name], mask=masks[name]?.alpha;if(!layer||!mask||name==='net'&&!rocking||name==='sky'&&profile.skyWarp===false)continue;
   const {indices,dist}=layer;
   for(let n=0;n<indices.length;n++){
    const i=indices[n],p=i*4,x=i%w,y=(i-x)/w,fade=smooth(dist[i]/(name==='sky'?24:17)),limit=Math.max(0,dist[i]-2)*.60;
    d[p+3]=mask[p+3];d[p]=source[p];d[p+1]=source[p+1];d[p+2]=source[p+2];
    if(name==='sky'){
     sample(source,w,h,x,y,cloudB*fade,0,limit,d,p);
     sample(source,w,h,x,y,cloudA*fade,0,limit,d,p,blend);
    }else if(name==='sea'){
     const near=clamp((y-(profile.horizon??210))/160,0,1);
     // Phase advances toward greater y, with wider spacing in foreground.
     // Modulate real highlights and foam rather than draw bars over the sea.
     const band=(y-(profile.horizon??210))*.22/(1+near*.5)-clocks.sea*seaTune.phaseRate+Math.sin(x*.024)*.85+Math.sin(x*.009+y*.04)*.35;
     const a=Math.sin(band),b=Math.sin(band*.8+.6);
     sample(source,w,h,x,y,(a*seaTune.x1+b*seaTune.x2)*fade,(seaTune.yBase+near*seaTune.yNear)*a*fade,limit,d,p);
     const lum=(d[p]+d[p+1]+d[p+2])/765,crest=(Math.max(0,Math.cos(band))**8)*(.44+.56*(.5+.5*Math.sin(x*.081+y*.21)))*(.23+.77*lum)*fade*(seaTune.crestBase+near*seaTune.crestNear);
     d[p]=Math.min(255,d[p]+crest*.56);d[p+1]=Math.min(255,d[p+1]+crest*.95);d[p+2]=Math.min(255,d[p+2]+crest);
    }else if(name==='pool'){
     const a=x*poolTune.ax+y*poolTune.ay-clocks.pool*2.0+Math.sin(x*.031-y*.025)*.8,b=x*poolTune.bx-y*poolTune.by+clocks.pool*1.45;
     sample(source,w,h,x,y,(Math.sin(a)*poolTune.dx1+Math.sin(b)*poolTune.dx2)*fade,(Math.cos(b)*poolTune.dy1+Math.sin(a)*poolTune.dy2)*fade,limit,d,p);
     const light=(Math.max(0,Math.cos(a)*Math.cos(b))**5)*fade*(.2+.8*(d[p]+d[p+1]+d[p+2])/765)*poolTune.light;
     d[p]=Math.min(255,d[p]+light*.67);d[p+1]=Math.min(255,d[p+1]+light);d[p+2]=Math.min(255,d[p+2]+light*.92);
    }else{
     // First-person rope/mesh remains aligned with the reclining viewer;
     // a tiny phase-delayed flex distinguishes it from the far camera swing.
     const a=phase-y*.0035,xs=Math.sin(a)*2.65*fade,ys=(Math.cos(a*1.02+x*.006)*.85+Math.sin(a)*.6)*fade;
     sample(source,w,h,x,y,xs,ys,limit,d,p);
    }
   }
  }
  if(qa&&clocks.wind-probeClock>=.8){
   if(previous){const changes={};for(const name of names){let n=0;for(const i of active[name]?.indices??[]){const p=i*4;if(Math.abs(d[p]-previous[p])+Math.abs(d[p+1]-previous[p+1])+Math.abs(d[p+2]-previous[p+2])>2)n++;}changes[name]=n;}
    overlay.dataset.qaDelta=JSON.stringify(changes);
   }
   previous=new Uint8ClampedArray(d);probeClock=clocks.wind;
  }
  g.putImageData(out,0,0);drawClouds(clocks.cloud,clocks.front);drawFlights(clocks.flight);sun(clocks.wind);butterflies?.draw(g,clocks.wind);
  overlay.dataset.frame='living';overlay.dataset.clock=[clocks.cloud,clocks.sea,clocks.pool,clocks.flight].map(v=>v.toFixed(2)).join(',');
  overlay.dataset.squirrel=String(Boolean(profile.flight&&((clocks.flight+2)%28)/28>.20&&((clocks.flight+2)%28)/28<.48));
 }
 return {draw,counts,clear(){g.clearRect(0,0,w,h);overlay.dataset.frame='static';}};
}
