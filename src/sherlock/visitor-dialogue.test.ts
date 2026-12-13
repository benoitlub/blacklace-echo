import {describe,it,expect,vi} from "vitest";
import {visitorDialogue} from "./visitor-dialogue";
const input={character:"slobodane",place:"refuge",message:"Que raconte la forêt ?"};
const catalog=(id:string)=>new Response(JSON.stringify({adapters:[{id,capabilities:["copy.generate"]}]}));
describe("visitor dialogue",()=>{
 it("uses only the existing Qwen adapter and verifies the operation",async()=>{
  const send=vi.fn(async (url:RequestInfo|URL,init?:RequestInit)=>{
   if(String(url).endsWith("/adapters"))return catalog("qwen-local");
   const body=JSON.parse(String(init?.body));
   expect(body.requiredCapabilities).toEqual(["copy.generate"]);
   expect(body.authorizedResources).toBeUndefined();
   return new Response(JSON.stringify({status:"completed",operationId:body.operationId,adapterId:"qwen-local",output:{text:"Observe les racines."}}));
  });
  expect(await visitorDialogue(send as typeof fetch,input)).toEqual({reply:"Observe les racines.",source:"octopus",model:"qwen"});
 });
 it("does not issue a mission when another provider would be selected",async()=>{
  const send=vi.fn(async()=>catalog("other-provider"));
  await expect(visitorDialogue(send as typeof fetch,input)).rejects.toThrow("Qwen unavailable");
  expect(send).toHaveBeenCalledTimes(1);
 });
 it("rejects mismatched execution and invalid character",async()=>{
  const send=vi.fn(async (url:RequestInfo|URL)=>String(url).endsWith("/adapters")?catalog("qwen-local"):new Response(JSON.stringify({status:"completed",operationId:"wrong",adapterId:"qwen-local",output:{text:"wrong"}})));
  await expect(visitorDialogue(send as typeof fetch,input)).rejects.toThrow("Unverified reply");
  await expect(visitorDialogue(send as typeof fetch,{...input,character:"unknown"})).rejects.toThrow("Invalid input");
 });
});
