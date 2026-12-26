import {describe,it,expect} from "vitest";
import {dailyRoutine} from "./daily-routine";
import {initialWorld,runCycle} from "./world-core";
import {allowedActionsFor} from "./octopus-cycle";
const morning=Date.parse("2026-12-27T07:30:00Z");
describe("local daily routine (private pilot)",()=>{
 it("takes real adjacent steps toward the loft, then starts the studio shift",()=>{
  let state=initialWorld([{id:"natasha",place:"max"}]);
  const first=dailyRoutine({state,actorId:"natasha",allowedActions:allowedActionsFor(state,"natasha"),now:morning});
  expect(first).toMatchObject({kind:"routine",source:"routine",action:{actor:"natasha",kind:"move",to:"rotas"}});
  if(first.kind!=="routine")throw Error("routine unavailable");
  state=runCycle(state,[first.action]).state;
  const second=dailyRoutine({state,actorId:"natasha",allowedActions:allowedActionsFor(state,"natasha"),now:morning});
  expect(second).toMatchObject({kind:"routine",action:{actor:"natasha",kind:"wait",occupation:"studio-session"}});
  if(second.kind!=="routine")throw Error("routine unavailable");
  state=runCycle(state,[second.action]).state;
  expect(state.characters.natasha.occupation).toBe("studio-session");expect(state.cycle).toBe(2);
 });
 it("does not automatically accept an offer or decide attendance",()=>{
  const state=initialWorld([{id:"marty",place:"rotas"}]);const ctx={state,actorId:"marty",allowedActions:allowedActionsFor(state,"marty"),now:morning};
  expect(dailyRoutine({...ctx,narrativeChoiceAvailable:true}).kind).toBe("deliberation");
  expect(dailyRoutine({...ctx,eventDecisionRelevant:true}).kind).toBe("deliberation");
  expect(dailyRoutine({...ctx,encounterChoiceRelevant:true}).kind).toBe("deliberation");
 });
 it("keeps a genuine recent rest, honors allowed actions, and preserves a chance to change plans",()=>{
  const state=initialWorld([{id:"natasha",place:"rotas",occupation:"rest"}]);const ctx={state,actorId:"natasha",allowedActions:allowedActionsFor(state,"natasha"),now:morning};
  expect(dailyRoutine({...ctx,recentRest:true})).toMatchObject({kind:"routine",action:{kind:"wait",occupation:"rest"}});
  expect(dailyRoutine({...ctx,allowedActions:[{actor:"natasha",kind:"wait"}]}).kind).toBe("deliberation");
  expect(dailyRoutine({...ctx,routineTurnsSinceDeliberation:3}).kind).toBe("deliberation");
 });
 it("does not invent a home or job for an unregistered person",()=>{
  const state=initialWorld([{id:"ten-net",place:"rotas"}]);
  expect(dailyRoutine({state,actorId:"ten-net",allowedActions:allowedActionsFor(state,"ten-net"),now:morning}).kind).toBe("deliberation");
 });
});
