import {describe,it,expect} from "vitest";
import {initialWorld,runCycle,replay,storyActionsFor} from "./world-core";
describe("collective narrative",()=>{
 it("persists an initiative, participation and resolution through replay",()=>{
  const initial=initialWorld([{id:"natasha",place:"rotas"},{id:"marty",place:"rotas"}]);
  const a=runCycle(initial,[{actor:"natasha",kind:"initiate",topic:"investigation"}]);
  const id=Object.keys(a.state.narrative!)[0];
  const b=runCycle(a.state,[{actor:"marty",kind:"join",thread:id}]);
  const c=runCycle(b.state,[{actor:"marty",kind:"wait"}]);
  const d=runCycle(c.state,[{actor:"natasha",kind:"resolve",thread:id}]);
  expect(d.state.narrative![id].participants).toEqual(["natasha","marty"]);
  expect(d.state.narrative![id].resolved).toBe(4);
  expect(replay(initial,[...a.events,...b.events,...c.events,...d.events])).toEqual(d.state);
 });
 it("rejects remote participation and duplicate initiatives",()=>{
  const initial=initialWorld([{id:"natasha",place:"rotas"},{id:"marty",place:"port"}]);
  const a=runCycle(initial,[{actor:"natasha",kind:"initiate",topic:"investigation"}]);
  const id=Object.keys(a.state.narrative!)[0];
  expect(storyActionsFor(a.state,"natasha")).toEqual([]);
  expect(()=>runCycle(a.state,[{actor:"marty",kind:"join",thread:id}])).toThrow();
 });
});
