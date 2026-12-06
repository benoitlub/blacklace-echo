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
    const markers=page.locator('.bl-resident-marker[data-resident]');
    await page.waitForFunction(()=>document.querySelectorAll('.bl-resident-marker').length===3);
    assert.equal(await page.locator('.rv-resident').count(),0,'no duplicate old presence markers');
    assert.equal(await markers.first().isVisible(),false,'Rotas portraits never cover the scene');
    const people=page.getByRole('button',{name:/Habitants ·/});
    const meet=async name=>{
      await people.click();
      await page.getByRole('button',{name,exact:true}).click();
    };
    for(let i=0;i<3;i++) {
      await meet(names[i]);
      const dialog=page.getByRole('dialog',{name:'Rencontre avec '+names[i],exact:true});
      await dialog.waitFor();
      assert.match(await dialog.innerText(),/Dialogue local scénarisé/);
      await dialog.locator('.bl-resident-topics button').first().click();
      assert.ok((await dialog.locator('.bl-resident-reply').innerText()).length>20);
      if(i===0){await dialog.locator('.bl-panel-portrait').waitFor({state:'detached'});assert.ok((await dialog.getByRole('link',{name:'Ouvrir la transmission de Natasha'}).getAttribute('href')).endsWith('control#liveScreen'));}
      await page.keyboard.press('Escape');
      assert.equal(await dialog.isVisible(),false);
      assert.equal(await people.evaluate(e=>e===document.activeElement),true,'focus returns to the opener');
      assert.equal(await page.locator('.rotas-visit').count(),1,'Escape closes only the encounter');
    }
    await page.getByRole('button',{name:/Habitants ·/}).click();
    await page.getByRole('button',{name:'Nikolas',exact:true}).click();
    await page.locator('.rv-note').getByRole('heading',{name:'Nikolas',exact:true}).waitFor();
    await page.getByRole('button',{name:'Fermer le détail'}).click();
    await page.getByRole('button',{name:/Habitants ·/}).click();
    await page.getByRole('button',{name:'Natasha',exact:true}).click();
    await page.getByRole('dialog',{name:'Rencontre avec Natasha',exact:true}).waitFor();
    assert.equal(await page.locator('.rv-note').count(),0,'the habitants list opens the same encounter');
    await page.keyboard.press('Escape');
    // Quiet early morning: no invented encounters, even if positions still exist.
    await meet('Natasha');
    payload=feed(3,0);
    await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await page.waitForFunction(()=>document.querySelectorAll('.bl-resident-marker').length===0);
    assert.equal(await page.locator('.bl-resident-panel').isVisible(),false);
    assert.match(await page.locator('.bl-resident-notice').innerText(),/rencontre.*plus disponible/i);
    // Stronger feuch opens the configured windows without moving anybody.
    payload=feed(3,3);
    await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await page.waitForFunction(()=>document.querySelectorAll('.bl-resident-marker').length===3);
    await meet('Natasha');
    assert.equal(await page.getByRole('link',{name:'Ouvrir la transmission de Natasha'}).count(),0,'routine never fabricates a broadcast');
    await page.keyboard.press('Escape');
    // The shared host and Max Liberty expose encounters outside aria-hidden art.
    await context.unroute('**/assets/rotas/Characters/natasha.webp');
    payload=feed(20,1,'max');
    await page.goto(base+'island/#'+encodeURIComponent('map?place=max'));
    await page.locator('#enter').click();
    const scene=page.frameLocator('#scene');
    await scene.getByRole('button',{name:'Rencontrer Nikolas',exact:true}).click();
    const nikolas=scene.getByRole('dialog',{name:'Rencontre avec Nikolas',exact:true});
    assert.equal(await nikolas.evaluate(e=>Boolean(e.closest('[aria-hidden="true"]'))),false);
    await nikolas.getByRole('button',{name:'Le DJ set',exact:true}).click();
    await page.screenshot({path:`artifacts/resident-nikolas-${name}.png`});
    const [popup]=await Promise.all([context.waitForEvent('page'),nikolas.getByRole('link',{name:'Écouter la playlist de Nikolas',exact:true}).click({timeout:5000})]);
    await popup.close();
    await page.locator('#resume-external').waitFor();
    await page.locator('#resume-external').click();
    // Loss of the feed closes an open encounter; an empty modern list stays empty.
    offline=true;
    await scene.locator('body').evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await scene.locator('.bl-resident-encounters[data-state="unavailable"]').waitFor();
    assert.equal(await nikolas.isVisible(),false);
    assert.equal(await scene.locator('.bl-resident-marker').count(),0);
    offline=false;payload={...feed(12,0,'max'),residents:[]};
    await scene.locator('body').evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await scene.locator('.bl-resident-encounters[data-state="ready"]').waitFor();
    assert.equal(await scene.locator('.bl-resident-marker').count(),0,'empty modern list overrides old entries');
    payload=feed(12,0,'max');delete payload.residents;
    await scene.locator('body').evaluate(()=>window.dispatchEvent(new Event('hashchange')));
    await scene.getByRole('button',{name:'Rencontrer Marty',exact:true}).waitFor();
    payload=feed(12,0,'sator');
    await page.evaluate(()=>window.blacklaceImmersion.navigate('coastal-walk/#sator'));
    await scene.locator('#enter').click();
    await scene.getByRole('button',{name:'Rencontrer Slobodane',exact:true}).click();
    const slobodane=scene.getByRole('dialog',{name:'Rencontre avec Slobodane',exact:true});
    await slobodane.getByRole('link',{name:'Explorer le sentier et la forêt',exact:true}).click();
    await scene.locator('#world[data-scene="forest"]').waitFor();
    assert.equal(await scene.locator('.bl-resident-marker').count(),0,'the visit cannot relocate a resident from SATOR into the forest');
    payload=feed(12,0,'port');
    await page.evaluate(()=>window.blacklaceImmersion.navigate('port/'));
    await scene.locator('#arrival-intro').click();
    await scene.locator('#enter-without-camera').click();
    await scene.locator('#explore').click();
    await scene.getByRole('button',{name:'Rencontrer Marty',exact:true}).click();
    await scene.getByRole('dialog',{name:'Rencontre avec Marty',exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log(`PASS ${name}: four conversations, hours/feuch, verified broadcasts, keyboard, portrait fallback, Spotify, offline and legacy feed`);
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
