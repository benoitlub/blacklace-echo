import {describe,it,expect} from "vitest";
import {dailyRoutine,planRoutineBatch} from "./daily-routine";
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

describe("whole-cast local deltas, no synthetic model",()=>{
 const cast=[{id:"natasha",place:"rotas" as const},{id:"marty",place:"port" as const},{id:"marie-jeanne",place:"port" as const},
 {id:"lolo",place:"institute" as const},{id:"nikolas",place:"institute" as const},{id:"ludmila",place:"ludmila" as const},
 {id:"slobodane",place:"sator" as const},{id:"max",place:"max" as const},{id:"birdy",place:"birdy-cafe" as const},
 {id:"pepin",place:"feuch-rolls" as const},{id:"ten-net",place:"rotas" as const}];
 const makeFacts=(state:ReturnType<typeof initialWorld>)=>Object.fromEntries(Object.keys(state.characters).map(id=>[id,{
  narrativeChoiceAvailable:false,eventDecisionRelevant:false,encounterChoiceRelevant:false,
  recentRest:false,routineTurnsSinceDeliberation:0,allowedActions:allowedActionsFor(state,id)}]));
 it("can propose all ordinary occupations from one shared eleven-person snapshot, with no fabricated receipt",()=>{
  const state=initialWorld(cast);const facts=makeFacts(state);
  facts.marty.narrativeChoiceAvailable=true;
  const plan=planRoutineBatch({state,now:morning,deliberationActor:"slobodane",facts,maxActions:11});
  expect(plan.actions.find(x=>x.action.actor==="natasha")?.action).toEqual({actor:"natasha",kind:"wait",occupation:"studio-session"});
  expect(plan.actions.find(x=>x.action.actor==="birdy")?.action).toEqual({actor:"birdy",kind:"wait",occupation:"work"});
  expect(plan.actions.find(x=>x.action.actor==="pepin")?.action).toEqual({actor:"pepin",kind:"wait",occupation:"work"});
  expect(plan.deferred).toHaveProperty("marty");expect(plan.deferred).toHaveProperty("ten-net");expect(plan.deferred).toHaveProperty("slobodane");
  expect(new Set(plan.actions.map(x=>x.action.actor)).size).toBe(plan.actions.length);
  const local=runCycle(state,plan.actions.map(x=>x.action)).state;
  expect(local.characters.birdy.occupation).toBe("work");
  expect(local.characters.natasha.occupation).toBe("studio-session");
  const repeat=planRoutineBatch({state:local,now:morning,deliberationActor:"slobodane",facts:makeFacts(local),maxActions:11});
  expect(repeat.unchanged).toContain("birdy");expect(repeat.unchanged).toContain("natasha");expect(repeat.actions.some(x=>x.action.actor==="birdy")).toBe(false);
 });
 it("simulates a full week with one reserved fixture decision and no repeated local occupation writes",()=>{
  let state=initialWorld(cast);const turns:Record<string,number>={};let localChanges=0;
  const ids=Object.keys(state.characters).sort();
  for(let i=0;i<168;i++){
    const actor=ids[i%ids.length],facts=makeFacts(state);
    for(const id of ids)facts[id].routineTurnsSinceDeliberation=turns[id]??0;
    const plan=planRoutineBatch({state,now:morning+i*3600000,deliberationActor:actor,facts,maxActions:11});
    expect(plan.actions.every(x=>x.action.actor!==actor)).toBe(true);
    for(const entry of plan.actions){
      const a=entry.action;expect(a.kind!=="wait"||state.characters[a.actor].occupation!==a.occupation).toBe(true);
      turns[a.actor]=(turns[a.actor]??0)+1;localChanges++;
    }
    turns[actor]=0;
    // The reserved decision here is explicitly a local fixture, not a model or live event.
    state=runCycle(state,[{actor,kind:"wait"},...plan.actions.map(x=>x.action)]).state;
  }
  expect(state.cycle).toBe(168);
  expect(Object.keys(state.characters)).toHaveLength(11);
  expect(localChanges).toBeGreaterThan(0);
  expect(localChanges).toBeLessThan(168*10);
 });
 it("fails closed without verified facts and rotates constrained ordinary actions",()=>{
  let state=initialWorld(cast);let facts=makeFacts(state);
  const one=planRoutineBatch({state,now:morning,deliberationActor:"marty",facts,maxActions:1});
  expect(one.actions).toHaveLength(1);
  expect(one.deferred.marty).toContain("Reserved");
  // Keep the same state but advance fixture cycle to test deterministic rotation.
  state={...state,cycle:1};facts=makeFacts(state);
  const two=planRoutineBatch({state,now:morning,deliberationActor:"marty",facts,maxActions:1});
  expect(two.actions).toHaveLength(1);expect(two.actions[0].action.actor).not.toBe(one.actions[0].action.actor);
  const missing={...facts,birdy:undefined};
  expect(planRoutineBatch({state,now:morning,deliberationActor:"marty",facts:missing,maxActions:11}).deferred.birdy).toContain("unavailable");
  expect(planRoutineBatch({state,now:morning,deliberationActor:"marty",facts,maxActions:0}).actions).toHaveLength(0);
 });
});
