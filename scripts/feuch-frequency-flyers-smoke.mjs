import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const baseURL=new URL(base),poster='/assets/events/feuch-frequency-flyer.svg';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
mkdirSync('artifacts',{recursive:true});
try {
 const cases=[['day',393,851],['night',851,393]];
 if(process.env.FREQUENCY_TEST_PHASE&&!['day','night'].includes(process.env.FREQUENCY_TEST_PHASE))throw Error('Unknown test phase');
 for(const [phase,width,height] of cases.filter(([phase])=>!process.env.FREQUENCY_TEST_PHASE||phase===process.env.FREQUENCY_TEST_PHASE)) {
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await context.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>30;sessionStorage.setItem('blacklace-audio','off');},phase==='night'?22:14);
  // The flyer has no audio or analytics. Neither a test entry nor a sound
  // request may reach a remote service. Only local artwork is loaded.
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.pathname.endsWith('/api/sherlock/public-feed'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[],world:{hour:phase==='night'?22:14,feuch:0}}});
   if(url.pathname.endsWith('/api/aloisia/ambience'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:phase==='night'}});
   if(url.pathname.includes('/api/sherlock/visitor-count'))return route.request().method()==='POST'?route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}}):route.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:0,sessions:0}});
   if(url.origin!==baseURL.origin||route.request().resourceType()==='media'||/\.(?:mp3|wav|ogg|m4a|flac)(?:$|\?)/i.test(url.pathname))return route.abort();
   return route.continue();
  });
  const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
  const host=page.frameLocator('#scene'),flyer=host.getByRole('button',{name:'Lire le flyer Feuch Frequency',exact:true});
  const getDialog=()=>host.getByRole('dialog',{name:'Flyer : Feuch Frequency',exact:true});
  async function checkTarget(locator) {
   await locator.waitFor({state:'visible'});
   const bounds=await locator.boundingBox();
   assert.ok(bounds&&bounds.width>=44&&bounds.height>=44&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width+1&&bounds.y+bounds.height<=height+1,`reachable ${JSON.stringify(bounds)}`);
   assert.ok(await locator.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(el.ownerDocument.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'marker receives an ordinary tap');
  }
  async function openReader(site,routePath) {
   await checkTarget(flyer);await page.screenshot({path:`artifacts/frequency-${site}-${phase}-paper.png`});await flyer.tap();const dialog=getDialog();await dialog.waitFor();
   await dialog.getByText('Tous les jours · 17h30–18h00 (Heure de Paris)',{exact:true}).waitFor();
   await dialog.getByText('Plateau Céleste',{exact:true}).waitFor();
   const art=dialog.locator('img');assert.ok((await art.getAttribute('src')).endsWith(poster));await art.evaluate(img=>img.decode());
   assert.ok(await art.evaluate(img=>img.naturalWidth>0));
   const box=await dialog.boundingBox();assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1,'reader stays within viewport');
   const route=dialog.getByRole('link');const actual=new URL(await route.getAttribute('href'));
   assert.ok(actual.href.endsWith(routePath));assert.ok(!actual.hash.includes('celestial-plateau'),'no teleport');
   await page.screenshot({path:`artifacts/frequency-${site}-${phase}.png`});
   await dialog.getByRole('button',{name:'Refermer le flyer'}).tap();await dialog.waitFor({state:'hidden'});
   assert.ok(await flyer.evaluate(el=>el.ownerDocument.activeElement===el),'focus restored');
   await flyer.tap();await route.tap();
  }
  // Real landing entry, without forced PNJ presence or fake public visits.
  await page.goto(base+'port/');await host.locator('#arrival-intro').tap();
  assert.equal(await flyer.isVisible(),false);await host.locator('#enter-without-camera').tap();
  await host.locator('#walk-to-mj').tap();await host.locator('#mj-exterior-explore').tap();
  await host.locator('#port[data-phase=explore][data-night='+String(phase==='night')+']').waitFor();
  const shell=await page.evaluate(()=>window.flyerShellToken=crypto.randomUUID());
  await checkTarget(flyer);
  const paper=await flyer.boundingBox();
  for(const marker of [host.locator('#mj-landmark'),host.locator('[data-place=roundabout]')]){
   const b=await marker.boundingBox();assert.ok(b&&paper&&(b.x+b.width<=paper.x||paper.x+paper.width<=b.x||b.y+b.height<=paper.y||paper.y+paper.height<=b.y),'flyer never covers a real port destination');
  }
  await openReader('port','/porsa-rotas/#quai');await host.locator('#porsa').waitFor();
  assert.equal(await page.evaluate(()=>window.flyerShellToken),shell);
  await host.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();
  await host.getByRole('button',{name:'Suivre le quai',exact:true}).tap();
  await host.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
  await host.locator('[data-target=rotas]').tap();await host.locator('.rotas-visit[data-scene=square]').waitFor();
  if(width>height){
   const paths=host.locator('.rv-paths');await paths.locator('summary').tap();
   await paths.getByRole('button',{name:'Terrasses du thé',exact:true}).tap();await host.locator('.rotas-visit[data-scene=tea]').waitFor();
   await paths.locator('summary').tap();await paths.getByRole('button',{name:'Salon de thé',exact:true}).tap();
  }else{
   await host.getByRole('button',{name:'Salon de thé',exact:true}).tap();
   await host.getByRole('button',{name:'Entrer dans le salon de thé',exact:true}).tap();
  }
  await host.locator('.rotas-visit[data-scene=tea-interior][data-lighting='+phase+']').waitFor();
  const viewport=host.locator('.rv-viewport');await viewport.press('Home');if(width<height)for(let i=0;i<4;i++)await viewport.press('ArrowLeft');
  const pepin=host.getByRole('button',{name:'Soulever le coin du papier',exact:true});await checkTarget(pepin);await pepin.tap();
  await host.getByRole('link',{name:'Trouver la boutique de Pépin →'}).waitFor();
  await host.getByRole('button',{name:'Fermer le détail'}).tap();await viewport.press('Home');
  await checkTarget(flyer);await page.screenshot({path:`artifacts/frequency-rotas-${phase}-paper.png`});await flyer.tap();
  const detail=host.locator('.rv-note[data-find=tea-frequency-flyer]');await detail.waitFor();
  assert.match(await detail.textContent(),/17h30–18h00.*Plateau Céleste/);await detail.locator('img').evaluate(img=>img.decode());
  await page.screenshot({path:`artifacts/frequency-rotas-${phase}.png`});
  await detail.getByRole('button',{name:'Revenir aux terrasses ↗'}).tap();await host.locator('.rotas-visit[data-scene=tea]').waitFor();
  // Review the already reachable Max scene through the host's supported URL.
  await page.evaluate(()=>window.blacklaceImmersion.navigate('map?place=max'));await host.locator('.max-visit').waitFor();
  await openReader('max','/max-liberty-sortie/');await host.locator('#stage[data-scene=junction]').waitFor();
  assert.equal(await page.evaluate(()=>window.flyerShellToken),shell);
  await page.evaluate(()=>window.blacklaceImmersion.navigate('cafe-birdy/#sentier'));await host.locator('#sentier:not([hidden])').waitFor();
  await host.locator('html[data-birdy-phase='+phase+']').waitFor();
  await openReader('birdy','#lisiere');await host.locator('#lisiere:not([hidden])').waitFor();
  assert.equal(await page.evaluate(()=>window.flyerShellToken),shell);
  assert.deepEqual(errors,[]);
  console.log(`PASS ${phase} ${width}×${height}: port, Pépin + Rotas, Max, Birdy; exact programme, ordinary touch, close/focus, real next legs`);
  await context.close();
 }
}finally{await browser.close()}
