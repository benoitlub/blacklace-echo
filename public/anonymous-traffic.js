const KEY = "blacklace-anonymous-counts-opt-in";
const ENDPOINT = "https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-count";
const events = new Set(["island/entry","rotas/view","max/view","max/radio-on","max/cocktail","refuge/view","refuge/dialogue"]);
const countedViews = new Set();
export function allowed(browser = globalThis) {
  try {
    return browser.navigator.globalPrivacyControl !== true && browser.navigator.doNotTrack !== "1" &&
      browser.localStorage.getItem(KEY) === "yes";
  } catch { return false; }
}
export function count(event, browser = globalThis) {
  if (!events.has(event) || !allowed(browser)) return;
  if (event.endsWith("/view") || event.endsWith("/entry")) {
    if (countedViews.has(event)) return;
    countedViews.add(event);
  }
  try {
    void browser.fetch(ENDPOINT, {method:"POST", body:event, headers:{"content-type":"text/plain"},
      credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer", keepalive:true}).catch(() => {});
  } catch {}
}
export function installSettings(doc = document, browser = window) {
  const input = doc.querySelector("#bl-anon-opt-in");
  if (!(input instanceof browser.HTMLInputElement)) return;
  const protectedByBrowser = browser.navigator.globalPrivacyControl === true || browser.navigator.doNotTrack === "1";
  input.disabled = protectedByBrowser;
  input.checked = allowed(browser);
  input.addEventListener("change", () => {
    try {
      if (input.checked) browser.localStorage.setItem(KEY,"yes");
      else browser.localStorage.removeItem(KEY);
    } catch { input.checked = false; }
  });
  doc.querySelector("#enter")?.addEventListener("click",()=>count("island/entry",browser),{once:true});
}
