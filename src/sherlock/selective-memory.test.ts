import {describe,it,expect} from "vitest";
import {selectActiveMemories,type EncounterMemory} from "./social-memory";
import {dialogueContext} from "./dialogue";

const memory=(cycle:number,participants:EncounterMemory["participants"],place:EncounterMemory["place"]="rotas"):EncounterMemory=>({id:cycle+":1",cycle,participants,place,summary:"verified encounter"});
describe("selective memory",()=>{
 it("keeps first/latest shared meetings while excluding unrelated, future and repetitive records",()=>{
  const past:EncounterMemory[]=[memory(1,["marty","natasha"]),memory(2,["lolo","slobodane"])];
  for(let cycle=3;cycle<500;cycle++)past.push(memory(cycle,["marty","natasha"]));
  past.push(memory(500,["marty","lolo"],"max"),memory(501,["natasha","max"],"port"),memory(600,["marty","natasha"]));
  const selected=selectActiveMemories(past,["marty","natasha"],502);
  expect(selected.map(m=>m.cycle)).toEqual([1,499,500,501]);
  expect(dialogueContext(memory(502,["marty","natasha"]),past).priorEncounters.map(m=>m.cycle)).toEqual([1,499,500,501]);
  expect(past.length).toBe(502);
 });
 it("bounds each resident's own contacts even with many old meetings",()=>{
  const residents=Array.from({length:40},(_,i)=>memory(i+1,["marty","resident"+i]));
  const selected=selectActiveMemories(residents,["marty"],100);
  expect(selected.length).toBe(12);
  expect(selected.every(m=>m.participants.includes("marty"))).toBe(true);
  expect(selected[11].cycle).toBe(40);
 });
});
