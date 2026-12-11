// Small, bounded interactions; no permanent HUD or additional animation loop.
export const points = {
 sator:{name:'Résonance des pierres',kind:'stone',x:50,y:57,steps:['La pierre porte trois orientations.','Une ligne répond à la rotation.','Les trois lignes convergent.'],reveal:'Trois directions, un même centre.'},
 forest:{name:'Écho des racines',kind:'root',x:50,y:57,steps:['Une vibration traverse le sol.','La lumière se propage de racine en racine.','La forêt semble répondre.'],reveal:'Ce qui pousse ici partage une mémoire.'},
 waterfall:{name:'Ondulation du Reboot',kind:'water',x:50,y:57,steps:['Un cercle apparaît à la surface.','Les cercles se rencontrent.','Le courant retrouve son calme.'],reveal:'Chaque retour dessine un nouveau départ.'}
};
export function advancePoint(count,level=0){const next=Math.min(3,Math.max(0,Number(count)||0)+1);return {count:next,complete:next===3,revealed:next===3&&level>=2};}
export function mountCoastalPoints(stage,{world,session,storage=localStorage}){
 const doc=stage.ownerDocument,win=doc.defaultView;
 const style=doc.createElement('style');style.textContent=`
 .bl-poi{position:absolute;z-index:5;width:44px;height:44px;min-height:44px;padding:0;border:0;border-radius:50%;background:#10282b66;color:#ffe9b7;box-shadow:0 0 0 1px #ffe9b799;transform:translate(-50%,-50%);touch-action:manipulation;font-size:23px}
 .bl-poi[hidden],.bl-poi-panel[hidden]{display:none}
 .bl-poi-panel{position:absolute;z-index:12;left:50%;top:50%;transform:translate(-50%,-50%);width:min(310px,86%);max-height:70%;overflow:auto;background:#10282bf2;border:1px solid #d9c39b77;border-radius:14px;padding:16px;text-align:center;touch-action:pan-y}
 .bl-poi-panel h2{font:600 19px Georgia;margin:0 0 8px}.bl-poi-panel p{font-size:14px;min-height:3em}.bl-poi-panel button{margin:4px;font-size:14px}
 .bl-poi-wave{position:absolute;pointer-events:none;z-index:4;width:72px;height:72px;border:2px solid #b7ffe8;border-radius:50%;transform:translate(-50%,-50%);opacity:0}
 .bl-poi-wave[data-pulse]{animation:bl-poi-pulse 1.4s ease-out both}
 .bl-poi-wave[data-kind=stone]{border-radius:8px;border-color:#ffe19b}.bl-poi-wave[data-kind=root]{border-color:#a9ffb6}
 @keyframes bl-poi-pulse{0%{opacity:.9;transform:translate(-50%,-50%) scale(.3)}100%{opacity:0;transform:translate(-50%,-50%) scale(3)}}
 @media(prefers-reduced-motion:reduce){.bl-poi-wave[data-pulse]{animation:none;opacity:.5}}
 `;doc.head.append(style);
 const marker=doc.createElement('button');marker.type='button';marker.className='bl-poi';marker.textContent='✧';marker.hidden=true;
 const wave=doc.createElement('div');wave.className='bl-poi-wave';wave.setAttribute('aria-hidden','true');
 const panel=doc.createElement('section');panel.className='bl-poi-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Point d’intérêt');
 const title=doc.createElement('h2'),message=doc.createElement('p');message.setAttribute('aria-live','polite');
 const action=doc.createElement('button'),close=doc.createElement('button');action.type=close.type='button';close.textContent='Reprendre la promenade';panel.append(title,message,action,close);stage.append(wave,marker,panel);
 let current='',count=0,timer=0,position=null;
 function dismiss(focus=false){panel.hidden=true;clearTimeout(timer);delete wave.dataset.pulse;if(focus&&!marker.hidden)marker.focus();}
 function layout(){
  const p=points[current];if(!p){marker.hidden=true;return;}
  const rect=stage.getBoundingClientRect();
  const candidates=[[p.x,p.y],[24,60],[76,60],[50,32],[50,70]];
  const obstacles=[...stage.querySelectorAll('.destination, #secret, button:not(.bl-poi):not(.bl-poi-panel button), [data-collectible]')].filter(e=>!e.hidden&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&e.id!=='enter').map(e=>e.getBoundingClientRect()).filter(r=>r.width>1&&r.height>1);
  position=candidates.find(([x,y])=>{const a=rect.left+rect.width*x/100,b=rect.top+rect.height*y/100;return a>=rect.left+28&&a<=rect.right-28&&b>=rect.top+70&&b<=rect.bottom-80&&!obstacles.some(r=>a+28>r.left&&a-28<r.right&&b+28>r.top&&b-28<r.bottom);});
  marker.hidden=!position;if(position){for(const node of [marker,wave]){node.style.left=position[0]+'%';node.style.top=position[1]+'%';}}
 }
 function sync(){const scene=world.dataset.scene||'';if(scene!==current){dismiss();current=scene;count=0;marker.setAttribute('aria-label',points[current]?.name||'');}layout();}
 function pulse(){clearTimeout(timer);delete wave.dataset.pulse;void wave.offsetWidth;wave.dataset.kind=points[current].kind;wave.dataset.pulse='true';timer=win.setTimeout(()=>delete wave.dataset.pulse,1500);}
 marker.onclick=()=>{const p=points[current];if(!p)return;title.textContent=p.name;message.textContent='Approchez-vous et observez la réponse du paysage.';count=0;action.disabled=false;action.textContent=({stone:'Orienter la pierre',root:'Toucher les racines',water:'Effleurer l’eau'})[p.kind];panel.hidden=false;action.focus();};
 action.onclick=()=>{const p=points[current];if(!p)return;const state=session.snapshot();const level=state.amount>0?(state.level||1):0;const next=advancePoint(count,level);count=next.count;pulse();message.textContent=p.steps[count-1]+(next.revealed?' '+p.reveal:'');if(next.complete){action.disabled=true;try{const key='blacklace.poi.v1';let journal=JSON.parse(storage.getItem(key)||'{}');if(!journal||typeof journal!=='object'||Array.isArray(journal))journal={};journal[current]={visited:true,revealed:!!(journal[current]?.revealed||next.revealed)};storage.setItem(key,JSON.stringify(journal));}catch{}}};
 close.onclick=()=>dismiss(true);
 const escape=e=>{if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();dismiss(true);}};doc.addEventListener('keydown',escape,true);
 const observer=new MutationObserver(sync);observer.observe(world,{attributes:true,attributeFilter:['data-scene']});win.addEventListener('resize',layout);sync();
 return {destroy(){observer.disconnect();win.removeEventListener('resize',layout);doc.removeEventListener('keydown',escape,true);dismiss();marker.remove();wave.remove();panel.remove();style.remove();}};
}
