/** Discreet, audio-independent field flyers. Their links are single real steps,
 * never a direct jump to the final venue or a claim that a crowd is present. */
export const PROGRAM=Object.freeze({title:'Feuch Frequency',timeLabel:'17h30–18h00',venue:'Plateau Céleste',dayLabel:'Tous les jours',zoneLabel:'Heure de Paris'});
const ROUTES=Object.freeze({
 port:{href:'porsa-rotas/#quai',label:'Vers le rond-point',directions:'Depuis le quai : rond-point, plage de Porsa, Max Liberty. Puis le sentier côtier vers Birdy et la forêt.'},
 max:{href:'max-liberty-sortie/',label:'Sortir du Max',directions:'Depuis le Max : sortir vers le sentier côtier, passer Birdy puis la lisière.'},
 birdy:{href:'#lisiere',label:'Continuer vers la forêt',directions:'Depuis le sentier de Birdy : gagner la lisière et poursuivre sur Blacklace.'}
});
export const POSTER_PATH='assets/events/feuch-frequency-flyer.svg';
const base=new URL('./',import.meta.url);
const appendPath=' Ensuite, suivre la forêt, la cascade du Reboot, la mangrove et la descente volcanique jusqu’au Plateau Céleste.';
export function mountFrequencyFlyer(trigger,site,extra={}){
 const info=ROUTES[site];if(!info)return ()=>{};
 return mountFieldFlyer(trigger,{title:PROGRAM.title,posterPath:POSTER_PATH,time:`${PROGRAM.dayLabel} · ${PROGRAM.timeLabel} (${PROGRAM.zoneLabel})`,venue:PROGRAM.venue,directions:info.directions+appendPath,href:info.href,label:info.label,...extra});
}
// Shared reader for small printed cards; the scene owns the placement and real route.
export function mountFieldFlyer(trigger,info){
 if(!trigger||!info||trigger.dataset.frequencyMounted)return ()=>{};
 const doc=trigger.ownerDocument,win=doc.defaultView;
 const dialog=doc.createElement('dialog');dialog.className='bl-frequency-dialog';if(trigger.dataset.mjDesk)dialog.classList.add('mj-desk-dialog');dialog.setAttribute('aria-label','Flyer : '+info.title);
 const close=doc.createElement('button');close.type='button';close.className='bl-frequency-close';close.setAttribute('aria-label','Refermer le flyer');close.textContent='×';
 const img=doc.createElement('img');img.className='bl-frequency-full-art';img.src=new URL(info.posterPath,base).href;img.alt='';
 const details=doc.createElement('div');details.className='bl-frequency-info';
 const name=doc.createElement('strong');name.textContent=info.title;
 const time=doc.createElement('p');time.className='bl-frequency-time';time.textContent=info.time;
 const venue=doc.createElement('p');venue.className='bl-frequency-venue';venue.textContent=info.venue;
 const directions=doc.createElement('p');directions.textContent=info.directions;
 const route=doc.createElement('a');route.className='bl-frequency-next';route.href=info.href.startsWith('#')?new URL(info.href,win.location.href).href:new URL(info.href,base).href;route.textContent=info.label;
 details.append(name,time,venue,directions);if(info.credit){const credit=doc.createElement('p');credit.className='bl-frequency-credit';credit.textContent=info.credit;details.append(credit);}if(trigger.dataset.mjDesk){dialog.append(close,img,details,route);}else{details.append(route);dialog.append(close,img,details);}doc.body.append(dialog);
 const open=()=>{if(!dialog.open){dialog.showModal();close.focus({preventScroll:true});}};
 const hide=()=>{if(dialog.open)dialog.close();};
 const restore=()=>{if(trigger.isConnected&&trigger.getClientRects().length)trigger.focus({preventScroll:true});};
 const cancel=event=>{event.preventDefault();hide();};
 const backdrop=event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)hide();}};
 trigger.addEventListener('click',open);close.addEventListener('click',hide);dialog.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});dialog.addEventListener('cancel',cancel);dialog.addEventListener('close',restore);dialog.addEventListener('click',backdrop);
 // The ordinary anchor is handled by the island shell (including same-scene hash navigation).
 route.addEventListener('click',hide);
 trigger.dataset.frequencyMounted='true';trigger.hidden=false;trigger.disabled=false;
 const destroy=()=>{trigger.removeEventListener('click',open);dialog.removeEventListener('close',restore);delete trigger.dataset.frequencyMounted;hide();dialog.remove();};
 return destroy;
}
function mountStatic(){
 if(typeof document==='undefined')return;
 const cleanups=Array.from(document.querySelectorAll('[data-frequency-static]')).map(trigger=>mountFrequencyFlyer(trigger,trigger.dataset.frequencyStatic));
 window.addEventListener('pagehide',event=>{if(!event.persisted)cleanups.forEach(cleanup=>cleanup());},{once:true});
}
if(typeof document!=='undefined')mountStatic();
