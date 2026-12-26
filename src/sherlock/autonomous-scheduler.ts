import type {D1Database} from "./persistence";

const MIN_GAP_MS=45*60*1000;
const HEALTH="https://publisher.internal/api/adapter/health";
type Proof={cycle:number;operationId:string;recordedAt:number};
type DecisionRow={cycle:number;operation_id:string;source:string;actor_id:string;action_json:string;recorded_at:string};
function timestamp(value:string):number {
 return Date.parse(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(value)?value.replace(" ","T")+"Z":value);
}
/** Indexed latest decision and its same-cycle events only; never replay the archive here. */
export async function latestProof(db:D1Database,sessionId:string):Promise<Proof>{
 const decision=await db.prepare("SELECT cycle, operation_id, source, actor_id, action_json, recorded_at FROM sherlock_cycle_decisions WHERE session_id=? ORDER BY cycle DESC LIMIT 1").bind(sessionId).first<DecisionRow>();
 if(!decision||decision.source!=="octopus"||!decision.operation_id||!Number.isSafeInteger(decision.cycle)||!Number.isFinite(timestamp(decision.recorded_at)))throw new Error("Missing verified latest decision");
 const latest=await db.prepare("SELECT cycle FROM sherlock_events WHERE session_id=? ORDER BY cycle DESC LIMIT 1").bind(sessionId).first<{cycle:number}>();
 if(latest?.cycle!==decision.cycle)throw new Error("Latest event/decision mismatch");
 const a=JSON.parse(decision.action_json);
 const {results}=await db.prepare("SELECT event_json FROM sherlock_events WHERE session_id=? AND cycle=? ORDER BY position ASC").bind(sessionId,decision.cycle).all<{event_json:string}>();
 const events=results.map(r=>JSON.parse(r.event_json));
 if(a.actor!==decision.actor_id||events[0]?.type!=="cycle.started"||!events.some(e=>e.cycle===decision.cycle&&e.actor===a.actor&&((a.kind==="wait"&&e.type==="character.waited"&&e.occupation===a.occupation)||(a.kind==="move"&&e.type==="character.moved"&&e.to===a.to))))throw new Error("Missing matching verified event");
 return {cycle:decision.cycle,operationId:decision.operation_id,recordedAt:timestamp(decision.recorded_at)};
}
export type TickResult={status:"recent"|"held"|"advanced";cycle:number};
/** Use an explicitly bound Publisher health fetch; no model execution. */
export async function verifyApprovedProvider(fetcher:typeof fetch):Promise<void>{
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),15000);
 let providerResponse:Response;
 try { providerResponse=await fetcher(HEALTH,{signal:controller.signal}); }
 finally { clearTimeout(timeout); }
 if(!providerResponse.ok)throw new Error("Configured provider unavailable; held until tomorrow UTC");
 const provider=await providerResponse.json() as {adapterId?:string;textProducerConfigured?:boolean;textProvider?:string};
 if(provider.adapterId!=="publisher"||provider.textProducerConfigured!==true||provider.textProvider!=="google-gemini")throw new Error("Approved provider unavailable; held until tomorrow UTC");
}
export async function runAutonomousTick(options:{
 db:D1Database;sessionId:string;now?:number;fetcher:typeof fetch;execute:()=>Promise<Response>
}):Promise<TickResult>{
 const {db,sessionId,execute,now=Date.now(),fetcher}=options;
 const before=await latestProof(db,sessionId);
 if(now-before.recordedAt<MIN_GAP_MS)return {status:"recent",cycle:before.cycle};
 const day=new Date(now).toISOString().slice(0,10),token=crypto.randomUUID();
 // SQLite unique key and conditional UPSERT atomically serialize invocations. Claim
 // holds the day even if the worker crashes after calling the model.
 const claimed=await db.prepare(`INSERT INTO sherlock_autonomous_scheduler(session_id,last_attempt_ms,attempt_id,held_utc_day,stage)
 VALUES(?,?,?,?,'provider') ON CONFLICT(session_id) DO UPDATE SET last_attempt_ms=excluded.last_attempt_ms,attempt_id=excluded.attempt_id,held_utc_day=excluded.held_utc_day,stage='provider'
 WHERE sherlock_autonomous_scheduler.last_attempt_ms<=? AND (sherlock_autonomous_scheduler.held_utc_day IS NULL OR sherlock_autonomous_scheduler.held_utc_day<>?)
 RETURNING attempt_id`).bind(sessionId,now,token,day,now-MIN_GAP_MS,day).first<{attempt_id:string}>();
 if(claimed?.attempt_id!==token)return {status:"held",cycle:before.cycle};
 const mark=async(stage:string)=>{await db.prepare("UPDATE sherlock_autonomous_scheduler SET stage=? WHERE session_id=? AND attempt_id=?").bind(stage,sessionId,token).run();};
 const release=async(stage:string)=>{await db.prepare("UPDATE sherlock_autonomous_scheduler SET held_utc_day=NULL,stage=? WHERE session_id=? AND attempt_id=?").bind(stage,sessionId,token).run();};
 await verifyApprovedProvider(fetcher);
 await mark('preflight');
 const justBefore=await latestProof(db,sessionId);
 if(justBefore.cycle!==before.cycle||now-justBefore.recordedAt<MIN_GAP_MS){await release('recent');return {status:"recent",cycle:justBefore.cycle};}
 await mark('cycle');
 const response=await execute(); // exactly one authenticated, internal world-cycle call
 if(!response.ok)throw new Error("Cycle response unsuccessful; held until tomorrow UTC");
 await mark('proof');
 const result=await response.json() as {state?:{cycle?:number};operationId?:string;source?:string};
 const after=await latestProof(db,sessionId);
 if(after.cycle!==before.cycle+1||result.state?.cycle!==after.cycle||result.source!=="octopus"||result.operationId!==after.operationId)throw new Error("Persisted cycle verification failed; held until tomorrow UTC");
 await release('complete');
 return {status:"advanced",cycle:after.cycle};
}
