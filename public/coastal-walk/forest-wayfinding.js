import {coverPoint,boundedPoint,directionFor} from '../assets/ui/blacklace-immersive-ui.js?v=1';
// Master-image coordinates, visually checked on the current five forest scenes.
// No invented reverse shot: a return is always signalled as a turn, at the feet.
export const FOREST_ANCHORS=Object.freeze({
 'coast-forest':{forward:[.405,.43]},
 sator:{forward:[.711,.50]},
 forest:{forward:[.408,.45]},
 'refuge-seuil':{forward:[.275,.49],branch:[.56,.67]},
 'gateway-seuil':{forward:[.345,.42],branch:[.70,.47]},
});
export function createForestWayfinding(stage,world){
 const forward=stage.querySelector('#forward-marker'),back=stage.querySelector('#back-marker'),branch=stage.querySelector('#branch-marker');
 let frame=0;
 function icon(marker,glyph){const t=marker.querySelector('small');if(t){t.textContent=glyph;t.setAttribute('aria-hidden','true');}}
 function restore(){
  for(const el of [forward,back,branch])if(el.hasAttribute('data-bl-ui-world-anchor')){el.removeAttribute('data-bl-ui-world-anchor');el.style.removeProperty('left');el.style.removeProperty('top');}
  icon(forward,'↗');icon(back,'↶');
 }
 function place(marker,uv,image,w,h,rect){
  if(marker.hidden||!uv)return;
  const r=image.getBoundingClientRect();
  const point=coverPoint({left:r.left-rect.left,top:r.top-rect.top,width:r.width,height:r.height},image.naturalWidth,image.naturalHeight,...uv);
  if(!point)return;
  const [x,y]=boundedPoint(point,w,h,Math.min(marker.offsetWidth/2,w/3),marker.offsetHeight/2,10);
  marker.setAttribute('data-bl-ui-world-anchor','');
  marker.style.setProperty('left',x+'px','important');marker.style.setProperty('top',y+'px','important');
  const arrow=directionFor(point[0],w);
  if(marker===branch){marker.textContent=marker.textContent.replace(/\s*[↗↖↑←→]$/,'')+' '+arrow;}
  else icon(marker,arrow);
 }
 function update(){
  frame=0;const set=FOREST_ANCHORS[world.dataset.scene];if(!set)return;
  if(stage.dataset.walk==='walking'||stage.dataset.walk==='paused')return;
  const original=world.querySelector('img[data-layer="far"]');
  const image=world.querySelector('.forest-threshold-stack:not([hidden]) img[data-forest-plane="middle"]')||original;
  const w=stage.clientWidth,h=stage.clientHeight,rect=stage.getBoundingClientRect();
  if(!image||image.hidden||!image.naturalWidth||!w||!h)return;
  place(forward,set.forward,image,w,h,rect);
  if(set.branch)place(branch,set.branch,image,w,h,rect);
  if(!back.hidden){back.setAttribute('data-bl-ui-world-anchor','');back.style.setProperty('left','50%','important');back.style.setProperty('top','84%','important');icon(back,'↶');}
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 const observer=new MutationObserver(schedule);observer.observe(world,{attributes:true,attributeFilter:['data-forest-ready','data-scene']});
 world.addEventListener('load',schedule,true);window.addEventListener('resize',schedule);const resize=new ResizeObserver(schedule);resize.observe(stage);
 window.addEventListener('pagehide',e=>{if(!e.persisted){observer.disconnect();resize.disconnect();world.removeEventListener('load',schedule,true);window.removeEventListener('resize',schedule);cancelAnimationFrame(frame)}});
 return {schedule,restore};
}
