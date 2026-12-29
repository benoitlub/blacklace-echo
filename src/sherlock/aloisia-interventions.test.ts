import {describe,expect,it,vi} from "vitest";
import {allowedInterventions,chooseIntervention,refreshIntervention} from "./aloisia-interventions";
import {initialWorld} from "./world-core";
import type {D1Database} from "./persistence";
const state={...initialWorld([{id:"marty",place:"rotas"},{id:"nikolas",place:"sator"}]),cycle:42};
function qwen(choice:unknown,adapter="qwen-free",replyAdapter=adapter){
 return vi.fn(async (url:string,init?:RequestInit)=>{
  if(url.endsWith("/adapters"))return Response.json({adapters:[{id:adapter,capabilities:["copy.generate"]}]});
  const body=JSON.parse(String(init?.body));
  expect(body.requiredCapabilities).toEqual(["copy.generate"]);
  return Response.json({status:"completed",operationId:body.operationId,adapterId:replyAdapter,output:{text:JSON.stringify(choice)}});
 }) as unknown as typeof fetch;
}
function db(){
 const row:{world_cycle:number|null;phase:string;source:string;zone:string|null;sky?:string}={world_cycle:null,phase:"phase-signal",source:"initial",zone:null};
 const prepare=vi.fn((sql:string)=>({
   first:async()=>({...row}),
   bind:(phase:string,_unstable:number,source:string,zone:string|null,cycle:number,sky:string)=>({
     run:async()=>{if(sql.startsWith("UPDATE")&&(row.world_cycle===null||cycle>row.world_cycle))Object.assign(row,{world_cycle:cycle,phase,source,zone,sky});}
   })
 }));
 return {row,prepare,db:{prepare} as unknown as D1Database}
}
describe("Aloisia local interventions",()=>{
 it("selects only existing local places and allows silence",()=>{
   const options=allowedInterventions(state);
   expect(options).toContainEqual({phase:"phase-signal",zone:null});
   expect(options).toContainEqual({phase:"phase-feuch",zone:"rotas"});
   expect(options.some(a=>a.zone==="ludmila")).toBe(false);
 });
 it("accepts a verified Qwen choice and records provenance",async()=>{
   const send=qwen({phase:"phase-sator",zone:"sator",sky:"retour"});
   expect(await chooseIntervention(state,send)).toEqual({phase:"phase-sator",zone:"sator",sky:"retour",source:"aloisia-qwen",cycle:42});
 });
 it("rejects invented or unverified choices without claiming Qwen",async()=>{
   for (const send of [qwen({phase:"phase-sator",zone:"imaginary",sky:"retour"}),qwen({phase:"phase-sator",zone:"sator",sky:"retour",extra:"bad"}),qwen({phase:"phase-sator",zone:"sator",sky:"retour"},"qwen-free","other"),qwen({phase:"phase-sator",zone:"sator",sky:"retour"},"paid")]){
      expect((await chooseIntervention(state,send)).source).toBe("aloisia-world-signals");
   }
 });
 it("chooses an island sky even when the local zone rests",async()=>{
   const quiet={phase:"phase-signal",zone:null};
   expect(await chooseIntervention(state,qwen({...quiet,sky:"irise"}))).toMatchObject({...quiet,sky:"irise",source:"aloisia-qwen"});
   for(const sky of [undefined,42,"tempest",{}]){
     const result=await chooseIntervention(state,qwen({...quiet,sky}));
     expect(result.source).toBe("aloisia-world-signals");
     expect(result).toEqual(await chooseIntervention(state));
   }
 });
 it("persists once in a real cycle interval and refuses stale overwrites",async()=>{
   const m=db(),send=qwen({phase:"phase-sator",zone:"sator",sky:"retour"});
   expect(await refreshIntervention(m.db,state,send)).toMatchObject({source:"aloisia-qwen",zone:"sator"});
   expect(m.row).toMatchObject({world_cycle:42,phase:"phase-sator",zone:"sator",sky:"retour"});
   expect(await refreshIntervention(m.db,{...state,cycle:43},send)).toBeNull();
   expect(await refreshIntervention(m.db,{...state,cycle:41},send,true)).toBeNull();
   expect(await refreshIntervention(m.db,{...state,cycle:46},send)).toMatchObject({cycle:46});
 });
});
