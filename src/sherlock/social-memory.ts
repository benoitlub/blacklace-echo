import type { WorldEvent, PlaceId } from "./world-core";

/** Public, replayable social memories derived only from validated encounters.
 * No invented dialogue or hidden-world attribution. */
export type EncounterMemory = {
  id: string;
  cycle: number;
  place: PlaceId;
  participants: readonly [string, string];
  summary: string;
};

export function encounterMemories(events: readonly WorldEvent[]): EncounterMemory[] {
  const seen = new Set<string>();
  const memories: EncounterMemory[] = [];
  for (const event of events) {
    if (event.type !== "characters.met") continue;
    const participants = [...event.actors].sort() as [string, string];
    const key = `${event.cycle}:${event.at}:${participants.join(":")}`;
    if (seen.has(key)) continue;
    seen.add(key);
    memories.push({
      id: event.id,
      cycle: event.cycle,
      place: event.at,
      participants,
      summary: `${participants[0]} et ${participants[1]} se sont rencontrés à ${event.at}.`,
    });
  }
  return memories;
}

export function memoriesForActor(memories: readonly EncounterMemory[], actor: string): EncounterMemory[] {
  return memories.filter(memory => memory.participants.includes(actor));
}


/** Active social memory is a bounded projection, not a deletion of evidence.
 * Preserve first/most recent shared encounter, latest direct relationships,
 * then distinct recently visited contexts. No inferred affinity or opinion. */
export const RECENT_MEMORY_CYCLES=48;
export const ACTIVE_MEMORY_LIMIT=12;
export function selectActiveMemories(
  history:readonly EncounterMemory[], actors:readonly string[], beforeCycle:number,
):EncounterMemory[]{
  const people=new Set(actors);
  const known=history.filter(m=>Number.isSafeInteger(m.cycle)&&m.cycle>=1&&m.cycle<beforeCycle&&
    m.participants.length===2&&m.participants[0]!==m.participants[1]&&m.participants.some(a=>people.has(a)))
    .sort((a,b)=>a.cycle-b.cycle||a.id.localeCompare(b.id));
  const pair=(m:EncounterMemory)=>JSON.stringify([...m.participants].sort());
  const first=new Map<string,EncounterMemory>(),last=new Map<string,EncounterMemory>();
  for(const m of known){const key=pair(m);if(!first.has(key))first.set(key,m);last.set(key,m);}
  const chosen=new Map<string,EncounterMemory>();
  const add=(m:EncounterMemory|undefined)=>{if(m&&chosen.size<ACTIVE_MEMORY_LIMIT&&!chosen.has(m.id))chosen.set(m.id,m);};
  if(people.size===2){
    const shared=JSON.stringify([...people].sort());
    add(first.get(shared));add(last.get(shared));
  }
  // Prefer one real recent/last contact per distinct relationship before
  // repetitions. Old relationships can still be remembered.
  const newest=(a:EncounterMemory,b:EncounterMemory)=>b.cycle-a.cycle||b.id.localeCompare(a.id);
  for(const m of [...last.values()].sort(newest))add(m);
  const contexts=new Set([...chosen.values()].map(m=>pair(m)+":"+m.place));
  for(const m of [...known].reverse()){
    if(m.cycle<beforeCycle-RECENT_MEMORY_CYCLES)break;
    const k=pair(m)+":"+m.place;
    if(!contexts.has(k)){add(m);contexts.add(k);}
  }
  for(const m of [...first.values()].sort(newest))add(m);
  return [...chosen.values()].sort((a,b)=>a.cycle-b.cycle||a.id.localeCompare(b.id));
}
