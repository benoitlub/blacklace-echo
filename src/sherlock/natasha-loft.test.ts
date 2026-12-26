import {describe,expect,it} from "vitest";
import { initialWorld, occupationsFor, runCycle } from "./world-core";
import { allowedActionsFor } from "./octopus-cycle";
import { publicResidentProjection } from "./resident-projection";
import {readNatashaLoft, readLoftLetters} from "../../public/natasha-loft-live.js";
const n="natasha", m="marty";
const visited=[{id:"8:1",cycle:8,kind:"met",actors:["marty","marie-jeanne"],place:"port"}];
const payload=(occupation:string|null,place="rotas",scene?:string,entries:unknown[]=visited)=>{
 return {world:{cycle:9,hour:15,feuch:0},residents:[{id:n,place,occupation,scene,available:true}],entries};
};
describe("Natasha at the loft",()=>{
 it("allows explicit studio work in Rotas, not elsewhere or for other residents",()=>{
   const initial=initialWorld([{id:n,place:"rotas"},{id:m,place:"rotas"}]);
   expect(allowedActionsFor(initial,n)).toContainEqual({actor:n,kind:"wait",occupation:"studio-session"});
   expect(occupationsFor(m,"rotas")).not.toContain("studio-session");
   expect(occupationsFor(n,"ludmila")).not.toContain("studio-session");
   const studio=runCycle(initial,[{actor:n,kind:"wait",occupation:"studio-session"}]).state;
   const projected=publicResidentProjection(studio);
   expect(projected.residents.find(p=>p.id===n)).toMatchObject({place:"rotas",scene:"natasha-loft"});
   const moved=runCycle(studio,[{actor:n,kind:"move",to:"ludmila"}]).state;
   expect(publicResidentProjection(moved).residents.find(p=>p.id===n)).not.toHaveProperty("scene");
 });
 it("does not mistake Rotas, a usual broadcast, cached legacy presence, or conflicting rows for the loft",()=>{
   expect(readNatashaLoft(payload("broadcast")).status).toBe("around");
   expect(readNatashaLoft(payload("broadcast","rotas","natasha-loft")).status).toBe("around");
   expect(readNatashaLoft(payload("studio-session","rotas")).status).toBe("around");
   expect(readNatashaLoft(payload("broadcast","ludmila","natasha-loft"))).toEqual({status:"away",place:"le club de Ludmila",story:null});
   const data=payload("studio-session","rotas","natasha-loft");
   data.residents.push({...data.residents[0],place:"max"});
   expect(readNatashaLoft(data).status).toBe("unknown");
   expect(readNatashaLoft({entries:visited}).status).toBe("unknown");
 });
 it("reads only whitelisted anchored envelopes independently of Natasha's presence",()=>{
   const p={...payload(null,"max"),sceneProps:[{scene:"natasha-loft",kind:"frunch-letter",recipient:"marty"},{scene:"natasha-loft",kind:"frunch-letter",recipient:"marty"},{scene:"marty-studio",kind:"frunch-letter",recipient:"natasha"},{scene:"natasha-loft",kind:"spoof",recipient:"natasha"}]};
   expect(readLoftLetters(p)).toEqual(["marty"]);
   expect(readNatashaLoft(p).status).toBe("away");
   expect(readLoftLetters(payload(null))).toEqual([]);
   expect(readLoftLetters({...p,world:{cycle:"9"}})).toEqual([]);
 });
 it("tells only recent, approved public event information while present",()=>{
   expect(readNatashaLoft(payload("studio-session","rotas","natasha-loft")).story).toMatch(/Marty et Marie Jeanne/);
   const other=[{id:"7:2",cycle:7,actor:"hidden",kind:"moved",from:"rotas",to:"max"},{id:"2:1",cycle:2,kind:"met",actors:[m,"marie-jeanne"],place:"port"},{id:"9:4",cycle:9,kind:"dialogue",text:"secret"},{id:"10:2",cycle:10,kind:"moved",actor:m,from:"rotas",to:"max"}];
   expect(readNatashaLoft(payload("studio-session","rotas","natasha-loft",other))).toEqual({status:"here",place:null,story:null});
   expect(readNatashaLoft(payload("broadcast","max")).story).toBe(null);
 });
});
