/* One local policy for immersive navigation, without touching dialogues or scene engines. */
export const IDLE_MS=4500;
export function directionFor(x,width,back=false){
 if(back)return '↶';
 if(!Number.isFinite(x)||!(width>0))return '↑';
 return x<width*.44?'↖':x>width*.56?'↗':'↑';
}
export function coverPoint(rect,naturalWidth,naturalHeight,u,v,positionX=.5,positionY=.5){
 if(!(rect.width>0&&rect.height>0&&naturalWidth>0&&naturalHeight>0))return null;
 const scale=Math.max(rect.width/naturalWidth,rect.height/naturalHeight);
 const width=naturalWidth*scale,height=naturalHeight*scale;
 return [rect.left+(rect.width-width)*positionX+width*u,rect.top+(rect.height-height)*positionY+height*v];
}
export function boundedPoint(point,w,h,rx,ry,padding=6){
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 return [clamp(point[0],rx+padding,Math.max(rx+padding,w-rx-padding)),clamp(point[1],ry+padding,Math.max(ry+padding,h-ry-padding))];
}
const configs={
 'porsa':{control:'#porsa-back,#porsa-pause,#porsa-cancel',waypoint:'#porsa-choices button',chrome:'#porsa header',lock:'#porsa[data-walk="walking"],#porsa[data-walk="loading"],#porsa[data-walk="error"]'},
 'port-small':{waypoint:'#markers button,#markers a',chrome:'#title'},
 'max-path':{waypoint:'#markers button',chrome:'#look-hint'},
 'loft':{control:'header .control,#walk .control,#loft-look',chrome:'header',lock:'#conversation:not([hidden]),#pause-walk:not([hidden]),#loft-look:not([hidden])'},
 'siesto':{control:'.float button,.actions>button,.angles button,#restore',waypoint:'#sceneAnchor',chrome:'.top,#dock',lock:'#dock[data-open="true"],body[data-contemplation="true"],#welcome:not([hidden])',manual:'body[data-contemplation="true"]'},
 'basse':{control:'.tools button,.directions button',chrome:'header,.tools'},
 'bnn':{control:'.tools button,.bar.foot :is(button,a)',waypoint:'#pin'}, // bars reserve layout; don't blank the scene
 'coast':{control:'#fullscreen-toggle,#local-walk-start,#walk-pause',waypoint:'.destination',chrome:'#fullscreen-toggle',lock:'#walk-pause:not([hidden]),#notice:not([hidden]),#collection-panel:not([hidden])'},
 'rotas-cote':{control:'nav a,#pause,#still'},
 'route-institut':{control:'nav :is(a,button)'},
 'balade':{control:'header nav button,#turn,#auto,#compass',chrome:'header',lock:'#atlas[aria-expanded="true"]'},
 'birdy':{control:'header nav :is(a,button),.bottom .group :is(a,button)'}, // dialogue/table and the carnet are essential
 'institut':{control:'#fi-full,#nuit,#instable,#gyro,#centrer,.brand-links a'},
 'island':{control:'body>.tool'}, // chrome stays reachable in host; child hides only its scene controls
 'port':{control:'#fullscreen-toggle,#skip',waypoint:'.landmark[data-destination]'} // intro and welcome remain untouched
};
export function mountImmersiveUI(doc=document,win=window,page=doc.body.dataset.blUiPage){
 const cfg=configs[page];if(!cfg)return ()=>{};
 const root=doc.documentElement;
 const mark=()=>{for(const [role,selector] of [['control',cfg.control],['waypoint',cfg.waypoint],['chrome',cfg.chrome]])if(selector)for(const el of doc.querySelectorAll(selector)){const attr='data-bl-ui-'+role;if(!el.hasAttribute(attr))el.setAttribute(attr,'')}};
 mark();
 const observer=new win.MutationObserver(mark);observer.observe(doc.body,{childList:true,subtree:true});
 if(!cfg.chrome)return ()=>observer.disconnect();
 const reveal=doc.createElement('button');reveal.id='bl-ui-reveal';reveal.type='button';reveal.textContent='☰ Commandes';reveal.setAttribute('aria-label','Afficher les commandes');doc.body.append(reveal);
 let timer=0,stopped=false,pointerDown=false;
 const visible=selector=>selector&&Array.from(doc.querySelectorAll(selector)).some(el=>!el.hidden&&el.getClientRects().length&&win.getComputedStyle(el).visibility!=='hidden');
 const locked=()=>pointerDown||doc.hidden||visible(cfg.lock)||doc.querySelector('[data-bl-ui-chrome] :focus-visible,[data-bl-ui-chrome]:focus-visible,details[open] [data-bl-ui-control]:focus-visible');
 function idle(){if(stopped)return;if(locked()){timer=win.setTimeout(idle,IDLE_MS);return}root.setAttribute('data-bl-ui-idle','');}
 // An explicit reveal control must remain clickable while pointer/focus enters it.
 function show(event){if(stopped||event?.target===reveal||event?.relatedTarget===reveal)return;root.removeAttribute('data-bl-ui-idle');win.clearTimeout(timer);reveal.hidden=Boolean(visible(cfg.manual));if(!doc.hidden)timer=win.setTimeout(idle,IDLE_MS);}
 const down=event=>{pointerDown=true;show(event)},up=event=>{pointerDown=false;show(event)};
 const listeners=[['pointerdown',down],['pointerup',up],['pointercancel',up],['lostpointercapture',up],['pointermove',show],['keydown',show],['focusin',show],['focusout',show],['visibilitychange',show]];
 for(const [type,fn] of listeners)doc.addEventListener(type,fn,{capture:true,passive:true});
 win.addEventListener('hashchange',show);win.addEventListener('pageshow',show);reveal.addEventListener('click',()=>{show();const first=Array.from(doc.querySelectorAll('[data-bl-ui-chrome] :is(button,a,summary),[data-bl-ui-chrome]:is(button,a,summary)')).find(el=>!el.hidden&&el.getClientRects().length);first?.focus({preventScroll:true});});
 show();
 const destroy=()=>{stopped=true;win.clearTimeout(timer);observer.disconnect();for(const [type,fn] of listeners)doc.removeEventListener(type,fn,true);win.removeEventListener('hashchange',show);win.removeEventListener('pageshow',show);root.removeAttribute('data-bl-ui-idle');reveal.remove()};
 win.addEventListener('pagehide',e=>{if(!e.persisted)destroy()},{once:true});return destroy;
}
if(typeof document!=='undefined'&&document.body?.dataset.blUiPage)mountImmersiveUI();
