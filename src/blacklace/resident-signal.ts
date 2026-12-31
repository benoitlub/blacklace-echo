import {confirmedResidentScenes} from './sherlock-feed';
const names:Record<string,string>={"marie-jeanne":"Marie Jeanne",natasha:"Natasha",marty:"Marty",slobodane:"Slobodane",lolo:"Lolo",nikolas:"Nikolas",ludmila:"Ludmila",max:"Max"};
const places:Record<string,string>={port:"Port de Porsa",rotas:"Rotas",max:"Max Liberty",ludmila:"Chez Ludmila",sator:"SATOR",institute:"Institut du Feuch",fournaise:"Fournaise du Feuch",reboot:"Cascade du Reboot",observatoire:"Observatoire"};
export type SignalPerson={id:string;name:string;place:string;placeLabel:string;sceneLabel?:string;available:boolean};
export type SignalQuote={id:string;cycle:number;place:string;placeLabel:string;speaker:string;text:string};
export type ResidentSignal={cycle:number;people:SignalPerson[];quotes:SignalQuote[]};
// A read-only directory from the current authoritative projection. Legacy
// routine fixtures are intentionally not promoted to confirmed whereabouts.
export function residentSignal(payload:unknown):ResidentSignal|undefined{
 if(!payload||typeof payload!=='object')return;
 const data=payload as {world?:{cycle?:unknown};residents?:unknown;dialogues?:unknown};const cycle=data.world?.cycle;
 if(typeof cycle!=='number'||!Number.isSafeInteger(cycle)||cycle<1||!Array.isArray(data.residents))return;
 const confirmed=confirmedResidentScenes(payload),people:SignalPerson[]=[],seen=new Set<string>(),duplicates=new Set<string>();
 for(const raw of data.residents){
  if(!raw||typeof raw!=='object')continue;
  const r=raw as Record<string,unknown>;if(typeof r.id!=='string'||!Object.prototype.hasOwnProperty.call(names,r.id))continue;
  if(seen.has(r.id)){duplicates.add(r.id);continue;}seen.add(r.id);
  if(typeof r.place!=='string'||!Object.prototype.hasOwnProperty.call(places,r.place)||typeof r.available!=='boolean')continue;
  const exact=confirmed[r.id];people.push({id:r.id,name:names[r.id],place:r.place,placeLabel:places[r.place],sceneLabel:exact?.label,available:r.available&&r.occupation!=='rest'});
 }
 const validPeople=people.filter(p=>!duplicates.has(p.id));
 const knownIds=new Set(validPeople.map(p=>p.id));
 const quotes:SignalQuote[]=[];const ids=new Set<string>();const conflicting=new Set<string>();
 if(Array.isArray(data.dialogues))for(const raw of data.dialogues){
  if(!raw||typeof raw!=='object')continue;
  const d=raw as Record<string,unknown>;
  if(typeof d.id!=='string'||!d.id||d.id.length>120||typeof d.cycle!=='number'||!Number.isSafeInteger(d.cycle)||d.cycle<1||d.cycle>cycle||typeof d.place!=='string'||!Object.prototype.hasOwnProperty.call(places,d.place)||typeof d.speaker!=='string'||!knownIds.has(d.speaker)||typeof d.text!=='string'||!d.text.trim()||d.text.length>600)continue;
  if(ids.has(d.id)){conflicting.add(d.id);continue;}ids.add(d.id);
  quotes.push({id:d.id,cycle:d.cycle,place:d.place,placeLabel:places[d.place],speaker:d.speaker,text:d.text});
 }
 return {cycle,people:validPeople,quotes:quotes.filter(q=>!conflicting.has(q.id)).sort((a,b)=>a.cycle-b.cycle).slice(-24)};
}
