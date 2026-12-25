import type { PersistedSession, DecisionProvenance } from "./persistence";
import { replay, type PlaceId, type ProposedAction } from "./world-core";

export type MissionChoice = string;
export type MissionRole = { actor: string; letterAt: string; receipt: {place:PlaceId;occupation:string} | null };
export type MissionConcept = {id:string; description:string; location:PlaceId};
export type NarrativeMission = {
 id:string; sponsor:string; brief:string; signature:string;
 roles:readonly [MissionRole,MissionRole]; concepts:readonly MissionConcept[];
};
export const FRUNCH: NarrativeMission = {
 id:"frunch-drinks-sitcom-v1", sponsor:"Frunch Drinks",
 brief:"Proposition de collaboration fictive dans le sitcom Blacklace : Natasha présente, Marty réalise. Rémunération fictive généreuse, non chiffrée, sans obligation de résultat ni objectif de vente : être attractifs et surprenants. Frunch contient du Feuch, substance purement fictionnelle ternaire; univers visuel smart drinks énergique, aucune allégation de santé, de substance ou d’effet réel. Style proposé, concept et lieu à choisir librement. Vous pouvez accepter, remettre à plus tard ou refuser. Aucun argent réel, tournage réel ni publication externe.",
 signature:"Soyez flex et feuch, buvez du frunch",
 roles:[
  {actor:"natasha",letterAt:"natasha-loft",receipt:{place:"rotas",occupation:"studio-session"}},
  {actor:"marty",letterAt:"marty-studio",receipt:null}, // No proven world-core connection to this studio.
 ],
 concepts:[
  {id:"port",description:"Un Frunch au retour des aventures, humour de quai",location:"port"},
  {id:"beach",description:"Une pause Frunch entre deux scènes sur la plage",location:"max"},
  {id:"rotas",description:"Une petite scène absurde au village",location:"rotas"},
  {id:"cabriolet",description:"Une scène inattendue à Rotas avec le petit cabriolet bleu électrique de Natasha, s’ils choisissent de l’utiliser; aucun déplacement imposé.",location:"rotas"},
 ],
};
export type MissionEntry = {cycle:number; actor:string; choice:string; operationId:string};
export type MissionRecord = {offeredAtCycle:number; entries:MissionEntry[]};
type Status = "pending"|"postponed"|"accepted"|"refused";
export type MissionProgress = {
 statuses:Record<string,Status>; agreement:Record<string,string>;
 meeting?:{id:string;cycle:number;location:PlaceId}; ready:boolean;
 concept?:MissionConcept; handoffs:readonly string[];
};
export type NarrativeContext = {
 id:string; sponsor:string; brief:string; signature:string; letterAt:string;
 statuses:Record<string,Status>; agreement:Record<string,string>;
 meeting?:MissionProgress["meeting"]; concepts:readonly MissionConcept[]; options:readonly string[];
};

function exactDecision(session:PersistedSession, entry:MissionEntry):DecisionProvenance {
 const d=session.decisions.find(d=>d.cycle===entry.cycle&&d.operationId===entry.operationId&&d.actorId===entry.actor&&d.source==="octopus"&&d.action.actor===entry.actor);
 if(!d)throw new Error("Narrative provenance missing");
 return d;
}
function stateAt(session:PersistedSession, cycle:number) {
 return replay(session.initial,session.events.filter(e=>e.cycle<=cycle));
}
function meetingAfter(def:NarrativeMission,session:PersistedSession, after:number, upTo:number):MissionProgress["meeting"] {
 const actors=def.roles.map(r=>r.actor);
 for(const e of session.events){
  if(e.type!=="characters.met"||e.cycle<=after||e.cycle>upTo||!actors.every(a=>e.actors.includes(a)))continue;
  const mover=session.decisions.find(d=>d.cycle===e.cycle&&d.source==="octopus"&&actors.includes(d.actorId)&&d.action.actor===d.actorId&&d.action.kind==="move"&&d.action.to===e.at);
  if(!mover||!session.events.some(v=>v.type==="character.moved"&&v.cycle===e.cycle&&v.actor===mover.actorId&&v.to===e.at))continue;
  const state=stateAt(session,e.cycle);
  if(actors.every(a=>state.characters[a]?.place===e.at&&state.characters[a]?.occupation!=="rest"))return {id:e.id,cycle:e.cycle,location:e.at};
 }
}
function allowed(def:NarrativeMission, progress:MissionProgress, session:PersistedSession, actor:string, cycle:number):string[] {
 const role=def.roles.find(r=>r.actor===actor);
 const state=stateAt(session,cycle), character=state.characters[actor];
 if(!role||!character||character.occupation==="rest"||progress.ready)return [];
 const status=progress.statuses[actor];
 if(status==="pending"||status==="postponed"){
  const receipt=role.receipt;
  if(!receipt||character.place!==receipt.place||character.occupation!==receipt.occupation)return [];
  // The scene must be proven by this actor's committed explicit studio occupation;
  // mere initial location or co-location in Rotas does not constitute delivery.
  if(!session.decisions.some(d=>d.cycle===character.occupationSince&&d.cycle<=cycle&&d.actorId===actor&&d.source==="octopus"&&d.action.actor===actor&&d.action.kind==="wait"&&d.action.occupation===receipt.occupation&&session.events.some(e=>e.type==="character.waited"&&e.cycle===d.cycle&&e.actor===actor&&e.at===receipt.place&&e.occupation===receipt.occupation)))return [];
  return ["accept","postpone","refuse"];
 }
 if(status==="refused"||Object.values(progress.statuses).includes("refused")||!progress.meeting||!def.roles.every(r=>state.characters[r.actor]?.place===character.place&&state.characters[r.actor]?.occupation!=="rest"))return [];
 return ["postpone",...def.concepts.map(c=>"concept:"+c.id)];
}
function initialProgress(def:NarrativeMission):MissionProgress {
 return {statuses:Object.fromEntries(def.roles.map(r=>[r.actor,"pending"])),agreement:{},ready:false,handoffs:[]};
}
function stays(action:ProposedAction,previousOccupation:string|undefined){
 return action.kind==="wait"&&(!action.occupation||action.occupation===previousOccupation);
}
function advance(def:NarrativeMission,p:MissionProgress,entry:MissionEntry,session:PersistedSession,accepted:Record<string,number>){
 const d=exactDecision(session,entry);
 if(!allowed(def,p,session,entry.actor,entry.cycle-1).includes(entry.choice)||!stays(d.action,stateAt(session,entry.cycle-1).characters[entry.actor]?.occupation))throw new Error("Invalid narrative transition");
 if(entry.choice==="accept"){
  p.statuses[entry.actor]="accepted"; accepted[entry.actor]=entry.cycle;
 } else if(entry.choice==="refuse"){p.statuses[entry.actor]="refused";}
 else if(entry.choice==="postpone"){
  if(p.statuses[entry.actor]!=="accepted")p.statuses[entry.actor]="postponed";
  else delete p.agreement[entry.actor];
 } else {p.agreement[entry.actor]=entry.choice.slice("concept:".length);}
}
function sync(def:NarrativeMission,p:MissionProgress,session:PersistedSession,accepted:Record<string,number>,cycle:number){
 if(def.roles.every(r=>p.statuses[r.actor]==="accepted")){
  p.meeting=meetingAfter(def,session,Math.max(...Object.values(accepted)),cycle);
  const a=p.agreement[def.roles[0].actor],b=p.agreement[def.roles[1].actor];
  if(a&&a===b&&p.meeting){
   p.ready=true; p.concept=def.concepts.find(c=>c.id===a);
   p.handoffs=["metaverse-creator","gerard-publisher"]; // Internal brief ready; not dispatched.
  }
 }
}
/** Replay mission ledger against committed, independently replayable world decisions. */
export function projectMission(def:NarrativeMission,record:MissionRecord,session:PersistedSession,cycle=session.state.cycle):MissionProgress{
 const p=initialProgress(def),accepted:Record<string,number>={};
 let last=record.offeredAtCycle;
 for(const entry of record.entries){
  if(entry.cycle<=last||entry.cycle>session.state.cycle)throw new Error("Invalid narrative chronology");
  if(entry.cycle>cycle)break;
  sync(def,p,session,accepted,entry.cycle-1);
  advance(def,p,entry,session,accepted);
  last=entry.cycle;
 }
 sync(def,p,session,accepted,cycle);
 return p;
}
export function missionContext(def:NarrativeMission,record:MissionRecord,session:PersistedSession,actor:string):NarrativeContext|undefined{
 if(session.state.cycle<record.offeredAtCycle)return;
 const p=projectMission(def,record,session);
 const options=allowed(def,p,session,actor,session.state.cycle);
 const role=def.roles.find(r=>r.actor===actor);
 if(!role||!options.length)return;
 return {id:def.id,sponsor:def.sponsor,brief:def.brief,signature:def.signature,letterAt:role.letterAt,statuses:p.meeting?p.statuses:{[actor]:p.statuses[actor]},agreement:p.meeting?p.agreement:{},meeting:p.meeting,concepts:def.concepts,options};
}
export function validateNarrativeChoice(context:NarrativeContext|undefined,choice:unknown,action:ProposedAction,session:PersistedSession){
 if(choice===undefined||choice===null)return;
 if(typeof choice!=="string"||!context?.options.includes(choice)||!stays(action,session.state.characters[action.actor]?.occupation))throw new Error("Narrative choice is not allowed");
 return choice;
}
