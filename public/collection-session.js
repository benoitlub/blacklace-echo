// A discovered object remains in the journal after consumption. Old v1 bags need no reset.
export const BAG_KEY = 'blacklace.finds.v1';
export const PEPIN_ROLL_KEY = 'pepin-feuch-roll';
export const PROFILES = {
  roll: { label: 'Feuch Roll de Pépin', description: 'Lumière ambrée, décor stable, 260 secondes.' },
  feuch: { label: 'Souffle du Feuch', description: 'Les surfaces respirent et ondulent lentement.' },
  belette: { label: 'Rêve de Belette', description: 'Des vagues larges font couler les contours.' },
  sator: { label: 'Prisme SATOR', description: 'Des courants croisés plient le paysage.' },
};
export function readBag(storage) {
  try {
    const value = JSON.parse(storage.getItem(BAG_KEY) || '{}');
    if (!value || Array.isArray(value) || typeof value !== 'object') return {};
    return Object.fromEntries(Object.entries(value).filter(([, item]) => item && typeof item.name === 'string' && (['mushroom', 'crystal'].includes(item.kind) || (item.kind === 'feuch-roll' && item.name === 'Feuch Roll de Pépin'))));
  } catch { return {}; }
}
export function claimPepinRoll(storage) {
  const bag = readBag(storage);
  if (Object.hasOwn(bag, PEPIN_ROLL_KEY) && bag[PEPIN_ROLL_KEY].kind === 'feuch-roll') {
    return { ok: true, added: false };
  }
  bag[PEPIN_ROLL_KEY] = { name: 'Feuch Roll de Pépin', kind: 'feuch-roll', scene: 'feuch-rolls' };
  try { storage.setItem(BAG_KEY, JSON.stringify(bag)); }
  catch { return { ok: false, added: false }; }
  return { ok: true, added: true };
}
export function profileFor(item) {
  if (item.kind === 'feuch-roll') return 'roll';
  return /belette|ludmila|turquoise/i.test(item.name) ? 'belette' : item.kind === 'mushroom' ? 'feuch' : 'sator';
}
export function createCollectionSession({ storage, now = Date.now, onChange = () => {} }) {
  let profiles = [], started = 0, until = 0, intensity = .7, generation = 0, rampFrom = 0, mushrooms = 0, rollStarted = 0, rollUntil = 0;
  function stop() { profiles = []; started = until = rampFrom = 0; mushrooms = 0; rollStarted=rollUntil=0; generation++; onChange(); }
  function snapshot() {
    const time = now();
    if(rollUntil && time>=rollUntil){rollStarted=rollUntil=0;}
    if (until && time >= until) {
      if(rollUntil>time && !profiles.includes('roll')){profiles=['roll'];started=rollStarted;until=rollUntil;mushrooms=0;rampFrom=0;generation++;onChange();}
      else stop();
    }
    const remaining = Math.max(0, until - time);
    const rise = Math.min(1, Math.max(0, (time - started) / 2800));
    const fall = Math.min(1, remaining / 12000);
    return { profiles: [...profiles], remaining, intensity, generation, mushrooms, trance: mushrooms >= 3, rollMusic:rollUntil>time, mushroomPitch:1+.05*Math.min(3,mushrooms),
      amount: profiles.length ? intensity * (rampFrom + (1 - rampFrom) * rise * rise * (3 - 2 * rise)) * fall * fall * (3 - 2 * fall) : 0 };
  }
  return {
    snapshot, stop, bag: () => readBag(storage),
    setIntensity(value) { if (Number.isFinite(value)) intensity = Math.min(1, Math.max(0, value)); onChange(); },
    use(key) {
      const bag = readBag(storage), item = Object.hasOwn(bag, key) && bag[key];
      if (!item || item.consumedAt != null) return { ok: false, message: 'Cet objet n’est plus disponible.' };
      if (item.kind === 'mushroom') {
        bag[key] = { ...item, consumedAt: now() };
        try { storage.setItem(BAG_KEY, JSON.stringify(bag)); }
        catch { return { ok: false, message: 'Le sac ne peut pas être enregistré. Le champignon est conservé.' }; }
      }
      // Expired profiles must not combine with a new object.
      const previous = snapshot();
      if (item.kind === 'mushroom') mushrooms++;
      rampFrom = intensity ? previous.amount / intensity : 0;
      const profile = profileFor(item);
      if (profile === 'roll') { profiles = ['roll']; mushrooms = 0; rampFrom = 0; rollStarted=now();rollUntil=rollStarted+260000; } else { if(item.kind!=='mushroom'){rollStarted=rollUntil=0;} profiles = profiles.filter(p => p !== 'roll'); if (!profiles.includes(profile)) profiles = [...profiles.slice(-1), profile]; }
      started = now(); until = started + (profile === 'roll' ? 260000 : 90000); generation++; onChange();
      return { ok: true, profile, message: item.name + (item.kind === 'mushroom' ? ' mangé. Le paysage s’éveille…' : item.kind === 'feuch-roll' ? ' activé. La lumière se réchauffe…' : ' activé. Le prisme entre en résonance…') };
    },
  };
}
