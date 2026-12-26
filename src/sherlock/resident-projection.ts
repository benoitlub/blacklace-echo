import { worldSignals, type WorldState } from './world-core';
import { resolveResident } from '../../public/resident-policy.js';

// Only facts of the committed world. No clock-derived availability is stored:
// a resident who is asleep by routine at 06:00 must be reassessed at 08:00.
export function publicResidentBase(state:WorldState) {
 const feuch=Math.max(0,...worldSignals(state).map(signal=>signal.intensity));
 return {world:{cycle:state.cycle,feuch},residents:Object.values(state.characters).map(character=>({
   id:character.id,place:character.place,occupation:character.occupation??null,
   ...(character.id==="natasha"&&character.place==="rotas"&&character.occupation==="studio-session"?{scene:"natasha-loft"}:{}),
   ...(character.id==="marie-jeanne"&&character.place==="port"&&character.occupation==="welcome"?{scene:"marie-jeanne-booth"}:{}),
   occupationSince:character.occupationSince??null,available:character.occupation!=="rest",
 }))};
}
export type PublicResidentBase=ReturnType<typeof publicResidentBase>;

// A technical world-clock default, configurable independently of the lore.
// Compute time-dependent hints from the fact-only snapshot, at read time.
export function projectPublicResidentBase(base:PublicResidentBase,now=new Date(),timeZone="Europe/Paris") {
 let hour:number;
 try{hour=Number(new Intl.DateTimeFormat("en-GB",{hour:"numeric",hourCycle:"h23",timeZone}).format(now));}
 catch{timeZone="Europe/Paris";hour=Number(new Intl.DateTimeFormat("en-GB",{hour:"numeric",hourCycle:"h23",timeZone}).format(now));}
 const world={hour,feuch:base.world.feuch,timeZone,cycle:base.world.cycle};
 return {world,residents:base.residents.map(resident=>resolveResident(resident,world))};
}
export function publicResidentProjection(state:WorldState,now=new Date(),timeZone="Europe/Paris"){
 return projectPublicResidentBase(publicResidentBase(state),now,timeZone);
}
