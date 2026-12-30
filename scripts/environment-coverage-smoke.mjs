import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {profilesFor} from '../public/environment-interactions.mjs';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const trail=['coast','coast-forest','sator','forest','waterfall','mangrove','volcanic-descent','celestial-plateau','furnace','lantern-path'];
try{
 for(const phase of ['day','night']){
  const c=await b.newContext({viewport:{width:1280,height:720},hasTouch:true,reducedMotion:'reduce'});
  await c.addInitScript(hour=>{Date.prototype.getHours=()=>hour;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>30;sessionStorage.setItem('blacklace-audio','off')},phase==='night'?23:12);
  await c.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===new URL(base).origin&&r.request().method()==='GET')return r.continue();if(u.pathname.endsWith('/api/aloisia/ambience'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:phase==='night'}});if(u.pathname.endsWith('/api/sherlock/public-feed'))return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[]}});return r.abort()});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  for(const id of trail){
   const profile=profilesFor(id,phase).find(i=>i.kind==='plant');assert.ok(profile);
   await p.goto(base+'coastal-walk/?halte=1#'+id,{waitUntil:'domcontentloaded'});
   await p.locator('#world[data-scene="'+id+'"]').waitFor();await p.locator('#world img[data-layer=far]:not([hidden])').first().waitFor();
   const marker=p.locator('[data-environment-id="'+profile.id+'"]');await marker.waitFor();
   const bounds=await marker.boundingBox();assert.ok(bounds&&bounds.width>=44&&bounds.height>=44&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=1280&&bounds.y+bounds.height<=720,id);
   // Native keyboard invocation is independent from mouse and phone interaction
   // already verified by the shell test; actual source crop must be sampled.
   await marker.press('Enter');
   const layer=p.locator('.bl-environment-interactions');
   await p.waitForFunction(()=>document.querySelector('.bl-environment-interactions')?.dataset.motionSample==='true',null,{timeout:5000});
   assert.equal(await layer.getAttribute('data-reaction'),profile.id);
   console.log('PASS actual artwork',phase,id,profile.id);
   for(const fauna of profilesFor(id,phase).filter(i=>i.kind==='bird')){
    await p.waitForTimeout(1450);
    const animal=p.locator('[data-environment-id="'+fauna.id+'"]');await animal.waitFor();
    await animal.press('Enter');await animal.waitFor({state:'hidden',timeout:5000});
    assert.equal(await layer.getAttribute('data-reaction'),fauna.id);
    console.log('PASS actual fauna',phase,id,fauna.id);
   }
  }
  assert.deepEqual(errors,[]);await c.close();
 }
}finally{await b.close()}
