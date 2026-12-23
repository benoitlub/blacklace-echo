import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  headless: true,
  args: ['--no-sandbox', '--disable-webgl'],
});
const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
try {
  for (const viewport of [{ width: 820, height: 360 }, { width: 360, height: 820 }, { width: 393, height: 851 }, { width: 851, height: 393 }]) {
    const context = await browser.newContext({ viewport, hasTouch: true, reducedMotion: 'reduce' });
    const night = viewport.width === 360 || viewport.width === 851;
    await context.addInitScript(hour => { Date.prototype.getHours = () => hour; Date.prototype.getMonth = ()=>11; Date.prototype.getDate=()=>24; }, night ? 23 : 12);
    const resident={id:'marie-jeanne',place:'port',scene:'marie-jeanne-booth',occupation:'welcome',available:true};
    let feed = { entries: [], residents: [resident] }, offline=false;
    await context.route('**/api/sherlock/public-feed', route => offline ? route.fulfill({status:503,json:{error:'offline'}}) : route.fulfill({ json: feed }));
    await context.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-signal', night } }));
    let actualEntries=1;
    await context.route('**/api/sherlock/visitor-count', async route=>{
      const req=route.request();
      if(req.method()==='POST'){
        assert.equal(req.postData(),'island/entry');actualEntries++;
        return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
      }
      return route.fulfill({json:{entries:actualEntries},headers:{'access-control-allow-origin':'*'}});
    });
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
    const outside=scene.getByRole('region',{name:'Devant la guérite de Marie-Jeanne'});
    await outside.waitFor();
    assert.equal(await scene.locator('#mj-scene').isHidden(),true,'do not enter automatically');
    const door=outside.locator('#mj-door');
    if(night) {
      await scene.locator('#port[data-night-art-ready="true"]').waitFor();
      const art=outside.locator('#mj-exterior-art-night');
      await art.evaluate(image=>image.decode());
      assert.equal(await art.isVisible(),true,'real nocturnal artwork is visible');
      assert.match(await art.getAttribute('src'),/guerite-mj-exterieur-nuit/);
      assert.equal(await outside.locator('#mj-exterior-art').isHidden(),true,'no daylight art at night');
      assert.equal(await outside.locator('#mj-night-door').isHidden(),true,'no redundant footer entrance when artwork is present');
    } else {
      await outside.locator('#mj-exterior-art').evaluate(image=>image.decode());
      assert.equal(await outside.locator('#mj-exterior-art').isVisible(),true);
      assert.equal(await outside.locator('#mj-exterior-art-night').isHidden(),true,'no nighttime art by day');
    }
    const noel=outside.locator(night?'#mj-noel-night':'#mj-noel-day');
    await noel.waitFor({state:'visible'});
    assert.equal(await outside.locator(night?'#mj-noel-day':'#mj-noel-night').isHidden(),true);
    assert.ok(await noel.locator('.mj-noel-bulb').count()>12);
    const placement=await noel.evaluate(svg=>{
      const r=svg.getBoundingClientRect(), img=svg.parentElement.querySelector(svg.id.endsWith('night')?'#mj-exterior-art-night':'#mj-exterior-art');
      const b=img.getBoundingClientRect(), [x,y]=getComputedStyle(img).objectPosition.split(' ').map(a=>parseFloat(a)/100);
      const fit=Math.max(b.width/1024,b.height/576);
      return {deltaX:Math.abs(r.x-(b.x+(b.width-1024*fit)*x)),deltaY:Math.abs(r.y-(b.y+(b.height-576*fit)*y)),deltaW:Math.abs(r.width-1024*fit),deltaH:Math.abs(r.height-576*fit),pointer:getComputedStyle(svg).pointerEvents,motion:getComputedStyle(svg.querySelector('.mj-noel-bulb')).animationName};
    });
    assert.ok(placement.deltaX<1 && placement.deltaY<1 && placement.deltaW<1 && placement.deltaH<1,JSON.stringify(placement));
    assert.equal(placement.pointer,'none');
    assert.equal(placement.motion,'none');
    const board=outside.locator(night?'#mj-visitor-night':'#mj-visitor-day');
    await board.waitFor({state:'visible'});
    await board.locator('.mj-visitor-value').waitFor();
    await scene.locator((night?'#mj-visitor-night':'#mj-visitor-day')+'[aria-label="2 entrées sur les 30 derniers jours, non uniques"]').waitFor();
    assert.equal(await board.locator('.mj-visitor-value').textContent(),'0002');
    assert.equal(actualEntries,2,'one real entry signal, no scene tracking');
    assert.equal(await board.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
    await door.waitFor();
    assert.equal(await door.isVisible(),true);
    const doorBox=await door.boundingBox();
    assert.ok(doorBox && doorBox.width>=44 && doorBox.height>=44 && doorBox.x>=0 && doorBox.x+doorBox.width<=viewport.width+1);
    if(process.env.PORT_SCREENSHOTS) await page.screenshot({path:process.env.PORT_SCREENSHOTS+'/outside-'+viewport.width+'.png'});
    await door.tap();
    await scene.locator('#port[data-phase="kiosk"]').waitFor();
    const booth = scene.getByRole('region', {name:'Guérite de Marie-Jeanne'});
    const art = booth.locator('#mj-art');
    const landscape=viewport.width>viewport.height;
    const bell = booth.locator(landscape?'#ring-mj':'#talk-mj');
    await bell.waitFor();
    const actor=booth.locator('#mj-at-desk');
    await actor.evaluate(img=>img.decode());
    assert.equal(await actor.isVisible(),true);
    assert.equal(await booth.getAttribute('data-presence'),'here');
    if(process.env.PORT_SCREENSHOTS) await page.screenshot({path:process.env.PORT_SCREENSHOTS+'/mj-'+viewport.width+'.png'});
    await art.evaluate(image => image.decode());
    assert.match(await art.getAttribute('src'), /guerite-marie-jeanne(?:-[A-Za-z0-9_-]+)?\.webp$/);
    const bellBox = await bell.boundingBox();
    const artBox = await art.boundingBox();
    assert.ok(bellBox && artBox && bellBox.width >= 44 && bellBox.height >= 44);
    const actual = {x:bellBox.x+bellBox.width/2,y:bellBox.y+bellBox.height/2};
    if(landscape){
      const fit=Math.max(artBox.width/1672,artBox.height/941),iw=1672*fit,ih=941*fit;
      const expectedX=artBox.x+(artBox.width-iw)*.7817+iw*.7817;
      const expectedY=artBox.y+(artBox.height-ih)*.30+ih*.6674;
      assert.ok(Math.abs(actual.x-expectedX)<2);
      assert.ok(Math.abs(actual.y-expectedY)<2);
      assert.ok(actual.y<artBox.y+artBox.height,'painted bell remains inside scene');
    }
    const crop = await art.evaluate(image => ({w:image.naturalWidth,h:image.naturalHeight,position:getComputedStyle(image).objectPosition,fit:getComputedStyle(image).objectFit}));
    assert.deepEqual(crop,{w:1672,h:941,position:landscape?'78.17% 30%':'49% 66.74%',fit:'cover'});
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
        assert.ok(b&& (b.x+b.width<=rect.x || rect.x+rect.width<=b.x || b.y+b.height<=rect.y || rect.y+rect.height<=b.y), 'no overlap with island HUD: '+JSON.stringify({rect,b,text:await button.innerText()}));
      }
    };
    if(process.env.PORT_SCREENSHOTS) await page.screenshot({path:process.env.PORT_SCREENSHOTS+'/dialogue-'+viewport.width+'.png'});
    await hit(page.locator('#island-bag'));
    await hit(page.locator('#sound'));
    await scene.locator('#next').tap();
    assert.match(await scene.locator('#dialogue').innerText(), /trompé de bateau/);
    await scene.locator('#close-mj').tap();
    await scene.locator('#leave-kiosk').tap();
    await outside.waitFor();
    await scene.locator('#mj-back-pontoon').tap();
    await scene.locator('#explore').tap();
    await page.locator('#face-tool').waitFor();
    assert.equal(await scene.locator('#port').getAttribute('data-night'), String(night));
    assert.equal(await scene.locator('.port-tools, #face-toggle, #tracking-toggle, #recenter, .lowerbar').count(), 0);
    assert.equal(await scene.getByRole('link', {name:'Carte secondaire'}).count(), 0);
    assert.equal(await scene.getByRole('link', {name:'Balade ciné'}).isVisible(), true);
    feed={entries:[],residents:[{...resident,place:'rotas',occupation:'tea-break'}]};
    await scene.getByRole('button',{name:'Guérite de Marie-Jeanne'}).tap();
    await outside.waitFor();
    await door.tap();
    await scene.locator('#mj-scene[data-presence="away"]').waitFor();
    assert.equal(await actor.isHidden(),true);
    assert.equal(await bell.isHidden(),true);
    assert.equal(await booth.locator('#welcome').isHidden(),true);
    feed={entries:[],residents:[resident]};
    await booth.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await bell.waitFor();
    await bell.tap();
    await booth.locator('#welcome').waitFor();
    feed={entries:[]};
    await booth.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await scene.locator('#mj-scene[data-presence="unknown"]').waitFor();
    assert.equal(await actor.isHidden(),true);
    assert.equal(await booth.locator('#welcome').isHidden(),true);
    assert.equal(await bell.isHidden(),true);
    feed={entries:[],residents:[resident]};
    await booth.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await bell.waitFor();
    offline=true;
    await booth.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await scene.locator('#mj-scene[data-presence="unknown"]').waitFor();
    assert.equal(await actor.isHidden(),true);
    assert.equal(await bell.isHidden(),true);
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
    assert.equal(await page.locator('#bl-anon-settings').count(),0,'no stats overlay');
    await map.tap();
    await page.waitForFunction(() => new URL(document.querySelector('#scene').src).pathname.endsWith('/map'));
    assert.deepEqual(errors, []);
    console.log('PASS', viewport, 'full illustrated booth, painted bell, compact dialog without HUD collisions, direct port entry and embedded onward routes, Noël aligned with source art');
    await context.close();
  }
  const moving=await browser.newContext({viewport:{width:820,height:360},hasTouch:true});
  await moving.route('**/api/sherlock/visitor-count',route=>route.fulfill({status:route.request().method()==='POST'?204:200,body:route.request().method()==='POST'?'':JSON.stringify({entries:0}),headers:{'access-control-allow-origin':'*'}}));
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
  await port.locator('#walk-to-mj').tap();
  await port.locator('#port[data-phase="walking"]').waitFor();
  await port.locator('#port[data-phase="exterior"]').waitFor();
  assert.equal(await port.locator('#mj-scene').isHidden(),true);
  await moving.close();
  const fast=await browser.newContext({viewport:{width:393,height:851},hasTouch:true});
  await fast.addInitScript(()=>{Date.prototype.getMonth=()=>0;Date.prototype.getDate=()=>7;});
  const skipPage=await fast.newPage();
  await skipPage.goto(base+'port/');
  const skipPort=skipPage.frameLocator('#scene');
  await skipPort.getByRole('button',{name:'Aller directement au quai'}).tap();
  await skipPort.locator('#port[data-phase="dock"]').waitFor();
  await skipPort.getByRole('button',{name:'Marcher vers la guérite →'}).waitFor();
  await skipPort.getByRole('button',{name:'Marcher vers la guérite →'}).tap();
  await skipPort.locator('#port[data-phase="exterior"]').waitFor();
  assert.equal(await skipPort.locator('#mj-noel-day').isHidden(),true);assert.equal(await skipPort.locator('#mj-noel-night').isHidden(),true);
  await fast.close();
  const failedArt=await browser.newContext({viewport:{width:360,height:820},hasTouch:true,reducedMotion:'reduce'});
  await failedArt.addInitScript(()=>{Date.prototype.getHours=()=>23;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;});
  await failedArt.route('**/*guerite-mj-exterieur-nuit*.png',route=>route.abort());
  const fallbackPage=await failedArt.newPage();
  await fallbackPage.goto(base+'port/');
  const fallbackPort=fallbackPage.frameLocator('#scene');
  await fallbackPort.locator('#skip').tap();
  await fallbackPort.locator('#walk-to-mj').tap();
  await fallbackPort.locator('#port[data-phase="exterior"]').waitFor();
  const fallbackDoor=fallbackPort.locator('#mj-night-door');
  await fallbackDoor.waitFor();
  assert.equal(await fallbackPort.locator('#mj-exterior-art').isHidden(),true);
  assert.equal(await fallbackPort.locator('#mj-exterior-art-night').isHidden(),true);
  assert.equal(await fallbackPort.locator('#mj-noel-day').isHidden(),true);assert.equal(await fallbackPort.locator('#mj-noel-night').isHidden(),true);
  await fallbackDoor.tap();
  await fallbackPort.locator('#port[data-phase="kiosk"]').waitFor();
  console.log('PASS nocturnal art unavailable: no daylight flash, fallback harbour and door remain usable');
  await failedArt.close();
} finally { await browser.close(); }
