import { describe, expect, it } from "vitest";
import { validRotas } from "../blacklace/eddy-rotas-plan";
import { validPlan } from "../blacklace/eddy-geometry";
import { metaverseCandidate } from "../blacklace/eddy-metaverse";

const rotas={nodes:[{id:"a",label:"Place",x:50,z:50},{id:"b",label:"Auberge",x:60,z:42}],edges:[{from:"a",to:"b"}]};
const plan={version:1 as const,nodes:[{id:"rotas",label:"Rotas",x:34,y:54}],edges:[],rotas};
describe("plan local de Rotas",()=>{
  it("conserve le plan local dans un export et un candidat",()=>{
    expect(validPlan(plan)).toBe(true);
    expect(metaverseCandidate(plan).world.blacklaceGeography.rotasLocal?.nodes).toEqual(rotas.nodes);
    expect(validPlan({...plan,rotas:undefined})).toBe(true);
  });
  it("rejette les coordonnées et raccords invalides",()=>{
    expect(validRotas({...rotas,nodes:[{...rotas.nodes[0],z:101}]})).toBe(false);
    expect(validPlan({...plan,rotas:{...rotas,edges:[{from:"a",to:"absent"}]}})).toBe(false);
    expect(validRotas({...rotas,nodes:[...rotas.nodes,rotas.nodes[0]]})).toBe(false);
  });
});

import { BENOIT_PLAN_3 } from "../blacklace/eddy-benoit-plan-3";

test("export 3 de Benoît conservé avec ses deux échelles",()=>{
  expect(validPlan(BENOIT_PLAN_3)).toBe(true);
  expect(BENOIT_PLAN_3.nodes).toHaveLength(15);
  expect(BENOIT_PLAN_3.edges).toHaveLength(19);
  expect(BENOIT_PLAN_3.rotas?.nodes).toHaveLength(20);
  expect(BENOIT_PLAN_3.rotas?.edges).toHaveLength(27);
});

import { withExistingSteps } from "../blacklace/eddy-existing-steps";

test("préplace les étapes sans modifier les repères ni raccords de Benoît",()=>{
  const enriched=withExistingSteps(BENOIT_PLAN_3);
  expect(validPlan(enriched)).toBe(true);
  expect(enriched.nodes.slice(0,15)).toEqual(BENOIT_PLAN_3.nodes);
  expect(enriched.edges.slice(0,19)).toEqual(BENOIT_PLAN_3.edges);
  expect(enriched.nodes.some(n=>n.id==="slobodane-refuge" && n.suggested)).toBe(true);
  expect(enriched.edges.some(e=>e.from==="coastal-trail" && e.to==="birdy-cafe" && e.suggested)).toBe(true);
  expect(withExistingSteps(enriched)).toEqual(enriched);
});
