'use strict';
const scene=document.querySelector('#scene'),decor=document.querySelector('#decor'),phase=document.querySelector('#phase'),full=document.querySelector('#full'),reset=document.querySelector('#return'),status=document.querySelector('#status'),spots=[...document.querySelectorAll('[data-spot]')];
const depth=document.querySelector('#depth'),housesLayer=document.querySelector('#housesLayer'),bayLayer=document.querySelector('#bayLayer');
const reflections=document.querySelector('#seaReflections'),lamp=document.querySelector('#lamp');
const positions={houses:{x:.16,y:.55,z:1.25,caption:'Les volets verts des maisons blanches.'},arches:{x:.48,y:.51,z:1,caption:'Sous les arcades de pierre.'},bay:{x:.83,y:.52,z:1.25,caption:'La baie s’ouvre sous les arches.'}};
const hour=new Date().getHours();let light=hour>=7&&hour<19?'jour':'nuit', view={...positions.arches}, selected='arches', pointer=null, frame=null;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function layout(){const w=scene.clientWidth,h=scene.clientHeight,scale=Math.max(w/1024,h/576)*view.z;const iw=1024*scale,ih=576*scale;const left=clamp(w/2-view.x*iw,w-iw,0),top=clamp(h/2-view.y*ih,h-ih,0);decor.style.width=iw+'px';decor.style.height=ih+'px';decor.style.transform='translate3d('+left+'px,'+top+'px,0)';
 depth.style.width=decor.style.width;depth.style.height=decor.style.height;depth.style.transform=decor.style.transform;
 const dx=clamp((view.x-.48)*11,-4,4),dy=clamp((view.y-.51)*8,-2,2);
 housesLayer.setAttribute('transform','translate('+(-dx*.45)+' '+(-dy*.45)+')');
 bayLayer.setAttribute('transform','translate('+(-dx)+' '+(-dy)+')');
 const inView=(x1,y1,x2,y2)=>left+x2*scale>0&&left+x1*scale<w&&top+y2*scale>0&&top+y1*scale<h;
 reflections.setAttribute('data-visible',String(inView(696,328,905,389)));
 lamp.setAttribute('data-visible',String(inView(206,264,262,320)));
 }
function ui(){spots.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.spot===selected)));reset.hidden=selected==='arches';status.textContent=selected?positions[selected].caption:'Glisse pour regarder autour de toi.'}
function choose(key){selected=key;view={...positions[key]};ui();layout()}
function updateLight(next){light=next;decor.src='basse-'+light+'.png';housesLayer.setAttribute('href',decor.src);bayLayer.setAttribute('href',decor.src);phase.textContent=light==='jour'?'☼':'☾';phase.setAttribute('aria-label',light==='jour'?'Voir les arcades de nuit':'Voir les arcades de jour');document.documentElement.dataset.phase=light}
phase.addEventListener('click',()=>updateLight(light==='jour'?'nuit':'jour'));
spots.forEach(b=>b.addEventListener('click',()=>choose(b.dataset.spot)));
reset.addEventListener('click',()=>choose('arches'));
if(!scene.requestFullscreen)full.hidden=true;
full.addEventListener('click',async()=>{try{if(document.fullscreenElement){await document.exitFullscreen()}else{await scene.requestFullscreen()}}catch{status.textContent='Plein écran indisponible sur ce navigateur.'}});
function pan(dx){if(view.z===1&&scene.clientWidth/scene.clientHeight>1.3)view.z=1.18;const scale=Math.max(scene.clientWidth/1024,scene.clientHeight/576)*view.z;view.x=clamp(view.x-dx/(1024*scale),0,1);selected=null;ui();layout()}
scene.addEventListener('pointerdown',e=>{if(e.target.closest('button,nav'))return;pointer={id:e.pointerId,x:e.clientX};scene.setPointerCapture?.(e.pointerId);scene.classList.add('dragging')});
scene.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;const delta=e.clientX-pointer.x;if(delta===0)return;pointer.x=e.clientX;pan(delta)});
function release(){pointer=null;scene.classList.remove('dragging')}
scene.addEventListener('pointerup',release);scene.addEventListener('pointercancel',release);
window.addEventListener('keydown',e=>{if(e.key==='Escape'){choose('arches')}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();pan(e.key==='ArrowLeft'?scene.clientWidth*.22:-scene.clientWidth*.22)}});
document.addEventListener('visibilitychange',()=>document.documentElement.classList.toggle('page-hidden',document.hidden));
window.addEventListener('resize',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)});
updateLight(light);layout();ui();
