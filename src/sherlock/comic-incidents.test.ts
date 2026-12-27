import {describe,it,expect} from "vitest";
import {initialWorld,runCycle,type ProposedAction} from "./world-core";
import type {PersistedSession} from "./persistence";
import type {MissionRecord} from "./narrative-missions";
import {comicContext,validateComicChoice,publicComicIncidents,COMIC_DURATION_MS} from "./comic-incidents";
const t=Date.parse("2026-12-25T18:00:00Z");
function fixture():PersistedSession{
 const initial=initialWorld([{id:"lolo",place:"max"},{id:"slobodane",place:"rotas"},{id:"marty",place:"max"},{id:"ludmila",place:"ludmila"},{id:"max",place:"max"}]);
 return {initial,state:initial,events:[],decisions:[]};
}
function turn(s:PersistedSession,action:ProposedAction,recorded=t+s.state.cycle*1000){
 const next=runCycle(s.state,[action]);s.state=next.state;s.events.push(...next.events);
 const d={cycle:s.state.cycle,actorId:action.actor,source:"octopus" as const,operationId:"fixture-"+s.state.cycle,action,recordedAt:new Date(recorded).toISOString()};
 s.decisions.push(d);return {cycle:d.cycle,actor:d.actorId,operationId:d.operationId};
}
function setup(){
 const s=fixture();
 turn(s,{actor:"lolo",kind:"wait",occupation:"cocktails"});
 turn(s,{actor:"slobodane",kind:"move",to:"max"});
 const choice=turn(s,{actor:"lolo",kind:"wait"});
 const r:MissionRecord={offeredAtCycle:2,entries:[{...choice,choice:"propose-surprise"}]};
 return {s,r};
}
describe("Comic incidents: verified voluntary fictional choices",()=>{
 it("requires independent offer and acceptance, projects only safe visual data during finite window",()=>{
  const {s,r}=setup();
  expect(publicComicIncidents(s,r,t+3000)).toEqual([]);
  expect(comicContext(s,r,"slobodane",t+3000)?.options).toEqual(["accept-surprise","decline-surprise"]);
  expect(comicContext(s,r,"marty",t+3000)).toBeUndefined();
  const choice=turn(s,{actor:"slobodane",kind:"wait"});
  r.entries.push({...choice,choice:"accept-surprise"});
  const start=t+3000;
  expect(publicComicIncidents(s,r,start-1)).toEqual([]);
  expect(publicComicIncidents(s,r,start)).toEqual([{kind:"lolo-moscovium-surprise",actorId:"slobodane",place:"max",startedAt:start,expiresAt:start+COMIC_DURATION_MS}]);
  expect(publicComicIncidents(s,r,start+COMIC_DURATION_MS)).toEqual([]);
  expect(comicContext(s,r,"marty",start)?.options).toContain("observe-surprise");
  expect(comicContext(s,r,"ludmila",start)).toBeUndefined();
  const tampered={...r,entries:r.entries.map((e,i)=>i===1?{...e,operationId:"forged"}:e)};
  expect(publicComicIncidents(s,tampered,start)).toEqual([]);
  turn(s,{actor:"slobodane",kind:"move",to:"rotas"});
  turn(s,{actor:"slobodane",kind:"move",to:"max"});
  expect(publicComicIncidents(s,r,start+5000)).toEqual([]);
 });
 it("does not mistake proximity, rest, moves, or malformed sidecar for participation",()=>{
  const s=fixture();
  expect(comicContext(s,null,"lolo",t)).toBeUndefined();
  turn(s,{actor:"lolo",kind:"wait",occupation:"cocktails"});
  expect(comicContext(s,null,"lolo",t+1000)).toBeUndefined();
  turn(s,{actor:"slobodane",kind:"move",to:"max"});
  const c=comicContext(s,null,"lolo",t+2000);
  expect(c?.options).toEqual(["propose-surprise","decline-surprise"]);
  expect(validateComicChoice(c,"propose-surprise",{actor:"lolo",kind:"wait",occupation:"rest"},s)).toBeUndefined();
  expect(validateComicChoice(c,"propose-surprise",{actor:"lolo",kind:"move",to:"rotas"},s)).toBeUndefined();
  expect(validateComicChoice(c,"propose-surprise",{actor:"lolo",kind:"wait"},s)).toBe("propose-surprise");
  const noProof={...s,decisions:s.decisions.filter(d=>d.actorId!=="slobodane")};
  expect(comicContext(noProof,null,"lolo",t+2000)).toBeUndefined();
 });
 it("does not turn a sleeping co-location at arrival into a real meeting after waking",()=>{
  const s=fixture();
  turn(s,{actor:"lolo",kind:"wait",occupation:"rest"});
  turn(s,{actor:"slobodane",kind:"move",to:"max"});
  turn(s,{actor:"lolo",kind:"wait",occupation:"cocktails"});
  expect(comicContext(s,null,"lolo",t+3000)).toBeUndefined();
  turn(s,{actor:"slobodane",kind:"move",to:"rotas"});
  turn(s,{actor:"slobodane",kind:"move",to:"max"});
  expect(comicContext(s,null,"lolo",t+5000)?.options).toContain("propose-surprise");
 });
 it("honours refusal and invalidates a proposal after departure or nap",()=>{
  const a=setup(),b=setup();
  a.r.entries.push({...turn(a.s,{actor:"slobodane",kind:"wait"}),choice:"decline-surprise"});
  expect(publicComicIncidents(a.s,a.r,t+4000)).toEqual([]);
  expect(comicContext(a.s,a.r,"slobodane",t+4000)).toBeUndefined();
  turn(b.s,{actor:"slobodane",kind:"wait",occupation:"rest"});
  turn(b.s,{actor:"slobodane",kind:"wait",occupation:"chat"});
  expect(comicContext(b.s,b.r,"slobodane",t+5000)).toBeUndefined();
 });
 it("requires Ludmila to witness, reach the club and meet an awake resident before warning",()=>{
  const {s,r}=setup();
  r.entries.push({...turn(s,{actor:"slobodane",kind:"wait"}),choice:"accept-surprise"});
  turn(s,{actor:"ludmila",kind:"move",to:"rotas"});
  turn(s,{actor:"ludmila",kind:"move",to:"max"});
  expect(comicContext(s,r,"ludmila",t+6000)?.options).toContain("witness-surprise");
  r.entries.push({...turn(s,{actor:"ludmila",kind:"wait"}),choice:"witness-surprise"});
  turn(s,{actor:"ludmila",kind:"move",to:"rotas"});
  turn(s,{actor:"ludmila",kind:"move",to:"ludmila"});
  expect(comicContext(s,r,"ludmila",t+7000)).toBeUndefined();
  turn(s,{actor:"marty",kind:"move",to:"rotas"});
  turn(s,{actor:"marty",kind:"move",to:"ludmila"});
  expect(comicContext(s,r,"ludmila",t+12000)?.options).toContain("warn-club");
  r.entries.push({...turn(s,{actor:"ludmila",kind:"wait"}),choice:"warn-club"});
  expect(comicContext(s,r,"ludmila",t+13000)).toBeUndefined();
 });
});