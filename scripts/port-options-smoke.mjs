import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-webgl'],
});
const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
try {
  for (const viewport of [{ width: 820, height: 360 }, { width: 393, height: 851 }]) {
    const context = await browser.newContext({ viewport, hasTouch: true, reducedMotion: 'reduce' });
    await context.addInitScript(() => { Date.prototype.getHours = () => 23; });
    await context.route('**/api/sherlock/public-feed', route => route.fulfill({ json: { entries: [] } }));
    await context.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-signal', night: true } }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + 'port/');
    const scene = page.frameLocator('#scene');
    await scene.locator('#arrival-intro').tap();
    assert.equal(await scene.locator('#enter').isVisible(), true);
    assert.equal(await page.locator('#face-tool').isHidden(), true, 'no second camera button during consent');
    await scene.locator('#enter-without-camera').tap();
    await scene.locator('#port[data-phase="dock"]').waitFor();
    assert.equal(await scene.locator('#landing-status').textContent(), 'Vous voilà sur l’île.');
    await scene.getByRole('button', {name:'Marcher vers la guérite →'}).tap();
    await scene.locator('#port[data-phase="kiosk"]').waitFor();
    await scene.getByRole('button', {name:'Sonner à la guérite'}).tap();
    await scene.getByRole('region', {name:'Accueil de Marie Jeanne'}).waitFor();
    assert.match(await scene.locator('#dialogue').innerText(), /volcan/);
    await scene.locator('#close-mj').tap();
    await scene.locator('#leave-kiosk').tap();
    await scene.locator('#explore').tap();
    await page.locator('#face-tool').waitFor();
    assert.equal(await scene.locator('#port').getAttribute('data-night'), 'true');
    assert.equal(await scene.locator('.port-tools, #face-toggle, #tracking-toggle, #recenter, .lowerbar').count(), 0);
    assert.equal(await scene.getByRole('link', {name:'Carte secondaire'}).count(), 0);
    assert.equal(await scene.getByRole('link', {name:'Balade ciné'}).isVisible(), true);
    await scene.getByRole('button',{name:'Guérite de Marie-Jeanne'}).tap();
    await scene.getByRole('button',{name:'Sonner à la guérite'}).waitFor();
    await scene.locator('#explore').tap();
    await scene.locator('[data-place="rotas"]').tap();
    await scene.locator('.rotas-visit').waitFor();
    await page.evaluate(() => window.blacklaceImmersion.navigate('port/'));
    const coast = scene.getByRole('button', { name: 'Sentier côtier', exact: true });
    await coast.waitFor();
    const coastBox = await coast.boundingBox();
    assert.ok(coastBox && coastBox.height >= 44 && coastBox.x >= 0 && coastBox.y >= 0 &&
      coastBox.x + coastBox.width <= viewport.width + 1 && coastBox.y + coastBox.height <= viewport.height + 1);
    await coast.tap();
    await scene.locator('#world[data-scene="coast"]').waitFor();
    assert.equal(await scene.getByRole('link', { name: 'Vers Rotas par les maisons' }).isVisible(), true);
    await page.evaluate(() => window.blacklaceImmersion.navigate('coastal-walk/#celestial-plateau'));
    await scene.locator('#world[data-scene="celestial-plateau"]').waitFor();
    const map = scene.getByRole('link', { name: /Carte secondaire/ });
    assert.equal(await map.isVisible(), false, 'map must be hidden outside the observatory');
    await scene.locator('#branch-marker').tap();
    await map.waitFor();
    assert.equal(await scene.locator('#world').getAttribute('data-scene'), 'observatory');
    assert.equal(await map.getAttribute('href'), '../map');
    const station = await map.boundingBox();
    assert.ok(station && station.x >= 0 && station.y >= 0 && station.x + station.width <= viewport.width + 1);
    await map.tap();
    await page.waitForFunction(() => new URL(document.querySelector('#scene').src).pathname.endsWith('/map'));
    assert.deepEqual(errors, []);
    console.log('PASS', viewport, 'one camera control, Rotas tappable, coast reachable from port, map only at Observatory');
    await context.close();
  }
  const moving=await browser.newContext({viewport:{width:820,height:360},hasTouch:true});
  await moving.route('**/api/sherlock/public-feed', route => route.fulfill({ json: { entries: [] } }));
  await moving.addInitScript(() => {
    window.portSoundBufferStarts=0;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      // Docking sounds are .45–.48s mono. The long ambient loops don't count.
      if (this.buffer && this.buffer.duration >= .44 && this.buffer.duration <= .49)
        window.portSoundBufferStarts++;
      return start.apply(this,args);
    };
  });
  const scenePage=await moving.newPage();
  await scenePage.goto(base+'port/');
  const port=scenePage.frameLocator('#scene');
  await port.locator('#arrival-intro').tap();
  await port.locator('#enter-without-camera').tap();
  await port.locator('#port[data-phase="crossing"]').waitFor();
  await port.locator('#port[data-phase="berth"]').waitFor();
  await port.locator('#port[data-phase="step"]').waitFor();
  await port.locator('#port[data-phase="dock"]').waitFor();
  const sounds=await scenePage.evaluate(() => window.portSoundBufferStarts);
  assert.ok(sounds>=1,'first step or mooring reaches the active shared sound bus');
  await moving.close();
  const fast=await browser.newContext({viewport:{width:393,height:851},hasTouch:true});
  const skipPage=await fast.newPage();
  await skipPage.goto(base+'port/');
  const skipPort=skipPage.frameLocator('#scene');
  await skipPort.getByRole('button',{name:'Aller directement au quai'}).tap();
  await skipPort.locator('#port[data-phase="dock"]').waitFor();
  await skipPort.getByRole('button',{name:'Marcher vers la guérite →'}).waitFor();
  await fast.close();
} finally { await browser.close(); }
