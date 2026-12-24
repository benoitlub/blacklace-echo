// The Google audience measurement is independent of the anonymous Sherlock counter.
export const MEASUREMENT_ID = 'G-2YSBX0TC82';
export const SITE = 'https://benoitlub.github.io';
export const ISLAND_PATH = '/blacklace-echo/island/';
export const KEY = 'blacklace-audience-consent-v1';
export const LIFETIME = 180 * 86400 * 1000;
export const COOKIE_PREFIX = 'blacklaceaudience';
export const DISABLE = 'ga-disable-' + MEASUREMENT_ID;
export const permitted = browser => {
  try {
    const url = new URL(browser.location.href);
    return url.origin === SITE && url.pathname === ISLAND_PATH &&
      url.searchParams.get('qa') !== '1' &&
      browser.navigator.globalPrivacyControl !== true && browser.navigator.doNotTrack !== '1';
  } catch { return false; }
};
export function choice(browser, now=Date.now()) {
  try {
    const record = JSON.parse(browser.localStorage.getItem(KEY));
    return record && ['yes','no'].includes(record.value) &&
      Number.isFinite(record.time) && record.time <= now && now - record.time < LIFETIME ? record.value : null;
  } catch { return null; }
}
export function saveChoice(browser, value, now=Date.now()) {
  if (!['yes','no'].includes(value)) return false;
  try {
    browser.localStorage.setItem(KEY, JSON.stringify({value,time:now}));
    return choice(browser, now) === value;
  } catch { return false; }
}
export function clearAnalyticsCookies(doc) {
  // Scope strictly to this integration; Blacklace Dice and other sites are untouched.
  try { for (const cookie of String(doc.cookie||'').split(';')) {
    const name=cookie.split('=')[0].trim();
    if (name.startsWith(COOKIE_PREFIX + '_') || name.startsWith(COOKIE_PREFIX + '.')) {
      doc.cookie = name+'=; Max-Age=0; Path='+ISLAND_PATH+'; SameSite=Lax; Secure';
    }
  } } catch {}
}
