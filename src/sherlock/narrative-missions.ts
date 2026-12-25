import type { PersistedSession, DecisionProvenance } from "./persistence";
import { replay, type PlaceId, type ProposedAction } from "./world-core";

export type MissionChoice = string;
export type MissionRole = { actor: string; letterAt: string; receipt: {place:PlaceId;occupation:string} | null };
export type MissionConcept = {id:string; description:string; location:PlaceId};
export type NarrativeMission = {
 id:string; sponsor:string; brief:string; signature:string;
 roles:readonly [MissionRole,MissionRole]; concepts:readonly MissionConcept[];
 relay?:{carrier:string;recipient:string;pickupScene:string};
};
export const FRUNCH: NarrativeMission = {
 id:"frunch-drinks-sitcom-v1", sponsor:"Frunch Drinks",
 brief:"Proposition de collaboration fictive dans le sitcom Blacklace : Natasha présente, Marty réalise. Rémunération fictive généreuse, non chiffrée, sans obligation de résultat ni objectif de vente : être attractifs et surprenants. Frunch contient du Feuch, substance purement fictionnelle ternaire; univers visuel smart drinks énergique, aucune allégation de santé, de substance ou d’effet réel. Style proposé, concept et lieu à choisir librement. Vous pouvez accepter, remettre à plus tard ou refuser. Aucun argent réel, tournage réel ni publication externe.",
 signature:"Soyez flex et feuch, buvez du frunch",
 roles:[
  {actor:"natasha",letterAt:"natasha-loft",receipt:{place:"rotas",occupation:"studio-session"}},
  {actor:"marty",letterAt:"marty-studio",receipt:null}, // No proven world-core connection to this studio.
 ],
 relay:{carrier:"natasha",recipient:"marty",pickupScene:"natasha-loft"},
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
type Meeting={id:string;cycle:number;location:PlaceId};
export type RelayProgress={pickedUpCycle?:number;offered?:{cycle:number;meeting:Meeting};received?:{cycle:number;meeting:Meeting};declinedCycle?:number};
export type MissionProgress = {
 statuses:Record<string,Status>; agreement:Record<string,string>;
 meeting?:Meeting; ready:boolean;
 relay:RelayProgress;
 concept?:MissionConcept; handoffs:readonly string[];
};
export type NarrativeContext = {
 id:string; sponsor:string; brief:string; signature:string; letterAt:string;
 statuses:Record<string,Status>; agreement:Record<string,string>;
 meeting?:MissionProgress["meeting"]; concepts:readonly MissionConcept[]; options:readonly string[];
 relayNotice?:string;
};

function exactDecision(session:PersistedSession, entry:MissionEntry):DecisionProvenance {
 const d=session.decisions.find(d=>d.cycle===entry.cycle&&d.operationId===entry.operationId&&d.actorId===entry.actor&&d.source==="octopus"&&d.action.actor===entry.actor);
 if(!d)throw new Error("Narrative provenance missing");
 return d;
}
function stateAt(session:PersistedSession, cycle:number) {
 return replay(session.initial,session.events.filter(e=>e.cycle<=cycle));
}
function meetingAfter(def:NarrativeMission,session:PersistedSession, after:number, upTo:number,currentOnly=false):MissionProgress["meeting"] {
 const actors=def.roles.map(r=>r.actor);
 for(const e of [...session.events].reverse()){
  if(e.type!=="characters.met"||e.cycle<=after||e.cycle>upTo||!actors.every(a=>e.actors.includes(a)))continue;
  const mover=session.decisions.find(d=>d.cycle===e.cycle&&d.source==="octopus"&&actors.includes(d.actorId)&&d.action.actor===d.actorId&&d.action.kind==="move"&&d.action.to===e.at);
  if(!mover||!session.events.some(v=>v.type==="character.moved"&&v.cycle===e.cycle&&v.actor===mover.actorId&&v.to===e.at))continue;
  const state=stateAt(session,e.cycle);
  if(!actors.every(a=>state.characters[a]?.place===e.at&&state.characters[a]?.occupation!=="rest"))continue;
  // A coarse Rotas co-location is not a shared room. For the physical relay
  // exclude Natasha's exact studio occupation until they meet in a common area.
  if(def.relay&&state.characters[def.relay.carrier]?.occupation==="studio-session")continue;
  if(currentOnly){
   const now=stateAt(session,upTo);
   if(!actors.every(a=>now.characters[a]?.place===e.at&&now.characters[a]?.occupation!=="rest"))continue;
   if(def.relay&&now.characters[def.relay.carrier]?.occupation==="studio-session")continue;
   if(session.events.some(v=>v.type==="character.moved"&&v.cycle>e.cycle&&v.cycle<=upTo&&actors.includes(v.actor)))continue;
  }
  return {id:e.id,cycle:e.cycle,location:e.at};
 }
}
function studioReceipt(def:NarrativeMission,session:PersistedSession,actor:string,cycle:number){
 const receipt=def.roles.find(r=>r.actor===actor)?.receipt;
 const character=stateAt(session,cycle).characters[actor];
 if(!receipt||!character||character.place!==receipt.place||character.occupation!==receipt.occupation)return false;
 return session.decisions.some(d=>d.cycle===character.occupationSince&&d.cycle<=cycle&&d.actorId===actor&&d.source==="octopus"&&d.action.actor===actor&&d.action.kind==="wait"&&d.action.occupation===receipt.occupation&&session.events.some(e=>e.type==="character.waited"&&e.cycle===d.cycle&&e.actor===actor&&e.at===receipt.place&&e.occupation===receipt.occupation));
}
function currentRelayMeeting(def:NarrativeMission,p:MissionProgress,session:PersistedSession,cycle:number){
 return p.relay.pickedUpCycle===undefined?undefined:meetingAfter(def,session,p.relay.pickedUpCycle,cycle,true);
}
function allowed(def:NarrativeMission, progress:MissionProgress, session:PersistedSession, actor:string, cycle:number):string[] {
 const role=def.roles.find(r=>r.actor===actor);
 const state=stateAt(session,cycle), character=state.characters[actor];
 if(!role||!character||character.occupation==="rest"||progress.ready)return [];
 const status=progress.statuses[actor],relay=def.relay;
 const options:string[]=[];
 if(relay && !progress.relay.received && progress.relay.declinedCycle===undefined && ["pending","postponed"].includes(progress.statuses[relay.recipient])){
  const meeting=currentRelayMeeting(def,progress,session,cycle);
  if(actor===relay.carrier){
   // A sealed duplicate can be picked up voluntarily, independently of the carrier's job response.
   if(status!=="pending"&&progress.relay.pickedUpCycle===undefined&&studioReceipt(def,session,actor,cycle))options.push("carry-letter");
   if(meeting&&progress.relay.offered?.meeting.id!==meeting.id)options.push("offer-letter");
  } else if(actor===relay.recipient&&meeting&&progress.relay.offered?.meeting.id===meeting.id){
   options.push("receive-letter","decline-letter");
  }
 }
 if(status==="pending"||status==="postponed"){
  const physicallyReceived=relay?.recipient===actor&&!!progress.relay.received;
  if(studioReceipt(def,session,actor,cycle)||physicallyReceived)options.push("accept","postpone","refuse");
  return options;
 }
 if(status==="refused"||Object.values(progress.statuses).includes("refused")||!progress.meeting||meetingAfter(def,session,progress.meeting.cycle-1,cycle,true)?.id!==progress.meeting.id||!def.roles.every(r=>state.characters[r.actor]?.place===character.place&&state.characters[r.actor]?.occupation!=="rest"))return options;
 return [...options,"postpone",...def.concepts.map(c=>"concept:"+c.id)];
}
function initialProgress(def:NarrativeMission):MissionProgress {
 return {statuses:Object.fromEntries(def.roles.map(r=>[r.actor,"pending"])),agreement:{},relay:{},ready:false,handoffs:[]};
}
function stays(action:ProposedAction,previousOccupation:string|undefined){
 return action.kind==="wait"&&(!action.occupation||action.occupation===previousOccupation);
}
function advance(def:NarrativeMission,p:MissionProgress,entry:MissionEntry,session:PersistedSession,accepted:Record<string,number>){
 const d=exactDecision(session,entry);
 if(!allowed(def,p,session,entry.actor,entry.cycle-1).includes(entry.choice)||!stays(d.action,stateAt(session,entry.cycle-1).characters[entry.actor]?.occupation))throw new Error("Invalid narrative transition");
 if(entry.choice==="carry-letter"){p.relay.pickedUpCycle=entry.cycle;
 } else if(entry.choice==="offer-letter"){
  const meeting=currentRelayMeeting(def,p,session,entry.cycle-1);if(!meeting)throw new Error("Missing physical encounter");
  p.relay.offered={cycle:entry.cycle,meeting};
 } else if(entry.choice==="receive-letter"||entry.choice==="decline-letter"){
  const meeting=currentRelayMeeting(def,p,session,entry.cycle-1);if(!meeting||p.relay.offered?.meeting.id!==meeting.id)throw new Error("Missing offered letter");
  if(entry.choice==="receive-letter")p.relay.received={cycle:entry.cycle,meeting};else p.relay.declinedCycle=entry.cycle;
 } else if(entry.choice==="accept"){
  p.statuses[entry.actor]="accepted"; accepted[entry.actor]=entry.cycle;
 } else if(entry.choice==="refuse"){p.statuses[entry.actor]="refused";}
 else if(entry.choice==="postpone"){
  if(p.statuses[entry.actor]!=="accepted")p.statuses[entry.actor]="postponed";
  else delete p.agreement[entry.actor];
 } else {p.agreement[entry.actor]=entry.choice.slice("concept:".length);}
}
function sync(def:NarrativeMission,p:MissionProgress,session:PersistedSession,accepted:Record<string,number>,cycle:number){
 if(def.roles.every(r=>p.statuses[r.actor]==="accepted")){
  const after=Math.max(...Object.values(accepted));
  const meeting=meetingAfter(def,session,after,cycle,true);
  // If both accept while still together after a verified physical delivery,
  // that same meeting is sufficient; do not make residents depart and return.
  const relayMeeting=p.relay.received?.meeting;
  const same=relayMeeting&&meetingAfter(def,session,relayMeeting.cycle-1,cycle,true)?.id===relayMeeting.id?relayMeeting:undefined;
  p.meeting=meeting??same??p.meeting;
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
 const relayNotice=options.includes("carry-letter")?"Une enveloppe scellée au loft est destinée à Marty. Tu peux choisir de la prendre pour la lui remettre en main propre, même si tu refuses ton propre contrat.":options.includes("offer-letter")?"Tu as pris l’enveloppe et tu rencontres réellement Marty, qui est éveillé. Tu peux lui proposer de prendre la lettre.":options.includes("receive-letter")?"Natasha te propose en personne l’enveloppe qu’elle a prise au loft. Tu peux la prendre ou refuser la remise; accepter la lettre ne vaut pas accord sur le contrat.":def.relay?.recipient===actor&&p.relay.received?"Tu as reçu physiquement ton enveloppe; tu restes libre de répondre au contrat quand tu es disponible.":undefined;
 const sealed=options.includes("receive-letter");
 return {id:def.id,sponsor:def.sponsor,brief:sealed?"Une lettre scellée de Frunch Drinks t’est proposée en main propre. Son contenu ne peut être lu qu’après réception.":def.brief,signature:sealed?"":def.signature,letterAt:def.relay?.recipient===actor?(p.relay.received?.meeting.location??p.relay.offered?.meeting.location??role.letterAt):role.letterAt,...(relayNotice?{relayNotice}:{}),statuses:p.meeting?p.statuses:{[actor]:p.statuses[actor]},agreement:p.meeting?p.agreement:{},meeting:p.meeting,concepts:sealed?[]:def.concepts,options};
}
export function validateNarrativeChoice(context:NarrativeContext|undefined,choice:unknown,action:ProposedAction,session:PersistedSession){
 if(choice===undefined||choice===null)return;
 if(typeof choice!=="string"||!context?.options.includes(choice)||!stays(action,session.state.characters[action.actor]?.occupation))throw new Error("Narrative choice is not allowed");
 return choice;
}

/** Public prop projection, no actor choices or operation/session/encounter identifiers. */
export function publicMissionProps(def:NarrativeMission,record:MissionRecord,session:PersistedSession){
 if(record.offeredAtCycle>session.state.cycle)return [];
 const progress=projectMission(def,record,session);
 const props:{scene:string;kind:"frunch-letter";recipient:string}[]=[];
 const natasha=def.roles.find(r=>r.actor==="natasha");
 if(natasha&&progress.statuses.natasha==="pending")props.push({scene:natasha.letterAt,kind:"frunch-letter",recipient:"natasha"});
 const relay=def.relay;
 if(relay&&progress.relay.pickedUpCycle===undefined&&progress.statuses[relay.recipient]==="pending")props.push({scene:relay.pickupScene,kind:"frunch-letter",recipient:relay.recipient});
 return props;
}
