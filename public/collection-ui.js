import { mountCameraAlbum } from './island-camera-album.mjs';
import { PROFILES, profileFor } from './collection-session.js?v=pepin-roll-2';

export function mountCollectionUI(doc, session) {
  const style = doc.createElement('style');
  style.textContent = `
  #island-bag{position:fixed;z-index:15;bottom:max(12px,env(safe-area-inset-bottom));left:max(12px,env(safe-area-inset-left));width:44px;height:44px;box-sizing:border-box;background:#10282b99;color:#ffe9b7;border:1px solid #ffe9b777;border-radius:50%;padding:0;min-height:44px;font:15px system-ui}
  #island-calm{position:fixed;z-index:15;bottom:max(12px,env(safe-area-inset-bottom));left:calc(max(12px,env(safe-area-inset-left)) + 52px);width:44px;height:44px;box-sizing:border-box;background:#10282b99;color:#ffe9b7;border:1px solid #ffe9b777;border-radius:50%;padding:0;min-height:44px}
  #bag-dialog{box-sizing:border-box;width:min(460px,calc(100% - 24px));max-height:80dvh;overflow:auto;background:#10282b;color:#ffe9b7;border:1px solid #d9c39b;border-radius:18px;padding:20px;font:16px/1.45 system-ui}
  #bag-dialog::backdrop{background:#03101199}#bag-dialog h2{margin:0 0 12px;font:26px Georgia}#bag-dialog button{min-height:44px;padding:10px 14px;background:#264b48;color:#fff4d8;border:1px solid #d9c39b77;border-radius:12px;font:inherit;cursor:pointer}#bag-dialog article{border-top:1px solid #ffe9b733;padding:14px 0}#bag-dialog article p{margin:4px 0 10px}#bag-dialog input{width:100%;min-height:44px}#bag-dialog .bag-close{float:right}#bag-live{min-height:1.5em}#island-calm[hidden]{display:none}
  `;
  doc.head.append(style);
  const button = doc.createElement('button'); button.id = 'island-bag'; button.type = 'button'; button.setAttribute('aria-haspopup','dialog');
  const calm = doc.createElement('button'); calm.id = 'island-calm'; calm.type = 'button'; calm.textContent = '↺'; calm.setAttribute('aria-label','Retour au calme'); calm.title='Retour au calme'; calm.hidden = true;
  const cameraAlbum = mountCameraAlbum(doc);
  const dialog = doc.createElement('dialog'); dialog.id = 'bag-dialog'; dialog.setAttribute('aria-labelledby','bag-title');
  const toast = doc.createElement('p'); toast.setAttribute('role','status'); toast.hidden=true;
  Object.assign(toast.style,{position:'fixed',zIndex:'16',bottom:'76px',left:'12px',maxWidth:'calc(100% - 80px)',padding:'10px',background:'#10282bee',color:'#ffe9b7',borderRadius:'12px',pointerEvents:'none'});
  let toastTimer;
  doc.body.append(button, calm, dialog, toast);
  const make = (tag, text) => { const el=doc.createElement(tag); if (text) el.textContent=text; return el; };
  function status() {
    const bag=session.bag(), state=session.snapshot();
    const available=Object.values(bag).filter(item=>item.consumedAt == null);
    const count=available.length + Number(cameraAlbum.isBorrowed()), mushrooms=available.filter(item=>item.kind==='mushroom').length;
    button.textContent='♧ '+count; button.setAttribute('aria-label','Sac · '+count); button.title='Sac du voyageur';
    const queue=dialog.querySelector('#bag-stock');
    if(queue)queue.textContent=`${mushrooms} à manger · ${count-mushrooms} réutilisable${count-mushrooms===1?'':'s'}`;
    calm.hidden=!state.profiles.length;
    // External playback's resume control shares this corner: lift the calm control.
    
    const active=dialog.querySelector('#bag-active');
    if(active) active.textContent=state.profiles.length ? state.profiles.map(p=>PROFILES[p].label).join(' + ')+' · '+Math.ceil(state.remaining/1000)+' s' : 'Aucun effet actif.';
  }
  function render() {
    dialog.replaceChildren();
    const close=make('button','Fermer'); close.className='bag-close'; close.onclick=()=>dialog.close();
    const title=make('h2','Le sac du voyageur'); title.id='bag-title';
    dialog.append(close,title,make('p','Mange un champignon pour éveiller le décor pendant 90 secondes. Les artefacts sont réutilisables ; les découvertes restent dans ton carnet.'));
    if(doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) dialog.append(make('p','Mouvements réduits activés : les déformations sont suspendues.'));
    const stock=make('p'); stock.id='bag-stock'; dialog.append(stock);
    const active=make('p'); active.id='bag-active'; dialog.append(active);
    const label=make('label','Intensité des déformations'); label.htmlFor='bag-intensity';
    const range=make('input'); range.id='bag-intensity'; range.type='range'; range.min='0'; range.max='100'; range.value=String(Math.round(session.snapshot().intensity*100)); range.oninput=()=>session.setIntensity(Number(range.value)/100);
    const stop=make('button','Retour au calme'); stop.onclick=()=>{session.stop();status()};
    dialog.append(label,range,stop);
    const live=make('p'); live.id='bag-live'; live.setAttribute('role','status'); dialog.append(live);
    let available=0, eaten=0;
    for (const [key,item] of Object.entries(session.bag())) {
      if(item.consumedAt != null){eaten++;continue} available++;
      const row=make('article'); row.append(make('strong',item.name),make('p',PROFILES[profileFor(item)].description));
      const use=make('button',(item.kind==='mushroom'?'Manger · ':'Activer · ')+item.name);
      use.onclick=()=>{const result=session.use(key);if(result.ok){dialog.close();calm.focus();toast.textContent=result.message+(item.kind==='mushroom'?'':' L’objet reste dans le sac.');toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4500)}else live.textContent=result.message;status()};
      row.append(use); dialog.append(row);
    }
    const camera=make('article');
    camera.append(make('strong','Appareil photo'),make('p',cameraAlbum.isBorrowed()?'Emprunt gratuit · paysage virtuel seulement.':'À emprunter gratuitement au comptoir de la guérite de Marie-Jeanne.'));
    if(cameraAlbum.isBorrowed()){
      const album=make('button','Appareil photo · ouvrir l’album');
      album.type='button';album.onclick=()=>{dialog.close();cameraAlbum.open(button)};
      camera.append(album);
      if(cameraAlbum.isSupported()){
        const aim=make('button','Viser le décor');
        aim.type='button';aim.onclick=()=>{dialog.close();cameraAlbum.aim(button)};
        camera.append(aim);
      }
    }
    dialog.append(camera);
    if(!available && !cameraAlbum.isBorrowed()) dialog.append(make('p','Ton sac est vide. Les champignons et les prismes se découvrent le long des sentiers.'));
    if(eaten) dialog.append(make('p',eaten+' champignon'+(eaten>1?'s mangés':' mangé')+' · découverte conservée dans le carnet.'));
    status();
  }
  button.onclick=()=>{render();dialog.showModal()};
  calm.onclick=()=>{session.stop();status();button.focus()};
  dialog.addEventListener('close',()=>{if(!doc.querySelector('#camera-album[open],#camera-aim:not([hidden])'))button.focus()});
  const timer=setInterval(status,250); status();
  return { destroy(){clearInterval(timer);clearTimeout(toastTimer);cameraAlbum.destroy();toast.remove();button.remove();calm.remove();dialog.remove();style.remove()} };
}
