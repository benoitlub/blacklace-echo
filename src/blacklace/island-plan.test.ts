import { describe, expect, it } from "vitest";
import { ISLAND_LOCATIONS, ISLAND_ROUTES, islandRoute } from "./island-geography";
import { ISLAND_PLAN } from "./island-plan";
import { CONNECTIONS } from "../sherlock/world-core";
import { metaverseCandidate } from "./eddy-metaverse";

describe("plan d’Eddy importé",()=>{
  it("partage les mêmes lieux et liaisons avec Sherlock",()=>{
    expect(ISLAND_LOCATIONS.map(n=>[n.id,n.x,n.y])).toEqual(ISLAND_PLAN.nodes.map(n=>[n.id,n.x,n.y]));
    for(const n of ISLAND_PLAN.nodes) {
      const expected=ISLAND_PLAN.edges.flatMap(e=>e.from===n.id?[e.to]:e.to===n.id?[e.from]:[]);
      expect([...CONNECTIONS[n.id]].sort()).toEqual([...expected].sort());
    }
    expect(CONNECTIONS.fournaise).toEqual(["reboot"]);
  });
  it("ne dessine pas de raccourci absent du plan",()=>{
    expect(islandRoute("institute","fournaise")).toEqual([]);
    expect(islandRoute("fournaise","reboot").length).toBeGreaterThan(1);
    expect(islandRoute("reboot","fournaise")).toEqual([...islandRoute("fournaise","reboot")].reverse());
    expect(ISLAND_ROUTES).toHaveLength(ISLAND_PLAN.edges.length);
  });
  it("joint les coordonnées et tracés proposés au manifeste",()=>{
    const result=metaverseCandidate({version:1,nodes:[...ISLAND_PLAN.nodes],edges:[...ISLAND_PLAN.edges]});
    expect(result.world.blacklaceGeography.nodes).toHaveLength(ISLAND_PLAN.nodes.length);
    expect(result.world.blacklaceGeography.routes).toHaveLength(ISLAND_PLAN.edges.length);
  });
});
