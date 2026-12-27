import { LOCATION_IDENTITIES, CONFIRMED_SUBZONES } from "../sherlock/location-identities";
import { ROTAS_STREET_SCENES } from "../data/islandPoiScenes";

export type EditorLocation = { id:string; label:string; parent?:string; note?:string };

// A known parent describes containment or a documented district, never a traversable edge.
const parents:Record<string,string> = {
  ...Object.fromEntries(CONFIRMED_SUBZONES.map(s=>[s.child,s.parent])),
  "ten-net-tattoo":"rotas",
};
const additional:EditorLocation[] = [
  {id:"arepo-inn",label:"Auberge Arepo"},
  {id:"basse-cloche",label:"Basse Cloche"},
  {id:"haute-cloche",label:"Haute Cloche"},
  {id:"boot-fee-belette",label:"Boot de la Fée Belette"},
  {id:"max-house",label:"Maison de Max"},
  {id:"max-left-terrace",label:"Terrasse à gauche avant Max Liberty",note:"Repère avant Max, côté gauche. Position à préciser."},
  {id:"siestodrome",label:"Siestodrome"},
  {id:"porsa-crossroads",label:"Rond-point de Porsa Rotas"},
  {id:"brumeux-library",label:"Bibliothèque du Brumeux"},
  {id:"lolo-house",label:"Maison bulle de Lolo"},
  {id:"max-refuge",label:"Refuge de Max"},
];
export const EDITOR_LOCATIONS: readonly EditorLocation[] = [
  ...LOCATION_IDENTITIES.map(p=>({id:p.id,label:p.name,parent:parents[p.id]})),
  ...Object.entries(ROTAS_STREET_SCENES).map(([key,scene])=>({
    id:"rotas-street-"+key,label:scene.title,parent:"rotas",
  })),
  ...additional,
];
