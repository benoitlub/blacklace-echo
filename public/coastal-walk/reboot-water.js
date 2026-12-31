import {createRebootWater} from '../procedural-life/reboot-water.mjs';
import {projectRiverTexture} from '../procedural-life/river-habitats.mjs';

export function mountRebootWater(world,stage,{isCalm=()=>false}={}){
 const surface=world.querySelector('#walk-surface'),native=document.createElement('canvas'),walking=document.createElement('canvas');
 native.id='reboot-water-still';native.className='layer';native.width=1536;native.height=870;
 native.style.cssText='--dx:5px;--dy:3px;pointer-events:none';
 walking.id='reboot-water-walk';walking.style.cssText='pointer-events:none;filter:var(--roll-warm,brightness(1)) var(--liquid-middle,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg)) var(--walk-light,brightness(1))';
 for(const c of [native,walking]){c.hidden=true;c.setAttribute('aria-hidden','true');}
 world.querySelector('#river-fish-still').before(native);surface.querySelector('#river-fish-walk').before(walking);
 const g=native.getContext('2d'),wg=walking.getContext('2d'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let scene='',phase='',revision=0,water=null,projection=null,raf=0,last=0,clock=0,interval=66;
 function clear(){native.hidden=walking.hidden=true;g.clearRect(0,0,1536,870);wg.clearRect(0,0,walking.width,walking.height);}
 function select(id,light){
  if(scene===id&&phase===light)return;scene=id;phase=light;++revision;water=null;projection=null;clock=last=0;interval=66;clear();cancelAnimationFrame(raf);raf=0;
  if(id!=='waterfall')return;
  const token=revision,img=new Image();
  img.onload=()=>{if(token!==revision)return;try{water=createRebootWater(img,light);if(water){native.dataset.masks=JSON.stringify(water.counts);raf=requestAnimationFrame(frame)}}catch(e){console.warn('Optional Reboot water:',e)}};
  img.src=new URL('../assets/coastal-walk/waterfall/'+light+'/master.webp',import.meta.url).href;
 }
 function frame(now){
  if(!water)return;raf=requestAnimationFrame(frame);
  // A natural walk stop/arrival is not a request to stop the river.
  // Explicit calm or reduced motion stops this optional effect, no clock jump.
  if(document.hidden||reduced.matches||isCalm()){last=0;if(!native.hidden||!walking.hidden)clear();return;}
  if(last&&now-last<interval)return;
  clock+=last?Math.min(.15,(now-last)/1000):0;last=now;
  const start=performance.now();water.draw(clock);g.clearRect(0,0,1536,870);g.drawImage(water.layer,0,0);
  const moving=surface.classList.contains('visible')&&projection;
  native.hidden=!!moving||world.querySelector('[data-layer=far]').hidden;walking.hidden=!moving;
  if(moving){const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;if(walking.width!==w||walking.height!==h){walking.width=w;walking.height=h;}
   wg.clearRect(0,0,w,h);projectRiverTexture(wg,native,water.patches,projection,{crop:true});}
  native.dataset.clock=clock.toFixed(3);walking.dataset.clock=native.dataset.clock;
  // Benchmarked on the same renderer; degrade frame frequency rather than
  // changing geometry, color, or skipping to an unrelated animation.
  const spent=performance.now()-start;native.dataset.renderMs=spent.toFixed(1);if(spent>45)interval=Math.min(110,Math.max(66,spent*1.8));else interval=Math.max(66,interval*.98);
 }
 return {select,hasWater(){return !!water},project(id,light,point){if(id===scene&&light===phase)projection=point;},destroy(){++revision;cancelAnimationFrame(raf);water=null;native.remove();walking.remove()}};
}
