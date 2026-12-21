// Branches are discoverable from the scenery, not from the main route's index.
export const branchPlaces = {
  'mangrove-inner': {title:'Sous les palétuviers',from:'mangrove',atmosphere:'mangrove'},
  'sator-hidden': {title:'Clairière du second cercle',from:'sator',atmosphere:'sator'},
};
const fork = {
  coast: {side:['../rotas-cote/?sens=retour','Vers Rotas par les maisons',24,57]},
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
export function applyCoastDetour(id,{prev,next,back,forward,side}){
  const route=coastDetour(id);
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
