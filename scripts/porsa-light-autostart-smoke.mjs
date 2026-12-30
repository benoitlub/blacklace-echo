import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
try {
 for(const [name,reducedMotion] of [['normal','no-preference'],['reduced','reduce']]){
  const context=await browser.newContext({viewport:{width:393,height:851},hasTouch:true,reducedMotion});
  await context.addInitScript(()=>{Date.prototype.getHours=()=>23;sessionStorage.setItem('blacklace-audio','off')});
  let nightRequested=0,ambienceReceived=0,releaseNight,remoteNight=false;
  const nightGate=new Promise(resolve=>{releaseNight=resolve});
  await context.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.pathname.endsWith('/quai-nuit.webp')){nightRequested++;await nightGate;return r.continue()}
   if(u.pathname.endsWith('/api/aloisia/ambience')){ambienceReceived++;return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-feuch',night:remoteNight}})}
   if(u.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();
   return r.abort();
  });
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  // No ?phase override: the routine first requests the local-night master,
  // then Aloisia corrects it to day while the first artwork is still in flight.
  await page.goto(base+'porsa-rotas/#quai',{waitUntil:'domcontentloaded'});
  await page.locator('#porsa[data-phase=day]').waitFor();
  assert.ok(nightRequested>0&&ambienceReceived>0,'Both initial night master and remote day feed observed');
  releaseNight();
  const stage=page.locator('#porsa');
  await page.locator('#porsa-art[src$="quai-jour.webp"]').waitFor();await page.locator('#porsa-art').evaluate(i=>i.decode());
  assert.match(await page.locator('#porsa-art').getAttribute('src'),/quai-jour\.webp$/);
  if(name==='normal'){
   await page.waitForFunction(()=>Number(document.querySelector('#porsa').dataset.progress)>.025&&document.querySelector('#porsa').dataset.walk==='walking',null,{timeout:10000});
   await page.locator('#porsa-pause').tap();const held=await stage.getAttribute('data-progress');
   remoteNight=true;await page.locator('body').evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   await page.waitForTimeout(600);assert.ok(ambienceReceived>=2,'Remote phase really refreshed during the pause');assert.equal(await stage.getAttribute('data-progress'),held,'Aloisia refresh must not resume a paused route');
   await page.locator('#porsa-cancel').tap();await page.locator('#porsa[data-walk=idle][data-phase=night]').waitFor();await page.waitForTimeout(300);assert.equal(await stage.getAttribute('data-progress'),'0.000','Cancel remains idle');
   await page.getByRole('button',{name:'Suivre le quai',exact:true}).tap();await page.getByRole('button',{name:'Rejoindre le rond-point maintenant',exact:true}).tap();await page.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();await page.locator('#porsa-back').tap();await page.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();await page.waitForTimeout(400);assert.equal(await stage.getAttribute('data-progress'),'0.000','Return remains idle');
  }else{
   await page.locator('#porsa[data-walk=idle]').waitFor();await page.waitForTimeout(500);assert.equal(await stage.getAttribute('data-progress'),'0.000');assert.ok(await page.getByRole('button',{name:'Suivre le quai',exact:true}).isVisible());
  }
  assert.deepEqual(errors,[]);await context.close();console.log('PASS',name,'night master delayed, actual remote day phase, natural departure/hold and return');
 }
} finally {await browser.close()}
