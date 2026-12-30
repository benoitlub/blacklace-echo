import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url='http://127.0.0.1:8080/blacklace-echo/coastal-walk/#celestial-plateau';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try {
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
    const context=await browser.newContext({viewport,timezoneId:'Europe/Paris'});
    const requests=[],errors=[];
    await context.addInitScript(()=>{
      const Real=Date,m=performance.now();window.__ffTime=Real.parse('2026-12-30T16:31:00Z');
      class TestDate extends Real{constructor(...a){super(...(a.length?a:[TestDate.now()]))}static now(){return window.__ffTime+performance.now()-m}}
      window.Date=TestDate;
    });
    await context.route('**/*',route=>{
      const r=route.request(),u=new URL(r.url());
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
    if(viewport.width!==390)await page.locator('#feuch-frequency-panel button').click();
    await page.waitForFunction(()=>document.querySelector('#feuch-frequency-panel button')?.textContent==='Son actif',{},{timeout:90000});
    await page.waitForFunction(()=>!document.querySelector('#feuch-frequency-rig').hidden,{},{timeout:60000});
    assert.equal(requests.filter(x=>x.endsWith('.bin')).length,22);
    await page.waitForTimeout(1000);
    const beam=page.locator('#feuch-frequency-rig [data-beams] polygon').first();
    const before=[await beam.getAttribute('points'),await beam.getAttribute('opacity')];
    await page.waitForTimeout(600);
    const after=[await beam.getAttribute('points'),await beam.getAttribute('opacity')];
    assert.notEqual(before[0],after[0]);assert.notEqual(before[1],after[1]);
    assert.match(await page.locator('#feuch-frequency-panel').textContent(),/Overdream — Ultramarine/);
    // Daily stop ends the staging and prevents ongoing festival audio.
    await page.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T17:01:00Z'));
    if(viewport.width===390){await outer.evaluate(()=>window.__ffTime=Date.parse('2026-12-30T17:01:00Z'));await outer.waitForFunction(()=>window.blacklaceSharedAudio.music.playbackSnapshot().desired!=='feuch-frequency-ultramarine')}
    await page.waitForFunction(()=>document.querySelector('#feuch-frequency-rig').hidden&&document.querySelector('#feuch-frequency-panel button').hidden);
    await page.evaluate(()=>location.hash='#furnace');
    await page.waitForFunction(()=>document.querySelector('#feuch-frequency-panel').hidden);
    assert.deepEqual(errors,[]);
    console.log('Verified Feuch Frequency',viewport,requests.filter(x=>x.endsWith('.bin')).length,'parts, actual reactive lights, automatic end and departure');
    await context.close();
  }
}finally{await browser.close()}
