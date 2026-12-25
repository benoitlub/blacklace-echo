import { FRUNCH, missionContext, projectMission, validateNarrativeChoice, type NarrativeContext } from "./narrative-missions";
import { loadMission } from "./narrative-persistence";
import { appendCycle, loadSession } from "./persistence";
import type { D1Database } from "./persistence";
import { CONNECTIONS, runCycle, occupationsFor } from "./world-core";
import type { ProposedAction, WorldState } from "./world-core";
import { residencePressure, rhythmChoices, type ResidencePressure } from "./resident-rhythm";

/** Boundary for an actual Octopus decision service. No scripted or local fallback. */
export type DecisionRequest = {
  sessionId: string;
  cycle: number;
  state: WorldState;
  allowedActions: readonly ProposedAction[];
  residence?: ResidencePressure;
  narrative?: NarrativeContext;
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
  actorId: string,
  decide: DecisionExecutor,
  narrativeEnabled = false,
): Promise<CommittedCycle> {
  if (!sessionId.trim()) throw new Error("Session ID required");
  const session = await loadSession(db, sessionId);
  if (!session) throw new Error("Session not found");
  const residence = residencePressure(session.state, actorId, session.decisions);
  const allowedActions = rhythmChoices(allowedActionsFor(session.state, actorId), session.state, actorId, residence);
  const mission = narrativeEnabled ? await loadMission(db,sessionId) : null;
  const canEngage=allowedActions.some(a=>a.kind==="wait"&&(!a.occupation||a.occupation===session.state.characters[actorId]?.occupation));
  const narrative = mission&&canEngage ? missionContext(FRUNCH,mission,session,actorId) : undefined;
  let decision = await decide({
    sessionId,
    cycle: session.state.cycle + 1,
    state: session.state,
    allowedActions,
    residence,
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
  if(narrative)try{choice=validateNarrativeChoice(narrative,decision.narrativeChoice,decision.action,session);}catch{/* no narrative decision */}
  const result = runCycle(session.state, [decision.action]);
  await appendCycle(db, sessionId, session.state.cycle, result.events, { operationId: decision.operationId, source: decision.source, actorId, action: decision.action }, choice ? {missionId:FRUNCH.id,choice} : undefined);
  const persisted = await loadSession(db, sessionId);
  if (!persisted || persisted.state.cycle !== result.state.cycle ||
      JSON.stringify(persisted.state) !== JSON.stringify(result.state)) {
    throw new Error("Persisted cycle verification failed");
  }
  const provenance = persisted.decisions.find(item => item.cycle === result.state.cycle);
  if (!provenance || provenance.operationId !== decision.operationId || provenance.actorId !== actorId ||
      JSON.stringify(provenance.action) !== JSON.stringify(decision.action)) throw new Error("Persisted provenance verification failed");
  if(choice){
    const saved=await loadMission(db,sessionId);
    if(!saved||!saved.entries.some(e=>e.cycle===result.state.cycle&&e.actor===actorId&&e.operationId===decision.operationId&&e.choice===choice))throw new Error("Persisted narrative verification failed");
    projectMission(FRUNCH,saved,persisted);
  }
  return { sessionId, state: persisted.state, events: result.events, operationId: provenance.operationId, source: provenance.source, recordedAt: provenance.recordedAt };
}
