import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire('/tmp/qa-playwright/package.json');
const { chromium } = require('playwright');
const target = 'http://127.0.0.1:4173/blacklace-echo/map';
let ready = false;
for (let attempt = 0; attempt < 120; attempt++) {
  try { if ((await fetch(new URL('./', target), {headers:{Accept:'text/html'}})).ok) { ready = true; break; } } catch {}
  await new Promise(resolve => setTimeout(resolve, 250));
}
assert.ok(ready, 'Built application did not start');
await mkdir('qa-output',{recursive:true});
const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
try {
  for (const device of [{name:'mobile',width:390,height:844,touch:true},{name:'desktop',width:1440,height:900,touch:false},{name:'landscape',width:844,height:390,touch:true}]) {
    const page = await browser.newPage({viewport:{width:device.width,height:device.height},hasTouch:device.touch,deviceScaleFactor:1,reducedMotion:'reduce'});
    await page.route('**/api/sherlock/public-feed',route=>route.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0}}}));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      const response = await page.goto(target,{waitUntil:'networkidle'});
      assert.ok(response?.ok(), 'Page failed to load');
      await page.getByRole('button',{name:'Village de Rotas',exact:true}).click();
      const visit = page.getByRole('dialog',{name:'La place de Rotas'});
      await visit.waitFor();
      await page.waitForFunction(()=>document.querySelector('.rv-scene')?.complete && document.querySelector('.rv-scene')?.naturalWidth > 0);
      const glow = page.locator('.bl-rotas-life');
      await glow.waitFor({state:'attached'});
      assert.equal(await glow.evaluate(el=>getComputedStyle(el).opacity),'0','No psychedelic drawing without a cocktail');
      assert.equal(await glow.evaluate(el=>getComputedStyle(el).pointerEvents),'none','Glow never blocks touch');
      // Depth map must never be painted over the real plaza image.
      await page.locator('.rv-depth-plate').waitFor({state:'attached'});
      assert.equal(await page.locator('.rv-depth-plate').evaluate(el=>getComputedStyle(el).display),'none','Auxiliary depth map must not cover Rotas');
      assert.equal(await page.locator('main.map-page').evaluate(el=>el.inert),true,'Background must be inert');
      assert.equal(await page.locator('.bl-build-marker').isVisible(),false,'Build marker must not cover the visit');
      assert.equal(await page.locator('.bl-build-footer').isVisible(),false,'Build footer must not cover the visit');
      await page.screenshot({path:`qa-output/rotas-${device.name}.png`});
      const actions = page.locator('.rv-viewport');
      await actions.getByRole('button',{name:'Fontaine centrale'}).click();
      assert.match(await page.locator('.rv-note').innerText(),/Fontaine centrale/);
      await page.getByRole('button',{name:'Relever le motif dans le carnet'}).click();
      assert.match(await page.locator('.rv-journal').innerText(),/1 motif relevé/);
      assert.match(await page.locator('.rv-camera output').innerText(),/165/);
      await page.getByRole('button',{name:'Fermer le détail',exact:true}).click();
      // The immersive view exposes camera control through the keyboard and gestures.
      const viewport = page.locator('.rv-viewport');
      await viewport.focus(); await page.keyboard.press('Home');
      for (let i=0;i<8;i++) await page.keyboard.press('+');
      assert.match(await page.locator('.rv-camera output').textContent(),/250/);
      await page.keyboard.press('Home'); await page.keyboard.press('ArrowRight');
      const transform = await page.locator('.rv-canvas').evaluate(el=>getComputedStyle(el).transform);
      await page.keyboard.press('ArrowLeft');
      if(device.name==='mobile') assert.notEqual(await page.locator('.rv-canvas').evaluate(el=>getComputedStyle(el).transform),transform,'Keyboard pan must move the camera');
      for (const [label,file,title] of [['Terrasses du thé','tea','Les terrasses du thé'],['Marché','market','La rue du marché'],['Escaliers et balcons','stairs','Les escaliers fleuris'],['La côte','coast','Le passage de la côte'],['Boutiques','shop','La rue des boutiques'],['La place','square','La place de Rotas']]) {
        await page.locator('.rv-paths summary').click();
        await page.getByRole('navigation',{name:'Étapes de la promenade'}).getByRole('button',{name:label,exact:true}).click();
        assert.equal(await page.locator('.rv-floating-title').textContent(),title);
        await page.waitForFunction(file=>{const img=document.querySelector('.rv-scene');return img?.src.endsWith('/'+file+'.webp')&&img.complete&&img.naturalWidth>0;},file);
        assert.equal(await page.locator('.rv-note').count(),0);
        if(device.name==='mobile') await page.screenshot({path:`qa-output/rotas-${file}-mobile.png`});
      }
      // Touch/pointer dragging moves the cover image, with no exposed blank edge.
      await page.mouse.move(device.width * .3, device.height * .35);
      await page.mouse.down(); await page.mouse.move(device.width * .4, device.height * .35,{steps:5}); await page.mouse.up();
      if(device.name==='mobile') {
        const cdp=await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:110,y:250,id:1},{x:200,y:250,id:2}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:70,y:250,id:1},{x:260,y:250,id:2}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        assert.ok(parseInt(await page.locator('.rv-camera output').innerText())>100,'Pinch must increase zoom');
        await cdp.detach();
      }
      // Click the selected scene again: loading must not get stuck.
      await page.locator('.rv-paths summary').click();
      await page.getByRole('navigation',{name:'Étapes de la promenade'}).getByRole('button',{name:'La place',exact:true}).click();
      assert.equal(await page.locator('.rv-image-status').count(),0);
      // Lighting follows the island clock; no manual night switch is exposed here.
      const dialogue = page.getByRole('region',{name:'Dialogue du lieu'});
      await dialogue.getByText('Personne à qui parler ici pour le moment.').waitFor();
      const [dock, scene] = await Promise.all([dialogue.boundingBox(), page.locator('.rotas-visit > .bl-inline-scene').boundingBox()]);
      assert.ok(dock && scene && scene.y + scene.height <= dock.y + 1,
        'The dialogue row must be below the rendered scene, not drawn on it');
      assert.match(await page.locator('.rv-journal').innerText(),/1 motif relevé/);
      await dialogue.locator('.bl-inline-line').focus();
      await page.keyboard.press('Escape');
      assert.equal(await visit.isVisible(),true);
      await page.screenshot({path:`qa-output/rotas-residents-${device.name}.png`});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1),'Horizontal page overflow');
       await page.getByRole('link',{name:'← Port de Porsa Rotas',exact:true}).click();
       await page.waitForURL('**/blacklace-echo/island/**');
       assert.equal(await page.locator('.rotas-visit').count(),0,'Returning to port must leave the plaza');
       await page.frameLocator('#scene').locator('#port').waitFor();

      assert.deepEqual(errors,[],'Browser runtime errors');
      console.log(`Rotas ${device.name}: scene navigation, images, zoom, keyboard, residents, return passed`);
      // Check the walk independently of the longer journey through the island.
      const island = page.frameLocator('#scene');
      await island.locator('#arrival-intro').click();
      await island.locator('#enter-without-camera').click();
      await island.locator('#walk-to-mj').click();
      await island.locator('#mj-exterior-explore').click();
      assert.equal(await island.getByRole('link',{name:'Balade ciné'}).count(),0);
      await page.evaluate(()=>window.blacklaceImmersion.navigate('balade/'));
      await island.locator('#stage[data-scene="lantern-path"]').waitFor();
      await island.locator('#start').click();
      const walk = page.frames().find(f=>new URL(f.url()).pathname.endsWith('/balade/'));
      await walk.waitForFunction(()=>parseFloat(document.querySelector('#line').style.transform.slice(7)) > .01);
      await island.locator('#auto').click();
      await island.locator('#atlas').click();
      await island.getByRole('button',{name:'La clairière SATOR',exact:true}).click();
      await island.locator('#stage[data-scene="sator"]').waitFor();
      await island.locator('#atlas').click();
      await island.locator('#trail').click();
      await island.locator('#world[data-scene="sator"]').waitFor();
      assert.equal(await island.locator('#enter').count(),0,'cinematic entry opens directly');
      await island.locator('#film-walk').click();
      await island.locator('#stage[data-scene="sator"]').waitFor();
      await island.locator('#signature').click();
      await island.locator('#port[data-phase="explore"]').waitFor();
      assert.ok((await page.goto(new URL('./balade/',target).href)).ok());
      await page.locator('#stage[data-scene="lantern-path"]').waitFor();
      await page.locator('#atlas').click();
      assert.equal(await page.locator('#places button').count(),5);
      await page.locator('#places img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
      await page.locator('#quit').click();
      await page.screenshot({path:`qa-output/balade-${device.name}.png`});
      assert.deepEqual(errors,[],'Walk runtime errors');
      console.log(`PASS Balade ciné · ${device.name}: port, playback, SATOR, trail, return, direct link and five images`);
    } catch(error) {
      await page.screenshot({path:`qa-output/failure-${device.name}.png`,fullPage:true});
      throw error;
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
