import {sceneFor,validInvite,validPhoto,normalizeName,MAX_PEOPLE} from './island-presence-protocol.js';
const isLocal=['localhost','127.0.0.1'].includes(location.hostname);
// The production host is not contacted until a visitor explicitly opts in.
const endpoint=isLocal?'http://127.0.0.1:8789':'https://blacklace-presence.benoitlubert.workers.dev';
const sha=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join('');

export function mountPresence({frame,base}){
 let invite=null, socket=null,token=null,scene=null,peers=[],photo=null,entered=false,activeURL=null,heartbeat=null,pendingMove=null,lastSend=0,generation=0,raf=null;
 const incoming=new URLSearchParams(location.hash.slice(1));
 if(validInvite(incoming.get('party'))){
  invite=incoming.get('party');
  const at=incoming.get('at')||'port/';
  history.replaceState(null,'','#'+encodeURIComponent(at));
 }
 const root=document.createElement('section');root.id='blacklace-presence';
 root.innerHTML=`<button id="presence-toggle" type="button" aria-label="Rencontrer un proche" title="Rencontrer un proche" aria-expanded="false">♙</button>
 <div id="presence-panel" hidden><h2>Une visite ensemble</h2><p>Sur invitation privée, votre prénom et votre portrait sont visibles aux proches qui se trouvent au même endroit. Aucun compte, historique ni suivi en solo.</p>
 <label>Prénom <input id="presence-name" maxlength="32" autocomplete="off"></label>
 <label>Portrait facultatif <input id="presence-photo" type="file" accept="image/*"></label>
 <button id="presence-enter" type="button">Créer une invitation</button>
 <button id="presence-leave" type="button" hidden>Revenir en solo</button>
 <div id="presence-share" hidden><label>Lien privé <input id="presence-link" readonly></label><button id="presence-copy" type="button">Copier</button><button id="presence-whatsapp" type="button">Partager…</button><small>Ce lien, valable deux heures, donne accès à votre groupe. Ne le partagez qu’avec vos proches.</small></div>
 <p id="presence-status" role="status"></p><button id="presence-close" type="button">Fermer</button></div>`;
 document.body.append(root);
 const style=document.createElement('style');style.textContent=`
 #blacklace-presence{position:fixed;z-index:24;right:max(12px,env(safe-area-inset-right));bottom:calc(max(12px,env(safe-area-inset-bottom)) + 52px);color:#ffe8b7;font:14px system-ui}
 #blacklace-presence button,#blacklace-presence input{font:inherit;color:inherit;background:#173236;border:1px solid #ffe8b766;border-radius:10px;padding:8px;max-width:100%;box-sizing:border-box}
 #presence-toggle{width:44px;height:44px;min-height:44px;border-radius:50%!important;padding:0!important;font-size:23px!important;background:#10282b88!important}
 #presence-panel{position:absolute;right:0;bottom:52px;background:#10282bf5;border:1px solid #ffe8b766;border-radius:14px;width:min(330px,calc(100vw - 24px));max-height:calc(100dvh - 130px);overflow:auto;padding:12px;box-sizing:border-box;margin-top:8px}
 #presence-panel label,#presence-panel small{display:block;margin:10px 0}#presence-panel input{width:100%;display:block}#presence-panel h2{margin:0;font:20px Georgia}
 #presence-panel p{margin:10px 0}#presence-panel button{margin:3px;cursor:pointer}
 #presence-medallions{position:fixed;inset:0;pointer-events:none;z-index:9;overflow:hidden}
 .presence-medallion{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;color:#fff4d0;font:600 12px system-ui;text-shadow:0 2px 3px #000;white-space:nowrap;filter:drop-shadow(0 3px 4px #0008)}
 .presence-medallion .portrait{width:clamp(34px,6vw,55px);aspect-ratio:1;border:2px solid #ffe8b7;border-radius:50%;background:radial-gradient(circle at 30% 25%,#8abbb1,#254747 65%,#0a1a1b);box-shadow:inset -4px -4px 8px #000a,0 0 8px #ffdb9855;display:grid;place-items:center;overflow:hidden;font-size:20px}
 .presence-medallion img{width:100%;height:100%;object-fit:cover}.presence-medallion .name{max-width:100px;overflow:hidden;text-overflow:ellipsis;background:#10282bba;border-radius:7px;padding:2px 5px}
 `;document.head.append(style);
 const overlay=document.createElement('div');overlay.id='presence-medallions';document.body.append(overlay);
 const $=id=>root.querySelector('#presence-'+id); 
 const note=message=>{$('status').textContent=message};
 const panel=open=>{$('panel').hidden=!open;$('toggle').setAttribute('aria-expanded',String(open));};
 const updateButton=()=>{$('enter').textContent=invite?'Rejoindre le groupe':'Créer une invitation';};
 updateButton();if(invite)panel(true);
 $('toggle').onclick=()=>panel($('panel').hidden);$('close').onclick=()=>panel(false);
 $('photo').onchange=async()=>{
  photo=null; const file=$('photo').files[0];if(!file)return;
  if(file.size>5*1024*1024){note('Choisissez une image de moins de 5 Mo.');return;}
  try{
   const bitmap=await createImageBitmap(file), canvas=document.createElement('canvas');canvas.width=canvas.height=96;
   const d=Math.min(bitmap.width,bitmap.height);canvas.getContext('2d').drawImage(bitmap,(bitmap.width-d)/2,(bitmap.height-d)/2,d,d,0,0,96,96);bitmap.close();
   const candidate=canvas.toDataURL('image/jpeg',.65);if(validPhoto(candidate))photo=candidate;else note('Portrait trop volumineux.');
  }catch{note('Image non lisible.');}
 };
 function clearPeers(){peers=[];overlay.replaceChildren();if(raf)cancelAnimationFrame(raf);raf=null;}
 function render(){
  overlay.replaceChildren();if(!token||!scene)return; 
  for(const p of peers.slice(0,MAX_PEOPLE-1)){
   const el=document.createElement('div');el.className='presence-medallion';el.dataset.slot=String(p.slot);el.dataset.peer=p.id;
   const face=document.createElement('span');face.className='portrait';face.textContent=p.name.slice(0,1).toUpperCase();
   if(p.photo&&validPhoto(p.photo)){const image=document.createElement('img');image.alt='';image.src=p.photo;face.replaceChildren(image);}
   const name=document.createElement('span');name.className='name';name.textContent=p.name;el.append(face,name);overlay.append(el);
  }
  if(!raf)raf=requestAnimationFrame(position);
 }
 function position(){
  raf=null;
  for(const el of overlay.children){
   const slot=Number(el.dataset.slot);let point;
   try{point=frame.contentWindow.blacklacePresenceAnchor?.(slot);}catch{}
   if(!point&&scene==='rotas/cote')point=[innerWidth*(.43+.06*(slot%4)),innerHeight*(.61+Math.floor(slot/4)*.08)];
   el.hidden=!point;
   if(point){el.style.left=point[0]+'px';el.style.top=point[1]+'px';}
  }
  if(overlay.children.length)raf=requestAnimationFrame(position);
 }
 function send(type,extra={}){
  if(socket?.readyState!==WebSocket.OPEN||!token)return;
  socket.send(JSON.stringify({type,token,...extra}));lastSend=performance.now();
 }
 function move(){
  clearTimeout(pendingMove);
  if(!token)return;
  pendingMove=setTimeout(()=>send('move',{scene:document.hidden?null:scene}),Math.max(0,650-(performance.now()-lastSend)));
 }
 function sync(url){activeURL=url;const next=entered?sceneFor(url,base):null;if(scene!==next){scene=next;clearPeers();move();}}
 function stop({forget=true,message='Vous êtes de retour en solo.'}={}){
  ++generation;clearInterval(heartbeat);clearTimeout(pendingMove);send('leave');socket?.close();socket=null;token=null;clearPeers();
  $('enter').hidden=false;$('enter').disabled=false;$('leave').hidden=true;$('share').hidden=true;
  $('name').disabled=false;$('photo').disabled=false;$('link').value='';
  if(forget){invite=null;photo=null;$('photo').value='';$('name').value='';}updateButton();note(message);
 }
 function sharedLink(){const u=new URL('island/',base);const p=new URLSearchParams({party:invite});u.hash=p.toString();return u.href;}
 $('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('link').value);note('Lien copié.');}catch{$('link').select();note('Vous pouvez copier le lien sélectionné.');}};
 $('whatsapp').onclick=async()=>{try{if(navigator.share){await navigator.share({title:'Rendez-vous sur Blacklace Island',url:sharedLink()});}else{$('link').select();note('Copiez le lien et collez-le dans votre conversation WhatsApp.');}}catch{}};
 $('leave').onclick=()=>stop();
 $('enter').onclick=async()=>{
  const name=normalizeName($('name').value);if(!name){note('Indiquez un prénom (32 caractères maximum).');return;}
  const current=++generation;
  $('enter').disabled=true;note('Connexion privée…');
  try{
   if(!invite){
    const res=await fetch(endpoint+'/invite',{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});if(!res.ok)throw Error('invite');
    const data=await res.json();if(current!==generation)return;if(!validInvite(data.invite))throw Error('invite');invite=data.invite;
   }
   const room=await sha(invite);if(current!==generation)return;
   socket=new WebSocket(endpoint.replace(/^http/,'ws')+'/socket/'+room);
   socket.onopen=()=>socket.send(JSON.stringify({type:'join',invite,name,photo,scene}));
   socket.onmessage=event=>{
    if(current!==generation)return;let msg;try{msg=JSON.parse(event.data)}catch{return;}
    if(msg.type==='joined'){token=msg.token;lastSend=performance.now();$('enter').hidden=true;$('leave').hidden=false;$('share').hidden=false;$('name').disabled=true;$('photo').disabled=true;$('link').value=sharedLink();note('Groupe privé. Partez à la rencontre de vos proches.');heartbeat=setInterval(()=>send('ping'),25_000);move();}
    else if(msg.type==='nearby'&&msg.scene===scene&&Array.isArray(msg.peers)){peers=msg.peers.filter(p=>normalizeName(p.name)&&validPhoto(p.photo)&&Number.isInteger(p.slot)&&p.slot>=0&&p.slot<MAX_PEOPLE);render();}
   };
   socket.onclose=()=>{if(current===generation)stop({forget:false,message:'Connexion terminée ou invitation indisponible. Vous pouvez continuer en solo.'});};
   socket.onerror=()=>{if(current===generation)stop({forget:false,message:'Le groupe est indisponible. La visite en solo reste accessible.'});};
  }catch{if(current===generation)stop({forget:false,message:'Le groupe est indisponible. La visite en solo reste accessible.'});}
 };
 addEventListener('pagehide',()=>stop());document.addEventListener('visibilitychange',()=>{move();});
 return {sync,enter(){entered=true;if(activeURL)sync(activeURL);},refresh(){clearPeers();move();},leave:stop};
}
