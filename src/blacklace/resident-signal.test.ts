import {describe,it,expect} from "vitest";
import {residentSignal} from "./resident-signal";
const row=(id="natasha",place="rotas",extra={})=>({id,place,available:true,...extra});
const quote=(extra={})=>({id:"97:2:0",cycle:97,place:"rotas",speaker:"natasha",text:"Parole de test conservée.",...extra});
describe("visitor read-only resident signal",()=>{
 it("takes authoritative availability without fabricating a precise scene or routine",()=>{
  const s=residentSignal({world:{cycle:97,hour:3,feuch:0},residents:[row(),row("marty","ludmila")],dialogues:[quote()]});
  expect(s?.people).toEqual([{id:"natasha",name:"Natasha",place:"rotas",placeLabel:"Rotas",available:true,sceneLabel:undefined},{id:"marty",name:"Marty",place:"ludmila",placeLabel:"Chez Ludmila",available:true,sceneLabel:undefined}]);
  expect(s?.quotes[0].text).toBe("Parole de test conservée.");
 });
 it("only exposes exact scene when existing canonical attestation is valid",()=>{
  const payload={world:{cycle:97},residents:[row("natasha","rotas",{scene:"natasha-loft",occupation:"studio-session"}),row("marie-jeanne","port",{scene:"marie-jeanne-booth",occupation:"welcome"}),row("lolo","rotas",{scene:"lolo-lab",occupation:"work"})]};
  expect(residentSignal(payload)?.people.map(r=>r.sceneLabel)).toEqual(["Loft de Natasha","Guérite de Marie-Jeanne",undefined]);
 });
 it("rejects duplicated actor IDs, future/invalid/foreign quotes and repeated quote identities",()=>{
  const s=residentSignal({world:{cycle:97},residents:[row(),row("natasha","max"),row("lolo")],dialogues:[quote(),quote({id:"l",speaker:"lolo",cycle:98}),quote({id:"x",speaker:"lolo"}),quote({id:"x",speaker:"lolo",text:"conflict"}),quote({id:"ok",speaker:"lolo",cycle:96})]});
  expect(s?.people.map(p=>p.id)).toEqual(["lolo"]);expect(s?.quotes.map(q=>q.id)).toEqual(["ok"]);
 });
 it("does not promote missing or legacy cycle, and respects empty/explicit rest",()=>{
  expect(residentSignal({residents:[row()]})).toBeUndefined();
  expect(residentSignal({world:{cycle:97},residents:[]})?.people).toEqual([]);
  expect(residentSignal({world:{cycle:97},residents:[row("natasha","rotas",{available:false}),row("marty","rotas",{occupation:"rest"})]})?.people.map(r=>r.available)).toEqual([false,false]);
 });
});
