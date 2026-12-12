export type RotasSceneId = 'square' | 'tea' | 'market' | 'stairs' | 'coast' | 'shop' | 'tea-interior' | 'eye-interior' | 'shop-interior' | 'bookshop';
// Coordinates refer to the painted lights in each original illustration.
// Radii describe the illuminated stone/glass around each light, in image percent.
type Light = { x: number; y: number; rx: number; ry: number };
const light = (x: number, y: number, rx = 9, ry = 5): Light => ({ x, y, rx, ry });
export const ROTAS_LIGHTS: Record<RotasSceneId, Light[]> = {
  "tea-interior": [],
  "shop-interior": [],
  bookshop: [],
  "eye-interior": [],
  square: [light(2.5,50.5,5,7), light(7.3,50.8,4,5), light(24,62.3,4,5), light(39.5,73.8,5,7), light(48.8,61.5,5,6), light(58,46.5,5,6), light(64.7,43.5,4,5), light(74,66.4,7,9)],
  tea: [light(4.4,41,16,9), light(10.6,34,10,6), light(27.3,28.8,9,5), light(92.7,27.5,16,9), light(90.6,41.5,14,8), light(40.4,45.4,9,5)],
  market: [light(87.5,85,17,10), light(16.2,79.2,12,7), light(31.5,67.7,8,5), light(16,61.5,8,5), light(8.2,46.8,10,6), light(24.5,41,8,5), light(85,47.8,8,5), light(88.6,50.1,8,5)],
  stairs: [light(8,27.7,12,7), light(34,30.5,10,6), light(36.5,39.8,7,4), light(77.5,33.7,8,5), light(91,38,8,5), light(69.3,37.8,7,4), light(95,62.5,17,10), light(98,43.5,10,6)],
  coast: [light(8,28,13,8), light(25.5,34,10,6), light(20.5,44,8,5), light(91.8,47.5,10,6), light(91.5,59,16,10), light(78,51.5,8,5), light(45.3,49.3,7,4), light(45.5,57.4,7,4)],
  shop: [light(22.2,38.5,11,7), light(47.8,37.5,10,6), light(68,41,8,5), light(97.6,41,10,6), light(49.8,52.3,9,6), light(2,41.8,11,7), light(7,53.6,14,9)],
};

export function lanternMask(scene: RotasSceneId) {
  return ROTAS_LIGHTS[scene].map(({x,y,rx,ry}) => `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, #000 0%, #000e 30%, #0008 60%, transparent 100%)`).join(', ');
}
