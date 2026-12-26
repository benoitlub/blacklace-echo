import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {describe,it,expect} from "vitest";
import type {D1Database,D1Statement} from "./persistence";
import {newestPendingEncounter} from "./dialogue-persistence";
const sqliteAvailable=Number(process.versions.node.split(".")[0])>=22;
describe.skipIf(!sqliteAvailable)("selective dialogue window (SQLite)",()=>{
 it("selects only the most recent unspoken encounters, leaves old evidence intact",async()=>{
  const {DatabaseSync}=await import("node:sqlite");
  const sqlite=new DatabaseSync(":memory:");sqlite.exec("PRAGMA foreign_keys=ON");
  for(const name of ["0001_world_log","0002_cycle_decisions","0003_dialogues"])sqlite.exec(readFileSync(resolve("src/sherlock/migrations",name+".sql"),"utf8"));
  sqlite.exec("INSERT INTO sherlock_sessions(id,initial_json) VALUES('world','{}')");
  const insert=sqlite.prepare("INSERT INTO sherlock_events(session_id,cycle,position,event_id,event_json) VALUES('world',?,0,?,?)");
  for(const cycle of [1,92,95,96,101]){
   const id=cycle+":0";
   insert.run(cycle,id,JSON.stringify({id,cycle,type:"characters.met",actors:["marty","natasha"],at:"rotas"}));
  }
  const record=sqlite.prepare("INSERT INTO sherlock_dialogues(session_id,encounter_id,cycle,operation_id,source,dialogue_json) VALUES('world',?,?,?, 'octopus','{}')");
  class Statement implements D1Statement{
   vals:unknown[]=[];constructor(readonly sql:string){}
   bind(...v:unknown[]){this.vals=v;return this;}
   async first<T>(){return (sqlite.prepare(this.sql).get(...this.vals as never[])??null) as T|null;}
   async all<T>(){return {results:sqlite.prepare(this.sql).all(...this.vals as never[]) as T[]};}
   async run(){return sqlite.prepare(this.sql).run(...this.vals as never[]);}
  }
  const db:D1Database={prepare(sql){return new Statement(sql)},async batch(){throw new Error("read only test");}};
  expect((await newestPendingEncounter(db,"world",96))?.cycle).toBe(96);
  record.run("96:0",96,"op-96");
  expect((await newestPendingEncounter(db,"world",96))?.cycle).toBe(95);
  record.run("95:0",95,"op-95");record.run("92:0",92,"op-92");
  expect(await newestPendingEncounter(db,"world",96)).toBeNull();
  expect(sqlite.prepare("SELECT count(*) AS n FROM sherlock_events").get()!.n).toBe(5);
  sqlite.close();
 });
});
