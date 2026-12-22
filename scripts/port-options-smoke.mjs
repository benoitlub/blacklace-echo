import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-webgl'],
});
const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
try {
  for (const viewport of [{ width: 820, height: 360 }, { width: 360, height: 820 }, { width: 393, height: 851 }]) {
    const context = await browser.newContext({ viewport, hasTouch: true, reducedMotion: 'reduce' });
    await context.addInitScript(() => { Date.prototype.getHours = () => 23; });
    let feed = { entries: [], residents: [{id:'marie-jeanne', place:'port', scene:'marie-jeanne-booth', occupation:'welcome', available:true}] };
    await context.route('**/api/sherlock/public-feed', route => route.fulfill({ json: feed }));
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
    const booth = scene.getByRole('region', {name:'Guérite de Marie-Jeanne'});
    const art = booth.locator('#mj-art');
    const bell = booth.getByRole('button', {name:'Sonner à la guérite'});
    await bell.waitFor();
    assert.equal(await scene.locator('#mj-present-portrait').isVisible(),true);
    await art.evaluate(image => image.decode());
    assert.match(await art.getAttribute('src'), /guerite-marie-jeanne(?:-[A-Za-z0-9_-]+)?\.webp$/);
    const bellBox = await bell.boundingBox();
    const artBox = await art.boundingBox();
    assert.ok(bellBox && artBox && bellBox.width >= 44 && bellBox.height >= 44);
    const actual = {x:bellBox.x+bellBox.width/2,y:bellBox.y+bellBox.height/2};
    assert.ok(Math.abs((actual.x-artBox.x)/artBox.width-.7817)<.012);
    assert.ok(Math.abs((actual.y-artBox.y)/artBox.height-.6674)<.012);
    const crop = await art.evaluate(image => ({w:image.naturalWidth,h:image.naturalHeight,position:getComputedStyle(image).objectPosition,fit:getComputedStyle(image).objectFit}));
    assert.deepEqual(crop,{w:1672,h:941,position:'78.17% 66.74%',fit:'cover'});
    assert.equal(await scene.getByRole('button', {name:'Sentier côtier',exact:true}).isVisible(), false);
    await page.touchscreen.tap(actual.x,actual.y);
    await scene.getByRole('region', {name:'Accueil de Marie Jeanne'}).waitFor();
    assert.match(await scene.locator('#dialogue').innerText(), /volcan/);
    assert.equal(await scene.locator('.mj-speaker').innerText(), 'Marie-Jeanne');
    assert.equal(await art.isVisible(), true,'dialogue stays with the same illustration');
    const dock = await scene.locator('#mj-dock').boundingBox();
    const imageWithDialogue = await art.boundingBox();
    assert.ok(dock && imageWithDialogue && imageWithDialogue.y+imageWithDialogue.height<=dock.y+1,'dialogue row does not cover the décor');
    const hit = async control => {
      if(!await control.isVisible())return;
      const rect=await control.boundingBox();
      if(!rect)return;
      const buttons=await booth.getByRole('button').all();
      for(const button of buttons){
        if(!await button.isVisible())continue;
        const b=await button.boundingBox();
        assert.ok(b&& (b.x+b.width<=rect.x || rect.x+rect.width<=b.x || b.y+b.height<=rect.y || rect.y+rect.height<=b.y), 'no overlap with island HUD');
      }
    };
    await hit(page.locator('#island-bag'));
    await hit(page.locator('#sound'));
    await scene.locator('#next').tap();
    assert.match(await scene.locator('#dialogue').innerText(), /trompé de bateau/);
    await scene.locator('#close-mj').tap();
    await scene.locator('#leave-kiosk').tap();
    await scene.locator('#explore').tap();
    await page.locator('#face-tool').waitFor();
    assert.equal(await scene.locator('#port').getAttribute('data-night'), 'true');
    assert.equal(await scene.locator('.port-tools, #face-toggle, #tracking-toggle, #recenter, .lowerbar').count(), 0);
    assert.equal(await scene.getByRole('link', {name:'Carte secondaire'}).count(), 0);
    assert.equal(await scene.getByRole('link', {name:'Balade ciné'}).isVisible(), true);
    feed = {entries:[],residents:[{id:'marie-jeanne',place:'rotas',occupation:'tea-break',available:true}]};
    await scene.getByRole('button',{name:'Guérite de Marie-Jeanne'}).tap();
    await scene.locator('#mj-scene[data-presence="away"]').waitFor();
    assert.equal(await bell.isHidden(),true);
    assert.equal(await scene.locator('#mj-present-portrait').isHidden(),true);
    assert.equal(await scene.locator('#welcome').isHidden(),true);
    assert.match(await scene.locator('#mj-prompt').innerText(),/n’est pas à la guérite/);
    feed = {entries:[],residents:[{id:'marie-jeanne',place:'port',scene:'marie-jeanne-booth',occupation:'welcome',available:true}]};
    await booth.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await bell.waitFor();
    await bell.tap();
    await booth.locator('#welcome').waitFor();
    feed = { entries: [] }; // Signal missing: no cached or inferred presence.
    await booth.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await booth.locator('#mj-prompt').waitFor();
    assert.match(await booth.locator('#mj-prompt').innerText(),/Sherlock ne confirme pas/);
    assert.equal(await booth.locator('#welcome').isHidden(),true);

    await scene.locator('#mj-explore').tap();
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
    console.log('PASS', viewport, 'full illustrated booth, painted bell, compact dialog without HUD collisions, direct port entry and embedded onward routes');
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
