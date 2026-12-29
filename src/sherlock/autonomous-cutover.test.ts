import {describe,it,expect} from "vitest";
import worker,{type SherlockBindings} from "./worker";
import type {D1Database} from "./persistence";

describe("single producer cutover",()=>{
 const publicId="19de2707-4ec2-4aa2-ac15-c5b5669549b3",otherId="22222222-2222-2222-2222-222222222222";
 const db:D1Database={prepare(){throw new Error("SQL access unexpected");},async batch(){throw new Error("Write unexpected");}};
 const env:SherlockBindings={SHERLOCK_DB:db,SHERLOCK_API_TOKEN:"test-only",SHERLOCK_PUBLIC_SESSION_ID:publicId,SHERLOCK_AUTONOMOUS_CRON_ENABLED:"true"};
 function post(id:string,token?:string){return new Request("https://sherlock.test/api/sherlock/sessions/"+id+"/cycles",{method:"POST",headers:token?{authorization:"Bearer "+token}:{}});}
 it("blocks delayed legacy public scheduler calls without accessing D1 or Octopus",async()=>{
  expect((await worker.fetch(post(publicId,"test-only"),env)).status).toBe(409);
  expect((await worker.fetch(post(publicId),env)).status).toBe(401);
 });
 it("does not block authenticated private session route or legacy route with flag off",async()=>{
  expect((await worker.fetch(post(otherId,"test-only"),env)).status).toBe(503);
  expect((await worker.fetch(post(publicId,"test-only"),{...env,SHERLOCK_AUTONOMOUS_CRON_ENABLED:"false"})).status).toBe(503);
 });
 it("disabled cron is inert even without configured bindings",async()=>{await worker.scheduled({},{});});
 it("isolates the sky cron and only exposes progress to a private GET",async()=>{
   let queries=0;
   const skyDb={...db,prepare(sql:string){
     expect(sql).toContain("UPDATE aloisia_ambience SET sky=");
     queries++;
     return {bind(){return {first:async()=>null};}};
   }} as unknown as D1Database;
   await worker.scheduled({cron:"7 * * * *"},{SHERLOCK_DB:skyDb});
   await worker.scheduled({cron:"unknown"},env);
   expect(queries).toBe(1);
   const url="https://sherlock.test/api/sherlock/progress";
   expect((await worker.fetch(new Request(url),env)).status).toBe(401);
   const headers={authorization:"Bearer test-only"};
   expect((await worker.fetch(new Request(url,{method:"POST",headers}),env)).status).toBe(405);
   expect((await worker.fetch(new Request(url,{headers}),env)).status).toBe(503);
 });
 it("health probe uses only the bound Publisher GET without claiming or calling Octopus",async()=>{
   let calls=0;
   const e={...env,PUBLISHER_HEALTH:{async fetch(input:RequestInfo|URL){calls++;expect(String(input)).toBe("https://publisher.internal/api/adapter/health");return Response.json({adapterId:"publisher",textProducerConfigured:true,textProvider:"google-gemini"});}}};
   const url="https://sherlock.test/api/sherlock/scheduler-health";
   const headers={authorization:"Bearer test-only"};
   expect((await worker.fetch(new Request(url),e)).status).toBe(401);
   expect((await worker.fetch(new Request(url,{method:"POST",headers}),e)).status).toBe(405);
   expect((await worker.fetch(new Request(url,{headers}),env)).status).toBe(503);
   const response=await worker.fetch(new Request(url,{headers}),e);
   expect(response.status).toBe(200);expect(await response.json()).toEqual({status:"ready"});expect(calls).toBe(1);
 });
});
