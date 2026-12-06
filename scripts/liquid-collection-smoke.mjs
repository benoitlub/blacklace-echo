import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {spawn} from 'node:child_process';
mkdirSync('artifacts',{recursive:true});
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const server=process.env.ISLAND_URL?null:spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--port','8080','--host','127.0.0.1'],{stdio:'ignore'});
if(server){let ready=false;for(let i=0;i<60;i++){try{ready=(await fetch(origin)).ok}catch{}if(ready)break;await new Promise(r=>setTimeout(r,200))}if(!ready){server.kill();throw Error('Local server did not start')}}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try {
 for(const [name,width,height] of [['desktop',1366,850],['mobile',393,851]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'});
  await context.addInitScript(()=>!localStorage.getItem('blacklace.finds.v1')&&localStorage.setItem('blacklace.finds.v1',JSON.stringify({
    'forest:Champignon du Feuch':{name:'Champignon du Feuch',kind:'mushroom',scene:'forest'},
    'coast:Prisme marin':{name:'Prisme marin',kind:'crystal',scene:'coast'}
  })));
  await context.route('**/api/**',route=>route.fulfill({json:{entries:[],residents:[],world:{hour:12,feuch:0},phase:'phase-signal'}}));
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR:',e.message)});
  await page.goto(origin+'island/#'+encodeURIComponent('coastal-walk/#forest'));
  const frame=page.frameLocator('#scene');
  try{await frame.locator('#world[data-scene=forest]').waitFor({timeout:5000})}catch(e){console.error(page.frames().map(f=>f.url()));console.error((await page.locator('body').innerText()).slice(0,400));throw e}
  await page.locator('#enter').click();await frame.locator('#enter').click();
  await page.getByRole('button',{name:'Sac · 2',exact:true}).click();
  await page.getByRole('button',{name:'Manger · Champignon du Feuch',exact:true}).click();
  await page.waitForFunction(()=>window.blacklaceCollection.snapshot().amount>.5);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('blacklace.finds.v1'))['forest:Champignon du Feuch'].consumedAt!=null),true);
  assert.equal(await page.locator('#bag-dialog').isVisible(),false);
  assert.match(await frame.locator('.layer').first().evaluate(el=>getComputedStyle(el).filter),/blacklace-liquid/);
  assert.equal(await frame.locator('#forward-marker').evaluate(el=>getComputedStyle(el).filter.includes('blacklace-liquid')),false);
  const scale=await frame.locator('feDisplacementMap').last().getAttribute('scale');assert.ok(Number(scale)>10);
  const dx=await frame.locator('feOffset').first().getAttribute('dx');
  await page.waitForFunction(value => {
    const offset = document.querySelector('#scene').contentDocument.querySelector('feOffset');
    return offset && offset.getAttribute('dx') !== value;
  }, dx);
  await page.screenshot({path:`artifacts/liquid-${name}-forest.png`});
  await page.locator('#island-bag').click();
  assert.equal(await page.getByRole('button',{name:'Manger · Champignon du Feuch',exact:true}).count(),0);
  await page.getByRole('button',{name:'Activer · Prisme marin',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>window.blacklaceCollection.snapshot().profiles),['feuch','sator']);
  await page.evaluate(()=>window.blacklaceImmersion.navigate('map?place=max'));
  await frame.locator('.max-master').waitFor();
  await page.waitForFunction(()=>window.blacklaceCollection.snapshot().amount>.5);
  assert.match(await frame.locator('.max-master').evaluate(el=>getComputedStyle(el).filter),/blacklace-liquid/);
  await page.screenshot({path:`artifacts/liquid-${name}-max.png`});
  await page.evaluate(()=>window.blacklaceImmersion.navigate('rotas/'));
  await frame.locator('img.rv-scene').first().waitFor();
  assert.match(await frame.locator('img.rv-scene').first().evaluate(el=>getComputedStyle(el).filter),/blacklace-liquid/);
  await page.screenshot({path:`artifacts/liquid-${name}-rotas.png`});
  await page.locator('#island-calm').click();
  await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>window.blacklaceCollection.snapshot().amount),0);
  // CSS filter transition must settle; no residual geometric warp may remain.
  await page.waitForTimeout(1100);
  assert.equal(await frame.locator('img.rv-scene').first().evaluate(el=>getComputedStyle(el).filter.includes('blacklace-liquid')),false);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('#island-bag').click();await page.getByRole('button',{name:'Activer · Prisme marin',exact:true}).click();
  await page.waitForTimeout(3100);
  assert.equal(await frame.locator('feDisplacementMap').last().getAttribute('scale'),'0');
  await page.locator('#island-bag').click();
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#island-bag').evaluate(el=>document.activeElement===el),true);
  await page.goto(origin+'coastal-walk/index.html#forest');
  await page.locator('#island-bag').click();
  assert.equal(await page.getByRole('button',{name:'Manger · Champignon du Feuch',exact:true}).count(),0,'consumed item stays eaten after reload');
  await page.getByRole('button',{name:'Fermer',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Champignon du Feuch — ramasser',exact:true}).count(),0,'consumed item does not respawn');
  assert.deepEqual(errors,[]);
  console.log(`PASS ${name}: migration, eat once, flowing pixels, stable UI, combination, continuity Max/Rotas, calm, reduced motion, focus`);
  await context.close();
 }
}finally{await browser.close();server?.kill()}
