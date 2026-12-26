import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const base='http://127.0.0.1:8080/blacklace-echo/';
const windows=[
  [Date.parse('2026-12-31T21:00:00Z'),90000],
  [Date.parse('2026-12-31T22:59:00Z'),120000],
];
assert.ok(existsSync('public/blacklace-events.mjs'),'the shared schedule must be part of this checkout');
console.log('Schedule: real shared manifest');
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-webgl']});
try {
  for(const [w,h] of [[390,844],[844,390]]) {
    const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:'no-preference',timezoneId:'Europe/Paris'});
    await context.addInitScript(()=>localStorage.setItem('blacklace-audio','off'));
    await context.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:true}}));
    await context.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    const sky=page.locator('#plateau-event-sky');
    const master=page.locator('#world[data-scene="celestial-plateau"] > img[data-layer="far"]:not([hidden])');
    const time=async ms=>page.clock.setFixedTime(new Date(ms));
    await time(windows[0][0]-1000);
    await page.goto(base+'coastal-walk/?halte=1#celestial-plateau');
    await master.waitFor(); await master.evaluate(e=>e.decode());
    await sky.waitFor({state:'attached'});
    assert.equal(await sky.isVisible(),false,'before window');
    assert.match(await master.getAttribute('src'),/celestial-plateau\/night\/master\.webp/);
    const links=await page.locator('#forward-marker,#back-marker,#branch-marker').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('href')));
    assert.deepEqual(links,['#furnace','#volcanic-descent','#observatory']);
    for(const [start,duration] of windows) {
      await time(start+5000);
      await sky.waitFor({state:'visible'});
      const bounds=await sky.boundingBox();
      assert.ok(bounds && bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=w+1&&bounds.y+bounds.height<h*.25);
      assert.equal(await sky.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
      assert.equal(await sky.locator('svg').evaluate(e=>e.getBoundingClientRect().width>0),true);
      assert.equal(await sky.getAttribute('data-still'),'false');
      assert.equal(await sky.getAttribute('data-finale'),String(duration>90000));
      const animation=await sky.locator('.plateau-event-orbits').evaluate(e=>getComputedStyle(e).animationName);
      assert.equal(animation,'plateau-event-orbit');
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.waitForFunction(()=>document.querySelector('#plateau-event-sky').dataset.still==='true');
      assert.equal(await sky.locator('.plateau-event-orbits').evaluate(e=>getComputedStyle(e).animationName),'none');
      await page.screenshot();
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.waitForFunction(()=>document.querySelector('#plateau-event-sky').dataset.still==='false');
      assert.equal(await sky.evaluate(e=>Number(getComputedStyle(e).opacity)),.9);
      assert.equal(await page.locator('#branch-marker').isVisible(),true);
      assert.deepEqual(await page.locator('#forward-marker,#back-marker,#branch-marker').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('href'))),links);
      await page.locator('#branch-marker').tap();
      await page.locator('#world[data-scene="observatory"]').waitFor();
      await sky.waitFor({state:'hidden'});
      await page.goBack();
      await page.locator('#world[data-scene="celestial-plateau"]').waitFor();
      await sky.waitFor({state:'visible'});
      await page.screenshot();
      await time(start+duration);
      await sky.waitFor({state:'hidden'});
      assert.equal(await sky.isVisible(),false,'end exclusive');
      assert.equal(await page.locator('#branch-marker').isVisible(),true);
    }
    await time(Date.parse('2027-01-02T21:00:00Z'));
    await page.waitForTimeout(300);
    assert.equal(await sky.isVisible(),false,'does not recur');
    assert.deepEqual(errors,[]);
    console.log('PASS',w,h,'motion and still','real Plateau night master, both one-time windows, navigation, exit/return, normal view after');
    await context.close();
  }
} finally {await browser.close()}
