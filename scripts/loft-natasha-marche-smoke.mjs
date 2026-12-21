import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const launch = {executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']};
const browser = await chromium.launch(launch);
async function test(width,height,reducedMotion='no-preference'){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion});
 try{
  await ctx.addInitScript(()=>{window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL='/test-feed';sessionStorage.setItem('blacklace-audio','off');});
  await ctx.route('**/test-feed',route=>route.fulfill({json:{world:{cycle:78},residents:[{id:'natasha',place:'rotas',scene:'natasha-loft',occupation:'studio-session',available:true}]}}));
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'loft-natasha/',{waitUntil:'networkidle'});
  if(reducedMotion!=='reduce'){
   const touch=await ctx.newCDPSession(page);
   for(const [type,xy] of [['touchStart',[width/2,height/2]],['touchMove',[width/2+45,height/2+22]],['touchEnd',null]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]});
   }
   await page.locator('body[data-loft-frame=true]').waitFor();
   assert.equal(new URL(page.url()).hash,'');
  }
  await page.locator('#forward').tap();
  if(reducedMotion!=='reduce'){
   await page.waitForFunction(()=>document.querySelector('#steps').value>.07);
   assert.equal(new URL(page.url()).hash,'');
   await page.locator('#pause-walk').tap();
   await page.locator('#pause-walk[aria-label="Reprendre la marche"]').waitFor();
   const stopped=await page.locator('#steps').getAttribute('value');
   await page.waitForTimeout(200);
   assert.equal(await page.locator('#steps').getAttribute('value'),stopped);
   await page.locator('#pause-walk').tap();
  }
  await page.waitForURL('**/#seuil');
  await page.locator('body[data-loft-stage=seuil]').waitFor();
  assert.equal(await page.locator('#pause-walk').isHidden(),true);
  await page.locator('#forward').tap();
  await page.waitForURL('**/#interieur');
  await page.locator('#figure[src$="lit-ses-notes.png"]').waitFor();
  await page.locator('[data-loft-topic=news]').tap();
  await page.locator('#figure[src$="accueille.png"]').waitFor();
  await page.locator('[data-loft-topic=studio]').tap();
  await page.locator('#figure[src$="au-micro.png"]').waitFor();
  await page.locator('#back').tap();
  await page.waitForURL('**/#seuil');
  await page.locator('body[data-loft-stage=seuil]').waitFor();
  await page.locator('#back').tap();
  await page.waitForURL('**/#approche');
  await page.locator('body[data-loft-stage=approche]').waitFor();
  assert.match(await page.locator('#back').getAttribute('href'),/scene=quai$/);
  assert.deepEqual(errors,[]);
  console.log(`Loft ${width}x${height} ${reducedMotion}: aller, retour et poses OK`);
 }finally{await ctx.close();}
}
try{await Promise.all([test(393,800),test(800,360),test(393,800,'reduce')]);}
finally{await browser.close();}
