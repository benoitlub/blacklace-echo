import { expect, it } from "vitest";
import { EDITOR_LOCATIONS } from "./eddy-locations";
import { ISLAND_PLAN } from "./island-plan";

it("conserve les étapes documentées avec des identifiants uniques",()=>{
  expect(new Set(EDITOR_LOCATIONS.map(n=>n.id)).size).toBe(EDITOR_LOCATIONS.length);
  for(const id of ["ten-net-tattoo","arepo-inn","basse-cloche","haute-cloche","boot-fee-belette","max-left-terrace","rotas-street-eye","hanging-forest","mangrove","mangrove-inner","forest-entry","petit-port-rotas","petit-port-descente","petit-port-terrasse","sator-second-circle","celestial-plateau","mushroom-garden","moscovium-terraces","lantern-path","gateway","volcanic-descent"])
    expect(EDITOR_LOCATIONS.some(n=>n.id===id)).toBe(true);
  for(const n of EDITOR_LOCATIONS) if(n.parent) expect(ISLAND_PLAN.nodes.some(p=>p.id===n.parent)).toBe(true);
});
