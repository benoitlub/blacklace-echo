/* Read-only public Sherlock feed, displayed with the shared text bubbles. */
(()=>{'use strict';
const el=document.querySelector('[data-world-presence]');
if(!el)return;
const place=el.getAttribute('data-world-presence');
const url=window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL;
if(!url||!place)return;
const script=document.currentScript;
if(!script?.src)return;
const moduleUrl=new URL('./conversation-bubbles.mjs',script.src).href;
const cssUrl=new URL('./conversation-bubbles.css',script.src).href;
const target=document.querySelector('[data-live-dialogue-box]')||el;
let ui,ready=false,busy=false;
const seen=new Set();
const stylesheet=document.createElement('link');
stylesheet.rel='stylesheet';stylesheet.href=cssUrl;document.head.append(stylesheet);
const host=document.createElement('div');host.className='bl-caption-bubbles';
target.insertAdjacentElement('afterend',host);
if(target!==el)target.hidden=true;
const init=import(moduleUrl).then(m=>{ui=m.mountConversationBubbles(host,{place});}).catch(()=>{host.remove();});
async function refresh(){
 if(busy||document.hidden)return;
 busy=true;
 try{
  await init;if(!ui)return;
  const response=await fetch(url,{credentials:'omit',cache:'no-store'});
  if(!response.ok)return;
  const payload=await response.json();
  if(!Array.isArray(payload.entries)||!Array.isArray(payload.dialogues))return;
  const turns=payload.dialogues.filter(d=>d&&typeof d.id==='string'&&Number.isSafeInteger(d.cycle)&&d.cycle>=1&&d.place===place&&typeof d.speaker==='string'&&d.speaker.length<=80&&typeof d.text==='string'&&d.text.trim()&&d.text.length<=600).slice(-24);
  const fresh=turns.filter(d=>!seen.has(d.id));
  fresh.forEach(d=>seen.add(d.id));
  if(ready)ui.update(fresh);
  ready=true;
 }catch{/* Remain silent when the feed is unavailable. */}
 finally{busy=false;}
}
void refresh();
setInterval(refresh,15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
})();
