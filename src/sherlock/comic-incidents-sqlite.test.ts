import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import type {D1Database,D1Statement} from "./persistence";
import {createSession,loadSession} from "./persistence";
import {initialWorld,type ProposedAction} from "./world-core";
import {commitOctopusCycle} from "./octopus-cycle";
import {loadComicRecord,publicComicIncidents,COMIC_MISSION_ID} from "./comic-incidents";
import worker from "./worker";
const hasSqlite=Number(process.versions.node.split(".")[0])>=22;
describe.skipIf(!hasSqlite)("Comic incident atomic ledger and public Worker projection (SQLite)",()=>{
 it("keeps off/missing migration safe, commits explicit choices, exposes only the active scene cue",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0001_world_log","0002_cycle_decisions","0003_dialogues"])
   sqlite.exec(readFileSync(resolve("src/sherlock/migrations",name+".sql"),"utf8"));
  class Statement implements D1Statement{
   vals:unknown[]=[]; constructor(readonly sql:string){}
   bind(...v:unknown[]){this.vals=v;return this;}
   async first<T>(){return (sqlite.prepare(this.sql).get(...this.vals as never[])??null) as T|null;}
   async all<T>(){return {results:sqlite.prepare(this.sql).all(...this.vals as never[]) as T[]};}
   async run(){return sqlite.prepare(this.sql).run(...this.vals as never[]);}
  }
  const db:D1Database={prepare(sql){return new Statement(sql)},async batch(statements){
   sqlite.exec("BEGIN");try{const results=[];for(const stmt of statements)results.push(await stmt.run());sqlite.exec("COMMIT");return results;}
   catch(e){sqlite.exec("ROLLBACK");throw e;}
  }};
  const sessionId="11111111-1111-1111-1111-111111111111";
  await createSession(db,sessionId,initialWorld([{id:"lolo",place:"max"},{id:"slobodane",place:"rotas"}]));
  const turn=async(action:ProposedAction,choice?:string,enabled=true,expected?:string)=>{
   const previous=(await loadSession(db,sessionId))!.state.cycle;
   return commitOctopusCycle(db,sessionId,action.actor,async req=>{
    if(expected)expect(req.narrative?.options).toContain(expected);
    else expect(req.narrative).toBeUndefined();
    return {action,source:"octopus",operationId:"comic-fixture-"+previous,...(choice?{narrativeChoice:choice}:{})};
   },false,enabled);
  };
  await turn({actor:"lolo",kind:"wait",occupation:"cocktails"},undefined,true);
  await turn({actor:"slobodane",kind:"move",to:"max"},undefined,true);
  sqlite.exec(readFileSync(resolve("src/sherlock/migrations/0007_narrative_missions.sql"),"utf8"));
  sqlite.exec(readFileSync(resolve("src/sherlock/migrations/0008_public_materialized.sql"),"utf8"));
  await turn({actor:"lolo",kind:"wait"},"propose-surprise",false);
  expect(await loadComicRecord(db,sessionId)).toBeNull();
  const env={SHERLOCK_DB:db,SHERLOCK_API_TOKEN:"test",SHERLOCK_PUBLIC_SESSION_ID:sessionId,SHERLOCK_PUBLIC_ORIGIN:"https://test"};
  const feed=async(enabled:boolean)=>(await worker.fetch(new Request("https://test/api/sherlock/public-feed"),{...env,SHERLOCK_COMIC_INCIDENTS_ENABLED:String(enabled)})).json();
  expect(await feed(true)).not.toHaveProperty("comicIncidents");
  await turn({actor:"lolo",kind:"wait"},"propose-surprise",true,"propose-surprise");
  expect((await loadComicRecord(db,sessionId))?.entries[0].choice).toBe("propose-surprise");
  expect(await feed(true)).not.toHaveProperty("comicIncidents");
  await turn({actor:"slobodane",kind:"wait"},"accept-surprise",true,"accept-surprise");
  const record=await loadComicRecord(db,sessionId),s=(await loadSession(db,sessionId))!;
  expect(record?.entries.map(e=>e.choice)).toEqual(["propose-surprise","accept-surprise"]);
  expect(sqlite.prepare("SELECT count(*) AS n FROM sherlock_narrative_offers WHERE mission_id=?").get(COMIC_MISSION_ID)?.n).toBe(1);
  const projected=publicComicIncidents(s,record);
  expect(projected).toHaveLength(1);
  expect((await feed(true)).comicIncidents).toEqual(projected);
  expect(await feed(false)).not.toHaveProperty("comicIncidents");
  const cue=projected[0];
  expect(Object.keys(cue).sort()).toEqual(["actorId","expiresAt","kind","place","startedAt"]);
  expect(publicComicIncidents(s,record,cue.expiresAt)).toEqual([]);
  await turn({actor:"slobodane",kind:"move",to:"rotas"});
  expect(await feed(true)).not.toHaveProperty("comicIncidents");
  expect((await loadSession(db,sessionId))!.state.characters.slobodane.place).toBe("rotas");
  sqlite.close();
 });
});
