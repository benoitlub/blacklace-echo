import type { Plan, Node, Edge } from "./eddy-geometry";

// Les scènes existantes fournissent des relations de navigation, sans coordonnées
// à l’échelle de l’île. Ces positions sont des propositions éditables.
const steps = [
  ["coastal-trail","Sentier côtier — Max Liberty","max","birdy-cafe",0.48],
  ["forest-entry","Lisière / entrée de la forêt","birdy-cafe","sator",0.56],
  ["hanging-forest","Forêt suspendue","sator","observatoire",0.48],
  ["slobodane-refuge-threshold","Seuil du refuge de Slobodane","hanging-forest","observatoire",0.43],
  ["slobodane-refuge","Refuge de Slobodane","slobodane-refuge-threshold","observatoire",0.38],
  ["gateway-threshold","Passerelle du Gateway","slobodane-refuge-threshold","reboot",0.54],
  ["gateway","Gateway Experience","gateway-threshold","reboot",0.35],
  ["mangrove","Mangrove","reboot","fournaise",0.36],
  ["mangrove-inner","Sous les palétuviers — mangrove intérieure","mangrove","fournaise",0.25],
  ["volcanic-descent","Descente volcanique","mangrove","fournaise",0.58],
  ["celestial-plateau","Plateau Céleste","volcanic-descent","fournaise",0.52],
  ["mushroom-garden","Jardin des champignons","fournaise","reboot",0.38],
  ["lantern-path","Chemin des lanternes","rotas","mushroom-garden",0.48],
  ["sator-second-circle","Clairière du second cercle SATOR","sator","hanging-forest",0.45],
] as const;

// Transitions de scènes proposées. Certaines sont des vues et non des marches.
const links: readonly (readonly [string,string])[] = [
  ["max","coastal-trail"],["coastal-trail","birdy-cafe"],["birdy-cafe","forest-entry"],
  ["forest-entry","sator"],["sator","hanging-forest"],
  ["hanging-forest","slobodane-refuge-threshold"],["slobodane-refuge-threshold","slobodane-refuge"],
  ["slobodane-refuge-threshold","gateway-threshold"],["gateway-threshold","gateway"],
  ["gateway-threshold","reboot"],["reboot","mangrove"],
  ["mangrove","mangrove-inner"],["sator","sator-second-circle"],
  ["volcanic-descent","celestial-plateau"],["celestial-plateau","fournaise"],
  ["mushroom-garden","lantern-path"],["lantern-path","rotas"],
];

export function withExistingSteps(plan: Plan): Plan {
  if(plan.catalogueVersion===1) return plan;
  const nodes:Node[]=plan.nodes.map(n=>({...n}));
  const edges:Edge[]=plan.edges.map(e=>({...e}));
  for(const [id,label,a,b,t] of steps) {
    if(nodes.some(n=>n.id===id))continue;
    const start=nodes.find(n=>n.id===a),end=nodes.find(n=>n.id===b);
    if(!start||!end||nodes.length>=100)continue;
    nodes.push({id,label,x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,suggested:true});
  }
  for(const [from,to] of links) {
    if(edges.length>=300||!nodes.some(n=>n.id===from)||!nodes.some(n=>n.id===to))continue;
    if(edges.some(e=>(e.from===from&&e.to===to)||(e.from===to&&e.to===from)))continue;
    edges.push({from,to,suggested:true});
  }
  return {...plan,nodes,edges,catalogueVersion:1};
}
