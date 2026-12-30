import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const url='http://127.0.0.1:8080/blacklace-echo/coastal-walk/#celestial-plateau';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
await mkdir('artifacts',{recursive:true});
try {
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
    const context=await browser.newContext({viewport,timezoneId:'Europe/Paris'});
    const requests=[],errors=[];
    const start=viewport.width===390?'2026-12-30T16:29:00Z':'2026-12-30T16:57:00Z';
    await context.addInitScript(start=>{
      const Real=Date,m=performance.now();window.__ffTime=Real.parse(start);
      class TestDate extends Real{constructor(...a){super(...(a.length?a:[TestDate.now()]))}static now(){return window.__ffTime+performance.now()-m}}
      window.Date=TestDate;
      window.__ffStarts=[];const original=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){window.__ffStarts.push({wall:Date.now(),offset:args[1]||0,duration:this.buffer?.duration||0});return original.apply(this,args)};
    },start);
    await context.route('**/*',route=>{
      const r=route.request(),u=new URL(r.url());
      if(u.pathname.endsWith('/api/aloisia/ambience'))return route.fulfill({json:{phase:'phase-feuch',night:viewport.width!==390,scope:'global'},headers:{'access-control-allow-origin':'*'}});
      if(u.hostname!=='127.0.0.1'||r.method()!=='GET'||/\.(ogg|mp3|wav|m4a)$/.test(u.pathname))return route.abort();
      if(u.pathname.includes('/assets/audio/feuch-frequency/'))requests.push(u.pathname);
      return route.continue();
    });
    const outer=await context.newPage();outer.on('pageerror',e=>errors.push(e.message));
    let page=outer;
    if(viewport.width===390){
      await outer.goto('http://127.0.0.1:8080/blacklace-echo/island/#coastal-walk%2F%23celestial-plateau',{waitUntil:'domcontentloaded'});
      await outer.locator('#enter').click();
      await outer.waitForFunction(()=>document.querySelector('#scene')?.contentDocument?.querySelector('#feuch-frequency-panel'));
      page=outer.frames().find(f=>f.url().includes('/coastal-walk/'));assert.ok(page);
    }else await outer.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#feuch-frequency-panel:not([hidden])').waitFor();
    if(viewport.width===390){
      await page.waitForFunction(()=>document.querySelector('#world > img[data-layer=far]')?.getAttribute('src')?.includes('/celestial-plateau/day/'));
      assert.equal(await page.locator('#feuch-frequency-rig').isHidden(),true,'no stage before the scheduled start');
      await outer.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T16:30:00Z'));
      await page.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T16:30:00Z'));
    }else await page.locator('#feuch-frequency-panel button').click();
    await page.waitForFunction(()=>document.querySelector('#feuch-frequency-panel button')?.textContent==='Son actif',{},{timeout:90000});
    await page.waitForFunction(()=>!document.querySelector('#feuch-frequency-rig').hidden,{},{timeout:60000});
    assert.equal(requests.filter(x=>x.endsWith('.bin')).length,22);
    const rig=page.locator('#feuch-frequency-rig');assert.equal(await page.locator('#world').getAttribute('data-feuch-frequency'),'active');
    if(viewport.width===390)assert.equal(await page.locator('.night-discoveries').isHidden(),true,'festival scenography does not unlock astronomical night discoveries');
    assert.match(await page.locator('#world > img[data-layer=far]').getAttribute('src'),/celestial-plateau\/night\/master.webp$/);
    assert.match(await rig.locator('image[data-art]').getAttribute('href'),/celestial-plateau\/night\/master.webp$/);
    assert.equal(await rig.locator('[data-regie]').count(),1);
    await rig.locator('[data-regie-photo]').waitFor({state:'visible'});assert.match(await rig.locator('[data-equipment-art]').getAttribute('href'),/plateau-regie.webp$/);assert.equal(await rig.locator('[data-regie-fallback]').isHidden(),true);
    const starts=await outer.evaluate(()=>window.__ffStarts);const source=starts.find(s=>s.duration>180&&s.offset>0&&Math.abs(s.offset-((s.wall-Date.parse('2026-12-30T16:30:00Z'))/1000)%s.duration)<1.5);assert.ok(source,'actual festival buffer starts at daily session offset: '+JSON.stringify(starts));
    await page.waitForTimeout(1000);
    const beam=page.locator('#feuch-frequency-rig [data-beams] polygon').first();
    const before=[await beam.getAttribute('points'),await beam.getAttribute('opacity')];
    await page.waitForTimeout(600);
    const after=[await beam.getAttribute('points'),await beam.getAttribute('opacity')];
    assert.notEqual(before[0],after[0]);assert.notEqual(before[1],after[1]);assert.ok(Number(after[1])>=.43,'lights visible without waiting for audio peaks');
    await outer.screenshot({path:`artifacts/feuch-frequency-${viewport.width}x${viewport.height}-${viewport.width===390?'1730':'1757'}.png`});
    // Continue until the late part of the same session: no day/night visibility gate.
    await page.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T16:57:00Z'));
    if(viewport.width===390)await outer.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T16:57:00Z'));
    await page.waitForTimeout(600);assert.equal(await rig.isVisible(),true);
    await outer.emulateMedia({reducedMotion:'reduce'});await rig.waitFor({state:'visible',timeout:60000});await page.waitForTimeout(200);assert.equal(await rig.isVisible(),true);const still=await beam.getAttribute('points');await page.waitForTimeout(500);assert.equal(await beam.getAttribute('points'),still,'reduced motion keeps the nocturnal scene without sweeping beams');
    await outer.emulateMedia({reducedMotion:'no-preference'});
    assert.match(await page.locator('#feuch-frequency-panel').textContent(),/Overdream — Ultramarine/);
    // Daily stop ends the staging and prevents ongoing festival audio.
    await page.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T17:01:00Z'));
    if(viewport.width===390){await outer.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T17:01:00Z'));await outer.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().desired!=='feuch-frequency-ultramarine')}
    await page.waitForFunction(()=>document.querySelector('#feuch-frequency-rig').hidden&&document.querySelector('#feuch-frequency-panel button').hidden);
    // Outside event restore the unmodified astronomical phase and routes.
    await page.waitForFunction(night=>document.querySelector('#world > img[data-layer=far]')?.getAttribute('src')?.includes('/celestial-plateau/'+(night?'night':'day')+'/'),viewport.width!==390);
    await page.evaluate(()=>location.hash='#furnace');
    await page.waitForFunction(()=>document.querySelector('#feuch-frequency-panel').hidden);
    assert.equal(await page.locator('#world').getAttribute('data-feuch-frequency'),null);
    assert.equal(await rig.isHidden(),true);
    assert.deepEqual(errors,[]);
    console.log('Verified Feuch Frequency',viewport,requests.filter(x=>x.endsWith('.bin')).length,'parts, night master, actual reactive lights, late offset, reduced motion, automatic end and departure');
    await context.close();
  }
}finally{await browser.close()}
