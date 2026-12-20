import { PROFILES, profileFor } from './collection-session.js?v=pepin-roll-2';

export function mountCollectionUI(doc, session) {
  const style = doc.createElement('style');
  style.textContent = `
  #island-bag{position:fixed;z-index:15;bottom:max(12px,env(safe-area-inset-bottom));left:max(12px,env(safe-area-inset-left));width:44px;height:44px;box-sizing:border-box;background:#10282b99;color:#ffe9b7;border:1px solid #ffe9b777;border-radius:50%;padding:0;min-height:44px;font:15px system-ui}
  #island-calm{position:fixed;z-index:15;bottom:max(12px,env(safe-area-inset-bottom));left:calc(max(12px,env(safe-area-inset-left)) + 52px);width:44px;height:44px;box-sizing:border-box;background:#10282b99;color:#ffe9b7;border:1px solid #ffe9b777;border-radius:50%;padding:0;min-height:44px}
  #bag-dialog{box-sizing:border-box;width:min(460px,calc(100% - 24px));max-height:80dvh;overflow:auto;background:#10282b;color:#ffe9b7;border:1px solid #d9c39b;border-radius:18px;padding:20px;font:16px/1.45 system-ui}
  #bag-dialog::backdrop{background:#03101199}#bag-dialog h2{margin:0 0 12px;font:26px Georgia}#bag-dialog button{min-height:44px;padding:10px 14px;background:#264b48;color:#fff4d8;border:1px solid #d9c39b77;border-radius:12px;font:inherit;cursor:pointer}#bag-dialog article{border-top:1px solid #ffe9b733;padding:14px 0}#bag-dialog article p{margin:4px 0 10px}#bag-dialog input{width:100%;min-height:44px}#bag-dialog .bag-close{float:right}#bag-live{min-height:1.5em}#island-calm[hidden]{display:none}
  #bag-dialog .bag-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:12px 0}#bag-dialog .bag-grid article{border:1px solid #d9c39b55;border-radius:14px;padding:12px;background:linear-gradient(145deg,#294b46,#142e30);display:flex;flex-direction:column;gap:6px}#bag-dialog .bag-symbol{font-size:36px;line-height:1.2;text-align:center;padding:8px;background:#10282b;border-radius:10px}#bag-dialog .bag-grid button{margin-top:auto;width:100%;font-size:14px}#bag-dialog .bag-kind{font-size:12px;color:#e3cda0}#bag-dialog .bag-grid p{font-size:14px}#bag-dialog #bag-active{padding:10px;border:1px solid #d9c39b55;border-radius:10px}#bag-dialog .bag-close{margin-left:8px}#bag-dialog input{box-sizing:border-box}
  `;
  doc.head.append(style);
  const button = doc.createElement('button'); button.id = 'island-bag'; button.type = 'button'; button.setAttribute('aria-haspopup','dialog');
  const calm = doc.createElement('button'); calm.id = 'island-calm'; calm.type = 'button'; calm.textContent = '↺'; calm.setAttribute('aria-label','Retour au calme'); calm.title='Retour au calme'; calm.hidden = true;
  const dialog = doc.createElement('dialog'); dialog.id = 'bag-dialog'; dialog.setAttribute('aria-labelledby','bag-title');
  const toast = doc.createElement('p'); toast.setAttribute('role','status'); toast.hidden=true;
  Object.assign(toast.style,{position:'fixed',zIndex:'16',bottom:'76px',left:'12px',maxWidth:'calc(100% - 80px)',padding:'10px',background:'#10282bee',color:'#ffe9b7',borderRadius:'12px',pointerEvents:'none'});
  let toastTimer;
  doc.body.append(button, calm, dialog, toast);
  const make = (tag, text) => { const el=doc.createElement(tag); if (text) el.textContent=text; return el; };
  function status() {
    const bag=session.bag(), state=session.snapshot();
    const count=Object.values(bag).filter(item=>item.consumedAt == null).length;
    button.textContent='🎒 '+count; button.setAttribute('aria-label','Sac · '+count); button.title='Sac du voyageur';
    calm.hidden=!state.profiles.length;
    // External playback's resume control shares this corner: lift the calm control.
    
    const active=dialog.querySelector('#bag-active');
    if(active) active.textContent=state.profiles.length ? state.profiles.map(p=>PROFILES[p].label).join(' + ')+' · '+Math.ceil(state.remaining/1000)+' s' : 'Aucun effet actif.';
  }
  function render() {
    dialog.replaceChildren();
    const close=make('button','Fermer'); close.className='bag-close'; close.onclick=()=>dialog.close();
    const title=make('h2','Mes poches'); title.id='bag-title';
    dialog.append(close,title,make('p','Mange un champignon pour éveiller le décor pendant 90 secondes. Les artefacts sont réutilisables ; les découvertes restent dans ton carnet.'));
    if(doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) dialog.append(make('p','Mouvements réduits activés : les déformations sont suspendues.'));
    const active=make('p'); active.id='bag-active'; dialog.append(active);
    const label=make('label','Intensité des déformations'); label.htmlFor='bag-intensity';
    const range=make('input'); range.id='bag-intensity'; range.type='range'; range.min='0'; range.max='100'; range.value=String(Math.round(session.snapshot().intensity*100)); range.oninput=()=>session.setIntensity(Number(range.value)/100);
    const stop=make('button','Retour au calme'); stop.onclick=()=>{session.stop();status()};
    dialog.append(label,range,stop);
    const live=make('p'); live.id='bag-live'; live.setAttribute('role','status'); dialog.append(live);
    const grid=make('section'); grid.className='bag-grid'; grid.setAttribute('aria-label','Objets disponibles'); dialog.append(grid);
    let available=0, eaten=0;
    for (const [key,item] of Object.entries(session.bag())) {
      if(item.consumedAt != null){eaten++;continue} available++;
      const row=make('article'); const symbol=make('span',item.kind==='mushroom'?'🍄':'💎'); symbol.className='bag-symbol'; symbol.setAttribute('aria-hidden','true'); const kind=make('span',item.kind==='mushroom'?'Consommable':'Artefact réutilisable'); kind.className='bag-kind'; row.append(symbol,kind,make('strong',item.name),make('p',PROFILES[profileFor(item)].description));
      const use=make('button',(item.kind==='mushroom'?'Manger · ':'Activer · ')+item.name);
      use.onclick=()=>{const result=session.use(key);if(result.ok){dialog.close();calm.focus();toast.textContent=result.message;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4500)}else live.textContent=result.message;status()};
      row.append(use); grid.append(row);
    }
    if(!available) dialog.append(make('p','Ton sac est vide. Les champignons et les prismes se découvrent le long des sentiers.'));
    if(eaten) dialog.append(make('p',eaten+' champignon'+(eaten>1?'s mangés':' mangé')+' · découverte conservée dans le carnet.'));
    status();
  }
  button.onclick=()=>{render();dialog.showModal()};
  calm.onclick=()=>{session.stop();status();button.focus()};
  dialog.addEventListener('close',()=>button.focus());
  const timer=setInterval(status,250); status();
  return { destroy(){clearInterval(timer);clearTimeout(toastTimer);toast.remove();button.remove();calm.remove();dialog.remove();style.remove()} };
}
