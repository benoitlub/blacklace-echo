import type { PlaceId } from "../sherlock/world-core";
import { ISLAND_PLAN } from "./island-plan";
import { routeBetween } from "./eddy-geometry";

export type IslandLocation = {
  id: PlaceId; label: string;
  status: "stable" | "signal faible" | "instable" | "fermé";
  x: number; y: number; color: string;
};
const appearance: Record<PlaceId, Pick<IslandLocation, "status" | "color">> = {
  port: {status:"stable",color:"#3b82f6"},
  rotas: {status:"stable",color:"#22c55e"},
  max: {status:"stable",color:"#ff003c"},
  ludmila: {status:"fermé",color:"#ec4899"},
  sator: {status:"instable",color:"#a855f7"},
  institute: {status:"instable",color:"#ff7a00"},
  fournaise: {status:"fermé",color:"#ff7a00"},
  reboot: {status:"signal faible",color:"#00e5ff"},
  observatoire: {status:"fermé",color:"#00e5ff"},
};

export const ISLAND_LOCATIONS: readonly IslandLocation[] =
  ISLAND_PLAN.nodes.map(n => ({...n,...appearance[n.id]}));
export const ISLAND_LOCATION_BY_ID: Readonly<Record<PlaceId, IslandLocation>> =
  Object.fromEntries(ISLAND_LOCATIONS.map(n => [n.id,n])) as Record<PlaceId, IslandLocation>;

export type RoutePoint = { x: number; y: number };
export type IslandRoute = { from: PlaceId; to: PlaceId; points: readonly RoutePoint[]; provisional?: boolean };

// Existing visual waypoints retained where both anchors are unchanged.
// Other corridors are proposed by the relief model until the author supplies waypoints.
const confirmed: Record<string, readonly RoutePoint[]> = {
  "port:rotas": [{x:27,y:69},{x:28,y:64},{x:31,y:60},{x:30,y:57},{x:34,y:54}],
  "rotas:max": [{x:34,y:54},{x:39,y:57},{x:44,y:56},{x:49,y:61},{x:55,y:63},{x:61,y:68}],
};
export const ISLAND_ROUTES: readonly IslandRoute[] = ISLAND_PLAN.edges.map(({from,to}) => {
  const points=confirmed[from+":"+to];
  return {from,to,points:points ?? routeBetween(ISLAND_LOCATION_BY_ID[from],ISLAND_LOCATION_BY_ID[to]),provisional:!points};
});

export function islandRoute(from: PlaceId, to: PlaceId): readonly RoutePoint[] {
  const direct=ISLAND_ROUTES.find(r=>r.from===from && r.to===to);
  if(direct)return direct.points;
  const reverse=ISLAND_ROUTES.find(r=>r.from===to && r.to===from);
  return reverse ? [...reverse.points].reverse() : [];
}
