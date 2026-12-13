import {describe,it,expect} from "vitest";
import {publicBulletin} from "./public-bulletin";
describe("BNN24",()=>{it("reports verified movements and meetings only",()=>{expect(publicBulletin([{id:"a",cycle:1,kind:"moved",actor:"marty",to:"rotas"},{id:"b",cycle:2,kind:"waited",actor:"natasha"}]).stories).toEqual([{id:"a",cycle:1,text:"Marty a rejoint Rotas."}])});it("does not invent news",()=>expect(publicBulletin([]).stories).toEqual([]));});
