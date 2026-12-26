import {chromium} from 'playwright';import assert from 'node:assert/strict';
const base='http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
async function open(page,path){await page.goto(base+path,{waitUntil:'domcontentloaded'});}
async function visible(page,selector){await page.locator(selector).waitFor({state:'visible',timeout:15000});}
try{
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  const ctx=await browser.newContext({viewport,hasTouch:true,isMobile:true});await ctx.route('https://**/*',r=>r.abort());const page=await ctx.newPage();
  await open(page,'siestodrome/?qa=1');await page.waitForFunction(()=>document.querySelector('#scene')?.dataset.frameReady==='true');
  await page.waitForFunction(()=>document.documentElement.hasAttribute('data-bl-ui-idle'),{},{timeout:10000});
  await visible(page,'#bl-ui-reveal');await page.locator('#bl-ui-reveal').tap();assert.equal(await page.locator('html').getAttribute('data-bl-ui-idle'),null);
  await page.locator('#entrer').tap();await visible(page,'#rencontre');await page.locator('#rencontre').tap();
  await page.waitForTimeout(5000);assert.equal(await page.locator('html').getAttribute('data-bl-ui-idle'),null);await visible(page,'#welcome');
  await open(page,'porsa-rotas/?phase=day#rond');await visible(page,'#porsa-choices button[data-target="rotas"]');
  assert.equal(await page.locator('#porsa-choices button').count(),4);
  assert.equal(await page.locator('#porsa-choices button[data-target="rotas"]').getAttribute('data-bl-ui-waypoint'),'');
  await page.waitForFunction(()=>document.querySelector('#porsa')?.dataset.walk==='idle');
  for(const button of await page.locator('#porsa-choices button').all()){let b=await button.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44);}
  await open(page,'coastal-walk/#forest');await page.waitForFunction(()=>document.querySelector('#forward-marker')?.hasAttribute('data-bl-ui-world-anchor'),{},{timeout:20000});
  const marker=page.locator('#forward-marker'),before=await marker.boundingBox();assert.ok(before&&before.x+before.width/2<=viewport.width*.55);
  assert.equal(await page.locator('#back-marker small').textContent(),'↶');
  await open(page,'coastal-walk/#refuge-seuil');await page.waitForFunction(()=>document.querySelector('#branch-marker')?.hasAttribute('data-bl-ui-world-anchor'),{},{timeout:20000});
  const f=await page.locator('#forward-marker').boundingBox(),b=await page.locator('#branch-marker').boundingBox();assert.ok(f&&b&&f.x+f.width/2<b.x+b.width/2,'refuge door left, onward branch right');
  assert.ok((await page.locator('#forward-marker').getAttribute('href')).endsWith('#refuge'));
  assert.ok((await page.locator('#branch-marker').getAttribute('href')).endsWith('#gateway-seuil'));
  await ctx.close();
 }
 console.log('Shared immersive UI: portrait and landscape, idle reveal, dialogue preserved, four Porsa routes, forest anchors and actual refuge links.');
}finally{await browser.close()}
