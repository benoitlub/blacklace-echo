const KEY = "blacklace-anonymous-counts-opt-in";
const QA = "blacklace-anonymous-counts-qa";
const ENDPOINT = "https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-count";
const events = new Set(["island/entry","rotas/view","max/view","max/radio-on","max/cocktail","refuge/view","refuge/dialogue"]);
const countedViews = new Set();

export function qaMode(browser = globalThis) {
  try {
    if (new URL(browser.location.href).searchParams.get("qa") === "1") {
      browser.sessionStorage.setItem(QA,"1");
      return true;
    }
    return browser.sessionStorage.getItem(QA) === "1";
  } catch { return true; }
}
export function allowed(browser = globalThis) {
  try {
    return !qaMode(browser) && browser.navigator.globalPrivacyControl !== true && browser.navigator.doNotTrack !== "1" &&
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
    void browser.fetch(ENDPOINT, {method:"POST",body:event,headers:{"content-type":"text/plain"},
      credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",keepalive:true}).catch(()=>{});
  } catch {}
}
export function installSettings(doc = document, browser = window, onChange = () => {}) {
  const input = doc.querySelector("#bl-anon-opt-in");
  if (!(input instanceof browser.HTMLInputElement)) return;
  const qa = qaMode(browser);
  const protectedByBrowser = qa || browser.navigator.globalPrivacyControl === true || browser.navigator.doNotTrack === "1";
  const label = doc.querySelector("#bl-anon-qa");
  if (label) label.hidden = !qa;
  input.disabled = protectedByBrowser;
  input.checked = allowed(browser);
  input.addEventListener("change", () => {
    try {
      if (protectedByBrowser) { input.checked=false; return; }
      if (input.checked) browser.localStorage.setItem(KEY,"yes");
      else browser.localStorage.removeItem(KEY);
      onChange();
    } catch { input.checked = false; }
  });
}
