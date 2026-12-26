import {chromium,devices} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
mkdirSync('artifacts',{recursive:true});
const manifestExists=await fetch(base+'blacklace-events.mjs').then(r=>r.ok&&r.headers.get('content-type')?.includes('javascript')).catch(()=>false);
assert.ok(manifestExists,'the actual built manifest must exist; no fixture');
console.log('Manifest: actual build');
try{
 for(const [name,viewport] of [['portrait',{width:390,height:844}],['landscape',{width:844,height:390}]]){
  const context=await browser.newContext({...devices['Pixel 7'],viewport,serviceWorkers:'block',reducedMotion:'reduce'});
  await context.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-feuch',night:true}}));
  await context.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[]}}));
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-12-31T19:00:00Z')});
  const toggle=page.getByRole('button',{name:'Voir l’affiche : Les feux du 31'});
  async function checkPoster(place){
   await toggle.waitFor();
   const box=await toggle.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,JSON.stringify({name,place,box}));
   await toggle.tap();
   const dialog=page.getByRole('dialog',{name:'Affiche : Les feux du 31'});
   await dialog.waitFor();
   await dialog.locator('img').evaluate(i=>i.decode());
   assert.match(await dialog.innerText(),/22h00/);assert.match(await dialog.innerText(),/Fête de la naissance du Feuch/);assert.match(await dialog.innerText(),/23h59/);assert.match(await dialog.innerText(),/Plage de Max Liberty/);assert.match(await dialog.innerText(),/20h30 · Carnaval de Rotas/);
   assert.ok(await dialog.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1;}));
   await page.screenshot({path:'artifacts/feux-'+place+'-'+name+'.png'});
   await dialog.getByRole('button',{name:'Fermer l’affiche'}).tap();
   await dialog.waitFor({state:'detached'});
  }
  await page.goto(base+'map?place=max');
  await page.locator('.max-nikolas-screen').waitFor();
  await checkPoster('max');
  assert.equal(await page.locator('.max-nikolas-screen').count(),1);
  await page.goto(base+'map?place=rotas');
  const visit=page.locator('.rotas-visit');
  await visit.waitFor();
  await page.getByRole('button',{name:/Rue des boutiques/}).tap();
  await visit.and(page.locator('[data-scene="shop"]')).waitFor();
  await page.locator('.rv-shop-door').tap();
  await visit.and(page.locator('[data-scene="shop-interior"]')).waitFor();
  const video=page.getByLabel('Vidéo de Natasha');
  await video.waitFor();
  assert.equal(await video.evaluate(v=>v.autoplay&&v.muted&&v.loop&&v.playsInline&&!v.controls),true);
  await page.waitForFunction(()=>{const v=document.querySelector(".rv-shop-broadcast video");return v&&!v.paused&&v.readyState>=2;});
  const panel=await toggle.boundingBox();assert.ok(panel&&panel.width>=132&&panel.height>=54,JSON.stringify(panel));
  await checkPoster('boutique');
  await page.waitForFunction(()=>{const v=document.querySelector(".rv-shop-broadcast video");return v&&!v.paused&&v.muted&&!v.controls;});
  await page.clock.setFixedTime(new Date('2026-12-31T19:36:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await toggle.tap();
  const afterCarnival=page.getByRole('dialog',{name:'Affiche : Les feux du 31'});
  assert.doesNotMatch(await afterCarnival.innerText(),/Carnaval de Rotas/);
  await afterCarnival.getByRole('button',{name:'Fermer l’affiche'}).tap();
  // Advance past session 1 and then final expiry. Refresh timer also handles a long-lived scene.
  await page.clock.setFixedTime(new Date('2026-12-31T21:02:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await toggle.tap();
  const late=page.getByRole('dialog',{name:'Affiche : Les feux du 31'});
  await late.locator('img[src$="feux-du-31-minuit.svg"]').waitFor();
  assert.doesNotMatch(await late.innerText(),/22h00/);
  assert.match(await late.innerText(),/23h59/);
  await page.clock.setFixedTime(new Date('2026-12-31T23:02:00Z'));
  await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await late.waitFor({state:'detached'});
  await toggle.waitFor({state:'detached'});
  await page.waitForFunction(()=>{const v=document.querySelector(".rv-shop-broadcast video");return v&&!v.paused&&v.muted&&!v.controls;});
  assert.deepEqual(errors,[]);
  console.log('PASS '+name+': actual Max and shop views, touch controls, static poster, video retained, first-slot and final expiration');
  await context.close();
 }
 // Fail closed on missing manifest and before announcement window.
 for(const missing of [false,true]){
  const context=await browser.newContext();
  if(missing)await context.route('**/blacklace-events.mjs',r=>r.abort());
  const page=await context.newPage();await page.clock.install({time:new Date('2026-12-25T22:59:00Z')});
  await page.goto(base+'map?place=max');await page.locator('.max-nikolas-screen').waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.getByRole('button',{name:'Voir l’affiche : Les feux du 31'}).count(),0);
  await context.close();
 }
}finally{await browser.close();}
