import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const artist = 'https://open.spotify.com/artist/6oztN7PuRPBS7pn6HE1AIM';
const embed = artist.replace('/artist/', '/embed/artist/');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const [mode, width, height, muted] of [['portrait', 393, 851, false], ['landscape', 851, 393, true]]) {
    const phone = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    await phone.addInitScript(muted => {
      sessionStorage.setItem('blacklace-audio', muted ? 'off' : 'on');
      const Native = window.AudioContext;
      window.contextsForRadio = [];
      window.AudioContext = class extends Native { constructor(...args) { super(...args); window.contextsForRadio.push(this); } };
    }, muted);
    const page = await phone.newPage();
    const spotifyRequests = [];
    await page.route('https://open.spotify.com/**', route => {
      spotifyRequests.push(route.request().url());
      return route.fulfill({ contentType: 'text/html', body: '<title>Player fixture</title><p>Spotify fixture</p>' });
    });
    await page.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-feuch', night: false } }));
    await page.route('**/api/sherlock/public-feed', route => route.fulfill({ json: { entries: [], residents: [] } }));
    await page.goto(base + 'map?place=max');
    await page.getByRole('link', { name: /Nikolas/ }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Allumer la radio ATY' }).count(), 0);
    await page.locator('[data-island-audio-control]').waitFor();
    await page.getByRole('button', { name: 'Bar côté plage →' }).tap();
    await page.locator('.max-world--plage img.max-master[src$="/bar-plage.webp"]').evaluate(image => image.decode());
    const radio = page.getByRole('button', { name: 'Allumer la radio ATY' });
    await radio.waitFor();
    const hit = await radio.boundingBox();
    assert.ok(hit && hit.height >= 44 && hit.x >= 0 && hit.y >= 0 &&
      hit.x + hit.width <= width && hit.y + hit.height <= height, 'radio is a tappable control in the viewport');
    await page.locator('canvas.max-beach-radio-model[data-model-ready="true"]').waitFor();
    assert.equal(await page.getByRole('link', { name: /Nikolas/ }).count(), 0);
    assert.deepEqual(spotifyRequests, [], 'no Spotify request before a deliberate radio gesture');
    if (!muted) await page.waitForFunction(() => window.contextsForRadio.length === 2 && window.contextsForRadio.every(ctx => ctx.state === 'running'));
    if (mode === 'portrait') await radio.tap();
    else await radio.press('Enter');
    const panel = page.getByRole('dialog', { name: 'Radio · ATY', exact: true });
    await panel.waitFor();
    const iframe = panel.locator('iframe');
    assert.equal(await iframe.getAttribute('src'), embed);
    assert.doesNotMatch(await iframe.getAttribute('allow'), /autoplay/);
    assert.equal(await panel.getByRole('link', { name: /Ouvrir ATY/ }).getAttribute('href'), artist);
    await page.waitForEvent('framenavigated', { predicate: frame => frame.url() === embed, timeout: 5000 }).catch(() => {});
    assert.deepEqual(spotifyRequests, [embed]);
    if (!muted) await page.waitForFunction(() => window.contextsForRadio.every(ctx => ctx.state === 'suspended'));
    else assert.equal(await page.evaluate(() => window.contextsForRadio.length), 0);
    const close = panel.getByRole('button', { name: 'Fermer la radio' });
    if (mode === 'portrait') await close.tap();
    else { await close.focus(); await page.keyboard.press('Escape'); }
    await panel.waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('max-beach-radio-control')), true);
    if (!muted) await page.waitForFunction(() => window.contextsForRadio.every(ctx => ctx.state === 'running'));
    else assert.equal(await page.evaluate(() => window.contextsForRadio.length), 0);
    await page.getByRole('button', { name: '← Retour au comptoir' }).tap();
    assert.equal(await radio.count(), 0);
    await page.getByRole('link', { name: /Nikolas/ }).waitFor();
    console.log(`PASS ${mode}: Méta GLB, ATY opt-in, HTML dialog and ${muted ? 'silent return' : 'temporary wave mute'}`);
    await phone.close();
  }
} finally { await browser.close(); }
