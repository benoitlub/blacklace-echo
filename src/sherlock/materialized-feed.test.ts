import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import type {D1Database,D1Statement} from "./persistence";
import {materializedFeed} from "./materialized-feed";
const hasSqlite=Number(process.versions.node.split(".")[0])>=22;
describe.skipIf(!hasSqlite)("bounded public world projection (SQLite)",()=>{
 it("uses one indexed row despite long history, invalidates atomically and never overwrites newer worlds",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  const migrate=(name:string)=>sqlite.exec(readFileSync(resolve(process.cwd(),"src/sherlock/migrations",name+".sql"),"utf8"));
  for(const name of ["0001_world_log","0002_cycle_decisions","0003_dialogues","0007_narrative_missions"])migrate(name);
  sqlite.exec("INSERT INTO sherlock_sessions(id,initial_json) VALUES('world','{}')");
  const insert=sqlite.prepare("INSERT INTO sherlock_events(session_id,cycle,position,event_id,event_json) VALUES('world',?,0,?,?)");
  sqlite.exec("BEGIN");for(let i=1;i<=5000;i++)insert.run(i,String(i),"{}");sqlite.exec("COMMIT");
  // Existing sessions are migrated, with their original log intact.
  migrate("0008_public_materialized");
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
  let builds=0;
  const response=(body:string)=>new Response(body,{headers:{"content-type":"application/json"}});
  const build=async()=>{builds++;const total=sqlite.prepare("SELECT count(*) AS total FROM sherlock_events WHERE session_id='world'").get()!.total;return {response:response(JSON.stringify({total})),materialize:true};};
  const get=(scope="v1:hour1")=>materializedFeed(db,"world",scope,build,response);
  expect(await (await get()).json()).toEqual({total:5000});
  reads.length=0;
  for(let i=0;i<100;i++)expect(await (await get()).json()).toEqual({total:5000});
  expect(builds).toBe(1);
  expect(reads.length).toBe(100);
  expect(reads.every(sql=>sql.startsWith("SELECT revision, scope, payload FROM sherlock_public_materialized WHERE session_id=?"))).toBe(true);
  // A new local hour/configuration refreshes a public projection.
  expect(await (await get("v1:hour2")).json()).toEqual({total:5000});expect(builds).toBe(2);
  // Transaction rollback must not invalidate an unchanged world.
  sqlite.exec("BEGIN"); insert.run(5001,"5001","{}"); sqlite.exec("ROLLBACK");
  await get("v1:hour2");expect(builds).toBe(2);
  // Commit and preserve the archive; a read gets the authentic new revision.
  insert.run(5001,"5001","{}");
  expect(await (await get("v1:hour2")).json()).toEqual({total:5001});expect(builds).toBe(3);
  // Dialogue changes in the same cycle invalidate the cached output.
  sqlite.exec("INSERT INTO sherlock_dialogues(session_id,encounter_id,cycle,operation_id,source,dialogue_json) VALUES('world','encounter',5001,'dialogue','octopus','{}')");
  await get("v1:hour2");expect(builds).toBe(4);
  // Narrative offer changes also invalidate without advancing a cycle.
  sqlite.exec("INSERT INTO sherlock_narrative_offers VALUES('world','mission',5001)");
  await get("v1:hour2");expect(builds).toBe(5);
  // An old build racing with a newer commit is not published.
  await expect(materializedFeed(db,"world","racing",async()=>{const result=await build();insert.run(5002,"5002","{}");return result;},response)).rejects.toThrow("changed during build");
  expect(await (await get()).json()).toEqual({total:5002});
  const failure=await materializedFeed(db,"world","failed",async()=>({response:new Response("unavailable",{status:503}),materialize:false}),response);
  expect(failure.status).toBe(503);
  expect(sqlite.prepare("SELECT scope FROM sherlock_public_materialized WHERE session_id='world'").get()!.scope).toBe("v1:hour1");
  // New worlds also start with an empty projection, no hidden reset.
  sqlite.exec("INSERT INTO sherlock_sessions(id,initial_json) VALUES('new','{}')");
  expect(sqlite.prepare("SELECT payload FROM sherlock_public_materialized WHERE session_id='new'").get()!.payload).toBeNull();
  expect(sqlite.prepare("SELECT count(*) AS total FROM sherlock_events").get()!.total).toBe(5002);
  sqlite.close();
 });
});
