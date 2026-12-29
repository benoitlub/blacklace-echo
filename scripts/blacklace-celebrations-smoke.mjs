import {chromium} from '@playwright/test';import assert from 'node:assert/strict';
import {celebrations} from '../public/blacklace-events.mjs';
const origin=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-webgl']});
try {
 for(const [viewport,reduced,event] of [[{width:390,height:844},'no-preference',celebrations[0]],[{width:844,height:390},'no-preference',celebrations[1]],[{width:390,height:844},'reduce',celebrations[1]]]){
   const c=await browser.newContext({viewport,hasTouch:true,reducedMotion:reduced});
   await c.addInitScript(stamp=>{let base=stamp;Date.now=()=>base;window._testClock=ms=>{base=ms;};},event.startMs-1000);
   await c.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-reboot',night:true}}));
   const page=await c.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'max-liberty-sortie/?scene=plage&phase=night');
   await page.locator('#stage[data-scene=plage][data-walk=idle]').waitFor();
   const sky=page.locator('#celebration-sky'),party=page.locator('#party-filter');assert.equal(await sky.isVisible(),false);assert.equal(await party.isVisible(),false);
   await page.evaluate(ms=>window._testClock(ms),event.startMs+4200);
   await sky.waitFor();await party.waitFor();assert.equal(await sky.getAttribute('data-event'),event.id);assert.equal(await party.getAttribute('data-event'),event.id);assert.equal(await party.evaluate(e=>getComputedStyle(e).pointerEvents),'none');
   const pixels=()=>sky.evaluate(e=>{let d=e.getContext('2d').getImageData(0,0,e.width,e.height).data,n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n});
   await page.waitForFunction(()=>{const e=document.querySelector('#celebration-sky');return e&&e.getContext('2d').getImageData(0,0,e.width,e.height).data.some((x,i)=>i%4===3&&x>0)});
   assert.ok(await pixels()>100);
   await page.waitForFunction(()=>{const e=document.querySelector('#party-filter');return e&&e.getContext('2d').getImageData(0,0,e.width,e.height).data.some((x,i)=>i%4===3&&x>0)});const partyFirst=await party.evaluate(e=>e.toDataURL());
   const first=await sky.evaluate(e=>e.toDataURL());await page.evaluate(ms=>window._testClock(ms),event.startMs+6800);await page.waitForTimeout(300);
   const next=await sky.evaluate(e=>e.toDataURL());assert.equal(first===next,reduced==='reduce');assert.equal(partyFirst===await party.evaluate(e=>e.toDataURL()),reduced==='reduce');
   const anchor=await sky.evaluate(e=>{const r=e.getBoundingClientRect(),d=document.querySelector('#decor'),a=d.getBoundingClientRect();return {w:r.width,h:r.height,aw:a.width,ah:a.height,pointer:getComputedStyle(e).pointerEvents}});
   assert.equal(anchor.pointer,'none');assert.ok(anchor.w>=anchor.aw-1&&anchor.h>=anchor.ah-1);
   await page.evaluate(ms=>window._testClock(ms),event.endMs);
   await sky.waitFor({state:'hidden'});await party.waitFor({state:'hidden'});assert.equal(await pixels(),0);assert.equal(await party.evaluate(e=>e.getContext('2d').getImageData(0,0,e.width,e.height).data.some((x,i)=>i%4===3&&x>0)),false);
   assert.deepEqual(errors,[]);await c.close();console.log('PASS timed virtual celebration',viewport,reduced,event.id);
 }
}finally{await browser.close()}
