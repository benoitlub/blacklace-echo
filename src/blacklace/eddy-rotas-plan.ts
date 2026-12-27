import type { Edge } from "./eddy-geometry";
export type RotasNode = { id:string; label:string; x:number; z:number };
export type RotasPlan = { nodes:RotasNode[]; edges:Edge[] };
export function validRotas(value:unknown):value is RotasPlan {
  if (!value || typeof value !== "object") return false;
  const p=value as RotasPlan;
  if (!Array.isArray(p.nodes)||!Array.isArray(p.edges)||p.nodes.length>100||p.edges.length>300) return false;
  if (!p.nodes.every(n=>n && typeof n.id==="string" && n.id.length>0 && typeof n.label==="string" && n.label.length>0 && n.label.length<=80 && Number.isFinite(n.x)&&Number.isFinite(n.z)&&n.x>=0&&n.x<=100&&n.z>=0&&n.z<=100)) return false;
  const ids=new Set(p.nodes.map(n=>n.id));
  return ids.size===p.nodes.length && p.edges.every(e=>e && e.from!==e.to && ids.has(e.from)&&ids.has(e.to));
}

