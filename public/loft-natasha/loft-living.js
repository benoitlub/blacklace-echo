// Source-registered window in the 1672×941 loft master. Only clear glass is
// reprojected; timber, foliage, mullions, microphone, chair and lamps occlude
// the exterior. No independent zoom, invented scenery or replacement master.
import {loftProfile as profile} from './loft-profile.js';
const [W,H]=profile.size,rect=profile.window;
const [bay,skyProfile,seaProfile]=profile.plates;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function mask(list){
 const c=canvas(rect.w,rect.h),g=c.getContext('2d',{willReadFrequently:true});g.translate(-rect.x,-rect.y);g.fillStyle='white';g.filter='blur(1px)';
 for(const points of list){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();}
 g.filter='none';return c;
}
function intersect(a,b){const g=a.getContext('2d');g.globalCompositeOperation='destination-in';g.drawImage(b,0,0);g.globalCompositeOperation='source-over';return a;}
function paintPlate(img,opening){
 // Nearest visible pixels extend the plate behind the glass edges. Padded
 // source never samples the timber or plants when the camera moves.
 const c=canvas(rect.w,rect.h),g=c.getContext('2d',{willReadFrequently:true});
 g.drawImage(img,-rect.x,-rect.y,W,H);
 const im=g.getImageData(0,0,rect.w,rect.h),a=opening.getContext('2d').getImageData(0,0,rect.w,rect.h).data;
 const n=rect.w*rect.h, src=new Int32Array(n).fill(-1),q=new Int32Array(n);let head=0,tail=0;
 for(let i=0;i<n;i++)if(a[i*4+3]>235){src[i]=i;q[tail++]=i;}
 while(head<tail){
  const i=q[head++],x=i%rect.w;
  for(const j of [x>0?i-1:-1,x<rect.w-1?i+1:-1,i-rect.w,i+rect.w]){
   if(j<0||j>=n||src[j]!==-1)continue;src[j]=src[i];q[tail++]=j;
  }
 }
 for(let i=0;i<n;i++)if(a[i*4+3]<=235&&src[i]>=0){const s=src[i]*4;im.data.set(im.data.subarray(s,s+4),i*4);}
 g.putImageData(im,0,0);return c;
}
export function createLoftLiving(surface,master){
 if(master.naturalWidth!==W||master.naturalHeight!==H)throw Error('Loft master does not match mask profile');
 surface.width=W;surface.height=H;
 const g=surface.getContext('2d');if(!g)throw Error('Loft canvas unavailable');
 const opening=mask(bay.polygons),sky=intersect(mask(skyProfile.polygons),opening),sea=intersect(mask(seaProfile.polygons),opening);
 const plates=[opening,sky,sea].map(m=>paintPlate(master,m));
 const stage=canvas(rect.w,rect.h),b=stage.getContext('2d');
 let clock=0,seaClock=0,last=null;let target={wind:1,sea:1,cloud:1,light:1,night:false};let motion={...target};
 const shimmer=[]; const data=plates[2].getContext('2d').getImageData(0,0,rect.w,rect.h).data;
 const a=sea.getContext('2d').getImageData(0,0,rect.w,rect.h).data;
 let seed=123; const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
 for(let i=0;i<3500&&shimmer.length<100;i++){const x=Math.floor(random()*rect.w),y=Math.floor(random()*rect.h),p=(y*rect.w+x)*4;
  if(a[p+3]>245&&data[p+2]>data[p]+20&&data[p+2]>130)shimmer.push({x,y,phase:random()*Math.PI*2,w:1+3*random(),speed:.6+1.4*random()});
 }
 function layer(mask,img,dx,dy,paint){
  b.clearRect(0,0,rect.w,rect.h);b.drawImage(img,dx,dy);paint?.(b);
  b.globalCompositeOperation='destination-in';b.drawImage(mask,0,0);b.globalCompositeOperation='source-over';
  g.drawImage(stage,rect.x,rect.y);
 }
 function glow(x,y,r,color,intensity){const halo=g.createRadialGradient(x,y,0,x,y,r);halo.addColorStop(0,'rgba('+color+','+intensity+')');halo.addColorStop(1,'rgba('+color+',0)');g.fillStyle=halo;g.fillRect(x-r,y-r,2*r,2*r);}
 function animateRoom(t){
  g.save();g.globalCompositeOperation='screen';
  for(const [x,y,r,p] of [[669,267,16,.4],[715,242,10,1.3],[849,454,9,2.4],[1194,532,23,.9],[1539,385,29,1.8],[1540,584,19,3],[413,542,26,2.7]])
   glow(x,y,r,'255,199,112',(.035+.035*(.5+.5*Math.sin(t*.9+p)))*motion.light);
  // A few console pads, anchored to their perspective, pulse independently.
  for(const [i,x,y] of [[0,804,557],[1,826,558],[2,847,559],[3,870,560],[4,893,560],[5,913,558]]){
   const amp=(Math.max(0,Math.sin(t*1.65+i*1.2))**3)*.17;
   glow(x,y,7,i>2?'77,214,255':'231,118,255',amp);
  }
  g.restore();
  // Translucent steam curls from the painted cup; no white geometrical
  // sprite, no moving the mug, and the original strand remains underneath.
  for(let i=0;i<3;i++){const p=(t*.19+i/3)%1,x=649+Math.sin(p*8+i*2)*4,y=509-p*53;g.save();g.globalAlpha=Math.sin(p*Math.PI)*.17;g.strokeStyle='#e7e1d5';g.lineCap='round';g.lineWidth=2.2+p*2;g.filter='blur(1.7px)';g.beginPath();g.moveTo(x,y+8);g.bezierCurveTo(x-7,y+3,x+9,y-3,x+Math.sin(p*9)*6,y-9);g.stroke();g.restore();}
 }
 function setMotion(value){target={...target,...value};}
 function draw(ms,{x=0,y=0,animate=true}={}){
  const dt=last===null?0:clamp((ms-last)/1000,0,.1);last=ms;
  for(const k of ['wind','sea','cloud','light'])motion[k]+=(target[k]-motion[k])*(1-Math.exp(-dt*1.3));
  if(animate){clock+=dt;seaClock+=dt*motion.sea;}
  g.clearRect(0,0,W,H);
  const dx=-clamp(x,-1,1)*profile.maxOffset[0],dy=-clamp(y,-1,1)*profile.maxOffset[1];
  // No night master exists yet; keep the exact original art even at night.
  const night=target.night;
  // At exactly neutral, daytime and animation disabled, compositing is
  // empty: the native unaltered image (and seasonal lights) is the display.
  if(!animate&&!dx&&!dy){surface.dataset.frame='neutral';return;}
  const imgs=plates;
  if(dx||dy)layer(opening,imgs[0],dx,dy);
  const cloud=animate?Math.sin(clock*.13*motion.cloud)*5*motion.wind:0;
  if(animate||dx||dy)layer(sky,imgs[1],dx*skyProfile.depth+cloud,dy*.56);
  if(animate||dx||dy)layer(sea,imgs[2],dx*seaProfile.depth+(animate?Math.sin(seaClock*.71)*1.6:0),dy*.8+(animate?Math.sin(seaClock*.47):0),(c)=>{
   if(!animate)return;c.globalCompositeOperation='screen';
   for(const v of shimmer){const amp=Math.max(0,Math.sin(seaClock*v.speed+v.phase))**5*.36*motion.light;if(amp<.025)continue;
    const px=v.x+dx*seaProfile.depth+Math.sin(seaClock*.67+v.phase)*1.5,py=v.y+dy*.8;
    const grad=c.createLinearGradient(px-v.w,py,px+v.w,py);
    const rgb=night?'133,201,255':'219,249,255';
    grad.addColorStop(0,'rgba('+rgb+',0)');grad.addColorStop(.5,'rgba('+rgb+','+amp+')');grad.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=grad;c.fillRect(px-v.w,py,2*v.w,1.4);
   }c.globalCompositeOperation='source-over';
  });
  if(animate)animateRoom(clock);
  surface.dataset.frame='living';surface.dataset.night=String(night);surface.dataset.master='day';surface.dataset.depth=[dx*skyProfile.depth,dx,dx*seaProfile.depth].map(v=>v.toFixed(2)).join(',');surface.dataset.wind=motion.wind.toFixed(2);
 }
 return {draw,setMotion,clear:()=>g.clearRect(0,0,W,H)};
}
