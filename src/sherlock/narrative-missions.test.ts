import {describe,it,expect} from "vitest";
import {initialWorld,runCycle,type ProposedAction} from "./world-core";
import {FRUNCH,missionContext,projectMission,publicMissionProps,validateNarrativeChoice,type MissionRecord,type NarrativeMission} from "./narrative-missions";
import type {PersistedSession} from "./persistence";
import worker from "./worker";
import {createOctopusHttpExecutor} from "./octopus-http";

function world(){
 const state=initialWorld([{id:"natasha",place:"rotas"},{id:"marty",place:"port"}]);
 return {initial:state,state,events:[],decisions:[]} as PersistedSession;
}
function step(s:PersistedSession,action:ProposedAction,record?:MissionRecord,choice?:string){
 const next=runCycle(s.state,[action]);s.state=next.state;s.events.push(...next.events);
 const d={cycle:s.state.cycle,actorId:action.actor,action,operationId:"test-"+s.state.cycle,source:"octopus" as const,recordedAt:"2026-12-25T10:00:00Z"};
 s.decisions.push(d);
 if(choice&&record)record.entries.push({cycle:d.cycle,actor:d.actorId,choice,operationId:d.operationId});
}
const wait=(actor:string,occupation?: "studio-session"|"rest"|"work")=>({actor,kind:"wait" as const,occupation});
const move=(actor:string,to:"port"|"rotas"|"max")=>({actor,kind:"move" as const,to});
const testDef:NarrativeMission={...FRUNCH,relay:undefined,roles:[FRUNCH.roles[0],{...FRUNCH.roles[1],receipt:{place:"port",occupation:"work"}}]}; // Test-only fictional location fixture, never production canon.
describe("Narrative mission provenance and choice",()=>{
 it("does not confer physical presence or acceptance simply from authored letters",()=>{
  const s=world(),r={offeredAtCycle:0,entries:[]};
  expect(projectMission(FRUNCH,r,s).statuses).toEqual({natasha:"pending",marty:"pending"});
  expect(missionContext(FRUNCH,r,s,"natasha")).toBeUndefined();
  step(s,wait("natasha","studio-session"));
  expect(missionContext(FRUNCH,r,s,"natasha")?.options).toEqual(["accept","postpone","refuse"]);
  expect(missionContext(FRUNCH,r,s,"natasha")?.statuses).toEqual({natasha:"pending"});
  step(s,wait("marty","work"));
  expect(missionContext(FRUNCH,r,s,"marty")).toBeUndefined();
  step(s,wait("natasha","rest"));
  expect(missionContext(FRUNCH,r,s,"natasha")).toBeUndefined();
 });
 it("respects postponement, refusal, nap and forged operation rejection",()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};
  step(s,wait("natasha","studio-session"));
  const c=missionContext(FRUNCH,r,s,"natasha");
  expect(()=>validateNarrativeChoice(c,"accept",wait("natasha","rest"),s)).toThrow();
  expect(validateNarrativeChoice(c,null,wait("natasha","rest"),s)).toBeUndefined();
  step(s,wait("natasha"),r,"postpone");
  expect(projectMission(FRUNCH,r,s).statuses.natasha).toBe("postponed");
  step(s,wait("natasha"),r,"refuse");
  expect(projectMission(FRUNCH,r,s).statuses.natasha).toBe("refused");
  expect(missionContext(FRUNCH,r,s,"natasha")?.options).toEqual(["carry-letter"]);
  r.entries[1].operationId="forged";
  expect(()=>projectMission(FRUNCH,r,s)).toThrow("provenance");
 });
 it("requires independent acceptances, a new proven encounter, and matching concepts",()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};
  step(s,wait("natasha","studio-session"));
  step(s,wait("natasha"),r,"accept");
  step(s,wait("marty","work"));
  step(s,wait("marty"),r,"accept");
  expect(projectMission(testDef,r,s).meeting).toBeUndefined();
  expect(missionContext(testDef,r,s,"marty")).toBeUndefined();
  step(s,move("marty","rotas"));
  expect(projectMission(testDef,r,s).meeting?.location).toBe("rotas");
  step(s,wait("natasha"),r,"concept:beach");
  step(s,wait("marty"),r,"concept:rotas");
  expect(projectMission(testDef,r,s).ready).toBe(false);
  step(s,wait("marty"),r,"concept:beach");
  const p=projectMission(testDef,r,s);
  expect(p.ready).toBe(true);
  expect(p.concept?.location).toBe("max");
  expect(p.handoffs).toEqual(["metaverse-creator","gerard-publisher"]);
  expect(FRUNCH.signature).toBe("Soyez flex et feuch, buvez du frunch");
  expect(missionContext(testDef,r,s,"natasha")).toBeUndefined();
  expect(()=>projectMission(FRUNCH,r,s)).toThrow("Invalid narrative transition");
 });
 it("requires a real common encounter and two distinct opt-in actions for physical receipt",()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};
  expect(publicMissionProps(FRUNCH,r,s).map(p=>p.recipient)).toEqual(["natasha","marty"]);
  step(s,wait("natasha","studio-session"));
  step(s,wait("natasha"),r,"accept");
  expect(publicMissionProps(FRUNCH,r,s).map(p=>p.recipient)).toEqual(["marty"]);
  step(s,wait("natasha"),r,"carry-letter");
  expect(publicMissionProps(FRUNCH,r,s)).toEqual([]);
  step(s,move("marty","rotas")); // Same coarse node, but Natasha is confirmed in exact loft.
  expect(missionContext(FRUNCH,r,s,"natasha")).toBeUndefined();
  expect(missionContext(FRUNCH,r,s,"marty")).toBeUndefined();
  step(s,move("natasha","max"));
  step(s,move("marty","max"));
  const c=missionContext(FRUNCH,r,s,"natasha");
  expect(c?.options).toEqual(["offer-letter"]);
  expect(missionContext(FRUNCH,r,s,"marty")).toBeUndefined();
  step(s,wait("natasha"),r,"offer-letter");
  const receiver=missionContext(FRUNCH,r,s,"marty");
  expect(receiver?.options).toEqual(["receive-letter","decline-letter"]);
  expect(receiver?.brief).toMatch(/scellée/);
  expect(receiver?.concepts).toEqual([]);
  expect(receiver?.letterAt).toBe("max");
  expect(projectMission(FRUNCH,r,s).statuses.marty).toBe("pending");
  step(s,wait("marty"),r,"receive-letter");
  expect(projectMission(FRUNCH,r,s).statuses.marty).toBe("pending");
  expect(projectMission(FRUNCH,r,s).relay.received?.meeting.location).toBe("max");
  expect(missionContext(FRUNCH,r,s,"marty")?.options).toEqual(["accept","postpone","refuse"]);
  step(s,wait("marty"),r,"accept");
  expect(projectMission(FRUNCH,r,s).meeting?.location).toBe("max");
  step(s,wait("natasha"),r,"concept:beach");
  step(s,wait("marty"),r,"concept:beach");
  expect(projectMission(FRUNCH,r,s).ready).toBe(true);
 });
 it("does not turn a nap, departure, or refusal of receipt into consent",()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};
  step(s,wait("natasha","studio-session"));
  step(s,wait("natasha"),r,"refuse");
  step(s,wait("natasha"),r,"carry-letter");
  step(s,move("natasha","port"));
  step(s,wait("marty","rest"));
  expect(missionContext(FRUNCH,r,s,"natasha")).toBeUndefined();
  step(s,move("natasha","rotas"));
  step(s,move("marty","rotas"));
  step(s,wait("natasha"),r,"offer-letter");
  step(s,move("marty","port")); // The physical offer expires when someone leaves.
  expect(missionContext(FRUNCH,r,s,"marty")).toBeUndefined();
  step(s,move("marty","rotas"));
  expect(missionContext(FRUNCH,r,s,"marty")).toBeUndefined();
  step(s,wait("natasha"),r,"offer-letter");
  step(s,wait("marty"),r,"decline-letter");
  const p=projectMission(FRUNCH,r,s);
  expect(p.relay.declinedCycle).toBe(s.state.cycle);
  expect(p.statuses).toEqual({natasha:"refused",marty:"pending"});
  expect(p.ready).toBe(false);
  expect(missionContext(FRUNCH,r,s,"marty")).toBeUndefined();
  expect(missionContext(FRUNCH,r,s,"natasha")).toBeUndefined();
 });
 it("rejects a fabricated handover without matching movement provenance",()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};
  step(s,wait("natasha","studio-session"));step(s,wait("natasha"),r,"postpone");step(s,wait("natasha"),r,"carry-letter");
  step(s,move("natasha","port"));
  s.decisions.pop(); // Existing encounter event alone is insufficient.
  expect(missionContext(FRUNCH,r,s,"natasha")).toBeUndefined();
  step(s,wait("natasha"),r,"offer-letter");
  expect(()=>projectMission(FRUNCH,r,s)).toThrow("Invalid narrative transition");
 });
 it("rejects model narrative choice not actually offered; no fabricated intent",async()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};
  step(s,wait("natasha","studio-session"));
  const c=missionContext(FRUNCH,r,s,"natasha")!;
  const decide=createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:async(_url,init)=>{
   const sent=JSON.parse(String(init?.body));
   expect(sent.context.metadata.narrative.options).toEqual(c.options);
   return new Response(JSON.stringify({status:"completed",operationId:sent.operationId,output:{text:JSON.stringify({action:wait("natasha"),narrativeChoice:"postpone"})}}));
  }});
  const result=await decide({sessionId:"test",cycle:2,state:s.state,allowedActions:[wait("natasha")],narrative:c});
  expect(result.narrativeChoice).toBe("postpone");
  expect(validateNarrativeChoice(c,result.narrativeChoice,result.action,s)).toBe("postpone");
  expect(()=>validateNarrativeChoice(c,"concept:beach",result.action,s)).toThrow();
 });
 it("preserves ordinary Octopus actions when no narrative was offered",async()=>{
  const s=world();
  const decide=createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:async(_url,init)=>{
   const sent=JSON.parse(String(init?.body));
   expect(sent.context.metadata).not.toHaveProperty("narrative");
   return new Response(JSON.stringify({status:"completed",operationId:sent.operationId,output:{action:wait("natasha","rest"),narrativeChoice:{unexpected:"accept"}}}));
  }});
  const result=await decide({sessionId:"test",cycle:1,state:s.state,allowedActions:[wait("natasha","rest")]});
  expect(result.action).toEqual(wait("natasha","rest"));
  expect(result).not.toHaveProperty("narrativeChoice");
 });
 it("keeps a valid ordinary rest when an offered optional field is malformed",async()=>{
  const s=world(),r:MissionRecord={offeredAtCycle:0,entries:[]};step(s,wait("natasha","studio-session"));
  const c=missionContext(FRUNCH,r,s,"natasha")!;
  const decide=createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:async(_url,init)=>{
   const sent=JSON.parse(String(init?.body));
   expect(sent.context.metadata.narrative.options).toContain("accept");
   return new Response(JSON.stringify({status:"completed",operationId:sent.operationId,output:{action:wait("natasha","rest"),narrativeChoice:{unexpected:"accept"}}}));
  }});
  const result=await decide({sessionId:"test",cycle:2,state:s.state,allowedActions:[wait("natasha","rest")],narrative:c});
  expect(result.action).toEqual(wait("natasha","rest"));
  expect(result).not.toHaveProperty("narrativeChoice");
 });
 it("blocks unauthenticated offer and leaves authenticated mission disabled by default",async()=>{
  const url="https://test/api/sherlock/sessions/11111111-1111-1111-1111-111111111111/narrative";
  expect((await worker.fetch(new Request(url,{method:"POST"}),{SHERLOCK_API_TOKEN:"test"})).status).toBe(401);
  const response=await worker.fetch(new Request(url,{method:"POST",headers:{authorization:"Bearer test"}}),{SHERLOCK_API_TOKEN:"test",SHERLOCK_DB:{} as never});
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({error:"Narrative missions disabled"});
 });
 it("rejects a public-scope mismatch before touching D1",async()=>{
  const publicId="11111111-1111-1111-1111-111111111111";
  const wrong="22222222-2222-2222-2222-222222222222";
  const env={SHERLOCK_API_TOKEN:"test",SHERLOCK_NARRATIVE_ENABLED:"true",SHERLOCK_PUBLIC_SESSION_ID:publicId,SHERLOCK_DB:{} as never};
  for(const method of ["GET","POST"]){
   const url="https://test/api/sherlock/sessions/"+wrong+"/narrative?scope=public";
   const response=await worker.fetch(new Request(url,{method,headers:{authorization:"Bearer test"}}),env);
   expect(response.status).toBe(409);
   expect(await response.json()).toEqual({error:"Configured public session mismatch"});
  }
  const missing=await worker.fetch(new Request("https://test/api/sherlock/sessions/"+publicId+"/narrative?scope=public",{method:"POST",headers:{authorization:"Bearer test"}}),{...env,SHERLOCK_PUBLIC_SESSION_ID:undefined});
  expect(missing.status).toBe(409);
 });

});
