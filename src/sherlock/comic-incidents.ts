import type {D1Database,PersistedSession,DecisionProvenance} from "./persistence";
import type {MissionRecord,MissionEntry} from "./narrative-missions";
import {replay,type ProposedAction} from "./world-core";

export const COMIC_MISSION_ID="lolo-moscovium-surprise-v1";
export const COMIC_DURATION_MS=90_000;
const MEETING_MS=24*60*60_000;
const OFFER_MS=24*60*60_000;
const REACTION_MS=24*60*60_000;
export type ComicIncident={kind:"lolo-moscovium-surprise";actorId:"slobodane";place:"max";startedAt:number;expiresAt:number};
export type ComicContext={kind:"comic-incident";id:typeof COMIC_MISSION_ID;actorId:string;brief:string;options:readonly string[]};
type Progress={offer?:number;offerCycle?:number;start?:number;startCycle?:number;declined?:boolean;reacted:Set<string>;witness?:number;warned?:boolean};

function ms(value:string){
 // D1 CURRENT_TIMESTAMP is UTC without an explicit timezone; do not parse in the local timezone.
 const normalized=/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(value)?value.replace(" ","T")+"Z":value;
 return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(normalized)?Date.parse(normalized):NaN;
}
const current=(s:PersistedSession,cycle:number)=>replay(s.initial,s.events.filter(e=>e.cycle<=cycle));
function at(s:PersistedSession,cycle:number):PersistedSession{
 return {initial:s.initial,events:s.events.filter(e=>e.cycle<=cycle),decisions:s.decisions.filter(d=>d.cycle<=cycle),state:current(s,cycle)};
}
const awake=(s:PersistedSession,id:string,place:string)=>s.state.characters[id]?.place===place&&s.state.characters[id]?.occupation!=="rest";
function exact(s:PersistedSession,e:MissionEntry):DecisionProvenance|undefined{
 return s.decisions.find(d=>d.cycle===e.cycle&&d.actorId===e.actor&&d.action.actor===e.actor&&d.operationId===e.operationId&&d.source==="octopus");
}
function stays(action:ProposedAction,s:PersistedSession){
 return action.kind==="wait"&&(!action.occupation||action.occupation===s.state.characters[action.actor]?.occupation);
}
function verifiedWait(s:PersistedSession,d:DecisionProvenance,place:string|undefined){
 return d.action.kind==="wait"&&s.events.some(e=>e.type==="character.waited"&&e.cycle===d.cycle&&e.actor===d.actorId&&e.at===place&&e.occupation===(d.action.kind==="wait"?d.action.occupation:undefined));
}
function presentSince(s:PersistedSession,ids:string[],cycle:number,place:string){
 return ids.every(id=>awake(s,id,place))&&!s.events.some(e=>e.cycle>cycle&&((e.type==="character.moved"&&ids.includes(e.actor))||(e.type==="character.waited"&&ids.includes(e.actor)&&e.occupation==="rest")));
}
function cocktails(s:PersistedSession){
 const l=s.state.characters.lolo;
 return l?.place==="max"&&l.occupation==="cocktails"&&s.decisions.some(d=>d.cycle===l.occupationSince&&d.actorId==="lolo"&&d.source==="octopus"&&d.action.actor==="lolo"&&d.action.kind==="wait"&&d.action.occupation==="cocktails"&&verifiedWait(s,d,"max"));
}
function verifiedMeeting(s:PersistedSession,now:number){
 for(const e of [...s.events].reverse()){
  if(e.type!=="characters.met"||e.at!=="max"||!e.actors.includes("lolo")||!e.actors.includes("slobodane"))continue;
  const move=s.decisions.find(d=>d.cycle===e.cycle&&e.actors.includes(d.actorId)&&d.action.actor===d.actorId&&d.source==="octopus"&&d.action.kind==="move"&&d.action.to==="max"&&s.events.some(v=>v.type==="character.moved"&&v.actor===d.actorId&&v.cycle===d.cycle&&v.to==="max"));
  const time=move?ms(move.recordedAt):NaN;
  const meeting=at(s,e.cycle);
  if(awake(meeting,"lolo","max")&&awake(meeting,"slobodane","max")&&Number.isFinite(time)&&now>=time&&now-time<=MEETING_MS&&presentSince(s,["lolo","slobodane"],e.cycle,"max"))return e.cycle;
 }
}
function active(s:PersistedSession,p:Progress,now:number):ComicIncident|undefined{
 if(p.start===undefined||p.declined||now<p.start||now>=p.start+COMIC_DURATION_MS||!awake(s,"slobodane","max"))return;
 // A return after departing or resting does not restart the effect.
 const accepted=s.decisions.find(d=>d.cycle===p.startCycle&&d.actorId==="slobodane"&&ms(d.recordedAt)===p.start&&d.action.kind==="wait");
 if(!accepted||!presentSince(s,["slobodane"],accepted.cycle,"max"))return;
 return {kind:"lolo-moscovium-surprise",actorId:"slobodane",place:"max",startedAt:p.start,expiresAt:p.start+COMIC_DURATION_MS};
}
function options(s:PersistedSession,p:Progress,actor:string,now:number):string[]{
 if(!Number.isFinite(now)||!s.state.characters[actor]||p.declined)return [];
 if(p.offer===undefined){
  return actor==="lolo"&&cocktails(s)&&verifiedMeeting(s,now)!==undefined?["propose-surprise","decline-surprise"]:[];
 }
 if(p.start===undefined){
  return actor==="slobodane"&&now>=p.offer&&now-p.offer<=OFFER_MS&&p.offerCycle!==undefined&&presentSince(s,["lolo","slobodane"],p.offerCycle,"max")&&cocktails(s)&&verifiedMeeting(s,now)!==undefined?["accept-surprise","decline-surprise"]:[];
 }
 if(active(s,p,now)&&awake(s,actor,"max")&&!p.reacted.has(actor)&&["marty","ludmila"].includes(actor)){
  return actor==="marty"?["observe-surprise","ignore-surprise"]:["witness-surprise","ignore-surprise"];
 }
 if(actor==="ludmila"&&p.witness!==undefined&&!p.warned&&now>=p.witness&&now-p.witness<=REACTION_MS&&awake(s,"ludmila","ludmila")){
  // A warning is possible only after a recorded witnessing choice and genuine movement to the club, with other awake residents there.
  const moved=s.decisions.some(d=>d.actorId==="ludmila"&&d.source==="octopus"&&d.action.actor==="ludmila"&&d.action.kind==="move"&&d.action.to==="ludmila"&&ms(d.recordedAt)>=p.witness!&&s.events.some(e=>e.type==="character.moved"&&e.cycle===d.cycle&&e.actor==="ludmila"&&e.to==="ludmila"));
  if(moved&&Object.values(s.state.characters).some(c=>c.id!==actor&&c.place==="ludmila"&&c.occupation!=="rest"))return ["warn-club","keep-to-myself"];
 }
 return [];
}
function project(s:PersistedSession,record:MissionRecord):Progress|undefined{
 const p:Progress={reacted:new Set()};
 if(!Number.isSafeInteger(record.offeredAtCycle)||record.offeredAtCycle<0||!record.entries.length)return;
 let last=record.offeredAtCycle, lastTime=-Infinity;
 for(const e of record.entries){
  if(e.cycle<=last||e.cycle>s.state.cycle||(p.offer===undefined&&e.cycle!==record.offeredAtCycle+1))return;
  const before=at(s,e.cycle-1),d=exact(s,e),time=d?ms(d.recordedAt):NaN;
  if(!d||!Number.isFinite(time)||time<lastTime||!stays(d.action,before)||!verifiedWait(s,d,before.state.characters[e.actor]?.place)||!options(before,p,e.actor,time).includes(e.choice))return;
  if(e.choice==="propose-surprise"){p.offer=time;p.offerCycle=e.cycle;}
  else if(e.choice==="accept-surprise"){p.start=time;p.startCycle=e.cycle;}
  else if(e.choice==="decline-surprise")p.declined=true;
  else if(e.choice==="witness-surprise"){p.witness=time;p.reacted.add(e.actor);}
  else if(e.choice==="observe-surprise"||e.choice==="ignore-surprise")p.reacted.add(e.actor);
  else if(e.choice==="warn-club"||e.choice==="keep-to-myself")p.warned=true;
  last=e.cycle;lastTime=time;
 }
 return p;
}
export function comicContext(s:PersistedSession,record:MissionRecord|null,actor:string,now=Date.now()):ComicContext|undefined{
 try{
  const p=record?project(s,record):{reacted:new Set<string>()};
  if(!p)return;
  const choices=options(s,p,actor,now);
  if(!choices.length)return;
  const brief=actor==="lolo"?"Tu es réellement au Max, occupé aux cocktails, et tu rencontres Slobodane. Tu peux lui proposer une scène comique purement fictive : un cocktail imaginaire mal dosé et des nuages colorés. Il reste libre de refuser. Aucune recette, consommation ou effet réel. Ne fais rien si tu préfères tes activités.":actor==="slobodane"?"Lolo t'a proposé en personne une scène comique fictive. Tu peux accepter ou refuser : si tu acceptes, un effet visuel bref te fera sembler flotter avec quelques nuages colorés, sans modifier tes mouvements ou ton occupation. Aucune consommation ni effet réel.":actor==="marty"?"Tu es réellement au Max pendant cette scène fictive. Tu peux te montrer curieux ou l'ignorer, sans changer tes activités.":choices.includes("warn-club")?"Tu as choisi de voir la scène au Max, puis as réellement rejoint le Miracle où d'autres habitants sont éveillés. Tu peux les prévenir avec humour de ce cocktail imaginaire, sans inventer de clients ni d'effet réel, ou garder l'histoire pour toi.":"Tu es réellement au Max pendant cette scène fictive. Tu peux choisir de l'observer ou de l'ignorer; ne prétends rien savoir si tu n'en es pas témoin.";
  return {kind:"comic-incident",id:COMIC_MISSION_ID,actorId:actor,brief,options:choices};
 }catch{return;}
}
export function validateComicChoice(context:ComicContext|undefined,choice:unknown,action:ProposedAction,s:PersistedSession){
 if(typeof choice==="string"&&context?.actorId===action.actor&&context.options.includes(choice)&&stays(action,s))return choice;
}
export function publicComicIncidents(s:PersistedSession,record:MissionRecord|null,now=Date.now()):ComicIncident[]{
 try{
  if(!record||!Number.isFinite(now))return [];
  const p=project(s,record),incident=p&&active(s,p,now);
  return incident?[incident]:[];
 }catch{return [];}
}
export async function loadComicRecord(db:D1Database,sessionId:string):Promise<MissionRecord|null>{
 const row=await db.prepare("SELECT offered_cycle FROM sherlock_narrative_offers WHERE session_id=? AND mission_id=?").bind(sessionId,COMIC_MISSION_ID).first<{offered_cycle:number}>();
 if(!row)return null;
 const choices=await db.prepare("SELECT cycle, actor_id, operation_id, choice FROM sherlock_narrative_choices WHERE session_id=? AND mission_id=? ORDER BY cycle").bind(sessionId,COMIC_MISSION_ID).all<{cycle:number;actor_id:string;operation_id:string;choice:string}>();
 return {offeredAtCycle:row.offered_cycle,entries:choices.results.map(c=>({cycle:c.cycle,actor:c.actor_id,operationId:c.operation_id,choice:c.choice}))};
}
