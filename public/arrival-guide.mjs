/** Optional port narrative pilot, derived from #324 and #328. Purely local stagecraft.
 * This animal is scenery, not a resident or a claim about Sherlock/Aloisia state. */
import {readEye,eyeAvailable} from './rotas-eye.mjs';
import {FEUCH_FREQUENCY} from './feuch-frequency-calendar.mjs';
export function discoveryEnabled(win=window){
  const explicit=new URLSearchParams(win.location.search).get('magnetisme');
  if(explicit==='0'||explicit==='1')return explicit==='1';
  try{return new URLSearchParams(win.parent.location.search).get('magnetisme')!=='0'}catch{return true}
}
const css=new URL('./arrival-guide.css',import.meta.url).href;
const animal=new URL('./port/electric-squirrel.svg',import.meta.url).href;
export const PORT_IDEAS=[
 {title:'Rotas',detail:'En face au rond-point : le salon de thé, les boutiques et le dernier signal des habitants de Rotas.'},
 {title:'Institut du Feuch',detail:'À gauche au rond-point : le hall de l’Institut et ses bornes de curiosités.'},
 {title:'Max Liberty et le littoral',detail:'À droite, par la plage : le bar de Max, puis sa sortie vers le sentier.'},
];
function installStyle(){if(!document.querySelector('[data-arrival-guide-style]')){const link=document.createElement('link');link.rel='stylesheet';link.href=css;link.dataset.arrivalGuideStyle='';document.head.append(link)}}
function element(tag,attrs={},text=''){const el=document.createElement(tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;return el}
function button(text,attrs={}){return element('button',{type:'button',...attrs},text)}
function makeAnimal(root,onFollow){
 installStyle();
 const group=element('div',{'class':'arrival-guide-animal','hidden':''});
 const follow=button('',{'class':'arrival-guide-follow','aria-label':'Suivre l’écureuil électrique'});
 const image=element('img',{src:animal,alt:'',draggable:'false'});follow.append(image);
 const skip=button('×',{'class':'arrival-guide-skip','aria-label':'Masquer l’écureuil pour cette visite',title:'Ignorer l’indice'});
 group.append(follow,skip);root.append(group);
 let skipped=false;
 const key='blacklace-guide-hidden';
 try{skipped=sessionStorage.getItem(key)==='yes'}catch{}
 skip.onclick=()=>{skipped=true;try{sessionStorage.setItem(key,'yes')}catch{};group.hidden=true};
 follow.onclick=()=>{if(!group.hidden)onFollow()};
 return {show(visible,phase){group.hidden=!visible||skipped;group.dataset.guidePhase=phase},dispose(){group.remove()}};
}
export function mountPortDiscovery(root,{presence,onWalkToBooth,onExplore,onRoundabout}){
 if(!discoveryEnabled())return;
 const creature=makeAnimal(root,()=>{if(root.dataset.phase==='dock')onWalkToBooth();else if(root.dataset.phase==='explore')onRoundabout()});
 const boardButton=button('Idées de visite',{'class':'pill','aria-haspopup':'dialog','id':'arrival-guide-ideas'});
 const nav=root.querySelector('#mj-dock .mj-actions[aria-label]');nav.prepend(boardButton);
 const dialog=element('dialog',{'class':'arrival-guide-board','aria-labelledby':'arrival-guide-title'});
 const heading=element('h2',{id:'arrival-guide-title'},'Quelques idées de visite');
 const text=element('p',{'class':'arrival-guide-status'});
 const list=element('ul');for(const idea of PORT_IDEAS){const item=element('li');item.append(element('strong',{},idea.title),element('span',{},idea.detail));list.append(item)}
 const event=element('p',{'class':'arrival-guide-event'},`${FEUCH_FREQUENCY.label} · tous les jours, ${FEUCH_FREQUENCY.timeLabel} (heure de Paris) · ${FEUCH_FREQUENCY.venue}.`);
 const actions=element('div',{'class':'arrival-guide-actions'}),route=button('Continuer vers le rond-point ↗'),close=button('Fermer');actions.append(route,close);dialog.append(heading,text,list,event,actions);root.append(dialog);
 function sync(){const phase=root.dataset.phase;
   creature.show(['dock','explore'].includes(phase),phase);
   boardButton.hidden=phase==='welcome';
   text.textContent=presence()==='here'?'Suggestions de Marie-Jeanne, à la guérite.':'Panneau d’information · consultable sans Marie-Jeanne.';
   if(!['kiosk','welcome'].includes(phase)&&dialog.open)dialog.close();
 }
 boardButton.onclick=()=>{sync();if(!dialog.open){dialog.showModal();close.focus()}};
 close.onclick=()=>dialog.close();route.onclick=()=>{dialog.close();onExplore();onRoundabout()};
 dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
 dialog.addEventListener('close',()=>{if(root.dataset.phase==='kiosk')boardButton.focus({preventScroll:true})});
 const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-phase']});observer.observe(root.querySelector('#mj-scene'),{attributes:true,attributeFilter:['data-presence']});sync();
 window.addEventListener('pagehide',e=>{if(!e.persisted){observer.disconnect();creature.dispose();boardButton.remove();dialog.remove()} });
}
export function mountCrossroadsDiscovery(root){
 if(!discoveryEnabled())return;
 const creature=makeAnimal(root,()=>{
   const marker=root.querySelector('[data-eye-marker=rond]:not([hidden])');
   if(eyeAvailable(readEye(),'rond')&&marker){marker.click();return}
   root.querySelector('[data-target=plage]:not([hidden])')?.click();
 });
 const sync=()=>creature.show(root.dataset.place==='rond'&&root.dataset.walk==='idle','rond');
 const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-walk','data-place']});sync();
 window.addEventListener('pagehide',e=>{if(!e.persisted){observer.disconnect();creature.dispose()}});
}
