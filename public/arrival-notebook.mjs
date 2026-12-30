// Carnet d’arrivée : récit éditorial du visiteur, jamais une parole de PNJ.
export const CHAPTERS=Object.freeze([
  {
    "title": "Une île inventée",
    "text": "Blacklace Island est un monde imaginaire conçu par Benoît Lubert avec ses Esprits Auxiliaires. Dans son histoire, Aloisia a façonné l’île et sa nature."
  },
  {
    "title": "Une mémoire oubliée",
    "text": "Les habitants ont oublié Aloisia. Ils poursuivent leurs vies, leurs fêtes et leurs histoires sans savoir qu’ils peuplent un univers observé depuis la galaxie. Ici, rien ne t’oblige à suivre un scénario."
  },
  {
    "title": "Un monde de créations",
    "text": "Romans, jeux, vidéos, musique, créations visuelles… Les œuvres de Benoît prennent vie dans les lieux et sur BNN24. Pro.Hibited Network, YouTube, Instagram et TikTok les prolongent. Explore à ton rythme."
  }
].map(Object.freeze));
export function chapterFor(place){return place==='rond'?2:place==='quai'||place==='dock'?1:0;}
export function mountArrivalNotebook(host,{initial=0,scene=null}={}){
 if(!host||host.dataset.notebookMounted)return ()=>{};
 const doc=host.ownerDocument,details=doc.createElement('details');
 details.className='bl-notebook';details.open=host.dataset.blacklaceNotebook==='greeting';
 const summary=doc.createElement('summary');summary.className='bl-notebook-summary';
 const body=doc.createElement('div');body.className='bl-notebook-body';
 const title=doc.createElement('strong');title.className='bl-notebook-title';
 const text=doc.createElement('p');text.className='bl-notebook-copy';
 const nav=doc.createElement('nav');nav.className='bl-notebook-nav';nav.setAttribute('aria-label','Chapitres du carnet');
 const previous=doc.createElement('button');previous.type='button';previous.textContent='‹ Précédent';previous.setAttribute('aria-label','Chapitre précédent');
 const next=doc.createElement('button');next.type='button';next.textContent='Suivant ›';next.setAttribute('aria-label','Chapitre suivant');
 nav.append(previous,next);body.append(title,text,nav);details.append(summary,body);
 host.replaceChildren(details);host.dataset.notebookMounted='true';
 let index=initial;
 const render=()=>{const chapter=CHAPTERS[index];summary.textContent=`Carnet de voyage · ${index+1}/${CHAPTERS.length}`;title.textContent=chapter.title;text.textContent=chapter.text;host.dataset.chapter=String(index+1);previous.disabled=index===0;next.disabled=index===CHAPTERS.length-1;};
 const move=step=>{index=Math.max(0,Math.min(CHAPTERS.length-1,index+step));render();};
 previous.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
 // The promenade can continue: don't bubble gestures into its camera or start a walk.
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','touchstart','touchmove','touchend'])host.addEventListener(type,e=>e.stopPropagation());
 const sync=()=>{if(!scene)return;const place=scene.dataset.place||scene.dataset.phase||'quay';
   if(!details.open){index=chapterFor(place);render();}
 };
 const observer=scene?new MutationObserver(sync):null;
 if(observer)observer.observe(scene,{attributes:true,attributeFilter:['data-place','data-phase']});
 details.addEventListener('toggle',()=>{if(!details.open)sync();});
 render();sync();
 return()=>{observer?.disconnect();};
}
if(typeof document!=='undefined'){
 const disposers=[];
 for(const host of document.querySelectorAll('[data-blacklace-notebook]')){
  const type=host.dataset.blacklaceNotebook;
  const scene=type==='porsa'?document.querySelector('#porsa'):type==='port'?document.querySelector('#port'):null;
  disposers.push(mountArrivalNotebook(host,{initial:type==='porsa'?1:0,scene}));
 }
 window.addEventListener('pagehide',e=>{if(!e.persisted)for(const dispose of disposers)dispose();},{once:true});
}
