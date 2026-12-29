// Opt-in preview: lightweight scenic overlay, not a replacement for the master.
const world=document.querySelector('#world');
if(world && new URLSearchParams(location.search).get('festival-preview')==='1'){
 const stage=document.createElement('div');stage.id='frequency-stage';stage.hidden=true;stage.setAttribute('aria-hidden','true');
 stage.style.cssText='position:absolute;inset:12% 0 8%;z-index:3;pointer-events:none';
 stage.innerHTML=`<svg viewBox="0 0 800 440" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ffcloth" x2="0" y2="1"><stop stop-color="#75dbd3" stop-opacity=".85"/><stop offset="1" stop-color="#483065" stop-opacity=".65"/></linearGradient><radialGradient id="ffglow"><stop stop-color="#c1ffdd" stop-opacity=".6"/><stop offset="1" stop-color="#8d60da" stop-opacity="0"/></radialGradient></defs><g stroke="#6fc8c0" stroke-width="3" fill="url(#ffcloth)"><path d="M75 310 Q170 115 400 45 Q630 115 725 310 Q550 160 400 180 Q250 160 75 310Z"/><path d="M75 310 Q230 160 400 45 Q305 190 400 180 Q495 190 400 45 Q570 160 725 310" fill="none"/><path d="M75 310V380 M725 310V380 M400 45V180" fill="none"/></g><ellipse cx="400" cy="275" rx="150" ry="115" fill="url(#ffglow)"/><g stroke="#bca3ec" fill="none" stroke-width="2">${Array.from({length:12},(_,i)=>'<ellipse cx="400" cy="245" rx="85" ry="31" transform="rotate('+i*15+' 400 245)"/>').join('')}</g><path d="M270 310H530L575 352H225Z" fill="#24223a" stroke="#85d4cd"/><rect x="355" y="280" width="90" height="32" rx="4" fill="#382e50" stroke="#a9f4d8"/><circle cx="400" cy="264" r="10" fill="#c6a58c"/><path d="M385 280Q400 269 415 280" stroke="#b9a2df" stroke-width="10" fill="none"/><g stroke="#8fe9df" opacity=".23" stroke-width="2"><path d="M300 305L80 90M500 305L720 90M400 305L400 20"/></g></svg>`;
 world.append(stage);
 const sync=()=>{stage.hidden=world.dataset.scene!=='celestial-plateau';stage.style.display=stage.hidden?'none':''};
 const observer=new MutationObserver(sync);observer.observe(world,{attributes:true,attributeFilter:['data-scene']});sync();
 window.addEventListener('pagehide',e=>{if(!e.persisted){observer.disconnect();stage.remove()}});
}
