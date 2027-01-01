// A visitor-only story, not a resident event, network request, or an inventory item.
export const EYE_KEY='blacklace:lost-eye:v1';
export const EYE_EVENT='blacklace:lost-eye';
export const CLUES=Object.freeze([
 {id:'rond',title:'Le seuil',text:'Sur la pierre de l’îlot, trois traits rayonnent vers des chemins. Le premier s’allume : ACCUEILLIR.',hint:'Au rond-point, observe le motif de pierre entre les pots fleuris.'},
 {id:'fontaine',title:'Le lien',text:'La spirale du bassin rejoint une autre spirale. Le deuxième trait s’allume : RELIER.',hint:'À Rotas, approche la pièce de la spirale de la fontaine centrale.'},
 {id:'maison',title:'La trace',text:'Sous le grand dôme, les courbes de la mosaïque se rejoignent. Le troisième trait s’allume : SE SOUVENIR.',hint:'Entre dans la Maison de l’Œil et examine la mosaïque, sous le dôme.'}
].map(Object.freeze));
export const MEMORY='Accueillir. Relier. Se souvenir. Nous n’avions pas bâti ces chemins pour nous éloigner les uns des autres, mais pour nous retrouver. Que la pierre conserve ce que les voix oublieront.';
const EMPTY=()=>({version:1,mode:'new',clues:[],haptic:false});
let fallback=EMPTY();
function normalize(value){
 if(!value||value.version!==1||!['new','active','paused'].includes(value.mode))return EMPTY();
 return {version:1,mode:value.mode,clues:value.mode==='new'?[]:CLUES.filter(c=>Array.isArray(value.clues)&&value.clues.includes(c.id)).map(c=>c.id),haptic:value.mode==='new'?false:value.haptic===true};
}
export function readEye(storage){
 let raw;try{if(storage===undefined)storage=globalThis.localStorage;if(!storage)return fallback;raw=storage.getItem(EYE_KEY)}catch{return fallback}
 try{return normalize(JSON.parse(raw))}catch{return EMPTY()}
}
export const eyeFinished=state=>state.clues.length===CLUES.length;
export const eyeAvailable=(state,id)=>state.mode==='active'&&!state.clues.includes(id)&&CLUES.some(c=>c.id===id);
export const nextHint=state=>CLUES.find(c=>!state.clues.includes(c.id))?.hint||'Les trois traces se répondent. La mémoire est dans ton carnet.';
export function updateEye(action,storage){
 const old=readEye(storage);let next=old;
 if(action.type==='take'&&old.mode==='new'||action.type==='resume'&&old.mode==='paused')next={...old,mode:'active'};
 else if(action.type==='pause'&&old.mode==='active')next={...old,mode:'paused',haptic:false};
 else if(action.type==='reset')next=EMPTY();
 else if(action.type==='haptic'&&old.mode==='active')next={...old,haptic:action.enabled===true};
 else if(action.type==='clue'&&eyeAvailable(old,action.id))next=normalize({...old,clues:[...old.clues,action.id]});
 fallback=next;
 try{if(storage===undefined)storage=globalThis.localStorage;storage?.setItem(EYE_KEY,JSON.stringify(next))}catch{}
 if(typeof window!=='undefined')window.dispatchEvent(new Event(EYE_EVENT));
 return next;
}
export function hapticEye(state,win=window){
 if(state.haptic&&win.matchMedia?.('(prefers-reduced-motion: reduce)').matches===false&&typeof win.navigator.vibrate==='function'){try{win.navigator.vibrate(24)}catch{}}
}
export const coinArt=new URL('./assets/rotas/Props/oeil-egare.svg',import.meta.url).href;
const style=new URL('./rotas-eye.css',import.meta.url).href;
export function installEyeStyle(doc=document){if(!doc.querySelector('[data-eye-style]')){const link=doc.createElement('link');link.rel='stylesheet';link.href=style;link.dataset.eyeStyle='';doc.head.append(link)}}
function make(tag,text,attrs={}){const el=document.createElement(tag);if(text)el.textContent=text;for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el}
function control(text,fn){const el=make('button',text,{type:'button'});el.onclick=fn;return el}
export function openEyeJournal(root,{clue=null,offer=false,source=null}={}){
 installEyeStyle();
 const existing=root.querySelector('dialog[data-eye-dialog]');if(existing?.open)return;
 const dialog=make('dialog','',{'data-eye-dialog':'','aria-labelledby':'eye-journal-title'});
 const sync=()=>{
  const state=readEye(),finished=eyeFinished(state),unfound=clue&&eyeAvailable(state,clue.id);
  dialog.replaceChildren();
  const close=control('Fermer',()=>dialog.close());close.className='eye-close';
  const heading=make('h2','L’Œil égaré de Rotas',{id:'eye-journal-title'});
  const art=make('img','',{src:coinArt,alt:'Pièce de cuivre gravée d’un œil',class:'eye-dialog-coin','data-revealed':String(state.mode==='active')});
  dialog.append(close,heading,art);
  const title=offer&&state.mode==='new'?'Une pièce oubliée sur le quai. Trois petites incisions entourent son œil.':unfound?'La pièce frémit à proximité du motif.':clue&&state.clues.includes(clue.id)?clue.text:state.mode==='paused'?'La pièce est mise de côté. Tu peux reprendre quand tu veux.':'La pièce conserve '+state.clues.length+' trace'+(state.clues.length===1?'':'s')+' sur trois.';
  dialog.append(make('p',title,{role:'status'}));
  const actions=make('div','',{class:'eye-dialog-actions'});
  if(state.mode==='new'){
    actions.append(control('Ramasser la pièce',()=>{updateEye({type:'take'});sync()}),control('Laisser la pièce',()=>dialog.close()));
  }else if(state.mode==='paused'){actions.append(control('Reprendre',()=>{updateEye({type:'resume'});sync()}))}
  else{
   if(unfound)actions.append(control('Approcher la pièce',()=>{const next=updateEye({type:'clue',id:clue.id});hapticEye(next);sync()}));
   if(!finished)dialog.append(make('p','Indice : '+nextHint(state),{class:'eye-hint'}));
   if(state.clues.length){const list=make('ul','',{class:'eye-traces'});for(const c of CLUES.filter(c=>state.clues.includes(c.id)))list.append(make('li',c.title+' · '+c.text));dialog.append(list)}
   if(finished)dialog.append(make('blockquote',MEMORY,{class:'eye-memory'}),make('p','Fragment conservé dans ton carnet de terrain. Les habitants n’en savent rien.'));
   if(!finished&&typeof navigator.vibrate==='function'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const label=make('label','',{class:'eye-haptic'}),check=make('input','',{type:'checkbox'});check.checked=state.haptic;check.onchange=()=>updateEye({type:'haptic',enabled:check.checked});label.append(check,document.createTextNode('Vibration tactile (facultative)'));dialog.append(label);
   }
   if(!finished)actions.append(control('Mettre de côté',()=>{updateEye({type:'pause'});dialog.close()}));
  }
  if(!offer&&state.mode!=='new'){
   const reset=make('details','',{class:'eye-reset'});reset.append(make('summary','Recommencer cette découverte'),make('p','Effacer uniquement les traces de l’Œil égaré sur cet appareil.'),control('Effacer les traces de l’Œil',()=>{updateEye({type:'reset'});dialog.close()}));dialog.append(reset);
  }
  dialog.append(actions);
  if(!offer||state.mode!=='new')close.focus({preventScroll:true});
 };
 root.append(dialog);sync();dialog.showModal();dialog.querySelector('.eye-close').focus({preventScroll:true});
 // Dialog keys/gestures must not drive the promenade behind it.
 for(const type of ['pointerdown','pointermove','pointerup','click','keydown','touchstart','touchend'])dialog.addEventListener(type,e=>e.stopPropagation());
 dialog.addEventListener('close',()=>{dialog.remove();if(source?.isConnected&&!source.hidden)source.focus({preventScroll:true});else root.querySelector('.rv-note-close,#porsa-back,#walk-to-mj')?.focus({preventScroll:true})},{once:true});
 return dialog;
}
export function mountEyeScene(root,{place}){
 installEyeStyle();const isPort=place==='port',mark=make('button','',{type:'button',class:'eye-scene-marker','aria-label':isPort?'Examiner la pièce de cuivre':'Examiner le motif de l’îlot','data-eye-marker':place,hidden:''});
 if(isPort)mark.append(make('img','',{src:coinArt,alt:'','aria-hidden':'true'}));else mark.append(make('span','',{class:'eye-sigil','aria-hidden':'true'}));
 root.append(mark);
 const sync=()=>{const state=readEye();mark.hidden=isPort?(!['dock','explore'].includes(root.dataset.phase)||state.mode!=='new'):!(root.dataset.place==='rond'&&root.dataset.walk==='idle'&&eyeAvailable(state,'rond'));};
 mark.onclick=()=>openEyeJournal(root,{offer:isPort,clue:isPort?null:CLUES[0],source:mark});
 const mutation=new MutationObserver(sync);mutation.observe(root,{attributes:true,attributeFilter:['data-phase','data-walk','data-place']});
 window.addEventListener(EYE_EVENT,sync);window.addEventListener('storage',sync);sync();
 window.addEventListener('pagehide',e=>{if(!e.persisted){mutation.disconnect();window.removeEventListener(EYE_EVENT,sync);window.removeEventListener('storage',sync);mark.remove()}});
 return {position(x,y){mark.style.left=x+'px';mark.style.top=y+'px'},guide(){if(!mark.hidden){mark.click();return true}return false}};
}
