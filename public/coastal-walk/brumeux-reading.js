// A local scene adapter for the existing secret library; no Worker or new route.
export function createBrumeuxReading(stage){
  const area=document.createElement('section');
  area.id='brumeux-reading';
  area.hidden=true;
  area.setAttribute('aria-label','Lire à la bibliothèque du Brumeux');
  area.innerHTML=`
    <p id="brumeux-phase" hidden>Décor de jour retrouvé · version nocturne à venir</p>
    <button id="brumeux-book" type="button" aria-label="Choisir une courte lecture" aria-expanded="false" aria-controls="brumeux-shelf" disabled>
      <img alt="" hidden><span>Lire</span>
    </button>
    <div id="brumeux-shelf" hidden aria-label="Choisir une lecture">
      <div class="brumeux-book-meta"><strong id="brumeux-book-title"></strong><small id="brumeux-book-author"></small></div>
      <p>Reprendre au marque-page, ici ou ailleurs sur l’île.</p>
      <div class="brumeux-choices">
        <button type="button" data-pages="2">Lire 2 pages</button>
        <button type="button" data-pages="3">Lire 3 pages</button>
        <button type="button" id="brumeux-dismiss">Reposer</button>
      </div>
    </div>
    <p id="brumeux-load-status" role="status" hidden></p>`;
  stage.append(area);
  const get=id=>area.querySelector('#'+id),trigger=get('brumeux-book'),shelf=get('brumeux-shelf'),phase=get('brumeux-phase'),status=get('brumeux-load-status');
  const controls=[...shelf.querySelectorAll('[data-pages]')];
  let reader=null, loading=null, selection=2, active=false;
  // Match the exact 1672×941 registration with the existing 110%-cover scene.
  // Choose the wood tabletop between the hourglass and rolled map; both crops
  // preserve a reachable hotspot. The reader itself lives outside #world.
  function place(){
    if(!active)return;
    const w=stage.clientWidth,h=stage.clientHeight,scale=Math.max(w*1.1/1672,h*1.1/941);
    const x=w/2+(.44-.5)*1672*scale,y=h/2+(.82-.5)*941*scale;
    trigger.style.left=Math.max(42,Math.min(w-42,x))+'px';
    trigger.style.top=Math.max(60,Math.min(h-50,y))+'px';
  }
  function closeShelf(focus=false){
    shelf.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    if(focus&&active)trigger.focus({preventScroll:true});
  }
  trigger.addEventListener('click',()=>{
    if(!reader||reader.isOpen)return;
    const open=shelf.hidden;
    shelf.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
    if(open)controls[0].focus({preventScroll:true});
  });
  get('brumeux-dismiss').addEventListener('click',()=>closeShelf(true));
  area.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!shelf.hidden){e.preventDefault();e.stopPropagation();closeShelf(true);}
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft')e.stopPropagation();
  });
  controls.forEach(button=>button.addEventListener('click',()=>{selection=Number(button.dataset.pages);}));
  function prepare(){
    if(reader||loading)return;
    loading=Promise.all([import('../island-reading.js'),import('../island-reading-book.mjs')]).then(([module,content])=>{
      const book=content.chroniclesBook;
      const cover=trigger.querySelector('img');cover.src=new URL(book.cover,new URL('../island-reading-book.mjs',import.meta.url)).href;cover.hidden=false;
      get('brumeux-book-title').textContent=book.title;get('brumeux-book-author').textContent=book.author;
      reader=module.mountIslandReading({host:stage,scene:stage,controls,book,prefix:'brumeux',label:'Lire à la bibliothèque du Brumeux',
        pagesPerVisit:()=>selection,showShopOnPartial:false,returnFocus:trigger,available:()=>active&&!shelf.hidden,
        onOpen(){closeShelf();},onClose(){closeShelf();}});
      trigger.disabled=false;status.hidden=true;
    }).catch(()=>{
      status.textContent='Lecture momentanément indisponible. Le chemin de retour reste ouvert.';
      status.hidden=!active;loading=null;
    });
  }
  const resize=new ResizeObserver(place);resize.observe(stage);
  return {
    select(id,currentPhase){
      const next=id==='brumeux-library';
      if(!next){active=false;reader?.close(false);closeShelf();area.hidden=true;return;}
      active=true;area.hidden=false;phase.hidden=currentPhase!=='night';place();prepare();
    },
    get isOpen(){return Boolean(reader?.isOpen)}
  };
}
