import { FRUNCH, missionContext, projectMission, validateNarrativeChoice, type NarrativeContext } from "./narrative-missions";
import { COMIC_MISSION_ID, comicContext, validateComicChoice, loadComicRecord, type ComicContext } from "./comic-incidents";
import type { MissionRecord } from "./narrative-missions";
import { loadMission } from "./narrative-persistence";
import { appendCycle, loadDecisionSession, verifyCommittedCycle } from "./persistence";
import type { D1Database } from "./persistence";
import { CONNECTIONS, runCycle, occupationsFor } from "./world-core";
import type { ProposedAction, WorldState } from "./world-core";
import { residencePressure, rhythmChoices, type ResidencePressure } from "./resident-rhythm";
import { encounterMemories, selectActiveMemories, type EncounterMemory } from "./social-memory";
import {loadRecentDialogues} from "./dialogue-persistence";
import {selectMeaningfulDialogues,type MeaningfulMemory} from "./meaningful-memory";

/** Boundary for an actual Octopus decision service. No scripted or local fallback. */
export type DecisionRequest = {
  sessionId: string;
  cycle: number;
  state: WorldState;
  allowedActions: readonly ProposedAction[];
  residence?: ResidencePressure;
  socialMemory?: readonly Pick<EncounterMemory,"cycle"|"participants">[];
  meaningfulMemory?:readonly MeaningfulMemory[];
  narrative?: NarrativeContext|ComicContext;
};
export type DecisionResult = {
  action: ProposedAction;
  narrativeChoice?: string | null;
  operationId: string;
  source: "octopus";
};
export type DecisionExecutor = (request: DecisionRequest) => Promise<DecisionResult>;

export type CommittedCycle = {
  sessionId: string;
  state: WorldState;
  events: ReturnType<typeof runCycle>["events"];
  operationId: string;
  source: "octopus";
  recordedAt: string;
};

export function allowedActionsFor(state: WorldState, actorId: string): ProposedAction[] {
  const actor = state.characters[actorId];
  if (!actor) throw new Error("Unknown character");
  return [
    { actor: actorId, kind: "wait" },
    ...occupationsFor(actorId,actor.place).map(occupation=>({actor:actorId,kind:"wait" as const,occupation})),
    ...CONNECTIONS[actor.place].map((to) => ({ actor: actorId, kind: "move" as const, to })),
  ];
}

/** One real decision, validated and persisted. Requires a caller-provided live executor and D1. */
export async function commitOctopusCycle(
  db: D1Database,
  sessionId: string,
  requestedActorId: string | undefined,
  decide: DecisionExecutor,
  narrativeEnabled = false,
  comicEnabled = false,
  beforeAppend?: () => Promise<void>,
): Promise<CommittedCycle> {
  if (!sessionId.trim()) throw new Error("Session ID required");
  const loaded = await loadDecisionSession(db, sessionId);
  if (!loaded) throw new Error("Session not found");
  const {session,prepared}=loaded;
  const actors=Object.keys(session.state.characters).sort();
  const actorId=requestedActorId??actors[session.state.cycle%actors.length];
  if(!actorId)throw new Error("No resident available");
  const residence = residencePressure(session.state, actorId, session.decisions);
  const allowedActions = rhythmChoices(allowedActionsFor(session.state, actorId), session.state, actorId, residence);
  const canEngage=allowedActions.some(a=>a.kind==="wait"&&(!a.occupation||a.occupation===session.state.characters[actorId]?.occupation));
  // Frunch is addressed to its actual recipients; ordinary turns of other
  // inhabitants should not reload and reconstruct this unrelated mission.
  const mission = narrativeEnabled&&canEngage&&FRUNCH.roles.some(role=>role.actor===actorId) ? await loadMission(db,sessionId) : null;
  const frunchContext = mission&&canEngage ? missionContext(FRUNCH,mission,session,actorId) : undefined;
  let comicRecord:MissionRecord|null=null, comic:ComicContext|undefined;
  if(comicEnabled&&canEngage&&!frunchContext){
    try{comicRecord=await loadComicRecord(db,sessionId);comic=comicContext(session,comicRecord,actorId);}
    catch{/* No optional incident if the ledger is unavailable; ordinary choices continue. */}
  }
  const narrative=frunchContext??comic;
  const encounters=encounterMemories(session.events);
  const socialMemory=selectActiveMemories(encounters,[actorId],session.state.cycle+1).map(({cycle,participants})=>({cycle,participants}));
  let meaningfulMemory:MeaningfulMemory[]=[];
  try{meaningfulMemory=selectMeaningfulDialogues(await loadRecentDialogues(db,sessionId,session.state.cycle+1),encounters,[actorId],session.state.cycle+1);}catch{/* Optional memory unavailable; no fabricated memories. */}
  let decision = await decide({
    sessionId,
    cycle: session.state.cycle + 1,
    state: session.state,
    allowedActions,
    residence,
    socialMemory,meaningfulMemory,
    ...(narrative ? {narrative} : {}),
  });
  if (decision.source !== "octopus" || !decision.operationId?.trim()) {
    throw new Error("Unverified Octopus decision");
  }
  const permitted = (action: ProposedAction) => allowedActions.some(candidate =>
    candidate.actor === action.actor &&
    candidate.kind === action.kind &&
    ((candidate.kind === "wait" && action.kind === "wait" && candidate.occupation === action.occupation) || (candidate.kind === "move" && action.kind === "move" && candidate.to === action.to))
  );
  // A model may return a plausible but forbidden move. Ask Octopus once more;
  // never substitute a scripted action or bypass the authoritative rules.
  if (!permitted(decision.action)) {
    decision = await decide({
      sessionId,
      cycle: session.state.cycle + 1,
      state: session.state,
      allowedActions,
      residence,
      socialMemory,meaningfulMemory,
      ...(narrative ? {narrative} : {}),
    });
    if (decision.source !== "octopus" || !decision.operationId?.trim())
      throw new Error("Unverified Octopus decision");
  }
  if (!permitted(decision.action)) {
    const proposed = decision.action;
    const allowed = allowedActions.map(action => action.kind === "wait" ? "wait" : `move:${action.to}`);
    throw new Error(`Decision is not an allowed action (expected actor=${actorId}, proposed actor=${proposed.actor}, kind=${proposed.kind}${proposed.kind === "move" ? `, to=${proposed.to}` : ""}; allowed=${allowed.join(",")})`);
  }
  let choice:string|undefined;
  // The optional story cannot derail a separately valid ordinary world choice.
  // An invalid sidecar gets no ledger/provenance, never a substitute choice.
  if(frunchContext)try{choice=validateNarrativeChoice(frunchContext,decision.narrativeChoice,decision.action,session);}catch{/* no narrative decision */}
  if(comic)choice=validateComicChoice(comic,decision.narrativeChoice,decision.action,session);
  const result = runCycle(session.state, [decision.action]);
  const commit={operationId:decision.operationId,source:decision.source,actorId,action:decision.action};
  // No world event or decision has been written before this boundary.
  if(beforeAppend)await beforeAppend();
  const committedState=await appendCycle(db,sessionId,session.state.cycle,result.events,commit,choice ? {missionId:comic?COMIC_MISSION_ID:FRUNCH.id,choice,...(comic&&!comicRecord?{offeredAtCycle:session.state.cycle}:{})} : undefined,prepared);
  if(JSON.stringify(committedState)!==JSON.stringify(result.state))throw new Error("Persisted cycle verification failed");
  const provenance=await verifyCommittedCycle(db,sessionId,result.events,commit);
  // Preserve the full logical session for narrative validation; the old verified
  // history plus the exactly re-read new batch is equivalent to another replay.
  const persisted={initial:session.initial,events:[...session.events,...result.events],state:committedState,decisions:[...session.decisions,provenance]};
  if(choice&&comic){
    const saved=await loadComicRecord(db,sessionId);
    if(!saved||!saved.entries.some(e=>e.cycle===result.state.cycle&&e.actor===actorId&&e.operationId===decision.operationId&&e.choice===choice))throw new Error("Persisted comic decision verification failed");
  }else if(choice){
    const saved=await loadMission(db,sessionId);
    if(!saved||!saved.entries.some(e=>e.cycle===result.state.cycle&&e.actor===actorId&&e.operationId===decision.operationId&&e.choice===choice))throw new Error("Persisted narrative verification failed");
    projectMission(FRUNCH,saved,persisted);
  }
  return { sessionId, state: persisted.state, events: result.events, operationId: provenance.operationId, source: provenance.source, recordedAt: provenance.recordedAt };
}

