export const ROUTE_VERSION = 1;
export const ROTAS_STAIRS = '../map?place=rotas&room=hauteurs';
export const INSTITUTE_HALL = '../feuch-institute/?from=parvis#hall';
export const STOPS = Object.freeze([
  { id: 'lisiere', title: 'Les hauteurs de Rotas', alt: 'Un sentier quitte les derniers escaliers de Rotas.', keys: [[768,570],[764,535],[758,506],[750,480],[746,455]] },
  { id: 'virage', title: 'Le virage du volcan', alt: 'Au-delà du virage, le dôme de l’Institut apparaît sur le flanc à gauche du volcan.', keys: [[768,582],[768,552],[754,520],[738,493],[726,467]] },
  { id: 'parvis', title: 'Le parvis de l’Institut du Feuch', alt: 'Le parvis, à l’air libre, devant la grande porte et l’œil de l’Institut.', keys: [[768,568],[768,558],[768,545],[768,530],[768,522]] },
]);
export const assetFor = (id, night) => STOPS.some(s => s.id === id) ? './assets/'+id+'-'+(night?'nuit':'jour')+'.webp' : null;
export const normalizeStop = value => STOPS.some(s => s.id===value) ? value : STOPS[0].id;
export const routeIsReady = manifest => manifest?.schema === ROUTE_VERSION && manifest.ready === true;
export function nextStep(id, direction = 1) {
  const offset = STOPS.findIndex(s=>s.id===normalizeStop(id)) + Math.sign(direction);
  return STOPS[offset]?.id ?? null;
}
