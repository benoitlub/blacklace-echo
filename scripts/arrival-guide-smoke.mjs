import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const resident={id:'marie-jeanne',place:'port',scene:'marie-jeanne-booth',occupation:'welcome',available:true};
await mkdir('artifacts',{recursive:true});
try{
 for(const [name,viewport,night,reducedMotion] of [['portrait',{width:393,height:851},false,'reduce'],['landscape',{width:851,height:393},true,'no-preference']]){
  if(process.env.GUIDE_VIEWPORT&&process.env.GUIDE_VIEWPORT!==name)continue;
  const ctx=await browser.newContext({viewport,hasTouch:true,reducedMotion});let feed={entries:[],residents:[resident]},offline=false;
  await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>30},night?23:12);
  await ctx.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin===new URL(base).origin)return r.continue();if(url.pathname.endsWith('/api/sherlock/public-feed'))return offline?r.fulfill({status:503,json:{error:'offline'}}):r.fulfill({json:feed});if(url.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({json:{phase:'phase-signal',night}});if(url.pathname.endsWith('/api/sherlock/visitor-count'))return r.fulfill({status:r.request().method()==='POST'?204:200,body:r.request().method()==='POST'?'':JSON.stringify({entries:1,sessions:0}),headers:{'access-control-allow-origin':'*'}});return r.abort()});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'island/');
  const scene=page.frameLocator('#scene');
  await scene.locator('#arrival-intro').waitFor();await scene.locator('#arrival-guide-ideas').waitFor({state:'attached'});assert.equal(await scene.locator('.arrival-guide-follow').isHidden(),true,'no animal over the initial welcome');
  await scene.locator('#arrival-intro').tap();await scene.locator('#enter-without-camera').tap();
  await scene.locator('#port[data-phase=dock]').waitFor();
  const animal=scene.locator('.arrival-guide-follow');await animal.waitFor();await animal.locator('img').evaluate(img=>img.decode());
  const animation=await animal.locator('img').evaluate(el=>getComputedStyle(el).animationName);assert.equal(animation,reducedMotion==='reduce'?'none':'guide-trot');
  if(reducedMotion!=='reduce'){const first=await animal.locator('img').evaluate(el=>getComputedStyle(el).transform);await page.waitForTimeout(2100);assert.notEqual(await animal.locator('img').evaluate(el=>getComputedStyle(el).transform),first,'real motion rendered');}
  await page.screenshot({path:`artifacts/arrival-guide-${name}-quai.png`});
  await animal.tap();await scene.locator('#port[data-phase=exterior]').waitFor();
  if(night)await scene.locator('#port[data-night-art-ready=true]').waitFor();await scene.locator('#mj-door').tap();
  await scene.locator('#mj-scene[data-presence=here]').waitFor();
  const board=scene.locator('#arrival-guide-ideas');await board.tap();
  const dialog=scene.getByRole('dialog',{name:'Quelques idées de visite'});await dialog.waitFor();assert.match(await dialog.innerText(),/Suggestions de Marie-Jeanne/);assert.match(await dialog.innerText(),/17h30–18h00/);assert.equal(await dialog.locator('li').count(),3);
  feed={entries:[],residents:[{...resident,place:'rotas'}]};await scene.locator('#mj-scene').evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await scene.locator('#mj-scene[data-presence=away]').waitFor();assert.match(await dialog.innerText(),/Panneau d’information/);assert.equal(await scene.locator('#mj-actor-plane').isHidden(),true);
  await page.screenshot({path:`artifacts/arrival-guide-${name}-board.png`});
  offline=true;await scene.locator('#mj-scene').evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await scene.locator('#mj-scene[data-presence=unknown]').waitFor();assert.equal(await scene.locator('#talk-mj').isHidden(),true);
  await dialog.getByRole('button',{name:'Fermer'}).tap();assert.equal(await dialog.isHidden(),true);
  await board.tap();await dialog.getByRole('button',{name:'Continuer vers le rond-point ↗'}).tap();await scene.locator('#porsa[data-place=quai]').waitFor();
  // When motion is enabled the normal walk starts automatically; the existing waypoint permits skipping.
  await scene.locator('[data-target=rond]').tap();await scene.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  await animal.waitFor();await animal.locator('img').evaluate(img=>img.decode());
  await page.screenshot({path:`artifacts/arrival-guide-${name}-rond.png`});
  await animal.tap();if(reducedMotion!=='reduce'){await scene.locator('#porsa[data-walk=walking][data-branch=plage]').waitFor();await scene.locator('[data-target=plage]').tap()}
  await scene.locator('#porsa[data-place=plage]').waitFor();await scene.locator('[data-target=max]').tap();
  await scene.locator('.max-visit').waitFor({timeout:30000});assert.match(await page.locator('#scene').getAttribute('src'),/map\?place=max/);
  await scene.getByRole('link',{name:'Sortir du Max ↗'}).tap();await scene.locator('#stage[data-scene=junction][data-walk=idle]').waitFor();
  await scene.locator('[data-target=cote]').tap();await scene.locator('#stage[data-scene=cote][data-walk=idle]').waitFor({timeout:30000});
  await scene.locator('[data-target=coast-exit]').tap();await scene.locator('#world[data-scene=coast]').waitFor({timeout:30000});
  assert.deepEqual(errors,[]);
  await page.goto(base+'island/?magnetisme=1');await scene.locator('#port[data-phase=explore]').waitFor();await animal.waitFor();await scene.locator('.arrival-guide-skip').tap();assert.equal(await animal.isHidden(),true);assert.equal(await scene.locator('[data-place=roundabout]').isVisible(),true);
  await page.goto(base+'island/');await scene.locator('#port[data-phase=explore]').waitFor();await scene.locator('.arrival-guide-animal').waitFor({state:'attached'});assert.equal(await animal.isHidden(),true,'skip persists in ordinary route');
  await page.goto(base+'island/?magnetisme=0');await scene.locator('#port[data-phase=explore]').waitFor();await page.waitForTimeout(500);assert.equal(await scene.locator('.arrival-guide-animal').count(),0,'explicit opt-out no animal');assert.equal(await scene.locator('#arrival-guide-ideas').count(),0,'explicit opt-out no board');
  await ctx.close();console.log('PASS',name,'real port, animated animal, true presence, absent/unknown board, actual roundabout and beach, ordinary visit and optional opt-out');
 }
}finally{await browser.close()}
