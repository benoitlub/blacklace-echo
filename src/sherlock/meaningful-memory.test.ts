import {describe,it,expect} from "vitest";
import {selectMeaningfulDialogues} from "./meaningful-memory";
import type {StoredDialogue} from "./dialogue-persistence";
import type {EncounterMemory} from "./social-memory";
const encounter=(cycle:number,participants:EncounterMemory["participants"]=["marty","natasha"]):EncounterMemory=>({id:cycle+":1",cycle,place:"rotas",participants,summary:"verified"});
const stored=(m:EncounterMemory,texts:[string,string],followUps:StoredDialogue["dialogue"]["followUps"]=[]):StoredDialogue=>({encounterId:m.id,cycle:m.cycle,source:"octopus",operationId:"test-"+m.id,recordedAt:"2026-01-01",dialogue:{encounterId:m.id,participants:m.participants,turns:m.participants.map((speaker,i)=>({speaker,text:texts[i]})),followUps}});
describe("meaningful resident conversation memory",()=>{
 it("selects grounded substantive statements/proposals, drops weather and old whereabouts",()=>{
  const past=[encounter(1),encounter(2),encounter(3),encounter(4),encounter(5,["lolo","slobodane"]),encounter(6)];
  const rows=[stored(past[0],["Beau temps.","Oui, bonjour."]),stored(past[1],["Les locations touristiques font débat à Rotas.","Le logement des habitants compte."]),stored(past[2],["J’étais au port il y a deux jours.","Moi aussi."], [{actor:"marty",intention:"rentrer"}]),stored(past[3],["Préparons une émission.","Je propose une rencontre."],[{actor:"natasha",intention:"Inviter un auteur à BNN24"}]),stored(past[4],["Le festival se prépare.","Je participe." ]),stored(past[5],["Le festival se prépare.","Je participe."])];
  const result=selectMeaningfulDialogues(rows,past,["marty","natasha"],6);
  expect(result.map(m=>m.cycle)).toEqual([2,4]);
  expect(result[0].topics).toEqual(["logement-tourisme"]);
  expect(result[1].proposals[0].intention).toBe("Inviter un auteur à BNN24");
  expect(JSON.stringify(result).includes('"place"')).toBe(false);
  expect(selectMeaningfulDialogues(rows,[],["marty"],6)).toEqual([]);
 });
});
