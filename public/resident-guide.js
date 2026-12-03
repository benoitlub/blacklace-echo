import {RESIDENT_NAMES,residentProjection} from './resident-policy.js';
import {RESIDENT_STORIES,RESIDENT_PLACES,readStoryJournal} from './resident-stories.js';

export function mountResidentGuide(doc,{base,travel,url,read}={}){
 const make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e};
 const button=make('button','Habitants et récits');button.id='resident-guide';button.setAttribute('aria-haspopup','dialog');
 const dialog=make('dialog');dialog.id='resident-guide-dialog';dialog.setAttribute('aria-labelledby','resident-guide-title');
 const toast=make('p');toast.id='resident-guide-status';toast.setAttribute('role','status');toast.hidden=true;
 const style=make('style');style.textContent=`#resident-guide{position:fixed;right:12px;top:66px;z-index:15;max-width:160px;min-height:44px;padding:10px 12px;border:1px solid #d5b77a88;border-radius:16px;background:#10282bee;color:#ffe9b7;font:14px system-ui}#resident-guide-dialog{box-sizing:border-box;width:min(480px,calc(100% - 24px));max-height:80dvh;overflow:auto;background:#10282b;color:#ffe9b7;border:1px solid #d5b77a;border-radius:18px;padding:20px;font:16px/1.5 system-ui}#resident-guide-dialog::backdrop{background:#03101199}#resident-guide-dialog button,#resident-guide-dialog a{display:inline-block;min-height:44px;box-sizing:border-box;margin:4px 5px 4px 0;padding:10px 12px;background:#264b48;color:#ffe9b7;border:1px solid #d5b77a88;border-radius:10px;font:14px system-ui;text-decoration:none;cursor:pointer}#resident-guide-dialog article{border-top:1px solid #ffe9b733;padding:12px 0}#resident-guide-dialog h2{font:26px Georgia;margin:0 0 12px}#resident-guide-dialog p{margin:8px 0}#resident-guide-dialog .guide-close{float:right}#resident-guide-status{position:fixed;z-index:16;left:12px;right:12px;bottom:72px;padding:12px;border-radius:12px;background:#10282bee;color:#ffe9b7;font:14px system-ui;pointer-events:none}#resident-guide-dialog :focus-visible,#resident-guide:focus-visible{outline:3px solid #ffe9b7;outline-offset:3px}`;
 doc.head.append(style);doc.body.append(button,dialog,toast);
 let request=null,revision=0,timeout=null,alive=true;
 function report(text){toast.textContent=text;toast.hidden=!text;clearTimeout(timeout);timeout=setTimeout(()=>toast.hidden=true,9000)}
 function journal(root){
  const heard=readStoryJournal(doc.defaultView.localStorage);
  root.append(make('h3','Carnet des récits · '+heard.length));
  if(!heard.length)root.append(make('p','Parle aux habitants et choisis « L’histoire de l’île » pour garder leurs récits ici.'));
  for(const [id,stories] of Object.entries(RESIDENT_STORIES))for(const story of stories){if(!heard.includes(story.id))continue;
   const entry=make('details'),summary=make('summary',RESIDENT_NAMES[id]+' · '+story.label);entry.append(summary,make('p',story.text));
   if(story.path){const a=make('a',story.destination);a.href=new URL(story.path,base).href;a.onclick=e=>{e.preventDefault();dialog.close();travel(null,null,story.path)};entry.append(a)}root.append(entry);
  }
 }
 async function render(){
  const version=++revision;request?.abort();request=new AbortController();const abort=setTimeout(()=>request?.abort(),6000);
  dialog.replaceChildren();const close=make('button','Fermer');close.className='guide-close';close.onclick=()=>dialog.close();
  const title=make('h2','Habitants et récits');title.id='resident-guide-title';dialog.append(close,title);
  const intro=make('details');intro.append(make('summary','Premiers repères sur l’île'),make('p','Le port est ton point d’arrivée. Rotas réunit le marché, le salon de thé et les boutiques. Le Max Liberty mène au sentier côtier ; plus loin, la forêt SATOR abrite des dolmens et des passages. Demande à Marty de te présenter Rotas, à Natasha les nouvelles, à Slobodane la forêt et à Nikolas la musique.'));dialog.append(intro);
  const list=make('section');list.setAttribute('aria-label','Où rencontrer les habitants');list.textContent='Recherche des habitants…';dialog.append(list);journal(dialog);
  try{
   const payload=read?await read():await fetch(url,{cache:'no-store',credentials:'omit',signal:request.signal}).then(r=>{if(!r.ok)throw Error('offline');return r.json()});
   if(!alive||version!==revision)return;const projection=residentProjection(payload);list.replaceChildren();
   for(const id of Object.keys(RESIDENT_STORIES)){
    const row=projection.residents.find(r=>r.id===id),where=row&&RESIDENT_PLACES[row.place];
    const card=make('article');card.append(make('strong',RESIDENT_NAMES[id]),make('p',row?(where?.label||row.place)+(row.available?' · disponible':' · au repos'):'Présence non confirmée'));
    if(row?.available&&where?.path){const go=make('button','Rejoindre '+RESIDENT_NAMES[id]+' · '+where.label);go.onclick=()=>{dialog.close();travel(id,row.place,where.path);report('Direction '+where.label+' pour rencontrer '+RESIDENT_NAMES[id]+'.')};card.append(go)}
    else if(row?.available&&!where?.path)card.append(make('p','Ce lieu n’est pas encore ouvert à la visite.'));
    list.append(card);
   }
  }catch{if(alive&&version===revision)list.textContent='Le signal des habitants est indisponible. Tes récits déjà entendus restent consultables.'}
  finally{clearTimeout(abort)}
 }
 button.onclick=()=>{void render();dialog.showModal()};dialog.addEventListener('close',()=>button.focus());
 return {report,destroy(){alive=false;revision++;request?.abort();clearTimeout(timeout);button.remove();dialog.remove();toast.remove();style.remove()}};
}
