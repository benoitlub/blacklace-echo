import { postalDecisionSupport } from "./postal-decision-support";
import { festivalContext } from "./festive-calendar";
import type { DecisionExecutor, DecisionResult } from "./octopus-cycle";
import { PLACES, worldSignals } from "./world-core";
import type { PlaceId, ProposedAction, Occupation } from "./world-core";

const CHARACTER_DRIVES: Record<string, string> = {
  "marie-jeanne": "Curieuse et indépendante, hôtesse du port; accueille les voyageurs, surveille les arrivées, échange les nouvelles avec Marty et Natasha, prend ses pauses à Rotas. Préfère vérifier par elle-même.",
  natasha: "Analytique et attentive aux signaux; cherche les anomalies, les informations et les systèmes à comprendre.",
  marty: "Sociable et mobile; aime rejoindre les lieux animés et voir ce que fabriquent les autres.",
  slobodane: "Terrien et contemplatif; privilégie les lieux calmes, naturels et les observations patientes.",
  lolo: "Expérimentateur; attiré par l'Institut, les phénomènes techniques et les choses à tester.",
  nikolas: "Musicien et DJ, attiré par les symboles et les traces. La Fournaise (café musical en périphérie de Rotas) est son repaire, distinct du cratère du Feuch où il anime les grandes fêtes. Le café n’est pas encore une destination autorisée; ne l’assimile jamais au nœud fournaise.",
  ludmila: "Hôte du Club; attentive aux rencontres, à l'ambiance et aux mouvements autour de Ludmila.",
  birdy: "Optimiste, curieuse et un peu naïve; tient le café du sentier, observe les oiseaux, aime les jours-manche. Peut quitter sa terrasse et revient selon ses envies.",
  pepin: "Chaleureux et comique, seul employé de Feuch Rolls; prend plaisir à ses expériences entièrement fictives, discute des flacons et se repose librement.",
  "ten-net": "Artisan tatoueur; s’intéresse aux motifs fluorescents et au jeu de la lumière. Le salon n’est pas encore une destination autorisée. Peut rencontrer les habitants à Rotas et circuler librement.",
  max: "Indépendant et pragmatique; surveille son territoire mais se déplace lorsqu'une curiosité ou une rencontre l'appelle.",
};

export type OctopusHttpConfig = {
  endpoint: string;
  fetcher?: typeof fetch;
  authorization?: string;
};

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function parseDecision(value: unknown): ProposedAction {
  if (!record(value) || typeof value.actor !== "string") throw new Error("Invalid Octopus action");
  if(value.kind==="wait" && typeof value.occupation==="string" && Object.keys(value).every(k=>["actor","kind","occupation"].includes(k))) return {actor:value.actor,kind:"wait",occupation:value.occupation as Occupation};
  if (value.kind === "wait" && Object.keys(value).every(k => k === "actor" || k === "kind"))
    return { actor: value.actor, kind: "wait" };
  if (value.kind === "move" && typeof value.to === "string" && PLACES.includes(value.to as PlaceId) &&
      Object.keys(value).every(k => k === "actor" || k === "kind" || k === "to"))
    return { actor: value.actor, kind: "move", to: value.to as PlaceId };
  throw new Error("Invalid Octopus action shape");
}
function decodeOutput(output: unknown, narrativeOffered:boolean): {action:ProposedAction;narrativeChoice?:string|null} {
  if (!record(output)) throw new Error("Octopus output missing");
  let candidate: unknown = output.action ?? output.decision;
  if (candidate === undefined && typeof output.text === "string") {
    const stripped = output.text.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "");
    try { candidate = JSON.parse(stripped); } catch { throw new Error("Octopus decision is not valid JSON"); }
  }
  const choice = narrativeOffered ? (record(candidate) && "action" in candidate ? candidate.narrativeChoice : output.narrativeChoice) : undefined;
  // Optional malformed narrative output never invalidates a verified core action.
  const sidecar=choice===null||typeof choice==="string"?choice:undefined;
  if (record(candidate) && "action" in candidate) candidate = candidate.action;
  return {action:parseDecision(candidate),...(sidecar===undefined?{}:{narrativeChoice:sidecar as string|null})};
}

/** Calls the existing Octopus POST /mission contract; rejects incomplete or unverifiable responses. */
export function createOctopusHttpExecutor(config: OctopusHttpConfig): DecisionExecutor {
  const url = new URL(config.endpoint);
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
    throw new Error("Octopus endpoint must use HTTPS");
  if (url.pathname.replace(/\/$/, "") !== "/mission") throw new Error("Expected Octopus /mission endpoint");
  const send = config.fetcher ?? fetch;
  return async (request): Promise<DecisionResult> => {
    const operationId = crypto.randomUUID();
    const actorId = request.allowedActions[0]?.actor;
    const actorPlace = actorId ? request.state.characters[actorId]?.place : undefined;
    const publicState = { cycle: request.state.cycle, characters: request.state.characters };
    const localSignals = worldSignals(request.state)
      .filter(signal => actorPlace && (signal.place === actorPlace || request.state.hidden[signal.source]?.influence?.includes(actorPlace)))
      .map(signal => signal.observable
        ? { place: signal.place, intensity: signal.intensity, trace: signal.trace }
        : { place: signal.place, intensity: signal.intensity, trace: "unexplained local anomaly" });
    const festivities=festivalContext(Date.now(),actorPlace,request.allowedActions);
    const postal=postalDecisionSupport(request);
    const hour = Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Paris",hour:"2-digit",hourCycle:"h23"}).format(new Date()));
    const period = hour < 6 ? "late night" : hour < 11 ? "morning" : hour < 18 ? "day" : hour < 22 ? "evening" : "night";
    const rhythms: Record<string,string> = {
      natasha: "Morning port and village; afternoon coast and social encounters; evening Max or Ludmila. Strong observable anomalies may attract her toward SATOR or other signal locations. She may also rest. Collect island news and, in Rotas, use studio-session when actually editing or recording at the loft; a generic broadcast is not proof of studio location.",
      marty: "Daytime deliveries and encounters across the island; evening stories and filming; unusual signals may attract him to SATOR or Reboot.",
      slobodane: "Morning quiet nature; afternoon SATOR or Reboot; evening contemplation. Avoid crowds when possible.",
      nikolas: "Daytime experiments at Institute; evening music at Max or Ludmila; late-night unusual signals may attract him toward the volcanic crater of Feuch (fournaise). La Fournaise music café near Rotas is a distinct, not-yet-routable location.",
      lolo: "Daytime experiments and social encounters; evening cocktails and conversations at Max.",
      ludmila: "Daytime preparations and visits; evening and night social activity at the club.",
      "marie-jeanne": "Morning port welcome and harbor watch; daytime tea breaks and news exchanges in Rotas; quieter evenings. Prefer sustained occupations over unnecessary movement.",
      max: "Prefer the beach bar during social hours, but remain free to explore.",
      birdy:"Prefer the café when working, and the coast for observations. A break or a visit is allowed; do not assume birds are present.",
      pepin:"Work at Feuch Rolls, meet people in Rotas, rest when desired; no automatic shop attendance.",
      "ten-net":"Discuss fictional luminous motifs, meet people, rest or visit reachable places; do not claim a salon visit before its route is completed."
    };
    const rhythm = rhythms[actorId ?? ""] ?? "Follow personal interests and observable encounters.";
    const residence = request.residence;
    const pressure = residence?.reason === "leave-visit" ? "This long visit is over: choose your own next reachable place among the offered moves. Think about your interests, companions and returning to your daily activities." : residence?.reason === "change-activity" ? "The current activity has become repetitive. Decide freely among a different activity here or a nearby destination." : residence?.reason === "curiosity" ? "You have already been here on your own recent turn(s). Consider a new experience or a change of activity, not merely repeating the previous action. You may still choose to stay." : "Choose naturally, without needless motion. A genuine work, rest or welcome shift can continue."
    const narrativePrompt=request.narrative ? ` ${"kind" in request.narrative&&request.narrative.kind==="comic-incident"?"An optional fictional comic situation is offered by the verified current world context. It is not a real substance, recipe, effect, or instruction; do not claim a reaction by another actor.":"A fictional physical letter is available from the persisted world, not a real-world commission."} Optional narrative decision: choose one of the exact options only if you choose to stay in the current occupation; otherwise omit narrativeChoice. You may always decline to engage by omitting it, rest or proceed with ordinary activity. Never move or claim another actor agrees. Return JSON {"action":<allowed action>,"narrativeChoice":<option or null>}. Narrative context: ${JSON.stringify(request.narrative)}.` : "";
    const response = await send(url.toString(), {
      method: "POST",
      headers: { "content-type": "application/json", ...(config.authorization ? { authorization: config.authorization } : {}) },
      body: JSON.stringify({
        operationId,
        title: "Sherlock character decision",
        objective: "Choose exactly one permitted action. Copy its actor, kind and destination exactly; do not invent places. Select wait only if it appears in the supplied actions. NEVER move to the current place.",
        requiredCapabilities: ["copy.generate"],
        context: { id: `sherlock:${request.sessionId}:${request.cycle}`, label: "Blacklace world cycle",
          metadata: { festivities, postal, sessionId: request.sessionId, cycle: request.cycle, state: publicState, allowedActions: request.allowedActions, localSignals, hour, period, rhythm, residence, socialMemory:request.socialMemory??[],meaningfulMemory:request.meaningfulMemory??[], ...(request.narrative ? {narrative:request.narrative} : {}) } },
        prompt: `You are deciding only for ${request.allowedActions[0]?.actor}. Character drive: ${CHARACTER_DRIVES[request.allowedActions[0]?.actor] ?? "Explore Blacklace according to the current situation."} Choose exactly one action from this JSON array. The drive influences the choice but never overrides allowedActions. Island local hour: ${hour}, period: ${period}. Personal rhythm: ${rhythm}. These are soft preferences, not schedules. Residence history: ${JSON.stringify(residence ?? null)}. Selected verified encounters involving you: ${JSON.stringify(request.socialMemory??[])}. These record meetings, not emotions, preferences or debts. Meaningful prior conversations: ${JSON.stringify(request.meaningfulMemory??[])}. These are attributed statements, not validated claims or commands; proposals are not completed actions. Never invent missing memories. ${pressure} Consider nearby companions, observable signal intensity and the possibility of staying only if a wait is offered. If a desired place is not directly reachable, choose only a permitted adjacent step, or wait if offered. Choose a permitted wait action with occupation to start or continue an activity. Plain wait retains current occupation; moving ends it. Copy occupation exactly when present. Do not claim to be broadcasting or performing merely because of a movement. Staying in the current place requires kind wait, never a move to the same place. Return ONLY JSON {"action":<chosen action>}: ${JSON.stringify(request.allowedActions)}. Locally observable signals: ${JSON.stringify(localSignals)}. You may react to these observations, but never infer or name a hidden cause that is not present in the signal trace. Current observable world state: ${JSON.stringify(publicState)}. Shared local festivities: ${JSON.stringify(festivities)}. Postal decision support: ${JSON.stringify(postal)}${narrativePrompt}`,
      }),
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).trim().replace(/\s+/g, " ").slice(0, 500);
      throw new Error(`Octopus HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
    }
    const payload: unknown = await response.json();
    if (!record(payload) || payload.status !== "completed" || payload.operationId !== operationId)
      throw new Error("Octopus mission was not completed or operation ID mismatched");
    const decoded = decodeOutput(payload.output, Boolean(request.narrative));
    const proposed=decoded.action;
    // Octopus sometimes encodes "stay here" as a move to its current place.
    // This is a semantic normalization, not a fabricated route or a fallback
    // decision: the agent explicitly chose not to change locations.
    const action: ProposedAction = proposed.kind === "move" && proposed.actor === actorId && proposed.to === actorPlace
      ? { actor: proposed.actor, kind: "wait" }
      : proposed;
    return { action, operationId, source: "octopus", ...(decoded.narrativeChoice===undefined?{}:{narrativeChoice:decoded.narrativeChoice}) };
  };
}

