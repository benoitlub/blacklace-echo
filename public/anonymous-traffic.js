const ENDPOINT = "https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-count";
const entered = new WeakSet();

export function qaMode(browser = globalThis) {
  try {
    const isQA = b => new URL(b.location.href).searchParams.get("qa") === "1";
    return isQA(browser) || Boolean(browser.parent && browser.parent !== browser && isQA(browser.parent));
  } catch { return true; }
}
export function allowed(browser = globalThis) {
  return !qaMode(browser) && browser.navigator?.globalPrivacyControl !== true && browser.navigator?.doNotTrack !== "1";
}
// Only one entrance signal per live document; no cookies, storage, IDs or activity trail.
export function count(event, browser = globalThis) {
  if (event !== "island/entry" || !allowed(browser) || entered.has(browser)) return;
  entered.add(browser);
  try {
    return browser.fetch(ENDPOINT, {method:"POST",body:event,headers:{"content-type":"text/plain"},
      credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",keepalive:true}).catch(()=>{});
  } catch {}
}
// Compatibility for a cached v1 shell; no opt-in widget or preference access.
export function installSettings() {}
export async function readEntranceTotal(browser = globalThis) {
  try {
    const res = await browser.fetch(ENDPOINT, {method:"GET",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer"});
    if (!res.ok) return null;
    const value = await res.json();
    return Number.isSafeInteger(value.entries) && value.entries >= 0 ? value.entries : null;
  } catch { return null; }
}
export function formatEntranceTotal(value) {
  return Number.isSafeInteger(value) && value >= 0 ? String(value).padStart(4,"0") : "—";
}
