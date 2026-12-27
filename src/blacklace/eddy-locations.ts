import { LOCATION_IDENTITIES, CONFIRMED_SUBZONES } from "../sherlock/location-identities";
import { ROTAS_STREET_SCENES } from "../data/islandPoiScenes";

export type EditorLocation = { id:string; label:string; parent?:string; note?:string };

// A known parent describes containment or a documented district, never a traversable edge.
const parents:Record<string,string> = {
  ...Object.fromEntries(CONFIRMED_SUBZONES.map(s=>[s.child,s.parent])),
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
  // Intermediate stops from the actual public coastal walk and local port scenes.
  // These are inventory entries, not new coordinates or authorized PNJ routes.
  {id:"coastal-trail",label:"Sentier côtier — Max Liberty",note:"Départ du sentier côté Max."},
  {id:"forest-entry",label:"Lisière / entrée de la forêt",note:"Transition depuis le sentier."},
  {id:"slobodane-refuge-threshold",label:"Seuil du refuge de Slobodane"},
  {id:"slobodane-refuge",label:"Refuge de Slobodane"},
  {id:"gateway-threshold",label:"Passerelle du Gateway"},
  {id:"gateway",label:"Gateway Experience"},
  {id:"sator-second-circle",label:"Clairière du second cercle SATOR",note:"Passage secondaire, accès peut dépendre de la découverte."},
  {id:"mangrove-inner",label:"Sous les palétuviers — mangrove intérieure"},
  {id:"volcanic-descent",label:"Descente volcanique"},
  {id:"celestial-plateau",label:"Plateau Céleste"},
  {id:"mushroom-garden",label:"Jardin des champignons"},
  {id:"moscovium-terraces",label:"Terrasses de moscovium"},
  {id:"moscovium-lower",label:"Terrasse basse des champignons"},
  {id:"moscovium-return",label:"Entre la mer et le volcan"},
  {id:"lantern-path",label:"Chemin des lanternes"},
  {id:"petit-port-rotas",label:"Petit port de Rotas — quai",note:"Distinct du port d’arrivée Porsa Rotas."},
  {id:"petit-port-descente",label:"Descente vers le petit port de Rotas"},
  {id:"petit-port-terrasse",label:"Terrasse du petit port de Rotas"},
  {id:"rotas-derniere-maisons",label:"Les dernières maisons de Rotas",parent:"rotas"},
  {id:"rotas-belvedere",label:"Belvédère de la baie de Rotas"},
  {id:"port-guerite-mj",label:"Guérite de Marie-Jeanne",parent:"port"},
  {id:"porsa-quai",label:"Quai de Porsa Rotas",parent:"port"},
  {id:"max-junction",label:"Bifurcation plage / sentier / petit port",parent:"max"},
  {id:"bnn24-studios",label:"Studios BNN24"},
  {id:"club-plongee",label:"Club de plongée du Bas-Feuchien",note:"Candidat privé, à situer."},
  {id:"club-ecureuils",label:"Club des écureuils électriques",note:"Projet à situer."},
  {id:"complexe-sportif",label:"Complexe sportif",note:"Projet à situer."},
  {id:"urbex-ternaire",label:"Urbex ternaire",note:"Pilote privé, entrées à situer."},

];
export const EDITOR_LOCATIONS: readonly EditorLocation[] = [
  ...LOCATION_IDENTITIES.map(p=>({id:p.id,label:p.name,parent:parents[p.id]})),
  ...Object.entries(ROTAS_STREET_SCENES).map(([key,scene])=>({
    id:"rotas-street-"+key,label:scene.title,parent:"rotas",
  })),
  ...additional,
];
