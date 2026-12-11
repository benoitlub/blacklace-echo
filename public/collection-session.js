// A discovered object remains in the journal after consumption. Old v1 bags need no reset.
export const BAG_KEY = 'blacklace.finds.v1';
export const PROFILES = {
  feuch: { label: 'Souffle du Feuch', description: 'Les surfaces respirent et ondulent lentement.' },
  belette: { label: 'Rêve de Belette', description: 'Des vagues larges font couler les contours.' },
  sator: { label: 'Prisme SATOR', description: 'Des courants croisés plient le paysage.' },
};
export function readBag(storage) {
  try {
    const value = JSON.parse(storage.getItem(BAG_KEY) || '{}');
    if (!value || Array.isArray(value) || typeof value !== 'object') return {};
    return Object.fromEntries(Object.entries(value).filter(([, item]) => item && typeof item.name === 'string' && ['mushroom', 'crystal'].includes(item.kind)));
  } catch { return {}; }
}
export function profileFor(item) {
  return /belette|ludmila|turquoise/i.test(item.name) ? 'belette' : item.kind === 'mushroom' ? 'feuch' : 'sator';
}
export function createCollectionSession({ storage, now = Date.now, onChange = () => {} }) {
  let profiles = [], started = 0, until = 0, intensity = .7, generation = 0, rampFrom = 0, level = 0, palette = null;
  function stop() { profiles = []; started = until = rampFrom = level = 0; palette = null; generation++; onChange(); }
  function snapshot() {
    const time = now();
    if (until && time >= until) stop();
    const remaining = Math.max(0, until - time);
    const rise = Math.min(1, Math.max(0, (time - started) / 2800));
    const fall = Math.min(1, remaining / 12000);
    return { profiles: [...profiles], remaining, intensity, generation, level, palette,
      amount: profiles.length ? intensity * (rampFrom + (1 - rampFrom) * rise * rise * (3 - 2 * rise)) * fall * fall * (3 - 2 * fall) : 0 };
  }
  function activate(profile, tint=null) {
    const previous=snapshot();
    rampFrom=intensity?Math.min(1,previous.amount/intensity):0;
    if(!profiles.includes(profile)) profiles=[...profiles.slice(-1),profile];
    level=Math.min(3,level+1);
    if(tint)palette=tint;
    started=now();until=started+90000;generation++;onChange();
  }
  return {
    snapshot, stop,
    sip(vision) {
      const choices={violette:['belette','violette'],cosmique:['sator','cosmique'],floraison:['belette','floraison'],feuch:['feuch','feuch'],reboot:['sator','reboot']};
      if(!Object.hasOwn(choices,vision))return false;
      activate(...choices[vision]);return true;
    }, bag: () => readBag(storage),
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
      const profile = profileFor(item);
      activate(profile);
      return { ok: true, profile, message: item.name + (item.kind === 'mushroom' ? ' mangé. Le paysage s’éveille…' : ' activé. Le prisme entre en résonance…') };
    },
  };
}
