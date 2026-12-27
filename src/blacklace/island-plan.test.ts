import { describe, expect, it } from "vitest";
import { ISLAND_LOCATIONS, ISLAND_ROUTES, islandRoute } from "./island-geography";
import { EDDY_AUTHORED_PLAN, ISLAND_PLAN } from "./island-plan";
import { CONNECTIONS, initialWorld, replay, runCycle } from "../sherlock/world-core";
import { metaverseCandidate } from "./eddy-metaverse";

describe("plan d’Eddy importé",()=>{
  it("partage les mêmes lieux et liaisons avec Sherlock",()=>{
    expect(ISLAND_LOCATIONS.map(n=>[n.id,n.x,n.y])).toEqual(ISLAND_PLAN.nodes.map(n=>[n.id,n.x,n.y]));
    for(const n of ISLAND_PLAN.nodes) {
      const expected=ISLAND_PLAN.edges.flatMap(e=>e.from===n.id?[e.to]:e.to===n.id?[e.from]:[]);
      expect([...CONNECTIONS[n.id]].sort()).toEqual([...expected].sort());
    }
    expect([...CONNECTIONS.fournaise].sort()).toEqual(["observatoire","reboot"]);
    expect(CONNECTIONS.institute).toContain("observatoire");
    expect(CONNECTIONS.observatoire).toContain("fournaise");
    expect(ISLAND_PLAN.edges).toHaveLength(12);
    expect(CONNECTIONS.port).toContain("max");
    expect(EDDY_AUTHORED_PLAN.nodes).toHaveLength(12);
    expect(EDDY_AUTHORED_PLAN.edges).toHaveLength(18);
    expect(EDDY_AUTHORED_PLAN.nodes.find(n=>n.id==="sator")?.x).toBe(57.78166029188368);
    expect(EDDY_AUTHORED_PLAN.nodes.map(n=>n.id)).toEqual([...ISLAND_PLAN.nodes.map(n=>n.id),"natasha-loft","birdy-cafe","porsa-crossroads"]);
    expect(Object.keys(CONNECTIONS)).not.toContain("natasha-loft");
  });
  it("ne dessine pas de raccourci absent du plan",()=>{
    expect(islandRoute("institute","fournaise")).toEqual([]);
    expect(islandRoute("fournaise","reboot").length).toBeGreaterThan(1);
    expect(islandRoute("observatoire","fournaise").length).toBeGreaterThan(1);
    expect(islandRoute("institute","observatoire").length).toBeGreaterThan(1);
    expect(islandRoute("reboot","fournaise")).toEqual([...islandRoute("fournaise","reboot")].reverse());
    expect(ISLAND_ROUTES).toHaveLength(ISLAND_PLAN.edges.length);
  });
  it("joint les coordonnées et tracés proposés au manifeste",()=>{
    const result=metaverseCandidate({version:1,nodes:[...EDDY_AUTHORED_PLAN.nodes],edges:[...EDDY_AUTHORED_PLAN.edges]});
    expect(result.world.blacklaceGeography.nodes).toHaveLength(EDDY_AUTHORED_PLAN.nodes.length);
    expect(result.world.blacklaceGeography.routes).toHaveLength(EDDY_AUTHORED_PLAN.edges.length);
  });
});

it("rejoue les anciens passages sans les autoriser dans les nouveaux cycles",()=>{
  const initial=initialWorld([{id:"a",place:"max"}]);
  const events=[{id:"1:0",cycle:1,type:"cycle.started" as const},
    {id:"1:1",cycle:1,type:"character.moved" as const,actor:"a",from:"max" as const,to:"ludmila" as const}];
  expect(replay(initial,events).characters.a.place).toBe("ludmila");
  expect(()=>runCycle(initial,[{actor:"a",kind:"move",to:"ludmila"}])).toThrow("Invalid movement");
});
