// The island camera records only the rendered virtual décor. It uses no device camera,
// network storage, visitor identity or transmission. This pilot supports the Reboot Cascade.
export const CAMERA_KEY = 'blacklace.camera.loan.v1';
export const CAMERA_LIMIT = Object.freeze({ count: 20, bytes: 24 * 1024 * 1024, each: 2 * 1024 * 1024 });
export const CAMERA_RETURN = 'https://benoitlub.github.io/blacklace-echo/island/#coastal-walk%2F%23waterfall';
export const CAMERA_PORT = 'https://benoitlub.github.io/blacklace-echo/island/#port%2F';
// Plain text only; both links are fixed existing shell routes. No photo id,
// time, account, query string, private caption or recipient is included.
export const CAMERA_INVITATION = [
  'Tu sais où j’ai pris cette photo ? À la cascade du Reboot, sur Blacklace Island !',
  CAMERA_RETURN,
  '',
  'Tu veux prendre tes propres photos ? Pars du port, avance jusqu’au quai puis rejoins la guérite de Marie-Jeanne. Emprunte gratuitement un appareil, même si elle est absente.',
  CAMERA_PORT,
  'Une fois l’appareil dans ton sac, rouvre le premier lien pour revenir à la cascade.'
].join('\n');
const DB = 'blacklace-camera-v1', STORE = 'photos';
export function hasCamera(storage) {
  try { return storage.getItem(CAMERA_KEY) === 'borrowed'; } catch { return false; }
}
export function borrowCamera(storage) {
  try { storage.setItem(CAMERA_KEY, 'borrowed'); return hasCamera(storage); } catch { return false; }
}
const PHASES = ['day','night'];
const AMBIENCES = ['phase-signal','phase-feuch','phase-belette','phase-reboot','phase-sator'];
const exact=(value,allowed)=>allowed.includes(value)?value:null;
const PHASE_LABELS={day:'Jour',night:'Nuit'};
const AMBIENCE_LABELS={'phase-signal':'Signal','phase-feuch':'Feuch','phase-belette':'Fée Belette','phase-reboot':'Reboot','phase-sator':'SATOR'};
const metaLabel=photo=>[PHASE_LABELS[photo.phase],photo.worldTime,AMBIENCE_LABELS[photo.ambience]].filter(Boolean).join(' · ');
const localHour=value=>typeof value==='string'&&/^(?:[01][0-9]|2[0-3])h \(heure locale\)$/.test(value)?value:null;
export function checkedCapture(value, now=Date.now()) {
  let blob;
  // The actual shell compositor lives in a same-origin iframe, with its own Blob realm.
  // Using the built-in method checks its internal slot rather than instanceof.
  try { blob=Blob.prototype.slice.call(value.blob,0,value.blob.size,value.blob.type); } catch {}
  if (!value || !['waterfall','reboot','cascade-reboot'].includes(value.scene) ||
      !blob || !['image/png','image/jpeg','image/webp'].includes(blob.type) ||
      !blob.size || blob.size > CAMERA_LIMIT.each)
    throw Error('Image non disponible ou trop volumineuse (2 Mio maximum).');
  // Never reproduce a URL supplied by captured metadata or the query string.
  return {blob,scene:'waterfall',title:'Cascade du Reboot',phase:exact(value.phase,PHASES),
    ambience:exact(value.ambience,AMBIENCES),worldTime:localHour(value.worldTime),
    returnUrl:CAMERA_RETURN, capturedAt:now, bnnDraft:false};
}
function openDB(win) {
  return new Promise((resolve,reject) => {
    const req=win.indexedDB.open(DB,1);
    req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id',autoIncrement:true});
    req.onerror=()=>reject(req.error); req.onblocked=()=>reject(Error('Album indisponible.'));
    req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db)};
  });
}
async function albumOperation(win, mode, action) {
  const db=await openDB(win);
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode), store=tx.objectStore(STORE);
      let result,failure;
      const fail=err=>{ failure=err;try { tx.abort(); } catch {} };
      tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(failure||tx.error||Error('Album indisponible.'));tx.onerror=()=>{};
      try { action(store, value=>{result=value}, fail); } catch(err) {fail(err)}
    });
  } finally { db.close(); }
}
export const readAlbum=win=>albumOperation(win,'readonly',(store,done)=>{const req=store.getAll(); req.onsuccess=()=>done(req.result.reverse());});
export async function savePhoto(win, capture) {
  const photo=checkedCapture(capture);
  // A readwrite transaction serializes simultaneous tabs and enforces both caps atomically.
  return albumOperation(win,'readwrite',(store,done,fail)=>{
    const req=store.getAll();
    req.onsuccess=()=>{
      const rows=req.result, used=rows.reduce((n,row)=>n+row.blob.size,0);
      if(rows.length>=CAMERA_LIMIT.count || used+photo.blob.size>CAMERA_LIMIT.bytes)
        return fail(Error('Album plein. Supprime une photo avant de continuer.'));
      const add=store.add(photo);add.onsuccess=()=>done(add.result);
    };
  });
}
export const deletePhoto=(win,id)=>albumOperation(win,'readwrite',(store,done)=>{const req=store.delete(id);req.onsuccess=()=>done(true)});
export const setBNNDraft=(win,id,on)=>albumOperation(win,'readwrite',(store,done)=>{
  const req=store.get(id);req.onsuccess=()=>{if(!req.result)return done(false);const record=req.result;
  const caption='Carte souvenir de la Cascade du Reboot, Blacklace Island.'+(metaLabel(record)?' '+metaLabel(record)+'.':'');
  const write=store.put({...record,bnnDraft:Boolean(on),bnnCaption:on?caption:''});write.onsuccess=()=>done(true)};
});
function captureProvider(doc) {
  try {
    const win=doc.defaultView, frame=doc.querySelector('#scene');
    const provider=frame?.contentWindow?.location.origin===win.location.origin
      ? frame.contentWindow.blacklaceCameraCapture : win.blacklaceCameraCapture;
    return provider?.isSupported?.() ? provider : null;
  } catch { return null; }
}
function canvasBlob(canvas,type='image/jpeg',quality=.9) {
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Carte indisponible.')),type,quality));
}
async function memoryCard(doc,photo) {
  const win=doc.defaultView,url=win.URL.createObjectURL(photo.blob);
  try {
    const img=new win.Image(); img.src=url; await img.decode();
    const portrait=img.height>img.width,width=portrait?900:1200,height=portrait?1360:920;
    const canvas=doc.createElement('canvas');canvas.width=width;canvas.height=height;
    const c=canvas.getContext('2d'); c.fillStyle='#153137';c.fillRect(0,0,width,height);
    const imageHeight=height-290,scale=Math.min((width-80)/img.width,imageHeight/img.height),iw=img.width*scale,ih=img.height*scale;
    c.drawImage(img,(width-iw)/2,36+(imageHeight-ih)/2,iw,ih);
    c.strokeStyle='#c8ad66';c.lineWidth=2;c.strokeRect(20,20,width-40,height-40);
    c.fillStyle='#ffe9b7';c.font='38px Georgia'; c.fillText('Blacklace Island · Cascade du Reboot',40,height-195,width-80);
    c.font='23px system-ui';c.fillStyle='#d5dfd9';
    c.fillText(metaLabel(photo),40,height-149,width-80);
    c.fillText('Carte souvenir · paysage virtuel',40,height-109,width-80);
    c.fillText(CAMERA_RETURN,40,height-62,width-80);
    return await canvasBlob(canvas);
  } finally { win.URL.revokeObjectURL(url) }
}
function download(doc,blob,name) {
  const win=doc.defaultView,url=win.URL.createObjectURL(blob),a=doc.createElement('a');
  a.href=url;a.download=name;doc.body.append(a);a.click();a.remove();
  win.setTimeout(()=>win.URL.revokeObjectURL(url),2000);
}
export function mountCameraAlbum(doc,{capture=()=>captureProvider(doc)?.capture(), isSupported=()=>Boolean(captureProvider(doc))}={}) {
  const win=doc.defaultView, storage=win.localStorage, style=doc.createElement('style');
  style.textContent=`
  #camera-album{box-sizing:border-box;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);margin:auto;overflow:auto;background:#10282b;color:#ffe9b7;border:1px solid #d9c39b;border-radius:16px;padding:16px;font:15px/1.35 system-ui}
  #camera-aim{position:fixed;top:max(10px,env(safe-area-inset-top));left:50%;translate:-50% 0;z-index:23;display:flex;gap:6px;max-width:calc(100vw - 120px);align-items:center;padding:5px;background:#10282bdc;border:1px solid #d9c39b77;border-radius:12px}
  #camera-aim[hidden]{display:none}#camera-aim button{min-height:44px;background:#264b48;color:#fff4d8;border:1px solid #d9c39b77;border-radius:8px;font:14px system-ui;padding:6px 12px;cursor:pointer}
  #camera-album::backdrop{background:#03101199}#camera-album h2{margin:0;font:24px Georgia}#camera-album button,#camera-album a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:7px 12px;border:1px solid #d9c39b77;border-radius:10px;background:#264b48;color:#fff4d8;font:inherit;box-sizing:border-box;cursor:pointer;text-decoration:none}
  #camera-album button:disabled{opacity:.55;cursor:default}#camera-album header,#camera-album .camera-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}#camera-album header{width:auto;height:auto;clip-path:none;overflow:visible;white-space:normal;position:sticky;top:-16px;background:#10282b;padding:8px 0;z-index:2;justify-content:space-between}
  #camera-album article{border-top:1px solid #d9c39b55;padding:12px 0}#camera-album img{display:block;width:100%;max-height:215px;object-fit:contain;background:#061719;border-radius:8px}#camera-album p{margin:6px 0 10px}#camera-album [role=status]{min-height:1.3em}#camera-album a{color:#ffe9b7}#camera-album .camera-caption{background:#071d20;border-left:2px solid #c8ad66;padding:6px 9px;overflow-wrap:anywhere}
  #camera-album .camera-invitation{box-sizing:border-box;width:100%;margin-top:8px;min-height:110px;max-height:180px;padding:8px;border:1px solid #d9c39b77;border-radius:8px;background:#071d20;color:#fff4d8;font:inherit;resize:vertical;overflow:auto;touch-action:pan-y}#camera-album .camera-invitation[hidden]{display:none}
  @media(orientation:landscape) and (max-height:500px){#camera-album{width:min(670px,calc(100vw - 100px));padding:10px}#camera-album article{display:grid;grid-template-columns: minmax(100px,35%) 1fr;gap:12px}#camera-album img{max-height:140px}}
  `;doc.head.append(style);
  const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n};
  const button=(text,action)=>{const b=el('button',text);b.type='button';b.onclick=action;return b};
  const dialog=el('dialog');dialog.id='camera-album';dialog.setAttribute('aria-labelledby','camera-album-title');
  const header=el('header'), title=el('h2','Album de Blacklace');title.id='camera-album-title';header.append(title,button('Fermer',()=>dialog.close()));
  const explanation=el('p','Appareil emprunté gratuitement à la guérite. Les photos du paysage virtuel restent sur cet appareil. Rien n’est envoyé.');
  const usage=el('p'),status=el('p');status.setAttribute('role','status');
  const shutter=button('Viser le décor',()=>{if(!isSupported())return;dialog.close();aim(opener)}), list=el('section');list.setAttribute('aria-label','Photos conservées');
  dialog.append(header,explanation,shutter,usage,status,list);doc.body.append(dialog);
  let generation=0, busy=false, destroyed=false, opener, urls=[];
  const aimBar=el('div');aimBar.id='camera-aim';aimBar.hidden=true;aimBar.setAttribute('aria-label','Viser le paysage');
  const aimShutter=button('📷 Photographier',async()=>{if(!isSupported())return;aimBar.hidden=true;open(opener);await take()});
  aimBar.append(aimShutter,button('Annuler',()=>{aimBar.hidden=true;opener?.focus?.()}));doc.body.append(aimBar);
  const aimTimer=win.setInterval(()=>{if(!aimBar.hidden&&!isSupported())aimBar.hidden=true},250);
  function aim(from){if(!isSupported()||!hasCamera(storage))return;opener=from;aimBar.hidden=false;aimShutter.focus()}

  function clearImages(){for(const url of urls)win.URL.revokeObjectURL(url);urls=[];list.replaceChildren()}
  function syncShutter(){shutter.disabled=busy||!hasCamera(storage)||!isSupported();shutter.textContent=busy?'Photo en cours…':isSupported()?'Viser le décor':'Photo disponible à la cascade du Reboot'}
  async function refresh(){
    const token=++generation;syncShutter();
    try{
      const photos=await readAlbum(win);if(token!==generation||!dialog.open||destroyed)return;
      clearImages();
      const bytes=photos.reduce((n,p)=>n+p.blob.size,0);
      usage.textContent=`${photos.length}/${CAMERA_LIMIT.count} photos · ${(bytes/1048576).toFixed(1)}/24 Mio`;
      if(!photos.length)list.append(el('p','Pas encore de photo souvenir.'));
      for(const p of photos){
        const row=el('article'),img=el('img');img.alt='Photo souvenir : '+p.title;
        const url=win.URL.createObjectURL(p.blob);urls.push(url);img.src=url;
        const details=el('div'), label=el('strong',p.title),meta=el('p',metaLabel(p));
        const actions=el('div');actions.className='camera-actions';
        const exportButton=button('Exporter la carte',async()=>{exportButton.disabled=true;try{download(doc,await memoryCard(doc,p),'blacklace-reboot-'+p.id+'.jpg');status.textContent='Carte préparée sur cet appareil.'}catch{status.textContent='La carte n’a pas pu être exportée.'}finally{exportButton.disabled=false}});
        const invitationText=el('textarea');invitationText.className='camera-invitation';invitationText.readOnly=true;invitationText.rows=5;invitationText.hidden=true;invitationText.value=CAMERA_INVITATION;invitationText.setAttribute('aria-label','Invitation à copier manuellement');
        const invitationStatus=el('p');invitationStatus.setAttribute('role','status');invitationStatus.hidden=true;
        const invitation=button('Copier l’invitation',async()=>{
          invitationStatus.hidden=false;
          try {
            // Clipboard is invoked only by the explicit button gesture. Never
            // call Web Share, a messaging service, analytics or a network API.
            if(typeof win.navigator.clipboard?.writeText!=='function')throw Error('Clipboard unavailable');
            await win.navigator.clipboard.writeText(CAMERA_INVITATION);
            invitationText.hidden=true;invitationStatus.textContent='Invitation copiée. Tu peux la coller avec ta carte souvenir.';
          } catch {
            invitationText.hidden=false;invitationStatus.textContent='Copie automatique indisponible. Le texte est sélectionné : copie-le manuellement.';
            invitationText.focus();invitationText.select();invitationText.scrollTop=0;
          }
        });
        const draft=button(p.bnnDraft?'Retirer le brouillon BNN24':'Préparer un brouillon BNN24',async()=>{try{await setBNNDraft(win,p.id,!p.bnnDraft);status.textContent=p.bnnDraft?'Brouillon retiré.':'Brouillon BNN24 local préparé. Rien n’a été transmis.';await refresh()}catch{status.textContent='Brouillon non enregistré.'}});
        const remove=button('Supprimer',()=>{remove.textContent='Confirmer la suppression';remove.onclick=async()=>{try{await deletePhoto(win,p.id);status.textContent='Photo supprimée.';await refresh()}catch{status.textContent='Suppression impossible.'}}});
        const link=el('a','Revenir à la cascade');link.href=CAMERA_RETURN;link.target='_blank';link.rel='noopener noreferrer';
        actions.append(exportButton,invitation,draft,remove,link);details.append(label,meta);if(p.bnnDraft){details.append(el('p','BNN24 : brouillon local, non envoyé.'));const caption=el('p',p.bnnCaption||'Carte souvenir de la Cascade du Reboot, Blacklace Island.');caption.className='camera-caption';details.append(caption)}details.append(actions,invitationStatus,invitationText);row.append(img,details);list.append(row);
      }
    }catch{if(token===generation&&dialog.open)status.textContent='Le stockage local de l’album est actuellement indisponible.'}
  }
  async function take(){
    if(busy||!hasCamera(storage)||!isSupported())return;
    busy=true;syncShutter();
    try{const photo=await capture();await savePhoto(win,photo);status.textContent='Photo conservée dans ton album.'}
    catch(e){status.textContent=e?.message||'Photo impossible.'}
    finally{busy=false;syncShutter();await refresh()}
  }
  function open(from){if(destroyed||dialog.open)return;opener=from;status.textContent='';dialog.showModal();refresh()}
  dialog.addEventListener('close',()=>{generation++;clearImages();if(aimBar.hidden)opener?.focus?.()});
  return {open,aim,isSupported,isBorrowed:()=>hasCamera(storage),destroy(){destroyed=true;generation++;clearImages();win.clearInterval(aimTimer);aimBar.remove();dialog.remove();style.remove()}};
}
export function mountCameraLoan(doc,button) {
  const sync=()=>{button.disabled=hasCamera(doc.defaultView.localStorage);button.textContent=button.disabled?'Appareil dans ton sac':'Emprunter l’appareil photo · gratuit'};
  button.addEventListener('click',()=>{if(borrowCamera(doc.defaultView.localStorage)){sync();button.focus()}else button.textContent='Emprunt non enregistré · réessayer'});
  sync();
}

if(typeof document!=='undefined'){const loan=document.querySelector('#mj-camera-loan');if(loan)mountCameraLoan(document,loan)}
