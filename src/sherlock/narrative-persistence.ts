import type { D1Database, PersistedSession } from "./persistence";
import { FRUNCH, projectMission, type MissionRecord, type NarrativeMission } from "./narrative-missions";

export async function loadMission(db:D1Database,sessionId:string,definition:NarrativeMission=FRUNCH):Promise<MissionRecord|null>{
 const row=await db.prepare("SELECT offered_cycle FROM sherlock_narrative_offers WHERE session_id=? AND mission_id=?").bind(sessionId,definition.id).first<{offered_cycle:number}>();
 if(!row)return null;
 const choices=await db.prepare("SELECT cycle, actor_id, operation_id, choice FROM sherlock_narrative_choices WHERE session_id=? AND mission_id=? ORDER BY cycle").bind(sessionId,definition.id).all<{cycle:number;actor_id:string;operation_id:string;choice:string}>();
 return {offeredAtCycle:row.offered_cycle,entries:choices.results.map(c=>({cycle:c.cycle,actor:c.actor_id,operationId:c.operation_id,choice:c.choice}))};
}
/** Authenticated operator action; idempotent and not a resident decision. */
export async function offerMission(db:D1Database,sessionId:string,session:PersistedSession, definition:NarrativeMission=FRUNCH){
 await db.prepare("INSERT INTO sherlock_narrative_offers(session_id,mission_id,offered_cycle) VALUES(?,?,?) ON CONFLICT(session_id,mission_id) DO NOTHING").bind(sessionId,definition.id,session.state.cycle).run();
 const record=await loadMission(db,sessionId,definition);
 if(!record)throw new Error("Offer verification failed");
 return record;
}
export function missionReport(record:MissionRecord,session:PersistedSession,definition:NarrativeMission=FRUNCH){
 const progress=projectMission(definition,record,session);
 const preparedBrief=progress.ready&&progress.concept?{id:definition.id+":"+record.offeredAtCycle+":"+record.entries[record.entries.length-1]?.cycle,fictional:true,sponsor:definition.sponsor,brief:definition.brief,signature:definition.signature,concept:progress.concept,actors:definition.roles.map(r=>r.actor),targets:progress.handoffs}:null;
 return {mission:definition,record,progress,preparedBrief,offerSource:"authored-fiction",delivery:"physical-letter-fiction",handoffDispatched:false,blocked:definition.roles.filter(r=>!r.receipt&&!(definition.relay?.recipient===r.actor&&progress.relay.received)).map(r=>({actor:r.actor,reason:definition.relay?.recipient===r.actor?(progress.relay.declinedCycle!==undefined?"Remise physique refusée; aucune décision de contrat.":"Studio exact non rattaché; remise en main propre volontaire possible au prochain rendez-vous attesté."):"Studio exact non rattaché au graphe Sherlock; présence non vérifiable."}))};
}
