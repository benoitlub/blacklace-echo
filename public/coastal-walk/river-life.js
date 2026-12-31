import {riverHabitats,createRiverShoals,projectRiverTexture} from '../procedural-life/river-habitats.mjs';
// Optional renderer only; no route, NPC, weather, audio or telemetry changes.
export function mountRiverLife(world,stage,{isCalm=()=>false}={}){
 const surface=world.querySelector('#walk-surface'),middle=world.querySelector('[data-layer=middle]'),near=world.querySelector('[data-layer=near]');
 const native=document.createElement('canvas');native.width=1536;native.height=870;
 native.className='layer';native.id='river-fish-still';native.hidden=true;native.setAttribute('aria-hidden','true');
 native.style.cssText='--dx:5px;--dy:3px;pointer-events:none';near.before(native);
 const walking=document.createElement('canvas');walking.id='river-fish-walk';walking.hidden=true;walking.setAttribute('aria-hidden','true');
 surface.insertBefore(walking,surface.querySelector('#walk-air'));walking.style.cssText='pointer-events:none;filter:var(--roll-warm,brightness(1)) var(--liquid-middle,blur(0px)) saturate(var(--sat,1)) hue-rotate(var(--hue,0deg)) var(--walk-light,brightness(1))';
 const g=native.getContext('2d'),wg=walking.getContext('2d');
 let shoals=null,projection=null,scene='',phase='',revision=0,raf=0,last=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function clear(){g.clearRect(0,0,1536,870);wg.clearRect(0,0,walking.width,walking.height);native.hidden=walking.hidden=true}
 function select(id,light){
  if(scene===id&&phase===light)return;scene=id;phase=light;++revision;
  shoals=null;projection=null;clear();cancelAnimationFrame(raf);raf=0;
  if(!riverHabitats[id]?.[light])return;
  const token=revision,img=new Image();
  img.onload=()=>{if(token!==revision)return;try{shoals=createRiverShoals(img,id,light);if(shoals)raf=requestAnimationFrame(frame)}catch(e){console.warn('Optional river life:',e)}};
  img.src=new URL('../assets/coastal-walk/'+id+'/'+light+'/master.webp',import.meta.url).href;
 }
 function frame(now){
  if(!shoals)return;raf=requestAnimationFrame(frame);
  if(document.hidden||reduced.matches||isCalm()){shoals.pause();if(!native.hidden||!walking.hidden)clear();return;}
  if(now-last<65)return;last=now;g.clearRect(0,0,1536,870);shoals.draw(g,now/1000);
  const moving=surface.classList.contains('visible')&&projection;
  native.hidden=!!moving||(middle.hidden&&world.querySelector('[data-layer=far]').hidden);walking.hidden=!moving;
  if(moving){
   const w=surface.clientWidth,h=surface.clientHeight;if(!w||!h)return;
   if(walking.width!==w||walking.height!==h){walking.width=w;walking.height=h;}
   wg.clearRect(0,0,w,h);projectRiverTexture(wg,native,shoals.profiles,projection);
  }
 }
 return {select,project(id,light,point){if(id===scene&&light===phase)projection=point;},destroy(){++revision;cancelAnimationFrame(raf);shoals=null;native.remove();walking.remove()}};
}
