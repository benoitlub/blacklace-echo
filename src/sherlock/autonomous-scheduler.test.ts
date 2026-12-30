import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import type {D1Database,D1Statement} from "./persistence";
import {latestProof,runAutonomousTick,schedulerProgress,TransientBeforeCommit} from "./autonomous-scheduler";

const NOW=Date.parse("2026-12-26T06:00:00Z");
describe.skipIf(Number(process.versions.node.split(".")[0])<22)("autonomous scheduler with native SQLite",()=>{
 async function fixture(){
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0001_world_log","0002_cycle_decisions","0009_autonomous_scheduler","0010_autonomous_stage"])sqlite.exec(readFileSync(resolve("src/sherlock/migrations",name+".sql"),"utf8"));
  sqlite.exec("INSERT INTO sherlock_sessions(id,initial_json) VALUES('world','{}')");
  const reads:string[]=[];
  class Statement implements D1Statement{
   vals:unknown[]=[];constructor(readonly sql:string){}
   bind(...v:unknown[]){this.vals=v;return this;}
   async first<T>(){reads.push(this.sql);return (sqlite.prepare(this.sql).get(...this.vals as never[])??null) as T|null;}
   async all<T>(){reads.push(this.sql);return {results:sqlite.prepare(this.sql).all(...this.vals as never[]) as T[]};}
   async run(){return sqlite.prepare(this.sql).run(...this.vals as never[]);}
  }
  const db:D1Database={prepare(sql){return new Statement(sql)},async batch(){throw new Error("unexpected batch");}};
  const append=(cycle:number,time:number,valid=true)=>{
   const insert=sqlite.prepare("INSERT INTO sherlock_events(session_id,cycle,position,event_id,event_json) VALUES('world',?,?,?,?)");
   insert.run(cycle,0,cycle+":0",JSON.stringify({cycle,type:"cycle.started"}));
   insert.run(cycle,1,cycle+":1",JSON.stringify({cycle,type:"character.waited",actor:valid?"marty":"lolo"}));
   sqlite.prepare("INSERT INTO sherlock_cycle_decisions(session_id,cycle,operation_id,source,actor_id,action_json,recorded_at) VALUES('world',? ,?,'octopus','marty',?,?)").run(cycle,"op"+cycle,JSON.stringify({actor:"marty",kind:"wait"}),new Date(time).toISOString());
  };
  let calls=0,health=0;
  const fetcher=(async()=>{health++;return Response.json({adapterId:"publisher",textProducerConfigured:true,textProvider:"google-gemini"});}) as typeof fetch;
  const execute=async()=>{calls++;append(96+calls,NOW+(calls-1)*60*60*1000);return Response.json({state:{cycle:96+calls},source:"octopus",operationId:"op"+(96+calls)});};
  return {sqlite,db,append,fetcher,execute,reads,counts:()=>({calls,health})};
 }
 it("preserves the current daily hold on migration",async()=>{
  const {DatabaseSync}=await import("node:sqlite");const db=new DatabaseSync(":memory:");
  for(const name of ["0001_world_log","0002_cycle_decisions","0009_autonomous_scheduler"])db.exec(readFileSync(resolve("src/sherlock/migrations",name+".sql"),"utf8"));
  db.exec("INSERT INTO sherlock_sessions(id,initial_json) VALUES('world','{}')");
  db.prepare("INSERT INTO sherlock_autonomous_scheduler(session_id,last_attempt_ms,attempt_id,held_utc_day) VALUES(?,?,?,?)").run("world",NOW,"existing","2026-12-26");
  db.exec(readFileSync(resolve("src/sherlock/migrations/0010_autonomous_stage.sql"),"utf8"));
  const row=db.prepare("SELECT last_attempt_ms,attempt_id,held_utc_day,stage FROM sherlock_autonomous_scheduler").get();
  expect(row?.last_attempt_ms).toBe(NOW);expect(row?.attempt_id).toBe("existing");expect(row?.held_utc_day).toBe("2026-12-26");expect(row?.stage).toBe("unclassified");db.close();
 });
 it("claims once even with simultaneous scheduled invocations, then allows a later successful cycle",async()=>{
  const f=await fixture();f.append(96,NOW-3600000);
  const opts={db:f.db,sessionId:"world",now:NOW,fetcher:f.fetcher,execute:f.execute};
  const results=await Promise.all([runAutonomousTick(opts),runAutonomousTick(opts),runAutonomousTick(opts)]);
  expect(results.filter(x=>x.status==="advanced").length).toBe(1);expect(f.counts()).toEqual({calls:1,health:1});
  expect(f.sqlite.prepare("SELECT stage FROM sherlock_autonomous_scheduler").get()?.stage).toBe("complete");
  expect((await runAutonomousTick({...opts,now:NOW+60000})).status).toBe("recent");
  expect((await runAutonomousTick({...opts,now:NOW+3600000})).cycle).toBe(98);expect(f.counts()).toEqual({calls:2,health:2});f.sqlite.close();
 });
 it("does not execute after provider changes, holds the entire UTC day",async()=>{
  const f=await fixture();f.append(96,NOW-3600000);
  const opts={db:f.db,sessionId:"world",now:NOW,fetcher:(async()=>Response.json({adapterId:"publisher",textProducerConfigured:true,textProvider:"paid-other"})) as typeof fetch,execute:f.execute};
  let failed=false;try{await runAutonomousTick(opts);}catch{failed=true;}expect(failed).toBe(true);
  expect((await runAutonomousTick({...opts,now:NOW+3600000,fetcher:f.fetcher})).status).toBe("held");expect(f.counts()).toEqual({calls:0,health:0});
  expect(f.sqlite.prepare("SELECT stage FROM sherlock_autonomous_scheduler").get()?.stage).toBe("provider");f.sqlite.close();
 });
 it("does not retry after an ambiguous committed response",async()=>{
  const f=await fixture();f.append(96,NOW-3600000);
  const opts={db:f.db,sessionId:"world",now:NOW,fetcher:f.fetcher,execute:async()=>{await f.execute();throw new Error("lost response");}};
  let failed=false;try{await runAutonomousTick(opts);}catch{failed=true;}expect(failed).toBe(true);
  expect((await latestProof(f.db,"world")).cycle).toBe(97);
  expect(f.sqlite.prepare("SELECT stage FROM sherlock_autonomous_scheduler").get()?.stage).toBe("cycle");
  expect((await runAutonomousTick({...opts,now:NOW+3600000,execute:f.execute})).status).toBe("held");expect(f.counts()).toEqual({calls:1,health:1});
  f.sqlite.close();
 });
 it("releases a failed-day hold only on the next UTC day with a 45 minute gap",async()=>{
  const f=await fixture();f.append(96,NOW-3600000);
  const failedAt=Date.parse("2026-12-26T23:50:00Z");
  const opts={db:f.db,sessionId:"world",now:failedAt,fetcher:f.fetcher,execute:async()=>new Response(null,{status:503})};
  let failed=false;try{await runAutonomousTick(opts);}catch{failed=true;}expect(failed).toBe(true);
  expect((await runAutonomousTick({...opts,now:failedAt+20*60000})).status).toBe("held");
  const resumed=await runAutonomousTick({...opts,now:failedAt+60*60000,execute:f.execute});
  expect(resumed.status).toBe("advanced");f.sqlite.close();
 });
 it("rejects a decision with no matching event before touching provider",async()=>{
  const f=await fixture();f.append(96,NOW-3600000,false);
  let failed=false;try{await runAutonomousTick({db:f.db,sessionId:"world",now:NOW,fetcher:f.fetcher,execute:f.execute});}catch{failed=true;}
  expect(failed).toBe(true);expect(f.counts()).toEqual({calls:0,health:0});f.sqlite.close();
 });
 it("reads proof in one indexed snapshot, checks order and never accepts a mismatched journal",async()=>{
  const f=await fixture();for(let i=1;i<=97;i++)f.append(i,NOW-(98-i)*3600000);
  expect(await latestProof(f.db,"world")).toMatchObject({cycle:97,operationId:"op97"});
  expect(f.reads).toHaveLength(1);
  const plan=JSON.stringify(f.sqlite.prepare("EXPLAIN QUERY PLAN "+f.reads[0]).all("world"));
  expect(plan).toContain("SEARCH d USING INDEX");
  expect(plan).toContain("SEARCH e USING");
  expect(plan).not.toContain("SCAN sherlock_events");
  f.sqlite.prepare("INSERT INTO sherlock_events(session_id,cycle,position,event_id,event_json) VALUES('world',98,0,'98:0',?)")
   .run(JSON.stringify({cycle:98,type:"cycle.started"}));
  await expect(latestProof(f.db,"world")).rejects.toThrow("Latest event/decision mismatch");
  f.sqlite.prepare("DELETE FROM sherlock_events WHERE session_id='world' AND cycle=98").run();
  f.sqlite.prepare("UPDATE sherlock_events SET position=3 WHERE session_id='world' AND cycle=97 AND position=0").run();
  await expect(latestProof(f.db,"world")).rejects.toThrow("Missing matching verified event");
  expect(f.counts()).toEqual({calls:0,health:0});f.sqlite.close();
 });
 it("holds if response is successful but proof has not been persisted",async()=>{
  const f=await fixture();f.append(96,NOW-3600000);
  const opts={db:f.db,sessionId:"world",now:NOW,fetcher:f.fetcher,execute:async()=>Response.json({state:{cycle:97},operationId:"op97",source:"octopus"})};
  let failed=false;try{await runAutonomousTick(opts);}catch{failed=true;}expect(failed).toBe(true);
  expect((await runAutonomousTick({...opts,now:NOW+3600000,execute:f.execute})).status).toBe("held");expect(f.counts()).toEqual({calls:0,health:1});f.sqlite.close();
 });
 it("retries a temporary probe only at a later slot and serializes that recovery",async()=>{
  for(const status of [408,429,503,0]){
   const f=await fixture();f.append(96,NOW-3600000);
   const opts={db:f.db,sessionId:"world",now:NOW,fetcher:f.fetcher,execute:f.execute};
   const outage=(async()=>{if(!status)throw new Error("offline");return new Response(null,{status});}) as typeof fetch;
   await expect(runAutonomousTick({...opts,fetcher:outage})).rejects.toBeInstanceOf(TransientBeforeCommit);
   expect(await schedulerProgress(f.db,"world",NOW)).toMatchObject({stage:"provider",held:false});
   expect((await runAutonomousTick({...opts,now:NOW+44*60000})).status).toBe("held");
   expect(f.counts()).toEqual({calls:0,health:0});
   const recovered=await Promise.all([1,2,3].map(()=>runAutonomousTick({...opts,now:NOW+3600000})));
   expect(recovered.filter(r=>r.status==="advanced")).toHaveLength(1);
   expect(f.counts()).toEqual({calls:1,health:1});f.sqlite.close();
  }
 });
 it("only releases a temporary decision failure if the journal is unchanged",async()=>{
  for(const committed of [false,true]){
   const f=await fixture();f.append(96,NOW-3600000);
   const opts={db:f.db,sessionId:"world",now:NOW,fetcher:f.fetcher,execute:async()=>{
     if(committed)await f.execute();
     throw new TransientBeforeCommit("unavailable");
   }};
   await expect(runAutonomousTick(opts)).rejects.toBeInstanceOf(TransientBeforeCommit);
   expect(await schedulerProgress(f.db,"world",NOW)).toMatchObject({held:committed,stage:"cycle"});
   expect((await runAutonomousTick({...opts,now:NOW+3600000,execute:f.execute})).status).toBe(committed?"held":"advanced");
   expect(f.counts().calls).toBe(1);f.sqlite.close();
  }
 });
 it("detects a stale verified cycle without revealing operational identifiers",async()=>{
  const f=await fixture();f.append(96,NOW-135*60000);
  expect((await schedulerProgress(f.db,"world",NOW-1)).status).toBe("current");
  const report=await schedulerProgress(f.db,"world",NOW);
  expect(report).toMatchObject({cycle:96,status:"stalled",ageMinutes:135,stage:"none",held:false});
  expect(JSON.stringify(report)).not.toContain("op96");
  expect(JSON.stringify(report)).not.toContain("world");f.sqlite.close();
 });
 it("keeps weather running on a separate clock without reviving an old phase",async()=>{
  const {refreshSkyClock,refreshIntervention}=await import("./aloisia-interventions");
  const {initialWorld}=await import("./world-core");
  const f=await fixture();
  for(const name of ["0004_aloisia_ambience","0006_aloisia_local_interventions","0012_aloisia_sky","0013_aloisia_sky_clock"])
   f.sqlite.exec(readFileSync(resolve("src/sherlock/migrations",name+".sql"),"utf8"));
  const at=Date.parse("2026-12-29T16:07:00Z");
  expect(await refreshSkyClock(f.db,at)).toBeNull();
  f.sqlite.exec("UPDATE aloisia_ambience SET world_cycle=96,phase='phase-sator',zone='rotas',updated_at='2026-12-26 03:04:35',source='aloisia-world-signals'");
  const read=()=>f.sqlite.prepare("SELECT * FROM aloisia_ambience").get();
  const first=await Promise.all([refreshSkyClock(f.db,at),refreshSkyClock(f.db,at)]);
  expect(first.filter(Boolean)).toHaveLength(1);
  expect(read()).toMatchObject({sky_source:"aloisia-clock",sky_updated_at:"2026-12-29 16:07:00",world_cycle:96,updated_at:"2026-12-26 03:04:35",phase:"phase-sator",zone:"rotas",source:"aloisia-world-signals"});
  expect(["irise","cumulus"]).toContain(read()?.sky);
  expect(await refreshSkyClock(f.db,at+14399999)).toBeNull();
  expect(await refreshSkyClock(f.db,at+14400000)).toBeTruthy();
  await refreshIntervention(f.db,{...initialWorld([{id:"marty",place:"rotas"}]),cycle:100});
  expect(read()).toMatchObject({world_cycle:100,sky_source:"aloisia-world-signals"});
  expect(read()?.sky_updated_at).toBe(read()?.updated_at);f.sqlite.close();
 });
});
