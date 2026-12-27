import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

mkdirSync('artifacts',{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const ids=['natasha','marty','slobodane','nikolas'];
const names=['Natasha','Marty','Slobodane','Nikolas'];
function feed(hour,feuch,place='rotas') {
  const order=place==='max'?['nikolas',...ids.filter(id=>id!=='nikolas')]:ids;
  return {world:{hour,feuch},entries:order.map(actor=>({id:`presence:1:${actor}`,cycle:1,actor,kind:'waited',place})),residents:order.map(id=>({id,place,available:true,occupation:null})),dialogues:[],signals:[]};
}
try {
  for(const [name,width,height] of [['mobile',393,851],['desktop',1440,900]]) {
    const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
    let payload=feed(12,0),offline=false;
    payload.residents[0].occupation='broadcast';
    await context.route('**/api/sherlock/public-feed',route=>offline?route.fulfill({status:503,body:'unavailable'}):route.fulfill({json:payload,headers:{'access-control-allow-origin':'*'}}));
    await context.route('**/api/aloisia/ambience',route=>route.fulfill({json:{phase:'phase-signal'}}));
    await context.route('**/assets/rotas/Characters/natasha.webp',route=>route.fulfill({status:404}));
    await context.route('https://open.spotify.com/**',route=>route.fulfill({contentType:'text/html',body:'<title>Spotify test</title>'}));
    const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(base+'map?place=rotas');
    const rotas=page.getByRole('region',{name:'Dialogue du lieu'});
    const people=rotas.getByRole('combobox',{name:'Avec qui parler'});
    await people.locator('option[value="natasha"]').waitFor({state:'attached'});
    assert.equal(await page.locator('.rv-resident,.bl-resident-marker:visible').count(),0,'no portrait markers obstruct Rotas');
    const meet=async name=>people.selectOption({label:name});
    for(const name of names.slice(0,3)) {
      await meet(name);
      const topics=rotas.locator('.bl-two-options button');await topics.first().waitFor();assert.equal(await topics.count(),2);
      const initial=await rotas.locator('.bl-inline-line').innerText();
      await topics.first().click();
      const line=await rotas.locator('.bl-inline-line').innerText();
      assert.ok(line.length>20 && line!==initial);
      if(name==='Natasha')assert.ok((await rotas.getByRole('link',{name:'Ouvrir la transmission de Natasha'}).getAttribute('href')).endsWith('control#liveScreen'));
      await rotas.getByRole('button',{name:'Répondre',exact:true}).click();
      await topics.first().focus();
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.rotas-visit').count(),1,'Escape cannot exit while choosing');
      assert.equal(await people.inputValue(),ids[names.indexOf(name)],'Escape keeps selected resident');
    }
    await meet('Nikolas');
    await rotas.locator('.bl-two-options button').first().waitFor();
    assert.equal(await page.locator('.rv-note').count(),0,'resident selection opens no overlay');
    // Quiet early morning: no invented encounters, even if positions still exist.
    await meet('Natasha');
    payload=feed(3,0);
    await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await rotas.waitFor({state:'detached'});
    assert.equal(await rotas.getByRole('textbox').count(),0);
    // Stronger feuch opens the configured windows without moving anybody.
    payload=feed(3,3);
    await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await people.locator('option[value="natasha"]').waitFor({state:'attached'});
    await meet('Natasha');
    assert.equal(await rotas.getByRole('link',{name:'Ouvrir la transmission de Natasha'}).count(),0,'routine never fabricates a broadcast');
    // The shared host and Max Liberty expose encounters outside aria-hidden art.
    await context.unroute('**/assets/rotas/Characters/natasha.webp');
    payload=feed(20,1,'max');
    await page.goto(base+'island/#'+encodeURIComponent('map?place=max'));
    await page.locator('#enter').click();
    const scene=page.frameLocator('#scene');
    const maxDock=scene.getByRole('region',{name:'Dialogue du lieu'});
    const maxPeople=maxDock.getByRole('combobox',{name:'Avec qui parler'});
    await maxPeople.selectOption('nikolas');
    assert.equal(await maxDock.evaluate(e=>Boolean(e.closest('[aria-hidden="true"]'))),false);
    assert.equal(await maxDock.getByRole('textbox').count(),0);assert.equal(await maxDock.locator('.bl-two-options button').count(),2);
    await maxDock.getByRole('button',{name:'Tu prépares un set ?'}).click();
    await page.screenshot({path:`artifacts/resident-nikolas-${name}.png`});
    const [popup]=await Promise.all([context.waitForEvent('page'),maxDock.getByRole('link',{name:'Écouter la playlist de Nikolas',exact:true}).click({timeout:5000})]);
    await popup.close();
    await page.locator('#resume-external').waitFor();
    await page.locator('#resume-external').click();
    // No one is invented when the feed fails or reports nobody here.
    offline=true;
    await scene.locator('body').evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await maxDock.waitFor({state:'detached'});
    assert.equal(await maxDock.getByRole('textbox').count(),0);
    assert.equal(await scene.locator('.max-tablet-hotspot').count(),1);
    offline=false;payload={...feed(12,0,'max'),residents:[]};
    await scene.locator('body').evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await maxDock.waitFor({state:'detached'});
    assert.equal(await maxDock.getByRole('textbox').count(),0);
    assert.equal(await scene.locator('.max-tablet-hotspot').count(),1);
    payload=feed(12,0,'max');delete payload.residents;
    await scene.locator('body').evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await maxPeople.locator('option[value="marty"]').waitFor({state:'attached'});
    payload=feed(12,0,'sator');
    await page.evaluate(()=>window.blacklaceImmersion.navigate('coastal-walk/#sator'));
    await scene.locator('#world[data-scene="sator"]').waitFor();
    assert.equal(await scene.locator('#enter').count(),0,'SATOR est accessible sans rideau');
    const coastal=scene.locator('.bl-inline-static');
    const coastalPeople=coastal.getByRole('combobox',{name:'Avec qui parler'});
    await coastalPeople.selectOption('slobodane');
    await coastal.getByRole('link',{name:'Explorer le sentier et la forêt',exact:true}).click();
    await scene.locator('#world[data-scene="forest"]').waitFor();
    await coastal.waitFor({state:'hidden'}); // No relocation of a resident from SATOR into the forest.
    payload=feed(12,0,'port');
    await page.evaluate(()=>window.blacklaceImmersion.navigate('port/'));
    await scene.locator('#arrival-intro').click();
    await scene.locator('#enter-without-camera').click();
    await scene.locator('#walk-to-mj').click();
    await scene.locator('#mj-exterior-explore').click();
    const portDock=scene.locator('.bl-inline-static');
    await portDock.getByRole('combobox',{name:'Avec qui parler'}).selectOption('marty');
    await portDock.locator('.bl-two-options button').first().waitFor();assert.equal(await portDock.locator('.bl-two-options button').count(),2);assert.equal(await portDock.getByRole('textbox').count(),0);
    assert.deepEqual(errors,[]);
    console.log(`PASS ${name}: four conversations, hours/feuch, verified broadcasts, two local choices, portrait fallback, Spotify, offline and legacy feed`);
    await context.close();
  }
  const context=await browser.newContext(),page=await context.newPage();
  await page.goto(base+'experiments/encounters/');
  await page.waitForFunction(()=>document.querySelectorAll('.bl-resident-marker').length===3);
  await page.locator('#hour').evaluate(e=>{e.value='3';e.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.waitForFunction(()=>document.querySelectorAll('.bl-resident-marker').length===0);
  await page.locator('#feuch').selectOption('3');
  await page.waitForFunction(()=>document.querySelectorAll('.bl-resident-marker').length===3);
  assert.match(await page.locator('main').innerText(),/Simulation locale/);
  console.log('PASS local preview: hour and feuch controls change availability without a server write');
  await context.close();
} finally {await browser.close();}
