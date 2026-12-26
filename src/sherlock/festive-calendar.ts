import { getAnnouncement } from "../../public/blacklace-events.mjs";
import { CONNECTIONS, type PlaceId, type ProposedAction } from "./world-core";

/** Owner-approved division of responsibilities, not proof of any completed act. */
export const FESTIVAL_ROLES = {
  official: {
    organizer:"Maire Révennes",
    coordination:"Marie-Jeanne (MJ)",
    communication:"Natasha",
  },
  unofficial:{
    initiator:"Ludmila",
    music:"Nikolas",
    rituals:"Slobodane",
    surprises:"Lolo",
  },
  reporting:"Marty, both official and informal celebrations",
  source:"https://github.com/benoitlub/blacklace-echo/issues/217#issuecomment-8090563402",
  status:"responsibility-context",
} as const;

export const FESTIVAL_GUIDANCE =
  "The official calendar and suggested roles are shared context, not orders or evidence of attendance. " +
  "A resident may prepare, decline, be late, rest, visit or talk about the event. " +
  "Consider the time and real route before making a choice; use only offered actions. " +
  "Never teleport, claim a role was fulfilled, claim anyone attended, invent a new event or reveal unpublished surprises. " +
  "After an event ends, do not claim firsthand knowledge without independently persisted attendance evidence.";

type Slot={id:string;startMs:number;endMs:number;timeLabel:string;label:string};
type PublishedAnnouncement={title:string;dayLabel:string;venue:string;slots:Slot[];carnival?:Slot};
type CalendarEvent=Slot & {destination:PlaceId,placeLabel:string};

function minimumMoves(from:PlaceId,to:PlaceId):number|null{
  const queue:[PlaceId,number][]=[[from,0]],seen=new Set<PlaceId>();
  while(queue.length){
    const [place,moves]=queue.shift()!;
    if(seen.has(place))continue;
    if(place===to)return moves;
    seen.add(place);
    for(const next of CONNECTIONS[place]??[])if(!seen.has(next))queue.push([next,moves+1]);
  }
  return null;
}

/** Never duplicate the calendar's dates or create a synthetic attendance record. */
export function festivalContext(now=Date.now(),actorPlace?:PlaceId,allowedActions:readonly ProposedAction[]=[]){
  const announced=getAnnouncement(now) as PublishedAnnouncement|null;
  const events:CalendarEvent[]=announced?[
    ...(announced.carnival?[{...announced.carnival,destination:"rotas" as const,placeLabel:"Rotas"}]:[]),
    ...announced.slots.map(slot=>({...slot,destination:"max" as const,placeLabel:announced.venue})),
  ]:[];
  return {roles:FESTIVAL_ROLES,
    agenda:events.sort((a,b)=>a.startMs-b.startMs).map(event=>{
      const distance=actorPlace?minimumMoves(actorPlace,event.destination):null;
      const destinations=actorPlace&&distance!==null&&distance>0?
        allowedActions.filter((action):action is Extract<ProposedAction,{kind:"move"}>=>action.kind==="move")
          .filter(action=>minimumMoves(action.to,event.destination)===distance-1).map(action=>action.to):[];
      return {id:event.id,title:event.label,place:event.destination,placeLabel:event.placeLabel,
        startsAt:new Date(event.startMs).toISOString(),endsAt:new Date(event.endMs).toISOString(),
        localTime:event.timeLabel,timeZone:"Europe/Paris",phase:now<event.startMs?"announced":"in-progress",
        ...(actorPlace?{minimumMoveDecisions:distance,possibleNextDestinations:destinations}:{}),
      };
    }),
    guidance:FESTIVAL_GUIDANCE,
  };
}
