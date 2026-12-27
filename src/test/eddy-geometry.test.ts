import { test, expect } from "vitest";
import { elevation, onIsland, routeBetween, validPlan } from "../blacklace/eddy-geometry";

test("relief et limites déterministes", () => {
  expect(elevation(52,22)).toBeGreaterThan(elevation(27,69));
  expect(onIsland(0,0)).toBe(false);
  expect(onIsland(51,48)).toBe(true);
});
test("un chemin rejoint ses deux lieux", () => {
  const a={x:34,y:54}, b={x:61,y:68}, path=routeBetween(a,b);
  expect(path[0]).toEqual(a); expect(path[path.length-1]).toEqual(b);
  expect(path.slice(1,-1).every(p=>onIsland(p.x,p.y))).toBe(true);
});
test("validation des plans importés", () => {
  const nodes=[{id:"a",label:"A",x:40,y:50},{id:"b",label:"B",x:50,y:50}];
  expect(validPlan({version:1,nodes,edges:[{from:"a",to:"b"}]})).toBe(true);
  expect(validPlan({version:1,nodes,edges:[{from:"a",to:"z"}]})).toBe(false);
  expect(validPlan({version:1,nodes:[...nodes,nodes[0]],edges:[]})).toBe(false);
});
