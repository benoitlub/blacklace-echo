import { CONNECTIONS, type PlaceId, type ProposedAction, type WorldState, type Occupation } from "./world-core";

export type DailyRoutineInput={
  state:WorldState;actorId:string;allowedActions:readonly ProposedAction[];now:number;
  /** Both flags must come from the already-verified narrative/calendar context. */
  narrativeChoiceAvailable?:boolean;eventDecisionRelevant?:boolean;encounterChoiceRelevant?:boolean;
  recentRest?:boolean;routineTurnsSinceDeliberation?:number;
};
type RoutineResult=
 | {kind:"routine";source:"routine";action:ProposedAction;reason:string}
 | {kind:"deliberation";reason:string};

type Preference={place:PlaceId,occupation:Occupation};
const anchors:Record<string,Preference>={
 "marie-jeanne":{place:"port",occupation:"welcome"},
 natasha:{place:"rotas",occupation:"studio-session"},
 marty:{place:"port",occupation:"deliver"},
 slobodane:{place:"sator",occupation:"meditate"},
 lolo:{place:"institute",occupation:"work"},
 nikolas:{place:"institute",occupation:"work"},
 ludmila:{place:"ludmila",occupation:"work"},
 max:{place:"max",occupation:"work"},
};
const deliberate=(reason:string):RoutineResult=>({kind:"deliberation",reason});
function distance(from:PlaceId,to:PlaceId):number{
 const queue:[PlaceId,number][]=[[from,0]],seen=new Set<PlaceId>();
 while(queue.length){const [p,d]=queue.shift()!;if(seen.has(p))continue;if(p===to)return d;seen.add(p);for(const n of CONNECTIONS[p]??[])queue.push([n,d+1]);}
 return Infinity;
}
function exact(input:DailyRoutineInput,desired:ProposedAction,reason:string):RoutineResult{
 const match=input.allowedActions.find(a=>a.actor===desired.actor&&a.kind===desired.kind&&(a.kind==="wait"&&desired.kind==="wait"?a.occupation===desired.occupation:a.kind==="move"&&desired.kind==="move"&&a.to===desired.to));
 return match?{kind:"routine",source:"routine",action:match,reason}:deliberate("No permitted ordinary action matches this routine.");
}
function toward(input:DailyRoutineInput,goal:PlaceId,reason:string):RoutineResult{
 const from=input.state.characters[input.actorId].place;
 const d=distance(from,goal);
 if(!Number.isFinite(d)||d===0)return deliberate("No verified route or new movement needed.");
 const candidates=input.allowedActions.filter((a):a is Extract<ProposedAction,{kind:"move"}>=>a.actor===input.actorId&&a.kind==="move"&&distance(a.to,goal)===d-1);
 if(candidates.length!==1)return deliberate("Several routes or no permitted next step; let the inhabitant choose.");
 return exact(input,candidates[0],reason);
}
/** Pure local proposal: no model, clock writes, external I/O, attendance or mail claims.
 * The caller must persist a chosen action with its own routine provenance before it is real.
 * This module is deliberately NOT wired to the live scheduler yet. */
export function dailyRoutine(input:DailyRoutineInput):RoutineResult{
 const character=input.state.characters[input.actorId],anchor=anchors[input.actorId];
 if(!character||!anchor||!Number.isFinite(input.now))return deliberate("No verified daily profile.");
 if(input.narrativeChoiceAvailable||input.eventDecisionRelevant||input.encounterChoiceRelevant)return deliberate("A significant social, narrative or event choice belongs to the inhabitant.");
 if((input.routineTurnsSinceDeliberation??0)>=3)return deliberate("Leave room to change plans instead of repeating routines indefinitely.");
 const hour=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Paris",hour:"2-digit",hourCycle:"h23"}).format(new Date(input.now)));
 const actor=input.actorId;
 const wait=(occupation:Occupation,reason:string)=>exact(input,{actor,kind:"wait",occupation},reason);
 if(character.occupation==="rest"&&input.recentRest)return wait("rest","A recent siesta may continue.");
 if(hour<6)return wait("rest","Quiet hours; no fictional journey while sleeping.");
 const morning=hour<11,evening=hour>=18;
 if(evening){
  if(actor==="nikolas"&&["max","ludmila","fournaise"].includes(character.place))return wait("dj","Music at a confirmed venue.");
  if(actor==="ludmila"&&character.place==="ludmila")return wait("chat","Social evening at the club.");
  if(actor==="max"&&character.place==="max")return wait("work","Ordinary bar duty.");
  return deliberate("Evening plans are personal: allow a change of destination, social encounter or a rest.");
 }
 if(morning&&actor==="natasha"){
  if(character.place!=="rotas")return toward(input,"rotas","A routine trip toward the loft; no letter or acceptance asserted.");
  return wait("studio-session","Begin a normal studio morning, including checking the physical desk.");
 }
 if(actor==="marty"&&!morning)return wait("deliver","Ordinary delivery occupation; no parcel delivery claimed.");
 if(actor==="marie-jeanne"&&!morning&&character.place==="rotas")return wait("tea-break","A midday pause in Rotas.");
 if(character.place!==anchor.place)return toward(input,anchor.place,"A normal trip toward the familiar place.");
 return wait(anchor.occupation,"Ordinary activity at a confirmed place.");
}
