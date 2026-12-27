import { test, expect } from "vitest";
import { metaverseCandidate } from "../blacklace/eddy-metaverse";
import type { Plan } from "../blacklace/eddy-geometry";

const plan:Plan={version:1,nodes:[{id:"a",label:"Rotas",x:34,y:54},{id:"b",label:"Max",x:61,y:68}],edges:[{from:"a",to:"b"}]};
test("export candidat avec portails réciproques",()=>{
  const result=metaverseCandidate(plan);
  expect(result.world.version).toBe(1);
  const [a,b]=result.world.scenes;
  expect(a.portals[0].target).toBe(b.id);
  expect(b.portals[0].target).toBe(a.id);
  expect(a.portals[0].reciprocal).toBe(b.portals[0].id);
  expect(result.verifiedAssets).toBe(false);
});
test("refuse un plan vide",()=>{
  expect(()=>metaverseCandidate({version:1,nodes:[],edges:[]})).toThrow();
});
