import {describe,it,expect} from "vitest";
import {initialWorld,runCycle,occupationsFor} from "./world-core";
describe("Marie Jeanne",()=>{
 it("welcomes at port and takes tea in Rotas",()=>{
 expect(occupationsFor("marie-jeanne","port")).toContain("welcome");
 expect(occupationsFor("marie-jeanne","rotas")).toContain("tea-break");
 expect(occupationsFor("marie-jeanne","port")).not.toContain("tea-break");
 });
 it("persists occupation and clears it on movement",()=>{
 const initial=initialWorld([{id:"marie-jeanne",place:"port"}]);
 const first=runCycle(initial,[{actor:"marie-jeanne",kind:"wait",occupation:"welcome"}]).state;
 expect(first.characters["marie-jeanne"].occupation).toBe("welcome");
 const next=runCycle(first,[{actor:"marie-jeanne",kind:"move",to:"rotas"}]).state;
 expect(next.characters["marie-jeanne"].occupation).toBeUndefined();
 });
});
