import {describe,it,expect} from "vitest";
import {RESIDENT_INTAKE,castWithIntake,residentIntakeReceipt,type IntakeOrder} from "./resident-intake";
import {ROLE_REVISION,FUTURE_POSTAL_POLICY,ownerRoleFor} from "./owner-roles";
import {initialWorld,type CharacterState} from "./world-core";
import worker,{type SherlockBindings} from "./worker";
import type {D1Database,D1Statement} from "./persistence";

const base:CharacterState[]=[{id:"marie-jeanne",place:"port"},{id:"marty",place:"rotas"}];
const id="19de2707-4ec2-4aa2-ac15-c5b5669549b3";
const url="https://sherlock.test/api/sherlock/resident-intake";
const headers={authorization:"Bearer test-only"};

describe("reviewed resident intake",()=>{
 it("ranks prepared useful roles first; never activates a pending profile",()=>{
  expect(RESIDENT_INTAKE.slice(0,3).map(o=>o.id)).toEqual(["birdy","pepin","ten-net"]);
  expect(RESIDENT_INTAKE.map(o=>o.id)).toContain("revennes");
  expect(castWithIntake(base)).toEqual(base);
  const rec=residentIntakeReceipt(initialWorld(base),base);
  expect(rec.integratedCount).toBe(2);
  expect(rec.admissionGate).toBe(false);
  expect(rec.orders.filter(o=>o.eligibleForCast)).toEqual([]);
  expect(rec.orders[0].status).toBe("prepared");
  expect(rec.orders.find(o=>o.id==="revennes")?.status).toBe("to-prepare");
 });
 it("requires explicit approval, valid profile and open gate, never overwrites existing residents",()=>{
  const ready: IntakeOrder={...RESIDENT_INTAKE[0],approved:true,profile:{id:"birdy",place:"rotas"}};
  const duplicate: IntakeOrder={...ready,id:"marty",profile:{id:"marty",place:"max"}};
  expect(castWithIntake(base,[ready],false)).toEqual(base);
  expect(castWithIntake(base,[{...ready,approved:false}],true)).toEqual(base);
  expect(castWithIntake(base,[{...ready,profile:undefined}],true)).toEqual(base);
  expect(castWithIntake(base,[{...ready,preparation:"profile-needed"}],true)).toEqual(base);
  expect(castWithIntake(base,[{...ready,profile:{id:"fake",place:"rotas"}}],true)).toEqual(base);
  expect(castWithIntake(base,[duplicate,ready],true)).toEqual([...base,ready.profile]);
  const rec=residentIntakeReceipt(initialWorld([...base,ready.profile!]),base,[ready],true);
  expect(rec.orders[0]).toMatchObject({status:"integrated",eligibleForCast:false});
 });
 it("only exposes reviewed role context to its actual actor and preserves current Frunch route",()=>{
  expect(ownerRoleFor("marie-jeanne")).toContain("Révennes");
  expect(ownerRoleFor("marty")).toContain("livreur attitré");
  expect(ownerRoleFor("natasha")).toBeNull();
  expect(FUTURE_POSTAL_POLICY).toMatchObject({carrier:"marty",scope:"future-offers",requiresPhysicalHandoff:true,legacyFrunchUnchanged:true});
 });
 it(" authenticates the receipt, reads one baseline row, and never invokes a model or writes",async()=>{
  let reads=0;
  const stmt:D1Statement={
   bind(...v){expect(v).toEqual([id]);return stmt;},
   async first<T>(){reads++;return {initial_json:JSON.stringify(initialWorld(base))} as T;},
   async all(){throw Error("No journal scan");},async run(){throw Error("No write");}
  };
  const db:D1Database={prepare(sql){expect(sql).toBe("SELECT initial_json FROM sherlock_sessions WHERE id = ?");return stmt},async batch(){throw Error("No write")}};
  const env:SherlockBindings={SHERLOCK_DB:db,SHERLOCK_API_TOKEN:"test-only",SHERLOCK_PUBLIC_SESSION_ID:id,
   OCTOPUS:{async fetch(){throw Error("No model");}}};
  expect((await worker.fetch(new Request(url),env)).status).toBe(401);
  expect((await worker.fetch(new Request(url,{method:"POST",headers}),env)).status).toBe(405);
  expect(reads).toBe(0);
  const r=await worker.fetch(new Request(url,{headers}),env);
  expect(r.status).toBe(200);
  expect(await r.json()).toMatchObject({source:"reviewed-owner-manifest",roleRevision:ROLE_REVISION,integratedCount:2,
    admissionGate:false,futurePostalPolicy:{carrier:"marty",scope:"future-offers",legacyFrunchUnchanged:true}});
  expect(reads).toBe(1);
 });
});
