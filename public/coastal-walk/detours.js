import {mountRbsStation} from '../rbs-station.js';
let rbs, rbsHost;
globalThis.window?.addEventListener('blacklace-rbs-projection',event=>rbs?.project(event.detail?.project,event.detail?.width,event.detail?.height));
// Branches are discoverable from the scenery, not from the main route's index.
export const branchPlaces = {
  'moscovium-terraces': {title:'Les terrasses de moscovium',from:'mushroom-garden',atmosphere:'mushroom-garden'},
  'moscovium-lower': {title:'La terrasse basse',from:'mushroom-garden',atmosphere:'mushroom-garden'},
  'moscovium-return': {title:'Entre la mer et le volcan',from:'mushroom-garden',atmosphere:'mushroom-garden'},
  'mangrove-inner': {title:'Sous les palétuviers',from:'mangrove',atmosphere:'mangrove'},
  'sator-hidden': {title:'Clairière du second cercle',from:'sator',atmosphere:'sator'},
};
const fork = {
  coast: {side:['../rotas-cote/?sens=retour','Vers Rotas par les maisons',24,57]},
  'mushroom-garden': {side:['moscovium-terraces','Sous les racines',74,43]},
  'moscovium-terraces': {
    next:['moscovium-lower','Vers les reflets',43,52],
    back:['moscovium-return','Suivre les chapeaux blancs',70,74],
  },
  'moscovium-lower': {
    next:['moscovium-return','Remonter',49,44],
    back:['moscovium-terraces','Terrasse haute',29,76],
  },
  'moscovium-return': {
    next:['mushroom-garden','Retrouver le jardin',49,48],
    back:['moscovium-lower','Redescendre',71,74],
  },
  mangrove: {side:['mangrove-inner','Sous les racines',41,53]},
  'mangrove-inner': {
    back:['mangrove','Retrouver la passerelle',22,55],
    next:['sator-hidden','Suivre la lumière',76,53],
  },
  'sator-hidden': {
    back:['mangrove-inner','Retour par les racines',54,72],
    next:['sator','Rejoindre la première clairière',23,46],
  },
};
export const coastDetour=id=>Object.hasOwn(fork,id)?fork[id]:undefined;
export function applyCoastDetour(id,{prev,next,back,forward,side}, phase='day'){
  const route=coastDetour(id);
  const doc=side?.ownerDocument;
  if(id==='waterfall'&&side?.parentElement){if(!rbs){rbsHost=doc.createElement('div');side.parentElement.append(rbsHost);rbs=mountRbsStation(rbsHost,{site:'cascade',night:phase==='night',x:.56,y:.87,height:.18,cover:[1536,870,1.10]});}else rbs.setPhase(phase==='night');}else if(rbs){rbs.destroy();rbsHost.remove();rbs=rbsHost=null;}
  let cafe=doc?.getElementById('birdy-fork');
  if(id==='coast'&&!cafe&&side?.parentElement){
    cafe=doc.createElement('a');
    cafe.id='birdy-fork'; cafe.className='destination'; cafe.textContent='Café Birdy';
    Object.assign(cafe.style,{left:'18%',top:'29%',minHeight:'44px'});
    side.after(cafe);
  }
  if(cafe){
    cafe.hidden=id!=='coast';
    if(!cafe.hidden)cafe.href='../cafe-birdy/?phase='+(phase==='night'?'night':'day')+'#raccord';
  }
  if(id!=='coast'){side?.removeAttribute?.('aria-label');forward?.removeAttribute?.('aria-label');}
  if(!route)return;
  const setMarker=(marker, [key,label,x,y])=>{
    marker.hidden=false;
    marker.href=key==='../rotas-cote/?sens=retour'?key:'#'+key;
    const span=marker.querySelector('span')??marker;
    span.textContent=label;
    marker.style.left=x+'%';
    marker.style.top=y+'%';
  };
  if(route.side)setMarker(side,route.side);
  if(id==='coast'){
    side.setAttribute?.('aria-label','Vers Rotas par les maisons');
    (side.querySelector('span')??side).textContent='Maisons de Rotas';
    forward.setAttribute?.('aria-label','Entrée dans la forêt');
    (forward.querySelector('span')??forward).textContent='La forêt';
    if(new URLSearchParams(globalThis.location?.search||'').get('from')==='max-junction'){
      back.href=prev.href='../max-liberty-sortie/?scene=cote';
      (back.querySelector('span')??back).textContent='Retour vers Max';
      prev.textContent='← Retour vers Max';
    }
  }
  if(route.back){
    setMarker(back,route.back);
    prev.href='#'+route.back[0];
    prev.textContent='← '+route.back[1];
  }
  if(route.next){
    setMarker(forward,route.next);
    next.href='#'+route.next[0];
    next.textContent=route.next[1]+' →';
  }
}

// Some touch browsers drop the click after a drag. Use a stationary release
// for the terrace links only, and cancel its duplicate synthetic click.
export function installTerraceTouch(stage, world) {
  let press=null, handled=null;
  const anchor=e=>e.target.closest?.('a.destination[href^="#"]');
  const applies=a=>a&&(world.dataset.scene?.startsWith('moscovium-')||
    (world.dataset.scene==='mushroom-garden'&&a.hash==='#moscovium-terraces'));
  stage.addEventListener('pointerdown',e=>{
    const a=anchor(e);
    press=e.isPrimary&&e.pointerType!=='mouse'&&applies(a)?
      {a,id:e.pointerId,x:e.clientX,y:e.clientY,hash:a.hash}:null;
  });
  stage.addEventListener('pointermove',e=>{
    if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)press=null;
  });
  stage.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)press=null});
  stage.addEventListener('pointerup',e=>{
    const a=anchor(e),p=press;press=null;
    if(!p||p.id!==e.pointerId||a!==p.a||!applies(a)||
        Math.hypot(e.clientX-p.x,e.clientY-p.y)>8||a.hash!==p.hash)return;
    e.preventDefault();
    handled={a,until:performance.now()+400};
    location.hash=p.hash;
  });
  stage.addEventListener('click',e=>{
    if(e.detail&&handled?.a===anchor(e)&&performance.now()<handled.until){
      e.preventDefault();e.stopImmediatePropagation();handled=null;
    }
  },true);
}
