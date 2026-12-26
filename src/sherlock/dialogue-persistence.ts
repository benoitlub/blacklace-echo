import type { D1Database } from "./persistence";
import type { DialogueProposal } from "./dialogue";
import { validateDialogue } from "./dialogue";
import { encounterMemories } from "./social-memory";
import type { WorldEvent } from "./world-core";

export type StoredDialogue = {
  encounterId: string;
  cycle: number;
  operationId: string;
  source: "octopus";
  dialogue: DialogueProposal;
  recordedAt: string;
};

type DialogueRow = {
  encounter_id: string;
  cycle: number;
  operation_id: string;
  source: "octopus";
  dialogue_json: string;
  recorded_at: string;
};

export async function loadDialogues(db: D1Database, sessionId: string): Promise<StoredDialogue[]> {
  const rows = await db.prepare(
    "SELECT encounter_id, cycle, operation_id, source, dialogue_json, recorded_at FROM sherlock_dialogues WHERE session_id = ? ORDER BY cycle ASC, encounter_id ASC"
  ).bind(sessionId).all<DialogueRow>();
  return rows.results.map(row => ({
    encounterId: row.encounter_id,
    cycle: row.cycle,
    operationId: row.operation_id,
    source: row.source,
    dialogue: JSON.parse(row.dialogue_json) as DialogueProposal,
    recordedAt: row.recorded_at,
  }));
}

/** Persist only an encounter actually present in this session's event log.
 * Primary key guarantees at most one canonical conversation per encounter. */
export async function appendDialogue(
  db: D1Database,
  sessionId: string,
  events: readonly WorldEvent[],
  proposal: DialogueProposal,
  provenance: { operationId: string; source: "octopus" },
): Promise<void> {
  if (!sessionId.trim() || !provenance.operationId.trim() || provenance.source !== "octopus")
    throw new Error("Invalid dialogue provenance");
  const encounter = encounterMemories(events).find(item => item.id === proposal.encounterId);
  if (!encounter) throw new Error("Unknown dialogue encounter");
  validateDialogue(encounter, proposal);
  await db.batch([db.prepare(
    "INSERT INTO sherlock_dialogues (session_id, encounter_id, cycle, operation_id, source, dialogue_json) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(sessionId, encounter.id, encounter.cycle, provenance.operationId, provenance.source, JSON.stringify(proposal))]);
}


/** Only recent, actually persisted encounters can start a new conversation.
 * Do not replay old unfilled conversations after a long interruption.
 * Uses the (session_id, cycle, position) index and the dialogue primary key. */
const RECENT_DIALOGUE_CYCLES=8;
export async function newestPendingEncounter(db:D1Database,sessionId:string,currentCycle:number):Promise<WorldEvent|null>{
  const row=await db.prepare("SELECT e.event_json FROM sherlock_events e WHERE e.session_id=? AND e.cycle BETWEEN ? AND ? AND json_extract(e.event_json,'$.type')='characters.met' AND NOT EXISTS (SELECT 1 FROM sherlock_dialogues d WHERE d.session_id=e.session_id AND d.encounter_id=e.event_id) ORDER BY e.cycle DESC,e.position ASC LIMIT 1")
    .bind(sessionId,Math.max(1,currentCycle-RECENT_DIALOGUE_CYCLES+1),currentCycle).first<{event_json:string}>();
  if(!row)return null;
  const event=JSON.parse(row.event_json) as WorldEvent;
  return event.type==="characters.met"?event:null;
}

/** Bounded source for actual resident conversations, never visitor dialogue. */
export async function loadRecentDialogues(db:D1Database,sessionId:string,beforeCycle:number):Promise<StoredDialogue[]>{
  const rows=await db.prepare("SELECT encounter_id, cycle, operation_id, source, dialogue_json, recorded_at FROM sherlock_dialogues WHERE session_id=? AND cycle<? ORDER BY cycle DESC, encounter_id DESC LIMIT 32").bind(sessionId,beforeCycle).all<DialogueRow>();
  const result:StoredDialogue[]=[];
  for(const row of rows.results){
    try{result.push({encounterId:row.encounter_id,cycle:row.cycle,operationId:row.operation_id,source:row.source,dialogue:JSON.parse(row.dialogue_json) as DialogueProposal,recordedAt:row.recorded_at});}catch{/* corrupt record cannot become memory */}
  }
  return result;
}
