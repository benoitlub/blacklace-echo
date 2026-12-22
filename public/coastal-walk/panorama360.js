// Fixed-position equirectangular viewer: inspect a place without simulating a walk.
// Renders only on demand; no WebGL, camera permission, sensors or auto-rotation.
const TAU=2*Math.PI;
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const wrapYaw=n=>((n+Math.PI)%TAU+TAU)%TAU-Math.PI;
export const degrees=n=>n*Math.PI/180;
export function validPanorama(w,h){return Number.isInteger(w)&&Number.isInteger(h)&&w===2*h&&w>=1024&&w<=8192}
export function cameraRay(x,y,w,h,yaw,pitch){
 const tangent=Math.tan(degrees(30)),aspect=w/h;
 const dx=(2*(x+.5)/w-1)*tangent*Math.max(1,aspect);
 const dy=(1-2*(y+.5)/h)*tangent*Math.max(1,1/aspect);
 const yp=dy*Math.cos(pitch)+Math.sin(pitch),zp=Math.cos(pitch)-dy*Math.sin(pitch);
 const xp=dx*Math.cos(yaw)+zp*Math.sin(yaw),z=zp*Math.cos(yaw)-dx*Math.sin(yaw);
 return {longitude:Math.atan2(xp,z),latitude:Math.atan2(yp,Math.hypot(xp,z))};
}
// Mix only the original pixels across the existing join, over an eight-pixel
// band on either side. Avoid a hard line without inventing scene geometry.
export function softenSeam(data,w,h,band=8){
 const result=new Uint8ClampedArray(data);
 for(let y=0;y<h;y++)for(let d=0;d<Math.min(band,w/2);d++){
  const t=d/band,weight=.5*(1-t*t*(3-2*t)),l=(y*w+d)*4,r=(y*w+w-1-d)*4;
  for(let c=0;c<3;c++){result[l+c]=data[l+c]*(1-weight)+data[r+c]*weight;result[r+c]=data[r+c]*(1-weight)+data[l+c]*weight}
 }
 return result;
}
export function projectPanorama(source,w,h,yaw,pitch,out){
 const sw=source.width,sh=source.height,src=source.data;
 if(!validPanorama(sw,sh)||out.length!==w*h*4)throw Error('Invalid panorama');
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const tangent=Math.tan(degrees(30)),aspect=w/h,scaleX=tangent*Math.max(1,aspect),scaleY=tangent*Math.max(1,1/aspect);
 const xs=new Float64Array(w);for(let x=0;x<w;x++)xs[x]=(2*(x+.5)/w-1)*scaleX;
 for(let y=0;y<h;y++){
  const dy=(1-2*(y+.5)/h)*scaleY,yp=dy*cp+sp,zp=cp-dy*sp;
  for(let x=0;x<w;x++){
   const dx=xs[x],xp=dx*cy+zp*sy,z=zp*cy-dx*sy;
   const u=(Math.atan2(xp,z)/TAU+.5)*sw-.5,v=clamp((.5-Math.atan2(yp,Math.hypot(xp,z))/Math.PI)*sh-.5,0,sh-1);
   const iu=Math.floor(u),iv=Math.floor(v),fx=u-iu,fy=v-iv;
   const a=(iu+sw)%sw,b=(a+1)%sw,j=Math.min(iv+1,sh-1);
   const p=(iv*sw+a)*4,q=(iv*sw+b)*4,r=(j*sw+a)*4,s=(j*sw+b)*4,offset=(y*w+x)*4;
   for(let c=0;c<3;c++)out[offset+c]=(src[p+c]*(1-fx)+src[q+c]*fx)*(1-fy)+(src[r+c]*(1-fx)+src[s+c]*fx)*fy;
   out[offset+3]=255;
  }
 }
}
export function mountPanorama360(stage,world,{scene='sator',asset='../assets/panorama360/sator-large/day.webp',label='Clairière du large',returnLabel='Clairière SATOR',yawDegrees=-90}={}){
 const doc=stage.ownerDocument,win=doc.defaultView,far=world.querySelector('img[data-layer="far"]');
 if(!far)return null;
 const marker=doc.createElement('button');marker.type='button';marker.id='sator-large-marker';marker.className='destination';marker.textContent=label+' ↗';marker.hidden=true;
 marker.setAttribute('aria-label',label);
 const view=doc.createElement('dialog');view.id='panorama360';view.setAttribute('aria-label',label);view.innerHTML='<canvas tabindex="0" aria-label="Panorama sphérique à 360 degrés. Glisser ou utiliser les touches fléchées pour regarder autour de soi."></canvas><p class="panorama-hint">Glissez pour regarder autour de vous.</p><button class="panorama-return" type="button"></button>';
 const canvas=view.querySelector('canvas'),back=view.querySelector('button');back.textContent='← '+returnLabel;
 const context=canvas.getContext('2d',{alpha:false});
 if(!context)return null;
 const style=doc.createElement('style');style.textContent=`
 #sator-large-marker{left:33%;top:60%}
 #panorama360{position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#102e32;color:#fff1d2;overflow:hidden;touch-action:none}
 #panorama360::backdrop{background:transparent}
 #panorama360 canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
 #panorama360 canvas:active{cursor:grabbing}
 #panorama360 canvas:focus-visible{outline:2px solid #fff1d2;outline-offset:-3px}
 #panorama360 .panorama-hint{position:absolute;left:50%;top:calc(max(12px,env(safe-area-inset-top)) + 48px);transform:translateX(-50%);margin:0;padding:4px 8px;max-width:75%;text-align:center;pointer-events:none;background:#10282ba8;border-radius:12px;font:12px system-ui}
 #panorama360 .panorama-return{position:absolute;bottom:calc(max(10px,env(safe-area-inset-bottom)) + 8px);left:50%;transform:translateX(-50%);min-height:44px;max-width:calc(100% - 132px);background:#10282be0;color:#ffe9b7;border:1px solid #ffe6ad80;border-radius:25px;padding:8px 12px;font:600 14px system-ui;text-align:center}
 `;
 doc.head.append(style);stage.append(marker,view);
 let source,yaw=degrees(yawDegrees),pitch=0,frame=0,drag=null,loadToken=0,revision=0,disposed=false;
 function available(){return world.dataset.scene===scene&&!far.hidden&&['master.webp','far.webp'].some(file=>new URL(far.getAttribute('src')||'.',location.href).pathname.endsWith('/'+scene+'/day/'+file))}
 function sync(){const shown=available();marker.hidden=!shown;if(!shown){loadToken++;marker.disabled=false;if(view.open)view.close()}}
 function paint(){
  frame=0;if(!source||!view.open)return;
  const w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight),max=drag?160000:600000,scale=Math.min(1,Math.sqrt(max/(w*h)));
  const rw=Math.max(1,Math.round(w*scale)),rh=Math.max(1,Math.round(h*scale));
  if(canvas.width!==rw)canvas.width=rw;if(canvas.height!==rh)canvas.height=rh;
  const output=context.createImageData(rw,rh);projectPanorama(source,rw,rh,yaw,pitch,output.data);context.putImageData(output,0,0);
  view.dataset.yaw=String(yaw);view.dataset.pitch=String(pitch);view.dataset.rendered=String(++revision);
 }
 function requestPaint(){if(!frame)frame=win.requestAnimationFrame(paint)}
 async function open(){
  if(!available()||view.open)return;const serial=++loadToken;marker.disabled=true;
  // Hold a running existing walk at the fork, but do not reset it or change its path.
  if(stage.dataset.walk==='walking')stage.querySelector('#walk-pause')?.click();
  try{
   if(!source){
    const img=new Image();img.src=new URL(asset,location.href);await img.decode();
    if(!validPanorama(img.naturalWidth,img.naturalHeight))throw Error('Invalid equirectangular source');
    const buffer=doc.createElement('canvas');buffer.width=img.naturalWidth;buffer.height=img.naturalHeight;
    const c=buffer.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0);
    const pixels=c.getImageData(0,0,buffer.width,buffer.height);
    source={width:pixels.width,height:pixels.height,data:softenSeam(pixels.data,pixels.width,pixels.height)};
   }
   if(serial!==loadToken||!available()||disposed)return;
   yaw=degrees(yawDegrees);pitch=0;view.showModal();canvas.focus({preventScroll:true});view.querySelector('.panorama-hint').hidden=false;requestPaint();
  }catch{marker.textContent='Clairière du large indisponible';win.setTimeout(()=>{if(!disposed)marker.textContent=label+' ↗'},2500)}
  finally{if(serial===loadToken)marker.disabled=false}
 }
 function change(dx,dy){yaw=wrapYaw(yaw+dx);pitch=clamp(pitch+dy,-Math.PI/2,Math.PI/2);requestPaint()}
 marker.addEventListener('click',open);back.onclick=()=>view.close();
 view.addEventListener('close',()=>{drag=null;if(frame)win.cancelAnimationFrame(frame);frame=0;if(available())marker.focus({preventScroll:true});});
 canvas.addEventListener('pointerdown',e=>{if(drag||!e.isPrimary||e.button!==0)return;e.preventDefault();e.stopPropagation();drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{e.stopPropagation();if(drag?.id!==e.pointerId)return;const sensitivity=degrees(60)/Math.max(1,Math.min(view.clientWidth,view.clientHeight));change((drag.x-e.clientX)*sensitivity,(e.clientY-drag.y)*sensitivity);drag.x=e.clientX;drag.y=e.clientY;view.querySelector('.panorama-hint').hidden=true});
 function end(e){e.stopPropagation();if(drag?.id!==e.pointerId)return;drag=null;requestPaint()}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
 canvas.addEventListener('keydown',e=>{let dx=0,dy=0;if(e.key==='ArrowRight')dx=degrees(10);else if(e.key==='ArrowLeft')dx=-degrees(10);else if(e.key==='ArrowUp')dy=degrees(10);else if(e.key==='ArrowDown')dy=-degrees(10);else if(e.key==='Home'){yaw=degrees(yawDegrees);pitch=0;requestPaint()}else return;e.preventDefault();e.stopPropagation();change(dx,dy);view.querySelector('.panorama-hint').hidden=true});
 let observer=new MutationObserver(sync);observer.observe(world,{attributes:true,attributeFilter:['data-scene']});observer.observe(far,{attributes:true,attributeFilter:['src','hidden']});
 const resize=new ResizeObserver(()=>{if(view.open)requestPaint()});resize.observe(view);sync();
 function destroy(){disposed=true;loadToken++;if(view.open)view.close();if(frame)win.cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();marker.remove();view.remove();style.remove()}
 win.addEventListener('pagehide',e=>{if(!e.persisted)destroy()});
 return {destroy};
}
if(typeof document!=='undefined'){
 const stage=document.querySelector('#stage'),world=document.querySelector('#world');if(stage&&world)mountPanorama360(stage,world);
}
