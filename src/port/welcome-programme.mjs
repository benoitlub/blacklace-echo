// The announced calendar is the single source of confirmed dates. Feuch
// Frequency is a forthcoming project, not a confirmed event or a live set.
export function welcomeProgramme(now = Date.now(), getAnnouncement) {
  const announced = typeof getAnnouncement === 'function' ? getAnnouncement(now) : null;
  return {
    officialAvailable: typeof getAnnouncement === 'function',
    official: announced ? [
      ...(announced.carnival ? [{time:announced.carnival.timeLabel, title:announced.carnival.label, place:'Rotas'}] : []),
      ...announced.slots.map(slot=>({time:slot.timeLabel,title:slot.label,place:announced.venue})),
    ] : [],
    day: announced?.dayLabel ?? '',
    next: {
      title:'Feuch Frequency',
      place:'Plateau Céleste',
      status:'En préparation · dates à confirmer',
      description:'Un rendez-vous de trance psychédélique envisagé pour la mi-janvier : 48 heures de mix, scène et lumières en préparation.',
      directions:'Depuis le port, prends le chemin du rond-point, puis la plage vers Max Liberty. Suis le sentier côtier, traverse la forêt et passe la cascade, la mangrove et la descente volcanique jusqu’au Plateau Céleste.',
    },
  };
}

export function mountWelcomeProgramme({dialog,button,onDirections,loadAnnouncement,now=Date.now}) {
  let provider, pending, timer;
  const content = dialog.querySelector('[data-mj-programme-content]');
  const close = dialog.querySelector('[data-mj-programme-close]');
  const directions = dialog.querySelector('[data-mj-programme-directions]');
  function el(tag, text, parent) {
    const node=dialog.ownerDocument.createElement(tag);node.textContent=text;parent.append(node);return node;
  }
  function render() {
    const data=welcomeProgramme(now(),provider);
    content.replaceChildren();
    if(data.official.length){
      el('h3',data.day+' · heure de Paris',content);
      const list=el('ul','',content);
      for(const row of data.official)el('li',row.time+' · '+row.title+' — '+row.place,list);
    }else{
      el('p',data.officialAvailable ? 'Aucun prochain horaire officiel annoncé pour le moment.' : 'Horaires officiels momentanément indisponibles.',content);
    }
    const card=el('section','',content);
    card.className='mj-programme-next';
    el('h3',data.next.title+' · '+data.next.place,card);
    el('strong',data.next.status,card);
    el('p',data.next.description,card);
    el('p',data.next.directions,card);
  }
  function open(){
    render();if(!dialog.open)dialog.showModal();close.focus();
    clearInterval(timer);timer=setInterval(()=>{if(dialog.open)render();},15000);
    if(!provider && !pending){
      pending=Promise.resolve().then(loadAnnouncement).then(module=>{
        if(typeof module.getAnnouncement==='function')provider=module.getAnnouncement;
        if(dialog.open)render();
      }).catch(()=>{}).finally(()=>{pending=undefined;});
    }
  }
  button.addEventListener('click',open);
  close.addEventListener('click',()=>dialog.close());
  // Do not let the port's global Escape handler leave the booth.
  dialog.addEventListener('keydown',event=>{if(event.key==='Escape')event.stopPropagation();});
  dialog.addEventListener('close',()=>{clearInterval(timer);if(button.isConnected&&!button.closest('[hidden]'))button.focus({preventScroll:true});});
  directions.addEventListener('click',()=>{dialog.close();onDirections();});
  return {close:()=>{if(dialog.open)dialog.close();}};
}
