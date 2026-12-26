import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import {createSession,loadSession,appendCycle,verifyCommittedCycle,verifyRoutineDecisions,type D1Database,type D1Statement,type RoutineCommit} from "./persistence";
import {initialWorld,runCycle,type ProposedAction} from "./world-core";
import {planRoutineBatch} from "./daily-routine";
import {allowedActionsFor} from "./octopus-cycle";
const migration=(name:string)=>readFileSync(resolve(process.cwd(),"src/sherlock/migrations",name+".sql"),"utf8");
const hasSqlite=Number(process.versions.node.split(".")[0])>=22;
describe.skipIf(!hasSqlite)("Routine provenance transaction (real SQLite, private fixture)",()=>{
 it("persists one Octopus decision and independent ordinary deltas in one atomic cycle, with indexed proof",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0001_world_log","0002_cycle_decisions","0011_state_checkpoint","0012_routine_decisions"])sqlite.exec(migration(name));
  const reads:string[]=[];
  class Statement implements D1Statement{
   vals:unknown[]=[];
   constructor(readonly sql:string){}
   bind(...v:unknown[]){this.vals=v;return this;}
   async first<T>(){reads.push(this.sql);return (sqlite.prepare(this.sql).get(...this.vals as never[])??null) as T|null;}
   async all<T>(){reads.push(this.sql);return {results:sqlite.prepare(this.sql).all(...this.vals as never[]) as T[]};}
   async run(){return sqlite.prepare(this.sql).run(...this.vals as never[]);}
  }
  const db:D1Database={prepare(sql){return new Statement(sql)},async batch(statements){
   sqlite.exec("BEGIN");try{const results=[];for(const stmt of statements)results.push(await stmt.run());sqlite.exec("COMMIT");return results;}
   catch(e){sqlite.exec("ROLLBACK");throw e;}
  }};
  const id="routine-test";
  const cast=[{id:"natasha",place:"rotas" as const},{id:"marty",place:"rotas" as const},
   {id:"birdy",place:"birdy-cafe" as const},{id:"pepin",place:"feuch-rolls" as const}];
  const initial=initialWorld(cast);await createSession(db,id,initial);
  const facts=Object.fromEntries(cast.map(c=>[c.id,{narrativeChoiceAvailable:false,eventDecisionRelevant:false,encounterChoiceRelevant:false,
    recentRest:false,routineTurnsSinceDeliberation:0,allowedActions:allowedActionsFor(initial,c.id)}]));
  const plan=planRoutineBatch({state:initial,now:Date.parse("2026-12-27T07:30:00Z"),deliberationActor:"marty",facts,maxActions:4});
  expect(plan.actions).toHaveLength(3);
  const action:ProposedAction={actor:"marty",kind:"wait",occupation:"deliver"};
  const decision={actorId:"marty",action,source:"octopus" as const,operationId:"fixture-independent-decision"};
  const routine:RoutineCommit[]=plan.actions.map(({action,reason},i)=>({source:"routine",operationId:"routine:fixture-"+i,actorId:action.actor,action,reason}));
  const next=runCycle(initial,[action,...routine.map(r=>r.action)]);
  // Attempted local substitution must fail before any write.
  await expect(appendCycle(db,id,0,next.events,decision,undefined,[...routine,{...routine[0],operationId:"duplicate"}])).rejects.toThrow("Invalid routine provenance");
  await expect(appendCycle(db,id,0,runCycle(initial,[action]).events,decision,undefined,routine)).rejects.toThrow("Routine events do not match actions");
  expect((await loadSession(db,id))?.state.cycle).toBe(0);
  expect(await appendCycle(db,id,0,next.events,decision,undefined,routine)).toEqual(next.state);
  reads.length=0;
  expect((await verifyCommittedCycle(db,id,next.events,decision)).source).toBe("octopus");
  const localProof=await verifyRoutineDecisions(db,id,1,routine);
  expect(localProof).toHaveLength(3);expect(localProof.every(x=>x.source==="routine")).toBe(true);
  expect(reads.every(sql=>!sql.includes("ORDER BY sequence ASC"))).toBe(true);
  const queryPlan=sqlite.prepare("EXPLAIN QUERY PLAN SELECT actor_id,operation_id,source,action_json,reason,recorded_at FROM sherlock_routine_decisions WHERE session_id=? AND cycle=? ORDER BY actor_id ASC").all(id,1);
  expect(JSON.stringify(queryPlan)).toMatch(/SEARCH.*INDEX/);
  const session=await loadSession(db,id);
  expect(session?.state.characters.birdy.occupation).toBe("work");
  expect(session?.state.characters.natasha.occupation).toBe("studio-session");
  expect(session?.decisions).toHaveLength(1);
  expect(session?.decisions[0].actorId).toBe("marty");
  // Story choices are not automatically allowed just because a routine led to a location.
  const second=runCycle(next.state,[{actor:"marty",kind:"wait"},{actor:"birdy",kind:"wait",occupation:"rest"}]);
  const future={actorId:"marty",source:"octopus" as const,operationId:"fixture-next",action:{actor:"marty",kind:"wait" as const}};
  const reused:RoutineCommit={source:"routine",operationId:routine[0].operationId,actorId:"birdy",action:{actor:"birdy",kind:"wait",occupation:"rest"},reason:"Ordinary pause"};
  await expect(appendCycle(db,id,1,second.events,future,undefined,[reused])).rejects.toThrow();
  expect((await loadSession(db,id))?.state).toEqual(next.state);
  expect(await verifyRoutineDecisions(db,id,2,[])).toEqual([]);
  await expect(appendCycle(db,id,1,second.events,future,{missionId:"frunch",choice:"accept"},[{...reused,operationId:"new-routine"}])).rejects.toThrow("cannot accompany a narrative choice");
  sqlite.prepare("UPDATE sherlock_routine_decisions SET reason='tampered' WHERE session_id=? AND cycle=1 AND actor_id=?").run(id,routine[0].actorId);
  await expect(verifyRoutineDecisions(db,id,1,routine)).rejects.toThrow("Persisted routine proof verification failed");
  sqlite.close();
 });
});
