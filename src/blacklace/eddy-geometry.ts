import { validRotas, type RotasPlan } from "./eddy-rotas-plan";
export type Point = { x: number; y: number };
export type Node = Point & { id: string; label: string; suggested?: boolean };
export type Edge = { from: string; to: string; suggested?: boolean };
export type Plan = { version: 1; nodes: Node[]; edges: Edge[]; rotas?: RotasPlan; catalogueVersion?: 1 };

export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
// Illustrative relief only. Replace with a surveyed height map when available.
export function elevation(x: number, y: number): number {
  const d = Math.hypot((x - 52) * 1.15, y - 22);
  return Math.max(0, 68 * Math.exp(-d / 17) - 13 * Math.exp(-d * d / 12))
    + 7 * Math.exp(-((x - 70) ** 2 + (y - 43) ** 2) / 180);
}
export function onIsland(x: number, y: number): boolean {
  return ((x - 51) / 48) ** 2 + ((y - 48) / 40) ** 2 <= 1;
}
export function routeBetween(a: Point, b: Point): Point[] {
  const step = 2;
  const key = (x: number, y: number) => x + ',' + y;
  const snap = (v: number) => clamp(Math.round(v / step) * step, 0, 100);
  const sx = snap(a.x), sy = snap(a.y), tx = snap(b.x), ty = snap(b.y);
  const start = key(sx, sy), goal = key(tx, ty);
  const costs = new Map<string, number>([[start, 0]]);
  const parents = new Map<string, string>();
  const open = new Set([start]);
  const decode = (k: string): Point => { const [x,y] = k.split(',').map(Number); return {x,y}; };
  while (open.size) {
    let current = '', best = Infinity;
    for (const k of open) {
      const p = decode(k), score = costs.get(k)! + Math.hypot(tx-p.x, ty-p.y);
      if (score < best) { best = score; current = k; }
    }
    if (current === goal) {
      const path: Point[] = [];
      for (let k: string | undefined = current; k; k = parents.get(k)) path.push(decode(k));
      return [a, ...path.reverse(), b];
    }
    open.delete(current);
    const p = decode(current);
    for (const dx of [-step,0,step]) for (const dy of [-step,0,step]) {
      if (!dx && !dy) continue;
      const x = p.x + dx, y = p.y + dy;
      if (x < 0 || x > 100 || y < 0 || y > 100) continue;
      if (!onIsland(x,y) && !(x === tx && y === ty)) continue;
      const distance = Math.hypot(dx,dy);
      const slope = Math.abs(elevation(x,y) - elevation(p.x,p.y)) / distance;
      const cost = costs.get(current)! + distance * (1 + 4 * slope * slope);
      const next = key(x,y);
      if (cost < (costs.get(next) ?? Infinity)) {
        costs.set(next,cost); parents.set(next,current); open.add(next);
      }
    }
  }
  return []; // No traversable route found.
}
export function validPlan(value: unknown): value is Plan {
  if (!value || typeof value !== 'object') return false;
  const p = value as Plan;
  if (p.rotas !== undefined && !validRotas(p.rotas)) return false;
  if (p.version !== 1 || !Array.isArray(p.nodes) || !Array.isArray(p.edges) || p.nodes.length > 100 || p.edges.length > 300) return false;
  if (!p.nodes.every(n => n && typeof n.id === 'string' && n.id.length > 0 && typeof n.label === 'string' && n.label.length > 0 && n.label.length <= 80 && Number.isFinite(n.x) && Number.isFinite(n.y) && n.x >= 0 && n.x <= 100 && n.y >= 0 && n.y <= 100)) return false;
  const ids = new Set(p.nodes.map(n => n.id));
  return ids.size === p.nodes.length && p.edges.every(e => e && e.from !== e.to && ids.has(e.from) && ids.has(e.to));
}

