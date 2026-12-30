import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const origin=process.env.PANO_ORIGIN??'http://127.0.0.1:8765';
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try {
 for(const [width,height] of [[390,844],[844,390],[1440,900]]){
  const mobile=width<500;
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.route('https://**/*',r=>r.request().url().includes('aloisia/ambience')?r.fulfill({json:{sky:'irise',skyUpdatedAt:new Date().toISOString()}}):r.abort());
  await page.goto(origin+'/siestodrome/?from=birdy&panorama=1');
  const ready=()=>page.waitForFunction(()=>document.querySelector('#scene').dataset.frameReady==='true');
  await ready();await page.locator('#entrer').click();await ready();await page.locator('#allonger').click();
  await page.waitForFunction(()=>document.querySelector('#scene').dataset.panorama==='true');
  const canvas=page.locator('#panorama180');
  await page.waitForFunction(()=>document.querySelector('#panorama180').dataset.pitch!==undefined);
  assert(await page.locator('#sortir').isVisible());assert(await page.locator('#hamac-book').isVisible());
  await page.waitForFunction(()=>document.querySelector('#hamac-book img').naturalWidth>0);
  const a=Number(await canvas.getAttribute('data-pitch'));
  if(mobile){
   const cdp=await page.context().newCDPSession(page);
   for(const [type,points] of [['touchStart',[{x:width/2,y:height*.32}]],['touchMove',[{x:width/2,y:height*.48}]],['touchEnd',[]]])await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
  }else{await page.mouse.move(width/2,height*.30);await page.mouse.down();await page.mouse.move(width/2,height*.47,{steps:10});await page.mouse.up();}
  assert(Number(await canvas.getAttribute('data-pitch'))>a);
  await page.locator('#scene').focus();for(let i=0;i<20;i++)await page.keyboard.press('ArrowUp');
  assert(Number(await canvas.getAttribute('data-pitch'))>50);
  await page.waitForFunction(()=>document.querySelector('#panorama180').dataset.sky==='irise');
  await page.locator('#hamac-book').click();
  assert(await page.locator('#noa-reading-paper').isVisible());
  assert(await page.locator('#noa-reading-paper p').count()>0);
  assert(await page.locator('#sortir').isVisible());
  const key='blacklace.reading.chroniques-du-feuch-2026';
  await page.locator('#noa-next-page').click();const saved=await page.evaluate(k=>localStorage.getItem(k),key);assert(Number(saved)>0);
  await page.locator('#noa-put-book').click();await page.locator('#hamac-book').click();
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),saved);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#sortir').getAttribute('href'),'../cafe-birdy/#sentier');
  await page.locator('#contempler').click();assert(await page.locator('#hamac-book').isVisible());assert(await page.locator('#sortir').isVisible());
  await page.locator('#restore').click();await page.locator('#relever').click();
  assert(await page.locator('#sortir').isVisible());
  assert.deepEqual(errors,[]);
  console.log('PASS',width,height,'continuous drag, sky, Aloisia iris, book, bookmark, persistent exit and fallback');
  await page.close();
 }
}finally{await browser.close()}
