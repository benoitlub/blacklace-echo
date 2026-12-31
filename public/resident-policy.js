// Editable simulation defaults, not a canonical timetable or a movement engine.
export const RESIDENT_NAMES = {natasha:'Natasha',marty:'Marty',slobodane:'Slobodane',nikolas:'Nikolas',lolo:'Lolo',ludmila:'Ludmila','marie-jeanne':'Marie Jeanne',max:'Max',lili:'Lili'};
const places = ['port','rotas','max','ludmila','sator','institute','fournaise','reboot','observatoire'];
const occupations = ['rest','chat','work','broadcast','dj','meditate','deliver','cocktails','gateway','welcome','harbor-watch','tea-break','exchange-news','studio-session'];
export function encounterContext(payload, date = new Date()) {
  const world = payload?.world;
  const hour = Number.isFinite(world?.hour) && world.hour >= 0 && world.hour < 24 ? world.hour : date.getHours();
  const levels = Array.isArray(payload?.signals) ? payload.signals.map(s => Number.isFinite(s?.intensity) ? s.intensity : 0) : [];
  const feuch = Math.max(0, Math.min(3, Number.isFinite(world?.feuch) ? world.feuch : Math.max(0,...levels)));
  const cycle=Number.isSafeInteger(world?.cycle)&&world.cycle>=1?world.cycle:undefined;
  return cycle?{hour,feuch,cycle}:{hour,feuch};
}

export function resolveResident(resident, {hour,feuch}) {
  const occupation = occupations.includes(resident.occupation) ? resident.occupation : null;
  const base = {...resident,occupation};
  if (resident.available === false || occupation === 'rest') return {...base,available:false,encounter:{activity:'rest',source:'world'}};
  if (occupation) return {...base,available:true,encounter:{activity:occupation,source:'occupation'}};
  let available = true, activity = 'chat';
  switch (resident.id) {
    case 'natasha': available = hour >= 7 && hour < 22 || feuch >= 2; break;
    case 'marty':
      available = hour >= 6 && hour < 21 || (hour >= 21 || hour < 1) && feuch >= 1 || feuch >= 3;
      activity = hour >= 6 && hour < 21 ? 'deliver' : 'gateway'; break;
    case 'slobodane':
      available = hour >= 6 && hour < 19 || hour >= 19 && feuch >= 1 || feuch >= 3;
      activity = hour < 10 || hour >= 19 ? 'meditate' : 'chat'; break;
    case 'nikolas':
      available = hour >= 10 && hour < 24 || hour < 3 && feuch >= 1 || feuch >= 3;
      activity = (hour >= 19 || hour < 3) && ['max','ludmila','fournaise'].includes(resident.place) ? 'dj' : hour >= 10 && hour < 19 ? 'work' : 'chat'; break;
  }
  return {...base,available,encounter:{activity,source:'routine'}};
}

// A present modern projection (including an empty array) overrides legacy snapshots.
// Conflicting duplicate identities are suppressed instead of choosing a location.
export function residentProjection(payload, date = new Date()) {
  let rows;
  if (payload && Object.hasOwn(payload,'residents')) {
    if (!Array.isArray(payload.residents)) throw new TypeError('Invalid resident list');
    rows = payload.residents;
  }
  else if (Array.isArray(payload?.entries)) {
    const snapshots = payload.entries.filter(e => e && Number.isSafeInteger(e.cycle) && e.cycle >= 1 && e.id === `presence:${e.cycle}:${e.actor}` && e.kind === 'waited');
    const latest = new Map(), conflicts = new Set();
    for (const e of snapshots) {
      const previous = latest.get(e.actor);
      if (!previous || previous.cycle < e.cycle) {latest.set(e.actor,e);conflicts.delete(e.actor);}
      else if (previous.cycle === e.cycle && previous.place !== e.place) conflicts.add(e.actor);
    }
    rows = [...latest.values()].filter(e => !conflicts.has(e.actor) && !payload.entries.some(update => update?.actor === e.actor && update.kind === 'moved' && (update.cycle > e.cycle || update.cycle === e.cycle && update.to !== e.place)))
      .map(e => ({id:e.actor,place:e.place,occupation:e.occupation,available:true}));
  } else throw new TypeError('Invalid public presence projection');
  const unique = new Map(), duplicates = new Set();
  for (const row of rows) {
    if (!row || !Object.hasOwn(RESIDENT_NAMES,row.id) || !places.includes(row.place) || typeof row.available !== 'boolean') continue;
    if (unique.has(row.id)) {duplicates.add(row.id);continue;}
    unique.set(row.id,row);
  }
  const context = encounterContext(payload,date);
  return {context,residents:[...unique.values()].filter(row => !duplicates.has(row.id)).map(row => resolveResident(row,context))};
}
