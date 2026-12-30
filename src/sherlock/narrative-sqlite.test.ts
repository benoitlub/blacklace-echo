import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import type {D1Database,D1Statement} from "./persistence";
import {createSession,loadSession,loadDecisionSession,appendCycle,ensureSessionCharacters,verifyCommittedCycle} from "./persistence";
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
  const scopedEnv={...env,SHERLOCK_PUBLIC_SESSION_ID:sessionId};
  const wrongScope="https://test/api/sherlock/sessions/"+legacySession+"/narrative?scope=public";
  expect((await worker.fetch(new Request(wrongScope,{method:"POST",headers:{authorization:"Bearer test"}}),scopedEnv)).status).toBe(409);
  expect(await loadMission(db,legacySession)).toBeNull();
  const url="https://test/api/sherlock/sessions/"+sessionId+"/narrative";
  const request=(method:string)=>worker.fetch(new Request(url,{method,headers:{authorization:"Bearer test"}}),env);
  expect(await (await request("GET")).json()).toEqual({status:"not-offered"});
  const scopedRequest=(method:string)=>worker.fetch(new Request(url+"?scope=public",{method,headers:{authorization:"Bearer test"}}),scopedEnv);
  expect(await (await scopedRequest("GET")).json()).toEqual({status:"not-offered",scope:"public",sessionId});
  expect(await (await scopedRequest("POST")).json()).toMatchObject({scope:"public",sessionId,offerSource:"authored-fiction"});
  expect((await scopedRequest("POST")).status).toBe(200);
  expect((await request("GET")).status).toBe(200);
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
  // The actual public-feed Worker entry point reads only scene props; off and
  // on use the same test DB and expose no narrative choices or provenance.
  sqlite.exec(migration("0003_dialogues"));
  sqlite.exec(migration("0008_public_materialized"));
  const publicEnv={...env,SHERLOCK_PUBLIC_SESSION_ID:sessionId,SHERLOCK_PUBLIC_ORIGIN:"https://test"};
  const feed=async(enabled:boolean)=>(await worker.fetch(new Request("https://test/api/sherlock/public-feed"),{...publicEnv,SHERLOCK_NARRATIVE_ENABLED:String(enabled)})).json();
  expect(await feed(false)).not.toHaveProperty("sceneProps");
  expect((await feed(true)).sceneProps).toEqual([{scene:"natasha-loft",kind:"frunch-letter",recipient:"marty"}]);
  const turn=async(actor:string,action:Parameters<typeof runCycle>[1][number],choice?:string,expected?:string)=>{
   const previous=(await loadSession(db,sessionId))!.state.cycle;
   await commitOctopusCycle(db,sessionId,actor,async req=>{
    if(expected)expect(req.narrative?.options).toContain(expected);
    return {action,source:"octopus",operationId:"relay-"+previous,...(choice?{narrativeChoice:choice}:{})};
   },true);
  };
  await turn("natasha",{actor:"natasha",kind:"wait"},"carry-letter","carry-letter");
  expect((await feed(true)).sceneProps).toEqual([]);
  await turn("natasha",{actor:"natasha",kind:"move",to:"max"});
  await turn("marty",{actor:"marty",kind:"move",to:"max"});
  await turn("natasha",{actor:"natasha",kind:"wait"},"offer-letter","offer-letter");
  await turn("marty",{actor:"marty",kind:"wait"},"receive-letter","receive-letter");
  const received=(await (await request("GET")).json());
  expect(received.progress.relay.received.meeting.location).toBe("max");
  expect(received.progress.statuses.marty).toBe("pending");
  expect(received.preparedBrief).toBeNull();
  // Invalid sidecar must not cancel an ordinary nap; no fabricated consent.
  await turn("marty",{actor:"marty",kind:"wait",occupation:"rest"},"accept","accept");
  expect((await loadSession(db,sessionId))?.state.characters.marty.occupation).toBe("rest");
  expect((await (await request("GET")).json()).progress.statuses.marty).toBe("pending");
  await turn("marty",{actor:"marty",kind:"wait",occupation:"chat"});
  await turn("marty",{actor:"marty",kind:"wait"},"accept","accept");
  await turn("natasha",{actor:"natasha",kind:"wait"},"concept:beach","concept:beach");
  await turn("marty",{actor:"marty",kind:"wait"},"concept:beach","concept:beach");
  const finished=await (await request("GET")).json();
  expect(finished.progress.ready).toBe(true);
  expect(finished.preparedBrief.targets).toEqual(["metaverse-creator","gerard-publisher"]);
  expect(finished.preparedBrief.concept.location).toBe("max");
  expect(finished.handoffDispatched).toBe(false);
  const projection=await feed(true);
  expect(projection.sceneProps).toEqual([]);
  expect(projection).not.toHaveProperty("record");
  expect(projection).not.toHaveProperty("progress");
  expect(projection).not.toHaveProperty("preparedBrief");
  expect(projection).not.toHaveProperty("operationId");
  sqlite.close();
 });
});


describe.skipIf(!hasSqlite)("Bounded cycle verification (actual SQLite)",()=>{
 it("removes redundant full historical reads without dropping residents or decisions",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0001_world_log","0002_cycle_decisions","0003_dialogues"])sqlite.exec(migration(name));
  const reads:{sql:string;count:number}[]=[];
  class Statement implements D1Statement{
   vals:unknown[]=[];
   constructor(readonly sql:string){}
   bind(...v:unknown[]){this.vals=v;return this;}
   async first<T>(){
     const result=sqlite.prepare(this.sql).get(...this.vals as never[])??null;
     reads.push({sql:this.sql,count:result?1:0});
     return result as T|null;
   }
   async all<T>(){
     const results=sqlite.prepare(this.sql).all(...this.vals as never[]) as T[];
     reads.push({sql:this.sql,count:results.length});return {results};
   }
   async run(){return sqlite.prepare(this.sql).run(...this.vals as never[]);}
  }
  let beforeBatch:(()=>void)|undefined;
  const db:D1Database={prepare(sql){return new Statement(sql)},async batch(statements){
   const race=beforeBatch;beforeBatch=undefined;race?.();
   sqlite.exec("BEGIN");try{const results=[];for(const stmt of statements)results.push(await stmt.run());sqlite.exec("COMMIT");return results;}
   catch(e){sqlite.exec("ROLLBACK");throw e;}
  }};
  const sessionId="bounded-read-fixture";
  const cast=[{id:"natasha",place:"rotas" as const},{id:"marty",place:"port" as const}];
  let state=initialWorld(cast);
  await createSession(db,sessionId,state);
  // Long real event history; fixture insertion is local and is not included in
  // the measured decision path. All events are produced by the actual engine.
  sqlite.exec("BEGIN");
  for(let i=0;i<120;i++){
    const actor=i%2===0?"natasha":"marty";
    const action={actor,kind:"wait" as const,occupation:"work" as const};
    const next=runCycle(state,[action]);
    for(const [position,event] of next.events.entries()){
      sqlite.prepare("INSERT INTO sherlock_events(session_id,cycle,position,event_id,event_json) VALUES(?,?,?,?,?)").run(sessionId,event.cycle,position,event.id,JSON.stringify(event));
    }
    sqlite.prepare("INSERT INTO sherlock_cycle_decisions(session_id,cycle,operation_id,source,actor_id,action_json) VALUES(?,?,?,?,?,?)").run(sessionId,next.state.cycle,"fixture-"+i,"octopus",actor,JSON.stringify(action));
    state=next.state;
  }
  sqlite.exec("COMMIT");
  const prior=await loadSession(db,sessionId);
  expect(prior?.state).toEqual(state);
  reads.length=0;
  await ensureSessionCharacters(db,sessionId,[...cast,{id:"max",place:"max"}]);
  expect(reads).toEqual([{sql:"SELECT initial_json FROM sherlock_sessions WHERE id = ?",count:1}]);
  reads.length=0;
  const result=await commitOctopusCycle(db,sessionId,undefined,async request=>{
    expect(request.cycle).toBe(121);
    expect(Object.keys(request.state.characters).sort()).toEqual(["marty","max","natasha"]);
    expect(request.state.characters.natasha.occupation).toBe("work");
    const action=request.allowedActions.find(a=>a.actor==="marty");
    expect(action).toBeDefined();
    return {action:action!,operationId:"bounded-real-choice",source:"octopus"};
  });
  const scans=reads.filter(r=>r.sql.includes("FROM sherlock_events WHERE session_id = ? ORDER BY sequence ASC"));
  const ledgers=reads.filter(r=>r.sql.includes("FROM sherlock_cycle_decisions WHERE session_id = ? ORDER BY cycle ASC"));
  expect(scans).toHaveLength(2);
  expect(ledgers).toHaveLength(1);
  expect(ledgers[0].count).toBe(120);
  const oldRows=5*(prior!.events.length+prior!.decisions.length);
  const newRows=scans.reduce((sum,r)=>sum+r.count,0)+ledgers.reduce((sum,r)=>sum+r.count,0);
  expect(newRows).toBeLessThan(oldRows*0.4);
  // Check that exact verification uses the cycle-position and decision PK
  // indices. Counted rows above are result rows, not Cloudflare billed scans.
  const eventPlan=sqlite.prepare("EXPLAIN QUERY PLAN SELECT event_json FROM sherlock_events WHERE session_id=? AND cycle=? ORDER BY position ASC").all(sessionId,121);
  const decisionPlan=sqlite.prepare("EXPLAIN QUERY PLAN SELECT cycle, operation_id, source, actor_id, action_json, recorded_at FROM sherlock_cycle_decisions WHERE session_id=? AND cycle=?").all(sessionId,121);
  expect(JSON.stringify(eventPlan)).toContain("SEARCH");
  expect(JSON.stringify(decisionPlan)).toContain("SEARCH");
  expect(JSON.stringify(eventPlan)).not.toContain("SCAN sherlock_events");
  expect(JSON.stringify(decisionPlan)).not.toContain("SCAN sherlock_cycle_decisions");
  const full=await loadSession(db,sessionId);
  expect(full?.state).toEqual(result.state);
  expect(full?.decisions).toHaveLength(121);
  expect(full?.events.slice(0,prior!.events.length)).toEqual(prior!.events);
  const commit={actorId:"marty",action:full!.decisions.at(-1)!.action,source:"octopus" as const,operationId:"bounded-real-choice"};
  reads.length=0;
  await expect(verifyCommittedCycle(db,sessionId,result.events,commit)).resolves.toMatchObject({cycle:121,operationId:"bounded-real-choice"});
  expect(reads).toHaveLength(1);
  expect(reads[0].count).toBe(1);
  await expect(verifyCommittedCycle(db,sessionId,result.events,{...commit,operationId:"wrong"})).rejects.toThrow("Persisted provenance verification failed");
  const altered=result.events.map((event,index)=>index===0?{...event,id:"tampered"}:event);
  await expect(verifyCommittedCycle(db,sessionId,altered,commit)).rejects.toThrow("Persisted cycle verification failed");
  // Applying checkpoint migration never replays or drops old events; cold first
  // cycle builds the checkpoint as part of the actual atomic commit.
  sqlite.exec(migration("0011_state_checkpoint"));
  expect(sqlite.prepare("SELECT cycle,state_json FROM sherlock_state_checkpoint WHERE session_id=?").get(sessionId)).toMatchObject({cycle:null,state_json:null});
  const routine=async (operationId:string)=>commitOctopusCycle(db,sessionId,undefined,async request=>{
    const action=request.allowedActions[0];return {action,operationId,source:"octopus"};
  });
  const scansOfEvents=()=>reads.filter(r=>r.sql.includes("FROM sherlock_events WHERE session_id = ? ORDER BY sequence ASC")).length;
  reads.length=0;
  const cold=await routine("checkpoint-cold");
  expect(scansOfEvents()).toBe(1);
  expect(JSON.parse((sqlite.prepare("SELECT state_json FROM sherlock_state_checkpoint WHERE session_id=?").get(sessionId) as {state_json:string}).state_json)).toEqual(cold.state);
  reads.length=0;
  const hot=await routine("checkpoint-hot");
  expect(scansOfEvents()).toBe(1);
  expect((await loadSession(db,sessionId))?.state).toEqual(hot.state);
  // A rollback must retain the previously committed checkpoint, rather than a
  // speculative resident state. The missing narrative offer FK/table is local.
  const hotState=hot.state, hotAction={actor:"marty",kind:"wait" as const};
  const failed=runCycle(hotState,[hotAction]);
  await expect(appendCycle(db,sessionId,hotState.cycle,failed.events,{actorId:"marty",action:hotAction,operationId:"checkpoint-rollback",source:"octopus"},{missionId:"bad",choice:"accept"})).rejects.toThrow();
  expect(JSON.parse((sqlite.prepare("SELECT state_json FROM sherlock_state_checkpoint WHERE session_id=?").get(sessionId) as {state_json:string}).state_json)).toEqual(hotState);
  expect((await loadSession(db,sessionId))?.state).toEqual(hotState);
  // Cast additions invalidate derived state; old characters and journal survive.
  await ensureSessionCharacters(db,sessionId,[{id:"lolo",place:"institute"}]);
  expect(sqlite.prepare("SELECT cycle,state_json FROM sherlock_state_checkpoint WHERE session_id=?").get(sessionId)).toMatchObject({cycle:null,state_json:null});
  const expanded=await routine("checkpoint-expanded");
  expect(expanded.state.characters.lolo).toBeDefined();
  expect((await loadSession(db,sessionId))?.state).toEqual(expanded.state);

  // A concurrent edit *during the remote decision* invalidates the source revision
  // before append, not after a possible stale cycle is committed.
  await expect(commitOctopusCycle(db,sessionId,undefined,async request=>{
    sqlite.prepare("UPDATE sherlock_sessions SET initial_json=initial_json WHERE id=?").run(sessionId);
    return {action:request.allowedActions[0],operationId:"decision-basis-race",source:"octopus"};
  })).rejects.toThrow("Stale cycle basis");
  expect((await loadSession(db,sessionId))?.state).toEqual(expanded.state);
  expect(sqlite.prepare("SELECT COUNT(*) AS n FROM sherlock_cycle_decisions WHERE operation_id=?").get("decision-basis-race")).toMatchObject({n:0});
  // Simulate a concurrent baseline edit between checkpoint read and event
  // transaction. The first INSERT must abort, preserving all earlier events.
  beforeBatch=()=>{sqlite.prepare("UPDATE sherlock_sessions SET initial_json=initial_json WHERE id=?").run(sessionId);};
  await expect(routine("checkpoint-race")).rejects.toThrow();
  expect((await loadSession(db,sessionId))?.state).toEqual(expanded.state);
  expect(sqlite.prepare("SELECT COUNT(*) AS n FROM sherlock_cycle_decisions WHERE operation_id=?").get("checkpoint-race")).toMatchObject({n:0});
  await routine("checkpoint-recovered");
  // Invalidate on an administrative historical edit even if the latest cycle
  // did not change. No such administrative edit is performed in live Sherlock.
  sqlite.prepare("UPDATE sherlock_events SET event_json=event_json WHERE session_id=? AND cycle=1").run(sessionId);
  expect(sqlite.prepare("SELECT cycle,state_json FROM sherlock_state_checkpoint WHERE session_id=?").get(sessionId)).toMatchObject({cycle:null,state_json:null});
  // Two cold decisions can start from an identical journal. An abandoned read
  // is inert; a caller cannot fabricate the opaque checkpoint handle. The
  // first actual commit wins and the other is rejected before mutation.
  const ignored=await loadDecisionSession(db,sessionId);
  const first=await loadDecisionSession(db,sessionId),second=await loadDecisionSession(db,sessionId);
  expect(first?.session.state).toEqual(ignored?.session.state);
  expect(second?.session.events).toEqual(first?.session.events);
  const proposed={actor:"marty",kind:"wait" as const};
  const next=runCycle(first!.session.state,[proposed]);
  const decision={actorId:"marty",action:proposed,source:"octopus" as const,operationId:"decision-first"};
  await expect(appendCycle(db,sessionId,first!.session.state.cycle,next.events,{...decision,operationId:"decision-forged"},undefined,{revision:first!.prepared!.revision})).rejects.toThrow("Unverified cycle basis");
  expect((await loadSession(db,sessionId))?.state).toEqual(first!.session.state);
  const saved=await appendCycle(db,sessionId,first!.session.state.cycle,next.events,decision,undefined,first!.prepared);
  await expect(appendCycle(db,sessionId,second!.session.state.cycle,next.events,{...decision,operationId:"decision-second"},undefined,second!.prepared)).rejects.toThrow("Stale cycle basis");
  const afterConcurrent=await loadSession(db,sessionId);
  expect(afterConcurrent?.state).toEqual(saved);
  expect(afterConcurrent?.events.slice(0,first!.session.events.length)).toEqual(first!.session.events);
  expect(sqlite.prepare("SELECT COUNT(*) AS n FROM sherlock_cycle_decisions WHERE operation_id IN ('decision-forged','decision-second')").get()).toMatchObject({n:0});
  sqlite.close();
 });
});
