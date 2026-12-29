import {terraceBook} from './terrace-book.mjs';
import {createReadingSession} from './reading-session.mjs';
const storeKey='blacklace.birdy.reading.'+terraceBook.id;
const $=id=>document.getElementById(id);
const element=(tag,className,text)=>{
 const node=document.createElement(tag);if(className)node.className=className;
 if(text!==undefined)node.textContent=text;return node;
};
export function mountTerraceReading(){
 const bay=$('baie'),world=$('world'),panorama=$('panorama');
 const found=$('birdy-found-book'),shortcut=$('birdy-reading-shortcut');
 const panel=$('birdy-reader'),leaf=$('birdy-reading-paper'),turn=$('birdy-next-page'),prev=$('birdy-prev-page'),closeButton=$('birdy-put-book');
 const count=$('birdy-reading-count'),status=$('birdy-reading-status'),left=$('birdy-facing-page'),restart=$('birdy-reading-restart');
 const buy=$('birdy-reading-buy');
 found.querySelector('img').src=terraceBook.cover;
 buy.href=terraceBook.shop;
 let bookmark=0,session=null,opener=null,gesture=null;
 try{const saved=localStorage.getItem(storeKey);if(saved!==null)bookmark=Number(saved);}catch{}
 function persist(value){
  bookmark=value;try{localStorage.setItem(storeKey,String(bookmark));}catch{}
 }
 function paint(){
  const s=session.state,page=terraceBook.pages[s.page];
  leaf.replaceChildren();left.replaceChildren();
  prev.disabled=s.page<=s.start;prev.hidden=s.finished;closeButton.hidden=s.finished;
  restart.hidden=!s.bookFinished;
  buy.hidden=!s.bookFinished;
  // Frontispiece on the facing leaf, or the real previous page on landscape.
  const before=terraceBook.pages[s.page-1];
  if(before&&!s.finished){
    const small=element('div','birdy-prev-ink');
    for(const paragraph of before.paragraphs)small.append(element('p','',paragraph));
    left.append(small,element('span','birdy-folio',String(before.number)));
  }else{
    const cover=element('img','birdy-frontispiece');cover.src=terraceBook.cover;cover.alt=terraceBook.title;
    left.append(cover,element('span','birdy-inscription',terraceBook.author));
  }
  if(s.finished){
   count.textContent=s.bookFinished?'Fin de l’extrait':'Marque-page glissé';
   status.textContent=s.bookFinished?'Tu as lu le prologue.':'La suite t’attendra sur le muret.';
   const end=element('div','birdy-reading-end');
   end.append(element('span','birdy-reading-ornament','✦'),
      element('h2','',s.bookFinished?'Fin du prologue':'À bientôt sur la terrasse'),
      element('p','',s.bookFinished?'La suite du roman est disponible auprès de l’auteur.':'Ta prochaine page est conservée sur cet appareil.'));
   leaf.append(end);
   turn.textContent='Reposer le livre';
  }else{
   count.textContent='Page '+page.number+' · '+(s.page-s.start+1)+'/'+(s.limit-s.start);
   status.textContent='Les Chroniques du Feuch';
   if(page.heading){
     leaf.append(element('span','birdy-prologue','PROLOGUE'),element('h2','birdy-page-title',page.heading));
   }
   for(const paragraph of page.paragraphs)leaf.append(element('p','birdy-book-paragraph',paragraph));
   leaf.append(element('span','birdy-folio',String(page.number)));
   turn.textContent=s.page+1>=s.limit?'Terminer la lecture':'Page suivante';
  }
  leaf.scrollTop=0;left.scrollTop=0;
 }
 function open(event){
  if(panel.hidden===false||bay.hidden)return;
  opener=event?.currentTarget||shortcut;
  session=createReadingSession(terraceBook.pages.length,bookmark);
  persist(session.state.nextUnread);
  panel.hidden=false;bay.dataset.reading='true';world.dataset.reading='true';
  found.hidden=true;paint();
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm)panel.animate?.([{transform:'translate(-50%,34px) scale(.83)',opacity:.15},{transform:'translate(-50%,0) scale(1)',opacity:1}],{duration:420,easing:'cubic-bezier(.16,.78,.28,1)'});
  leaf.focus({preventScroll:true});
 }
 function close(restore=true){
  if(panel.hidden)return;
  panel.hidden=true;delete bay.dataset.reading;delete world.dataset.reading;
  found.hidden=false;gesture=null;
  if(restore)(opener?.isConnected?opener:shortcut).focus({preventScroll:true});
  opener=null;session=null;
 }
 function next(){
  if(!session)return;
  if(session.state.finished){close();return;}
  persist(session.next().nextUnread);paint();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)leaf.animate?.([{transform:'rotateY(-7deg)',opacity:.6},{transform:'rotateY(0)',opacity:1}],{duration:230,easing:'ease-out'});
 }
 function previous(){if(!session||session.state.page<=session.state.start)return;session.previous();paint();}
 found.addEventListener('click',open);shortcut.addEventListener('click',open);
 closeButton.addEventListener('click',()=>close());turn.addEventListener('click',next);prev.addEventListener('click',previous);
 restart.addEventListener('click',()=>{persist(0);session=createReadingSession(terraceBook.pages.length,0);paint();leaf.focus({preventScroll:true});});
 panel.addEventListener('keydown',e=>{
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
 return {close};
}
