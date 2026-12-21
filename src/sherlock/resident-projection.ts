import { worldSignals, type WorldState } from './world-core';
import { resolveResident } from '../../public/resident-policy.js';

// A technical world-clock default, configurable independently of the lore.
export function publicResidentProjection(state: WorldState, now = new Date(), timeZone = 'Europe/Paris') {
  let hour: number;
  try { hour = Number(new Intl.DateTimeFormat('en-GB', {hour:'numeric',hourCycle:'h23',timeZone}).format(now)); }
  catch { timeZone = 'Europe/Paris'; hour = Number(new Intl.DateTimeFormat('en-GB', {hour:'numeric',hourCycle:'h23',timeZone}).format(now)); }
  // Existing public signal intensity, not disclosure of a hidden entity's state.
  const feuch = Math.max(0,...worldSignals(state).map(signal => signal.intensity));
  const world = {hour,feuch,timeZone,cycle:state.cycle};
  const residents = Object.values(state.characters).map(character => resolveResident({
    id:character.id,place:character.place,occupation:character.occupation ?? null,
    ...(character.id === "natasha" && character.place === "rotas" && character.occupation === "studio-session" ? { scene: "natasha-loft" } : {}),
    ...(character.id === "marie-jeanne" && character.place === "port" && character.occupation === "welcome" ? { scene: "marie-jeanne-booth" } : {}),
    occupationSince:character.occupationSince ?? null,available:character.occupation !== 'rest',
  },world));
  return {world,residents};
}
