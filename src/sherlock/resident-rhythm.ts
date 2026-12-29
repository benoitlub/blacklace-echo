/** Residence pressure is based on the resident's own committed choices, never
 * the number of global cycles or a visitor's identity. It shapes choices; it
 * does not choose a route, generate an event, or pretend to be Octopus. */
import type { DecisionProvenance } from "./persistence";
import type { PlaceId, ProposedAction, WorldState } from "./world-core";

const ANCHORS: Readonly<Record<string, readonly PlaceId[]>> = {
  "marie-jeanne": ["port"], natasha: ["rotas"], marty: ["rotas"],
  max: ["max"], ludmila: ["ludmila"], lolo: ["institute"],
  nikolas: ["institute"], slobodane: ["sator", "reboot"],
};
export type ResidencePressure = {
  ownWaits: number;
  elapsedHours: number | null;
  anchor: boolean;
  reason: "fresh" | "curiosity" | "change-activity" | "leave-visit";
};
function parseRecordedAt(s: string): number | null {
  // D1 CURRENT_TIMESTAMP is UTC, without a timezone suffix.
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(s) ? s.replace(" ", "T") + "Z" : s;
  const time = Date.parse(iso);
  return Number.isFinite(time) ? time : null;
}
export function residencePressure(state: WorldState, actorId: string,
  decisions: readonly DecisionProvenance[], now: Date = new Date()): ResidencePressure {
  const actor = state.characters[actorId];
  if (!actor) throw new Error("Unknown character");
  const own = decisions.filter(d => d.actorId === actorId && d.action.actor === actorId && d.cycle <= state.cycle)
    .sort((a,b) => b.cycle - a.cycle);
  let ownWaits = 0;
  let enteredAt: number | null = null;
  for (const decision of own) {
    if (decision.action.kind === "move") {
      if (decision.action.to === actor.place) enteredAt = parseRecordedAt(decision.recordedAt) ?? enteredAt;
      break;
    }
    ownWaits++;
    enteredAt = parseRecordedAt(decision.recordedAt) ?? enteredAt;
  }
  const elapsedHours = enteredAt === null ? null : Math.max(0, (now.getTime() - enteredAt) / 3600000);
  const anchor = (ANCHORS[actorId] ?? []).includes(actor.place);
  // A nap has its own clock, independent of how long the visit lasted.
  // Never interrupt a recent nap just because the resident arrived yesterday.
  const restDecision = own.find(d => d.cycle === actor.occupationSince &&
    d.action.kind === "wait" && d.action.occupation === "rest");
  const restStarted = restDecision ? parseRecordedAt(restDecision.recordedAt) : null;
  const restHours = restStarted === null ? null : Math.max(0, (now.getTime() - restStarted) / 3600000);
  const recentRest = actor.occupation === "rest" && restHours !== null && restHours < (anchor ? 10 : 2);
  // A genuine long assignment at the person's own place is legitimate.
  const fulfillingDuty = anchor && actor.occupation !== undefined &&
    ["work","studio-session","welcome","harbor-watch","meditate","dj"].includes(actor.occupation);
  const overdue = (ownWaits >= 3 && (elapsedHours === null || elapsedHours >= 2)) || (ownWaits >= 2 && elapsedHours !== null && elapsedHours >= 8);
  const reason = recentRest ? "fresh" : overdue && !anchor ? "leave-visit"
    : overdue && !fulfillingDuty ? "change-activity"
    : ownWaits >= 1 && !fulfillingDuty ? "curiosity" : "fresh";
  return { ownWaits, elapsedHours, anchor, reason };
}
export function rhythmChoices(actions: readonly ProposedAction[], state: WorldState, actorId: string,
  pressure: ResidencePressure): ProposedAction[] {
  const moves = actions.filter(a => a.kind === "move");
  if (pressure.reason === "leave-visit" && moves.length) return moves;
  if (pressure.reason === "change-activity") {
    const occupation = state.characters[actorId]?.occupation;
    const alternatives = actions.filter(a => a.kind === "move" || (a.kind === "wait" && a.occupation !== undefined &&
      a.occupation !== occupation));
    if (alternatives.length) return alternatives;
  }
  if (pressure.reason === "curiosity") return [...moves, ...actions.filter(a => a.kind === "wait")];
  return [...actions];
}

/** A suggestion, never a filter. Protect sleep, home duties and ongoing gatherings. */
export function quieterExits(state:WorldState,actorId:string,actions:readonly ProposedAction[],
  gathering:boolean):PlaceId[] {
  const actor=state.characters[actorId];
  if(!actor || gathering || actor.occupation==="rest" || ANCHORS[actorId]?.includes(actor.place))return [];
  const residents=Object.values(state.characters);
  const count=(place:PlaceId)=>residents.filter(r=>r.place===place).length;
  if(count(actor.place)<Math.max(4,Math.ceil(residents.length*0.75)))return [];
  const homes=ANCHORS[actorId]??[];
  return actions.flatMap(a=>a.actor===actorId&&a.kind==="move"&&count(a.to)<=1?[a.to]:[])
    .sort((a,b)=>Number(homes.includes(b))-Number(homes.includes(a))||count(a)-count(b));
}
