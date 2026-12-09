import {describe,it,expect} from "vitest";
import {existsSync} from "node:fs";
import {resolve} from "node:path";
import {maxLibertyFront as scene} from "./front-scene";
describe("Max Liberty frontal pilot",()=>{
 it("uses five ordered existing layers and a master",()=>{
  expect(scene.layers).toHaveLength(5);
  expect(scene.layers.every((l,i)=>i===0||l.depth>scene.layers[i-1].depth)).toBe(true);
  for(const file of [scene.master,...scene.layers.map(l=>l.file)])expect(existsSync(resolve("public/assets/rotas/max-liberty",file))).toBe(true);
 });
 it("does not claim full spatial coverage",()=>{
  expect(scene.coverage).toBe("frontal-only");
  expect(scene.missingFaces).toHaveLength(5);
 });
});
