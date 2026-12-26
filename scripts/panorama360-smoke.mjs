import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const screenshots=process.env.PANORAMA_SCREENSHOTS;
async function mountFixture(scene){
 await scene.locator('body').evaluate(async()=>{const {mountPanorama360}=await import(new URL('./panorama360.js?v=1',location.href));mountPanorama360(document.querySelector('#stage'),document.querySelector('#world'));});
}
if(screenshots)await mkdir(screenshots,{recursive:true});
try{
 for(const [name,viewport,embedded,reducedMotion] of [
  ['portrait',{width:393,height:851},true,'reduce'],
  ['paysage',{width:851,height:393},false,'no-preference']
 ]){
  const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,reducedMotion});
  await context.addInitScript(()=>{Date.prototype.getHours=()=>12;sessionStorage.setItem('blacklace-audio','off');window.panoramaCameraRequests=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{window.panoramaCameraRequests++;throw Error('test camera denied')}});
  await context.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{night:false,phase:'phase-pause'}}));
  await context.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const destination='coastal-walk/?halte=1#sator';
  await page.goto(base+(embedded?'island/#'+encodeURIComponent(destination):destination));
  if(embedded)await page.locator('#enter').tap();
  const scene=embedded?page.frameLocator('#scene'):page;
  await scene.locator('#world[data-scene=sator] img[data-layer=far]:not([hidden])').waitFor();
  assert.equal(await scene.locator('#sator-large-marker').count(),0,'no noncanonical POI in public SATOR');
  await mountFixture(scene);
  const marker=scene.getByRole('button',{name:'Étude sphérique (test)',exact:true});await marker.waitFor();
  const locationBefore=embedded?await scene.locator('body').evaluate(()=>location.hash):new URL(page.url()).hash;
  const markerRect=await marker.boundingBox();assert.ok(markerRect?.height>=44);
  await marker.tap();
  const view=scene.locator('#panorama360[open]'),canvas=view.locator('canvas');
  await view.waitFor();await view.locator('canvas').evaluate(el=>{if(!el.width)throw Error('empty canvas')});
  await scene.locator('#panorama360[data-rendered]').waitFor({state:'attached'});
  assert.equal(await view.getAttribute('data-yaw'),String(-Math.PI/2));
  assert.equal(await scene.locator('body').evaluate(()=>window.panoramaCameraRequests),0);
  const bytes=await canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(Math.round(c.width*.5),Math.round(c.height*.5),1,1).data));
  if(screenshots)await page.screenshot({path:screenshots+'/sator-'+name+'.png'});
  // Touch moves the look only, never advances to the next scene.
  const rect=await canvas.boundingBox(),cdp=await context.newCDPSession(page);
  const x=Math.floor(rect.x+rect.width*.65),y=Math.floor(rect.y+rect.height*.60);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-80,y:y-30}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-150,y:y-55}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await cdp.detach();await view.evaluate(d=>new Promise((resolve,reject)=>{let attempts=0;const t=setInterval(()=>{if(Math.abs(Number(d.dataset.yaw)+Math.PI/2)>.15&&Math.abs(Number(d.dataset.pitch))>.05){clearInterval(t);resolve()}else if(++attempts>50){clearInterval(t);reject(Error('touch did not change heading/pitch'))}},40)}));
  assert.equal(await scene.locator('body').evaluate(()=>location.hash),locationBefore);
  assert.notDeepEqual(await canvas.evaluate(c=>Array.from(c.getContext('2d').getImageData(Math.round(c.width*.5),Math.round(c.height*.5),1,1).data)),bytes);
  // One full turn wraps exactly; inspect the join at south (-180°).
  await canvas.press('Home');
  for(let i=0;i<9;i++)await canvas.press('ArrowLeft');
  await view.evaluate(d=>new Promise((resolve,reject)=>{let n=0;const t=setInterval(()=>{if(Math.abs(Math.abs(Number(d.dataset.yaw))-Math.PI)<.00001){clearInterval(t);resolve()}else if(++n>50){clearInterval(t);reject(Error('south not reached'))}},20)}));
  if(screenshots)await page.screenshot({path:screenshots+'/seam-'+name+'.png'});
  await canvas.press('Home');
  for(let i=0;i<36;i++)await canvas.press('ArrowRight');
  await view.evaluate(d=>new Promise((resolve,reject)=>{let n=0;const t=setInterval(()=>{if(Math.abs(Number(d.dataset.yaw)+Math.PI/2)<.00001){clearInterval(t);resolve()}else if(++n>50){clearInterval(t);reject(Error('full turn did not wrap'))}},20)}));
  await view.getByRole('button',{name:'← Clairière SATOR',exact:true}).tap();
  assert.equal(await view.isHidden(),true);assert.equal(await scene.locator('body').evaluate(()=>location.hash),locationBefore);
  await scene.locator('#forward-marker').tap();
  await scene.locator('#world[data-scene=forest]').waitFor();
  assert.equal(await marker.isHidden(),true);
  if(!embedded){
   await page.goto(base+'coastal-walk/#sator');
   await page.locator('#stage[data-walk="walking"]').waitFor();await mountFixture(page);await marker.waitFor();
   await marker.tap();await view.waitFor();
   assert.equal(await page.locator('#stage').getAttribute('data-walk'),'paused','detour holds actual active walk');
   await view.getByRole('button',{name:'← Clairière SATOR',exact:true}).tap();
   assert.equal(await page.locator('#stage').getAttribute('data-walk'),'paused','return keeps original walk position');
   await page.locator('#walk-pause').tap();
   await page.locator('#stage[data-walk="walking"]').waitFor();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS private SATOR study',name,'touch, poles, seam, full rotation, voluntary return and next real walking leg');
  await context.close();
 }
 const night=await browser.newContext({viewport:{width:393,height:851},hasTouch:true,reducedMotion:'reduce'});
 await night.addInitScript(()=>{Date.prototype.getHours=()=>23;sessionStorage.setItem('blacklace-audio','off')});
 await night.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{night:true,phase:'phase-signal'}}));
 await night.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
 const p=await night.newPage();await p.goto(base+'coastal-walk/?halte=1#sator');await p.locator('#world[data-scene=sator] img[data-layer=far]:not([hidden])').waitFor();
 assert.equal(await p.locator('#sator-large-marker').count(),0,'no noncanonical POI at night');
 await mountFixture(p);assert.equal(await p.locator('#sator-large-marker').isHidden(),true,'test study remains hidden at night');
 await night.close();console.log('PASS night fallback: existing SATOR remains unchanged');
}finally{await browser.close()}
