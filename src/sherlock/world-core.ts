/** SHERLOCK S-001: deterministic, model-free world simulation. No lore is canonized here. */
export type PlaceId = "port" | "rotas" | "max" | "ludmila" | "sator" | "institute" | "fournaise" | "reboot" | "observatoire";
export type CharacterId = string;
export type HiddenEntityKind = "consciousness" | "incarnate" | "presence" | "artifact" | "resource";
export type HiddenEntityId = "aloisia" | "lili" | "feuch" | "fee-belette" | "sator-network" | "moscovium";
export type HiddenEntityState = {
  id: HiddenEntityId;
  kind: HiddenEntityKind;
  /** Canonical existence is distinct from public observability. */
  observable: boolean;
  place?: PlaceId;
  depth?: "surface" | "shallow" | "deep";
  state: "dormant" | "present" | "active" | "unknown";
  mood?: "quiet" | "curious" | "playful" | "restless" | "watchful" | "charged" | "unknown";
  influence?: readonly PlaceId[];
  description: string;
};
export type WorldEvent =
  | { id: string; cycle: number; type: "cycle.started" }
  | { id: string; cycle: number; type: "character.moved"; actor: CharacterId; from: PlaceId; to: PlaceId }
  | { id: string; cycle: number; type: "character.waited"; actor: CharacterId; at: PlaceId; occupation?: Occupation }
  | { id: string; cycle: number; type: "story.action"; action: StoryAction; at: PlaceId }
  | { id: string; cycle: number; type: "characters.met"; actors: readonly [CharacterId, CharacterId]; at: PlaceId };

export type Occupation = "rest" | "chat" | "work" | "broadcast" | "dj" | "meditate" | "deliver" | "cocktails" | "gateway" | "welcome" | "harbor-watch" | "tea-break" | "exchange-news";
export function occupationsFor(id: string, place: PlaceId): Occupation[] {
 const result: Occupation[] = ["rest","chat","work"];
 if(id==="marie-jeanne"){
  if(place==="port") result.push("welcome","harbor-watch","exchange-news");
  if(place==="rotas") result.push("tea-break","exchange-news");
 }
 if(id==="natasha") result.push("broadcast");
 if(id==="marty") result.push("deliver","gateway");
 if(id==="slobodane") result.push("meditate");
 if(id==="nikolas" && ["max","ludmila","fournaise"].includes(place)) result.push("dj");
 if(id==="lolo" && place==="max") result.push("cocktails");
 return result;
}
export type CharacterActivity = "idle" | "exploring" | "observing" | "socializing" | "working";
export type CharacterState = {
  id: CharacterId;
  place: PlaceId;
  activity?: CharacterActivity;
  intention?: string;
  occupation?: Occupation;
  occupationSince?: number;
  lastAction?: "wait" | "move";
};
export type WorldState = { narrative?: Record<string, NarrativeThread>; cycle: number; characters: Record<CharacterId, CharacterState>; hidden: Record<HiddenEntityId, HiddenEntityState> };
export type WorldLog = { initial: WorldState; events: WorldEvent[] };
export type NarrativeThread = { id: string; topic: NarrativeTopic; place: PlaceId; initiator: CharacterId; participants: CharacterId[]; opened: number; resolved?: number };
export type NarrativeTopic = "discovery" | "party" | "investigation" | "experiment" | "disagreement";
export const NARRATIVE_TOPICS: readonly NarrativeTopic[] = ["discovery", "party", "investigation", "experiment", "disagreement"];
export type StoryAction = { actor: CharacterId; kind: "initiate"; topic: NarrativeTopic } | { actor: CharacterId; kind: "join" | "resolve"; thread: string };
export type ProposedAction = StoryAction | { actor: CharacterId; kind: "move"; to: PlaceId } | { actor: CharacterId; kind: "wait"; occupation?: Occupation };

export const BLACKLACE_HIDDEN: readonly HiddenEntityState[] = [
  { id: "aloisia", kind: "consciousness", observable: false, state: "active", mood: "curious", influence: ["port", "rotas", "max", "ludmila", "sator", "institute", "fournaise", "reboot", "observatoire"], description: "Conscience diffuse de Blacklace Island. Aloisia est l'île; elle n'est pas localisable." },
  { id: "lili", kind: "incarnate", observable: true, place: "rotas", state: "present", mood: "curious", influence: ["rotas"], description: "Incarnation locale choisie par Aloisia lorsqu'elle vit parmi les habitants." },
  { id: "feuch", kind: "presence", observable: false, place: "fournaise", state: "unknown", mood: "unknown", influence: ["fournaise", "institute"], description: "Présence Feuch; ses manifestations doivent être observées avant d'être affirmées." },
  { id: "fee-belette", kind: "presence", observable: false, place: "reboot", state: "unknown", mood: "unknown", influence: ["reboot", "sator"], description: "Présence de la Fée Belette associée au Reboot." },
  { id: "sator-network", kind: "artifact", observable: true, place: "sator", state: "dormant", mood: "watchful", influence: ["sator", "reboot"], description: "Réseau persistant de carrés SATOR répartis dans l'île." },
  { id: "moscovium", kind: "resource", observable: false, depth: "deep", state: "present", mood: "quiet", description: "Moscovium présent dans les profondeurs de l'île; non observable directement depuis la surface." },
];

export const PLACES: readonly PlaceId[] = ["port", "rotas", "max", "ludmila", "sator", "institute", "fournaise", "reboot", "observatoire"];
export const CONNECTIONS: Readonly<Record<PlaceId, readonly PlaceId[]>> = {
  port: ["rotas"], rotas: ["port", "max", "ludmila", "sator", "institute", "observatoire"],
  max: ["rotas", "ludmila"], ludmila: ["rotas", "max"], sator: ["rotas", "reboot"],
  institute: ["rotas", "fournaise"], fournaise: ["institute"], reboot: ["sator"],
  observatoire: ["rotas"],
};

export function initialWorld(characters: readonly CharacterState[]): WorldState {
  const byId: WorldState["characters"] = Object.create(null);
  for (const character of characters) {
    if (!character.id || Object.prototype.hasOwnProperty.call(byId, character.id)) throw new Error("Invalid or duplicate character ID");
    if (!PLACES.includes(character.place)) throw new Error("Unknown place");
    byId[character.id] = { ...character };
  }
  const hidden = Object.create(null) as WorldState["hidden"];
  for (const entity of BLACKLACE_HIDDEN) hidden[entity.id] = { ...entity };
  return { cycle: 0, characters: byId, hidden };
}

export function storyActionsFor(state: WorldState, actorId: CharacterId): StoryAction[] {
  const actor = state.characters[actorId];
  if (!actor) return [];
  const threads = Object.values(state.narrative ?? {});
  const open = threads.filter(t => t.resolved === undefined);
  const local = open.filter(t => t.place === actor.place);
  const actions: StoryAction[] = [];
  if (open.length < 3 && !local.length && !threads.some(t => t.initiator === actorId && state.cycle - t.opened < 16)) {
    const topics: NarrativeTopic[] = actorId === "natasha" || actorId === "marty" ? ["investigation","discovery"] : actorId === "nikolas" || actorId === "ludmila" || actorId === "max" ? ["party","disagreement"] : ["experiment","discovery"];
    for (const topic of topics) actions.push({actor:actorId,kind:"initiate",topic});
  }
  for (const t of local) {
    if (!t.participants.includes(actorId)) actions.push({actor:actorId,kind:"join",thread:t.id});
    if (t.initiator === actorId && t.participants.length > 1 && state.cycle - t.opened >= 3) actions.push({actor:actorId,kind:"resolve",thread:t.id});
  }
  return actions;
}

export function applyEvent(state: WorldState, event: WorldEvent): WorldState {
  if (event.cycle !== state.cycle + (event.type === "cycle.started" ? 1 : 0)) throw new Error("Invalid event cycle");
  if (event.type === "cycle.started") return { ...state, cycle: event.cycle };
  if (event.type === "characters.met") {
    const [a, b] = event.actors;
    if (!a || !b || a === b) throw new Error("Invalid encounter");
    const first = state.characters[a];
    const second = state.characters[b];
    if (!first || !second || first.place !== event.at || second.place !== event.at) throw new Error("Invalid encounter location");
    return { ...state, characters: {
      ...state.characters,
      [a]: { ...first, activity: "socializing", intention: `Rencontrer ${b}` },
      [b]: { ...second, activity: "socializing", intention: `Rencontrer ${a}` },
    } };
  }
  if (event.type === "story.action") {
    const a = event.action;
    if (state.characters[a.actor]?.place !== event.at || !storyActionsFor(state, a.actor).some(x => JSON.stringify(x) === JSON.stringify(a))) throw new Error("Invalid narrative action");
    const narrative = {...state.narrative};
    if (a.kind === "initiate") narrative[event.id] = {id:event.id,topic:a.topic,place:event.at,initiator:a.actor,participants:[a.actor],opened:event.cycle};
    else {
      const t = narrative[a.thread];
      narrative[a.thread] = a.kind === "join" ? {...t,participants:[...t.participants,a.actor]} : {...t,resolved:event.cycle};
    }
    return {...state,narrative};
  }
  const actor = state.characters[event.actor];
  if (!actor) throw new Error("Unknown character");
  if (event.type === "character.waited") {
    if (actor.place !== event.at) throw new Error("Invalid wait location");
    if(event.occupation && !occupationsFor(actor.id,actor.place).includes(event.occupation)) throw new Error("Invalid occupation");
    if(event.occupation) return {...state,characters:{...state.characters,[actor.id]:{...actor,occupation:event.occupation,occupationSince:actor.occupation===event.occupation?actor.occupationSince??event.cycle:event.cycle,lastAction:"wait"}}};
    return { ...state, characters: { ...state.characters, [actor.id]: { ...actor, activity: "observing", intention: `Observer ${event.at}`, lastAction: "wait" } } };
  }
  if (actor.place !== event.from || !CONNECTIONS[event.from].includes(event.to)) throw new Error("Invalid movement");
  return { ...state, characters: { ...state.characters, [actor.id]: { ...actor, place: event.to, occupation: undefined, occupationSince: undefined, activity: "exploring", intention: `Explorer ${event.to}`, lastAction: "move" } } };
}

export function replay(initial: WorldState, events: readonly WorldEvent[]): WorldState {
  return events.reduce(applyEvent, initial);
}

/** Caller supplies actions: this core never claims an agent chose them autonomously. */
export function runCycle(state: WorldState, actions: readonly ProposedAction[]): { state: WorldState; events: WorldEvent[] } {
  const cycle = state.cycle + 1;
  const events: WorldEvent[] = [{ id: `${cycle}:0`, cycle, type: "cycle.started" }];
  let next = applyEvent(state, events[0]);
  const seen = new Set<string>();
  for (const action of actions) {
    if (seen.has(action.actor)) throw new Error("One action per character per cycle");
    seen.add(action.actor);
    const actor = next.characters[action.actor];
    if (!actor) throw new Error("Unknown character");
    const event: WorldEvent = action.kind === "wait"
      ? { id: `${cycle}:${events.length}`, cycle, type: "character.waited", actor: action.actor, at: actor.place, ...(action.occupation ? {occupation:action.occupation}: {}) }
      : action.kind === "move" ? { id: `${cycle}:${events.length}`, cycle, type: "character.moved", actor: action.actor, from: actor.place, to: action.to }
      : {id:`${cycle}:${events.length}`,cycle,type:"story.action",action,at:actor.place};
    next = applyEvent(next, event);
    events.push(event);
  }
  const actors = Object.values(next.characters).sort((a, b) => a.id.localeCompare(b.id));
  for (let i = 0; i < actors.length; i++) {
    for (let j = i + 1; j < actors.length; j++) {
      if (actors[i].place !== actors[j].place) continue;
      // A meeting is an arrival event, not a heartbeat: residents who were
      // already together before this cycle do not "meet" again every cycle.
      const beforeA = state.characters[actors[i].id];
      const beforeB = state.characters[actors[j].id];
      if (beforeA?.place === beforeB?.place) continue;
      const encounter: WorldEvent = {
        id: `${cycle}:${events.length}`,
        cycle,
        type: "characters.met",
        actors: [actors[i].id, actors[j].id],
        at: actors[i].place,
      };
      next = applyEvent(next, encounter);
      events.push(encounter);
    }
  }
  return { state: next, events };
}

/** Scripted control group, not an LLM or an autonomous agent. */
export function scriptedControlActions(state: WorldState): ProposedAction[] {
  return Object.keys(state.characters).sort().map((actor) => {
    const place = state.characters[actor].place;
    const neighbors = CONNECTIONS[place];
    return state.cycle % 2 === 0 && neighbors.length
      ? { actor, kind: "move" as const, to: neighbors[0] }
      : { actor, kind: "wait" as const };
  });
}

export function runControl(initial: WorldState, cycles: number): { state: WorldState; log: WorldLog } {
  if (!Number.isSafeInteger(cycles) || cycles < 0) throw new Error("Invalid cycle count");
  let state = initial;
  const events: WorldEvent[] = [];
  for (let i = 0; i < cycles; i++) {
    const result = runCycle(state, scriptedControlActions(state));
    state = result.state;
    events.push(...result.events);
  }
  return { state, log: { initial, events } };
}


export type WorldSignal = {
  source: HiddenEntityId;
  place: PlaceId;
  observable: boolean;
  mood: NonNullable<HiddenEntityState["mood"]>;
  intensity: number;
  trace: string;
};

/** Deterministic projection of environmental influence. It describes traces,
 * never a hidden entity's unobserved intention or cause. */
export function worldSignals(state: WorldState): WorldSignal[] {
  const signals: WorldSignal[] = [];
  for (const entity of Object.values(state.hidden ?? {})) {
    // Aloisia is the island itself: her diffuse state must never become a map marker.
    // Only Lili, her chosen incarnation, is localisable among residents.
    if (!entity.place || !entity.influence?.length) continue;
    const residents = Object.values(state.characters).filter(character => entity.influence?.includes(character.place)).length;
    const intensity = Math.min(3, (entity.state === "active" ? 2 : entity.state === "present" ? 1 : 0) + (residents > 0 ? 1 : 0));
    if (intensity === 0 && !entity.observable) continue;
    const trace = entity.observable
      ? `${entity.id} · ${entity.mood ?? "unknown"}`
      : `anomalie locale · niveau ${intensity}`;
    signals.push({ source: entity.id, place: entity.place, observable: entity.observable, mood: entity.mood ?? "unknown", intensity, trace });
  }
  return signals;
}
