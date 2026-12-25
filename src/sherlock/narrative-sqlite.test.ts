import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import type {D1Database,D1Statement} from "./persistence";
import {createSession,loadSession,appendCycle} from "./persistence";
import {initialWorld,runCycle} from "./world-core";
import {commitOctopusCycle} from "./octopus-cycle";
import {loadMission} from "./narrative-persistence";
import {FRUNCH} from "./narrative-missions";
import worker from "./worker";
const migration=(name:string)=>readFileSync(resolve(process.cwd(),"src/sherlock/migrations",name+".sql"),"utf8");
const hasSqlite=Number(process.versions.node.split(".")[0])>=22;
describe.skipIf(!hasSqlite)("Narrative persistence (real SQLite, test adapter for D1)",()=>{
 it("exercises authenticated route, idempotent offer, atomic cycle, re-read and rollback",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0001_world_log","0002_cycle_decisions"])
   sqlite.exec(migration(name));
  class Statement implements D1Statement{
   vals:unknown[]=[];
   constructor(readonly sql:string){}
   bind(...v:unknown[]){this.vals=v;return this;}
   async first<T>(){return (sqlite.prepare(this.sql).get(...this.vals as never[])??null) as T|null;}
   async all<T>(){return {results:sqlite.prepare(this.sql).all(...this.vals as never[]) as T[]};}
   async run(){return sqlite.prepare(this.sql).run(...this.vals as never[]);}
  }
  const db:D1Database={prepare(sql){return new Statement(sql)},async batch(statements){
   sqlite.exec("BEGIN");try{const results=[];for(const stmt of statements)results.push(await stmt.run());sqlite.exec("COMMIT");return results;}
   catch(e){sqlite.exec("ROLLBACK");throw e;}
  }};
  // Legacy world path must remain functional with the feature disabled, even
  // before migration, when a provider accidentally returns a narrative field.
  const legacySession="22222222-2222-2222-2222-222222222222";
  await createSession(db,legacySession,initialWorld([{id:"natasha",place:"rotas"}]));
  await commitOctopusCycle(db,legacySession,"natasha",async req=>{
   expect(req.narrative).toBeUndefined();
   return {action:{actor:"natasha",kind:"wait",occupation:"rest"},source:"octopus",operationId:"legacy-rest",narrativeChoice:"accept"};
  });
  const legacy=await loadSession(db,legacySession);
  expect(legacy?.state.characters.natasha.occupation).toBe("rest");
  expect(legacy?.state.cycle).toBe(1);
  sqlite.exec(migration("0007_narrative_missions"));
  expect(await loadMission(db,legacySession)).toBeNull();

  const sessionId="11111111-1111-1111-1111-111111111111";
  await createSession(db,sessionId,initialWorld([{id:"natasha",place:"rotas"},{id:"marty",place:"port"}]));
  const env={SHERLOCK_DB:db,SHERLOCK_API_TOKEN:"test",SHERLOCK_NARRATIVE_ENABLED:"true"};
  const url="https://test/api/sherlock/sessions/"+sessionId+"/narrative";
  const request=(method:string)=>worker.fetch(new Request(url,{method,headers:{authorization:"Bearer test"}}),env);
  expect(await (await request("GET")).json()).toEqual({status:"not-offered"});
  expect((await request("POST")).status).toBe(200);
  expect((await request("POST")).status).toBe(200);
  expect((await loadMission(db,sessionId))?.offeredAtCycle).toBe(0);
  await commitOctopusCycle(db,sessionId,"natasha",async req=>{
   expect(req.narrative).toBeUndefined();
   return {action:{actor:"natasha",kind:"wait",occupation:"studio-session"},source:"octopus",operationId:"test-studio"};
  },true);
  await commitOctopusCycle(db,sessionId,"natasha",async req=>{
   expect(req.narrative?.options).toEqual(["accept","postpone","refuse"]);
   return {action:{actor:"natasha",kind:"wait"},narrativeChoice:"accept",source:"octopus",operationId:"test-accept"};
  },true);
  const loaded=await (await request("GET")).json();
  expect(loaded.progress.statuses).toEqual({natasha:"accepted",marty:"pending"});
  expect(loaded.record.entries).toEqual([{cycle:2,actor:"natasha",choice:"accept",operationId:"test-accept"}]);
  expect(loaded.handoffDispatched).toBe(false);
  expect(loaded.blocked[0].actor).toBe("marty");
  expect((await loadSession(db,sessionId))?.state.cycle).toBe(2);
  const state=(await loadSession(db,sessionId))!.state,action={actor:"marty",kind:"wait" as const};
  const next=runCycle(state,[action]);
  // FK fails: all event rows and provenance must roll back.
  await expect(appendCycle(db,sessionId,2,next.events,{actorId:"marty",action,source:"octopus",operationId:"test-rollback"},{missionId:"not-offered",choice:"accept"})).rejects.toThrow();
  expect((await loadSession(db,sessionId))?.state.cycle).toBe(2);
  expect((await loadMission(db,sessionId))?.entries).toHaveLength(1);
  // A normal turn for Marty does not receive a story prompt just because near Rotas.
  await commitOctopusCycle(db,sessionId,"marty",async req=>{
   expect(req.narrative).toBeUndefined();
   return {source:"octopus",operationId:"test-marty",action:{actor:"marty",kind:"move",to:"rotas"}};
  },true);
  expect((await loadMission(db,sessionId))?.entries).toHaveLength(1);
  expect((await loadSession(db,sessionId))?.state.cycle).toBe(3);
  sqlite.close();
 });
});
