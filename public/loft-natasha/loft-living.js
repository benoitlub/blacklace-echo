// Source-registered window in the 1672×941 loft master. Only clear glass is
// reprojected; timber, foliage, mullions, microphone, chair and lamps occlude
// the exterior. No independent zoom, invented scenery or replacement master.
import {loftProfile as profile} from './loft-profile.js?v=night-6';
const [W,H]=profile.size,rect=profile.window;
const [bay,skyProfile,seaProfile]=profile.plates;
const bounds=p=>{const points=p.polygons.flat();return [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];};
const windowBounds=bounds(bay),skyBounds=bounds(skyProfile),seaBounds=bounds(seaProfile);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
// Object-fit cover geometry is shared by the master, depth canvas and overlays.
export function sourceViewport(width,height,xPercent=45,yPercent=50){
 const scale=Math.max(width/W,height/H);if(!Number.isFinite(scale)||scale<=0)return null;
 const w=width/scale,h=height/scale,x=(W-w)*clamp(xPercent,0,100)/100,y=(H-h)*clamp(yPercent,0,100)/100;
 return {left:x,top:y,right:x+w,bottom:y+h};
}
const within=(viewport,x0,y0,x1,y1)=>!viewport||(x1>=viewport.left&&x0<=viewport.right&&y1>=viewport.top&&y0<=viewport.bottom);
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function mask(list){
 const c=canvas(rect.w,rect.h),g=c.getContext('2d',{willReadFrequently:true});g.translate(-rect.x,-rect.y);g.fillStyle='white';g.filter='blur(1px)';
 for(const points of list){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
 g.filter='none';g.resetTransform();return c;
}
function intersect(a,b){const g=a.getContext('2d');g.resetTransform();g.globalCompositeOperation='destination-in';g.drawImage(b,0,0);g.globalCompositeOperation='source-over';return a;}
function smooth(a){a=clamp(a,0,1);return a*a*(3-2*a);}
function distanceMap(alpha,w,h){
 // Manhattan clearance from occlusion, multiplied by a conservative factor
 // below to bound 2D movement. No edge extension or repeated pixel rows.
 const dist=new Uint16Array(w*h);
 for(let i=0;i<dist.length;i++)dist[i]=alpha[i*4+3]>245?65535:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;
  dist[i]=Math.min(dist[i],x?dist[i-1]+1:0,y?dist[i-w]+1:0);
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
  const i=y*w+x;
  dist[i]=Math.min(dist[i],x<w-1?dist[i+1]+1:0,y<h-1?dist[i+w]+1:0);
 }
 return dist;
}
function erodeOpening(mask,pixels){
 if(!pixels)return mask;const g=mask.getContext('2d',{willReadFrequently:true}),w=mask.width,h=mask.height,im=g.getImageData(0,0,w,h),dist=distanceMap(im.data,w,h);
 for(let i=0;i<dist.length;i++)im.data[i*4+3]=Math.round(im.data[i*4+3]*smooth((dist[i]-pixels)/2));g.putImageData(im,0,0);return mask;
}
function softWeights(mask){
 const c=canvas(rect.w,rect.h),g=c.getContext('2d',{willReadFrequently:true});
 g.filter='blur(8px)';g.drawImage(mask,0,0);return g.getImageData(0,0,rect.w,rect.h).data;
}
function createProjection(img,opening,sky,sea){
 const w=rect.w,h=rect.h,c=canvas(w,h),g=c.getContext('2d',{willReadFrequently:true});
 g.drawImage(img,-rect.x,-rect.y,W,H);
 const source=g.getImageData(0,0,w,h).data;
 const alpha=opening.getContext('2d').getImageData(0,0,w,h).data;
 const distance=distanceMap(alpha,w,h),sw=softWeights(sky),ww=softWeights(sea);
 const out=g.createImageData(w,h),active=[];
 for(let i=0;i<w*h;i++)if(alpha[i*4+3]>8){
  active.push(i);out.data[i*4+3]=alpha[i*4+3];
 }
 function draw(dx,dy,cloudA,cloudB,blend,waveTime,animate,viewport){
  const count=active.length,d=out.data;
  for(let n=0;n<count;n++){
   const i=active[n],p=i*4,x=i%w,y=(i-x)/w;
   if(!within(viewport,x+rect.x-8,y+rect.y-8,x+rect.x+8,y+rect.y+8))continue;
   const skyWeight=sw[p+3]/255,seaWeight=ww[p+3]/255;
   const depth=1+(skyProfile.depth-1)*skyWeight+(seaProfile.depth-1)*seaWeight;
   // Transition continuously between zones and to zero at each glass edge.
   // Source lookup cannot enter a masked foreground pixel even diagonally.
   const fade=smooth(distance[i]/30);
   // Wave phase travels toward greater y (the near shore), unlike global texture wobble.
   const phase=y*.18-waveTime*2.1+Math.sin(x*.027)*.55;
   const seaShift=animate?Math.sin(phase)*2.1:0;
   let u=(dx*depth+cloudA*skyWeight+seaShift*seaWeight)*fade;
   let v=(dy*(1-.44*skyWeight-.2*seaWeight)+(animate?Math.sin(phase)*3.8*seaWeight:0))*fade;
   const magnitude=Math.hypot(u,v),limit=Math.max(0,distance[i]-2)*.60;
   if(magnitude>limit){const f=limit/magnitude;u*=f;v*=f;}
   const sx=clamp(x-u,0,w-2),sy=clamp(y-v,0,h-2),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
   const a=(iy*w+ix)*4,b=a+4,k=a+w*4,l=k+4;
   for(let j=0;j<3;j++)d[p+j]=(source[a+j]*(1-fx)+source[b+j]*fx)*(1-fy)+(source[k+j]*(1-fx)+source[l+j]*fx)*fy;
   // Two advected cloud samples exchange gently at the cycle seam. The source
   // texture moves in one direction; the cloud never jumps backwards.
   if(animate&&skyWeight>.025&&blend<.999){
    let u2=(dx*depth+cloudB*skyWeight+seaShift*seaWeight)*fade;
    const mag2=Math.hypot(u2,v),scale2=mag2>limit?limit/mag2:1;
    const x2=clamp(x-u2*scale2,0,w-2),y2=clamp(y-v*scale2,0,h-2),ix2=Math.floor(x2),iy2=Math.floor(y2),fx2=x2-ix2,fy2=y2-iy2;
    const a2=(iy2*w+ix2)*4,b2=a2+4,k2=a2+w*4,l2=k2+4;
    for(let j=0;j<3;j++){const c2=(source[a2+j]*(1-fx2)+source[b2+j]*fx2)*(1-fy2)+(source[k2+j]*(1-fx2)+source[l2+j]*fx2)*fy2;d[p+j]=d[p+j]*blend+c2*(1-blend);}
   }
   if(animate&&seaWeight>.025){
    // Real bright water pixels reveal each advancing crest. Irregular x modulation
    // avoids a painted white line across the entire pane.
    const peak=Math.max(0,Math.cos(phase))**7,texture=(.55+.45*Math.sin(x*.13+y*.28)),lum=(d[p]+d[p+1]+d[p+2])/765;
    const crest=peak*seaWeight*fade*texture*(.2+.8*lum)*31;
    d[p]=Math.min(255,d[p]+crest*.55);d[p+1]=Math.min(255,d[p+1]+crest*.92);d[p+2]=Math.min(255,d[p+2]+crest);
   }
  }
  g.putImageData(out,0,0);return c;
 }
 return {draw,source};
}
export function createLoftLiving(surface,master,{nightMaster=false}={}){
 if(master.naturalWidth!==W||master.naturalHeight!==H)throw Error('Loft master does not match mask profile');
 surface.width=W;surface.height=H;
 const g=surface.getContext('2d');if(!g)throw Error('Loft canvas unavailable');
 const opening=erodeOpening(mask(bay.polygons),nightMaster?profile.nightInset:0),sky=intersect(mask(skyProfile.polygons),opening),sea=intersect(mask(seaProfile.polygons),opening);
 const countMask=m=>{const a=m.getContext('2d').getImageData(0,0,rect.w,rect.h).data;let n=0;for(let i=3;i<a.length;i+=4)if(a[i]>235)n++;return n;};
 const counts=[opening,sky,sea].map(countMask);if(counts.some(n=>n<1000))throw Error('Loft window mask empty');
 surface.dataset.maskPixels=counts.join(',');
 const projection=createProjection(master,opening,sky,sea);
 const stage=canvas(rect.w,rect.h),b=stage.getContext('2d');
 let clock=0,seaClock=0,cloudClock=0,last=null;let target={wind:1,sea:1,cloud:1,light:1,night:false};let motion={...target};
 const shimmer=[]; const data=projection.source;
 const a=sea.getContext('2d').getImageData(0,0,rect.w,rect.h).data;
 let seed=123; const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 for(let i=0;i<3500&&shimmer.length<100;i++){const x=Math.floor(random()*rect.w),y=Math.floor(random()*rect.h),p=(y*rect.w+x)*4;
  if(a[p+3]>245&&(nightMaster?(data[p+2]>110||data[p]>125&&data[p+1]>60):(data[p+2]>data[p]+20&&data[p+2]>130)))shimmer.push({x,y,phase:random()*Math.PI*2,w:1+3*random(),speed:.6+1.4*random()});
 }
 function glow(x,y,r,color,intensity,viewport){if(!within(viewport,x-r,y-r,x+r,y+r))return;const halo=g.createRadialGradient(x,y,0,x,y,r);halo.addColorStop(0,'rgba('+color+','+intensity+')');halo.addColorStop(1,'rgba('+color+',0)');g.fillStyle=halo;g.fillRect(x-r,y-r,2*r,2*r);}
 function animateRoom(t,viewport){
  g.save();g.globalCompositeOperation='screen';
  for(const [x,y,r,p] of [[669,267,16,.4],[715,242,10,1.3],[849,454,9,2.4],[1194,532,23,.9],[1539,385,29,1.8],[1540,584,19,3],[413,542,26,2.7]])
   glow(x,y,r,'255,199,112',(.035+.035*(.5+.5*Math.sin(t*.9+p)))*motion.light,viewport);
  // A few console pads, anchored to their perspective, pulse independently.
  for(const [i,x,y] of [[0,804,557],[1,826,558],[2,847,559],[3,870,560],[4,893,560],[5,913,558]]){
   const amp=(Math.max(0,Math.sin(t*1.65+i*1.2))**3)*.17;
   glow(x,y,7,i>2?'77,214,255':'231,118,255',amp,viewport);
  }
  g.restore();
  // Translucent steam curls from the painted cup; no white geometrical
  // sprite, no moving the mug, and the original strand remains underneath.
  if(within(viewport,630,440,670,530))for(let i=0;i<3;i++){const p=(t*.19+i/3)%1,x=649+Math.sin(p*8+i*2)*4,y=509-p*53;g.save();g.globalAlpha=Math.sin(p*Math.PI)*.17;g.strokeStyle='#e7e1d5';g.lineCap='round';g.lineWidth=2.2+p*2;g.filter='blur(1.7px)';g.beginPath();g.moveTo(x,y+8);g.bezierCurveTo(x-7,y+3,x+9,y-3,x+Math.sin(p*9)*6,y-9);g.stroke();g.restore();}
 }
 function setMotion(value){target={...target,...value};}
 function draw(ms,{x=0,y=0,animate=true,viewport=null}={}){
  const dt=last===null?0:clamp((ms-last)/1000,0,.1);last=ms;
  for(const k of ['wind','sea','cloud','light'])motion[k]+=(target[k]-motion[k])*(1-Math.exp(-dt*1.3));
  const windowVisible=within(viewport,...windowBounds),skyVisible=within(viewport,...skyBounds),seaVisible=within(viewport,...seaBounds);
  if(animate){clock+=dt;if(seaVisible)seaClock+=dt*motion.sea;if(skyVisible)cloudClock+=dt*(.65+.65*motion.cloud)*(.8+.2*motion.wind);}
  g.clearRect(0,0,W,H);
  const dx=-clamp(x,-1,1)*profile.maxOffset[0],dy=-clamp(y,-1,1)*profile.maxOffset[1];
  // The separate authentic night art follows local astronomical time; never tint the day master.
  const night=nightMaster;
  // At exactly neutral, animation disabled, compositing is
  // empty: the native unaltered image (and seasonal lights) is the display.
  if(!animate&&!dx&&!dy){surface.dataset.frame='neutral';return;}
  const phaseA=animate?(cloudClock/9)%1:.5,phaseB=(phaseA+.5)%1;
  const cloudA=animate?(phaseA-.5)*32:0,cloudB=animate?(phaseB-.5)*32:0,blend=animate?smooth(1-Math.abs(2*phaseA-1)):1;
  if(windowVisible)g.drawImage(projection.draw(dx,dy,cloudA,cloudB,blend,seaClock,animate,viewport),rect.x,rect.y);
  if(animate&&seaVisible){
   b.clearRect(0,0,rect.w,rect.h);
   b.globalCompositeOperation='screen';
   for(const v of shimmer){const phase=v.y*.18-seaClock*2.1+Math.sin(v.x*.027)*.55;
    const amp=(Math.max(0,Math.cos(phase))**6*.60+Math.max(0,Math.sin(seaClock*v.speed+v.phase))**5*.24)*motion.light;if(amp<.025)continue;
    const px=v.x+dx*seaProfile.depth+Math.sin(seaClock*.67+v.phase)*1.5,py=v.y+dy*.8;
    if(!within(viewport,rect.x+px-v.w,rect.y+py-2,rect.x+px+v.w,rect.y+py+2))continue;
    const grad=b.createLinearGradient(px-v.w,py,px+v.w,py);
    const rgb=night?'133,201,255':'219,249,255';
    grad.addColorStop(0,'rgba('+rgb+',0)');grad.addColorStop(.5,'rgba('+rgb+','+amp+')');grad.addColorStop(1,'rgba('+rgb+',0)');
    b.fillStyle=grad;b.fillRect(px-v.w,py,2*v.w,1.4);
   }
   b.globalCompositeOperation='destination-in';b.drawImage(sea,0,0);b.globalCompositeOperation='source-over';g.drawImage(stage,rect.x,rect.y);
  }
  if(animate)animateRoom(clock,viewport);
  surface.dataset.frame='living';surface.dataset.windowVisible=String(windowVisible);surface.dataset.night=String(night);surface.dataset.master=nightMaster?'night':'day';surface.dataset.maskInset=String(nightMaster?profile.nightInset:0);surface.dataset.depth=[dx*skyProfile.depth,dx,dx*seaProfile.depth].map(v=>v.toFixed(2)).join(',');surface.dataset.wind=motion.wind.toFixed(2);surface.dataset.waveClock=seaClock.toFixed(2);surface.dataset.cloudClock=cloudClock.toFixed(2);
 }
 return {draw,setMotion,clear:()=>g.clearRect(0,0,W,H)};
}
