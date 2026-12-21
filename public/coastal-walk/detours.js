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
