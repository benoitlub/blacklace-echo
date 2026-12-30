
import {createReadingSession} from './island-reading-session.mjs';


const element=(tag,className,text)=>{
 const node=document.createElement(tag);if(className)node.className=className;
 if(text!==undefined)node.textContent=text;return node;
};
// Mount outside distorted scene planes. The caller supplies scenery and triggers.
export function mountIslandReading({host=document.body,scene=host,controls=[],book,prefix='bl',label='Lire',available=()=>true,pagesPerVisit=3,showShopOnPartial=true,returnFocus=null,onOpen=()=>{},onClose=()=>{}}){
 const root=host.ownerDocument.documentElement;
 const id=name=>prefix+'-'+name;
 const storeKey='blacklace.reading.'+book.id;
 const legacyKey=book.legacyId?'blacklace.birdy.reading.'+book.legacyId:null;
 const coverURL=new URL(book.cover,import.meta.url).href;
 const panel=element('div','bl-reader');panel.id=id('reader');panel.hidden=true;panel.setAttribute('role','region');panel.setAttribute('aria-label',label);
 panel.innerHTML=`<div class="birdy-open-book">
 <div id="${id('facing-page')}" class="birdy-book-page bl-facing-page" aria-hidden="true"></div>
 <article id="${id('reading-paper')}" class="birdy-book-page bl-reading-paper" tabindex="0" aria-label="Page de lecture"></article></div>
 <div class="birdy-reading-dock">
 <div aria-live="polite"><strong id="${id('reading-count')}"></strong><small class="bl-reading-status" id="${id('reading-status')}"></small></div>
 <button id="${id('put-book')}" type="button">Marque-page · reposer</button>
 <button id="${id('prev-page')}" type="button">Précédente</button>
 <button class="bl-next-page" id="${id('next-page')}" type="button">Page suivante</button>
 <button id="${id('reading-restart')}" type="button" hidden>Relire</button>
 <a class="bl-reading-buy" id="${id('reading-buy')}" hidden>Librairie de Rotas</a>
 </div>`;
 host.append(panel);
 const $=name=>panel.querySelector('#'+id(name));
 const leaf=$('reading-paper'),turn=$('next-page'),prev=$('prev-page'),closeButton=$('put-book'),count=$('reading-count'),status=$('reading-status'),left=$('facing-page'),restart=$('reading-restart'),buy=$('reading-buy');
 buy.href=new URL(book.shop,import.meta.url).href;
 let bookmark=0,session=null,opener=null,gesture=null;
 const visitLength=()=>typeof pagesPerVisit==='function'?pagesPerVisit():pagesPerVisit;
 function loadBookmark(){
   try{const saved=localStorage.getItem(storeKey)??(legacyKey&&localStorage.getItem(legacyKey));if(saved!==null)bookmark=Number(saved);}catch{}
 }
 for(const trigger of controls){const image=trigger.querySelector('img');if(image)image.src=coverURL;}
 function persist(value){
  bookmark=value;try{localStorage.setItem(storeKey,String(bookmark));}catch{}
 }
 function paint(){
  const s=session.state,page=book.pages[s.page];
  leaf.replaceChildren();left.replaceChildren();
  prev.disabled=s.page<=s.start;prev.hidden=s.finished;closeButton.hidden=s.finished;
  restart.hidden=!(s.finished&&s.bookFinished);
  buy.hidden=!(s.finished&&(s.bookFinished||showShopOnPartial));
  // Frontispiece on the facing leaf, or the real previous page on landscape.
  const before=book.pages[s.page-1];
  if(before&&!s.finished){
    const small=element('div','birdy-prev-ink');
    for(const paragraph of before.paragraphs)small.append(element('p','',paragraph));
    left.append(small,element('span','birdy-folio',String(before.number)));
  }else{
    const cover=element('img','birdy-frontispiece');cover.src=coverURL;cover.alt=book.title;
    left.append(cover,element('span','birdy-inscription',book.author));
  }
  if(s.finished){
   count.textContent=s.bookFinished?'Fin de l’extrait':'Marque-page glissé';
   status.textContent=s.bookFinished?'Tu as lu les premiers chapitres.':'La suite t’attendra ici ou dans un autre lieu de repos.';
   const end=element('div','birdy-reading-end');
   end.append(element('span','birdy-reading-ornament','✦'),
      element('h2','',s.bookFinished?'Fin de l’extrait':'À bientôt'),
      element('p','',s.bookFinished?'Retrouve le roman complet à la librairie de Rotas.':'Ton marque-page est conservé sur cet appareil, partout sur Blacklace.'));
   leaf.append(end);
   turn.textContent='Reposer le livre';
  }else{
   count.textContent='Page '+page.number+' · '+(s.page-s.start+1)+'/'+(s.limit-s.start);
   status.textContent=book.title;
   if(page.heading){
     leaf.append(element('span','birdy-prologue',page.label||''),element('h2','birdy-page-title',page.heading));
   }
   for(const paragraph of page.paragraphs)leaf.append(element('p','birdy-book-paragraph',paragraph));
   leaf.append(element('span','birdy-folio',String(page.number)));
   turn.textContent=s.page+1>=s.limit?'Terminer la lecture':'Page suivante';
  }
  leaf.scrollTop=0;left.scrollTop=0;
 }
 function open(event){
  if(!panel.hidden||!available())return;
  loadBookmark();
  opener=event?.currentTarget||controls[0];
  session=createReadingSession(book.pages.length,bookmark,visitLength());
  persist(session.state.nextUnread);
  panel.hidden=false;scene.dataset.reading='true';root.dataset.islandReading='true';
  onOpen();paint();
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm)panel.animate?.([{transform:'translate(-50%,34px) scale(.83)',opacity:.15},{transform:'translate(-50%,0) scale(1)',opacity:1}],{duration:420,easing:'cubic-bezier(.16,.78,.28,1)'});
  leaf.focus({preventScroll:true});
 }
 function close(restore=true){
  if(panel.hidden)return;
  panel.hidden=true;delete scene.dataset.reading;delete root.dataset.islandReading;
  gesture=null;onClose();
  if(restore)(returnFocus?.isConnected?returnFocus:opener?.isConnected?opener:controls[0])?.focus({preventScroll:true});
  opener=null;session=null;
 }
 function next(){
  if(!session)return;
  if(session.state.finished){close();return;}
  persist(session.next().nextUnread);paint();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)leaf.animate?.([{transform:'rotateY(-7deg)',opacity:.6},{transform:'rotateY(0)',opacity:1}],{duration:230,easing:'ease-out'});
 }
 function previous(){if(!session||session.state.page<=session.state.start)return;session.previous();paint();}
 for(const trigger of controls)trigger.addEventListener('click',open);
 closeButton.addEventListener('click',()=>close());turn.addEventListener('click',next);prev.addEventListener('click',previous);
 restart.addEventListener('click',()=>{persist(0);session=createReadingSession(book.pages.length,0,visitLength());paint();leaf.focus({preventScroll:true});});
 panel.addEventListener('keydown',e=>{
   if(['Escape','ArrowRight','ArrowLeft'].includes(e.key))e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();close();}
   else if(e.key==='ArrowRight'){e.preventDefault();next();}
   else if(e.key==='ArrowLeft'){e.preventDefault();previous();}
 });
 // A horizontal page gesture coexists with vertically scrolling the page.
 leaf.addEventListener('pointerdown',e=>{gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
 leaf.addEventListener('pointerup',e=>{
  if(gesture?.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
  if(Math.abs(dx)>65&&Math.abs(dx)>1.8*Math.abs(dy)){if(dx<0)next();else previous();}
 });
 leaf.addEventListener('pointercancel',()=>{gesture=null;});
 return {open,close,get isOpen(){return !panel.hidden;}};
}
