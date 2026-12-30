export const ROUTE_VERSION = 1;
export const ROTAS_STAIRS = '../map?place=rotas&room=hauteurs';
export const INSTITUTE_HALL = '../feuch-institute/?from=parvis#hall';
export const STOPS = Object.freeze([
  { id: 'lisiere', title: 'Les hauteurs de Rotas', alt: 'Un sentier quitte les derniers escaliers de Rotas.', keys: [[750,562],[720,548],[694,518],[690,486],[670,438]], z:3.3, time:9 },
  { id: 'virage', title: 'Le virage du volcan', alt: 'Au-delà du virage, le dôme de l’Institut apparaît sur le flanc à gauche du volcan.', keys: [[790,565],[850,548],[868,512],[821,472],[803,427]], z:3.35, time:9 },
  { id: 'parvis', title: 'Le parvis de l’Institut du Feuch', alt: 'Le parvis, à l’air libre, devant la grande porte et l’œil de l’Institut.', keys: [[775,553],[827,535],[890,502],[943,471],[1000,430]], z:2.9, time:7 },
]);
export const assetFor = (id, night) => STOPS.some(s => s.id === id) ? './assets/'+id+'-'+(night?'nuit':'jour')+'.webp' : null;
export const normalizeStop = value => STOPS.some(s => s.id===value) ? value : STOPS[0].id;
export const routeIsReady = manifest => manifest?.schema === ROUTE_VERSION && manifest.ready === true;
export function nextStep(id, direction = 1) {
  const offset = STOPS.findIndex(s=>s.id===normalizeStop(id)) + Math.sign(direction);
  return STOPS[offset]?.id ?? null;
}
