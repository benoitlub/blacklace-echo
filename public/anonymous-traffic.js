const ENDPOINT = "https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-count";
const entered = new WeakSet();
export const SESSION_WINDOW_MS = 24 * 60 * 60 * 1000;
const SESSION_KEY = 'blacklace-anonymous-visit-counted-at';
// A timestamp stays in this browser only. No cookie, IP, token or identifier is
// generated or transmitted. If storage is unavailable, skip this separate metric.
function reserveSession(browser, now) {
  try {
    const storage = browser.localStorage;
    const raw = storage.getItem(SESSION_KEY);
    const previous = raw === null ? NaN : Number(raw);
    if (Number.isFinite(previous) && previous <= now && now - previous < SESSION_WINDOW_MS) return null;
    const marker = String(now);
    storage.setItem(SESSION_KEY, marker);
    return () => {
      try { if (storage.getItem(SESSION_KEY) === marker) storage.removeItem(SESSION_KEY); } catch {}
    };
  } catch { return null; }
}

export function qaMode(browser = globalThis) {
  try {
    const isQA = b => new URL(b.location.href).searchParams.get("qa") === "1";
    return isQA(browser) || Boolean(browser.parent && browser.parent !== browser && isQA(browser.parent));
  } catch { return true; }
}
export function allowed(browser = globalThis) {
  return !qaMode(browser) && browser.navigator?.globalPrivacyControl !== true && browser.navigator?.doNotTrack !== "1";
}
// Keep the old per-document entrance count and count a separate 24 h window
// at most once in the same browser profile. Neither is a unique person.
function signal(event, browser) {
  try {
    return Promise.resolve(browser.fetch(ENDPOINT, {method:"POST",body:event,headers:{"content-type":"text/plain"},
      credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",keepalive:true})).then(r=>Boolean(r?.ok),()=>false);
  } catch { return Promise.resolve(false); }
}
export function count(event, browser = globalThis, now = Date.now()) {
  if (event !== "island/entry" || !allowed(browser) || entered.has(browser)) return;
  entered.add(browser);
  const release = reserveSession(browser, now);
  const entrance = signal("island/entry", browser);
  const session = release ? signal("island/session", browser).then(ok=>{if(!ok) release();return ok;}) : Promise.resolve(false);
  return Promise.all([entrance, session]);
}
// Compatibility for a cached v1 shell; no opt-in widget or preference access.
export function installSettings() {}
export async function readTrafficTotals(browser = globalThis) {
  try {
    const res = await browser.fetch(ENDPOINT, {method:"GET",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer"});
    if (!res.ok) return null;
    const value = await res.json();
    if (!Number.isSafeInteger(value.entries) || value.entries < 0) return null;
    return { entries:value.entries,sessions:Number.isSafeInteger(value.sessions)&&value.sessions>=0?value.sessions:null };
  } catch { return null; }
}
export async function readEntranceTotal(browser = globalThis) {
  return (await readTrafficTotals(browser))?.entries ?? null;
}
export function formatEntranceTotal(value) {
  return Number.isSafeInteger(value) && value >= 0 ? String(value).padStart(4,"0") : "—";
}
