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
    await page.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-feuch', night: false, sky: 'cumulus', updatedAt: new Date().toISOString() } }));
    await page.route('**/api/sherlock/public-feed', route => route.fulfill({ json: { entries: [], residents: [] } }));
    await page.goto(base + 'map?place=max');
    await page.getByRole('link', { name: /Nikolas/ }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Afficher le lecteur ATY' }).count(), 0);
    await page.locator('[data-island-audio-control]').waitFor();
    await page.getByRole('button', { name: 'Bar côté plage →' }).tap();
    await page.locator('.max-world--plage img.max-master[src$="/bar-plage.webp"]').evaluate(image => image.decode());
    const sunset=page.locator('.max-world--plage [data-sunset=max]');
    await sunset.waitFor({state:'visible'});
    await page.waitForFunction(()=>{
      const c=document.querySelector('.max-world--plage [data-sunset=max]');
      if(c?.dataset.sky!=='cumulus')return false;
      const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      for(let i=3;i<d.length;i+=4)if(d[i]>20)return true;
      return false;
    });
    const [skyBox,artBox]=await Promise.all([sunset.boundingBox(),page.locator('.max-world--plage .max-master').boundingBox()]);
    for(const key of ['x','y','width','height'])assert.ok(Math.abs(skyBox[key]-artBox[key])<1,'sky and art share their crop');
    assert.equal(await sunset.evaluate(c=>c.getContext('2d').getImageData(c.width/2|0,c.height*.75|0,1,1).data[3]),0);

    const radio = page.getByRole('button', { name: 'Afficher le lecteur ATY' });
    await radio.waitFor();
    const hit = await radio.boundingBox();
    assert.ok(hit && hit.height >= 44 && hit.x >= 0 && hit.y >= 0 &&
      hit.x + hit.width <= width && hit.y + hit.height <= height, 'radio is a tappable control in the viewport');
    await page.locator('.max-beach-radio-art image').waitFor();
    assert.ok(await page.locator('.max-beach-radio-art image').evaluate(async image=>{const src=image.getAttribute("href");const photo=new Image();photo.src=src;await photo.decode();return photo.naturalWidth===1024&&photo.naturalHeight===1024;}));
    assert.equal(await page.getByRole('link', { name: /Nikolas/ }).count(), 0);
    assert.deepEqual(spotifyRequests, [], 'no Spotify request before a deliberate radio gesture');
    if (!muted) await page.waitForFunction(() => window.contextsForRadio.length === 2 && window.contextsForRadio.every(ctx => ctx.state === 'running'));
    const x0 = (await radio.boundingBox()).x;
    if (mode === 'portrait') {
      const area = await radio.boundingBox();
      await page.mouse.move(area.x + 14, area.y + area.height / 2);
      await page.mouse.down();
      await page.mouse.move(area.x - 26, area.y + area.height / 2, { steps: 6 });
      await page.mouse.up();
      await page.waitForFunction(x => document.querySelector('.max-beach-radio-control').getBoundingClientRect().x < x - 10, x0);
      assert.deepEqual(spotifyRequests, [], 'drag must not turn on the radio');
    } else {
      await radio.press('ArrowLeft');
      await page.waitForFunction(x => document.querySelector('.max-beach-radio-control').getBoundingClientRect().x < x - 10, x0);
    }
    const before = await radio.boundingBox();
    if (mode === 'portrait') await radio.tap({position:{x: Math.min(24,before.width / 2),y:10}});
    else await radio.press('Enter');
    const panel = page.getByRole('region', { name: 'Radio · ATY', exact: true });
    await panel.waitFor();
    const iframe = panel.locator('iframe');
    assert.equal(await iframe.getAttribute('src'), embed);
    assert.doesNotMatch(await iframe.getAttribute('allow'), /autoplay/);
    assert.equal(await panel.getByRole('link', { name: /Ouvrir ATY/ }).getAttribute('href'), artist);
    await page.frameLocator('iframe[title="Lecteur Spotify · ATY"]').getByText('Spotify fixture').waitFor();
    assert.deepEqual(spotifyRequests, [embed]);
    if (!muted) await page.waitForFunction(() => window.contextsForRadio.every(ctx => ctx.state === 'suspended'));
    else assert.equal(await page.evaluate(() => window.contextsForRadio.length), 0);
    const close = panel.getByRole('button', { name: 'Ranger le lecteur sans couper la musique' });
    const keptFrame = await iframe.elementHandle();
    if (mode === 'portrait') await close.tap();
    else { await close.focus(); await page.keyboard.press('Escape'); }
    await panel.waitFor({ state: 'hidden' });
    assert.equal(await keptFrame.evaluate(node => node.isConnected), true, 'hidden player must still be mounted');
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('max-beach-radio-control')), true);
    if (!muted) assert.equal(await page.evaluate(() => window.contextsForRadio.every(ctx => ctx.state === 'suspended')), true);
    await radio.press('Enter');
    await panel.waitFor();
    assert.equal(await keptFrame.evaluate(node => node === document.querySelector('iframe[title="Lecteur Spotify · ATY"]')), true);
    assert.deepEqual(spotifyRequests, [embed], 'reopen must preserve the Spotify session');
    await page.getByRole('button', { name: 'Éteindre la radio ATY' }).press('Enter');
    await page.locator('iframe[title="Lecteur Spotify · ATY"]').waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Allumer la radio ATY' }).waitFor();
    if (!muted) await page.waitForFunction(() => window.contextsForRadio.every(ctx => ctx.state === 'running'));
    else assert.equal(await page.evaluate(() => window.contextsForRadio.length), 0);
    await page.getByRole('button', { name: '← Retour au comptoir' }).tap();
    await page.locator('[data-sunset=max]').waitFor({state:'detached'});
    assert.equal(await radio.count(), 0);
    await page.getByRole('link', { name: /Nikolas/ }).waitFor();
    console.log(`PASS ${mode}: Radio vintage originale, ATY opt-in, persistent hologram, power switch and ${muted ? 'silent return' : 'temporary wave mute'}`);
    await phone.close();
  }
} finally { await browser.close(); }
