import {paths,getScene} from './balade/paysage.js?v=port-tour-1';
import {coastalAssets} from './coastal-assets.js?v=masters-nuit-1';
import {places,passageEnd,FULL_PATH_MS,loadPortScene} from './petit-port-rotas/route.js?v=port-tour-1';
import {loadPorsaScene} from './porsa-rotas/route.js?v=carrefour-1';

// No atlas jumps: each leg is a walk already linked by the real island route.
// The tour keeps the underneath port document and never sends presence or entry events.
function portLeg(from,to,phase){
 const place=places[from],destination=places[to];
 if(!place.links.some(([key])=>key===to))throw Error('Raccord de marche absent : '+from+' → '+to);
 const same=destination&&destination.art===place.art;
 const end=same?destination.f:passageEnd[from+':'+to];
 if(!Number.isFinite(end))throw Error('Position de marche absente');
 return {id:'petit-port:'+from+'>'+to,sceneId:'petit-port-'+place.art,
  title:place.title,caption:place.links.find(([key])=>key===to)[1],
  from:place.f,to:end,seconds:Math.max(1.45,Math.abs(end-place.f)*FULL_PATH_MS/1000),
  load:()=>loadPortScene(place.art,phase)};
}
function porsaLeg(art,title,caption,seconds,phase){
 return {id:'porsa:'+art,sceneId:'porsa-'+art,title,caption,from:0,to:1,seconds,load:()=>loadPorsaScene(art,phase)};
}
function coastalLeg(id,caption,phase){
 const index=paths.findIndex(path=>path.id===id),path=paths[index];
 if(!path)throw Error('Marche côtière absente : '+id);
 const variant=id==='lantern-return'?'lantern-path':id;
 const light=phase==='night'&&coastalAssets[variant]?.night?.master?'night':'day';
 return {id:'coastal:'+id,sceneId:id,title:path.name,caption,from:0,to:1,seconds:path.time,
  load:()=>getScene(index,light)};
}
export function buildPortTour(phase='day'){
 const coast=['lantern-path','coast','coast-forest','sator','waterfall','lantern-path'];
 // Check the route against the very map used by the standalone balade.
 for(let i=0;i<coast.length-1;i++){
  const path=paths.find(s=>s.id===coast[i]);
  if(!path?.to.some(n=>paths[n]?.id===coast[i+1]))throw Error('Raccord côtier absent');
 }
 // The standalone balade explicitly offers its demi-tour at lantern-path
 // and the return to Port of Rotas after lantern-return.
 return [
  porsaLeg('quai','Porsa Rotas · le quai','Longe la guérite de Marie-Jeanne vers le carrefour.',8,phase),
  porsaLeg('rond-point','Le rond-point','On contourne la boussole vers le petit port.',8,phase),
  ...[
   ['sortie','descente'],['descente','approche'],['approche','quai'],
   ['quai','abords'],['abords','terrasse'],['terrasse','abords'],['abords','quai'],
   ['quai','retour'],['retour','lanternes']
  ].map(([from,to])=>portLeg(from,to,phase)),
  ...coast.map((id,i)=>coastalLeg(id,[
   'Au chemin des lanternes, la promenade continue vers la côte.',
   'La mer et les falaises, à hauteur de marche.',
   'Le sentier s’enfonce dans la forêt.',
   'Passer entre les pierres de la clairière.',
   'Rejoindre la cascade du Reboot.',
   'Une dernière boucle par le chemin des lanternes.'
  ][i],phase)),
  coastalLeg('lantern-return','Demi-tour : retour au port de Rotas.',phase)
 ];
}
