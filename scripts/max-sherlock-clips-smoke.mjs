import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const cors={'access-control-allow-origin':'*'};
const rows=[
 {id:'max',place:'max',available:true,occupation:'cocktails'},
 {id:'marty',place:'max',available:true,occupation:'chat'},
 {id:'natasha',place:'max',available:true,occupation:'chat'},
];
try{
 for(const [w,h] of [[393,851],[851,393]]){
  const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  let residents=rows,offline=false;
  await context.route('**/api/sherlock/public-feed',r=>offline?r.fulfill({status:503,headers:cors}):r.fulfill({json:{world:{hour:16,feuch:0},residents,entries:[],dialogues:[],signals:[]},headers:cors}));
  await context.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-feuch',night:false},headers:cors}));
  await context.route('**/api/sherlock/visitor-count',r=>r.abort());
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'map?place=max');
  const dock=page.getByRole('region',{name:'Dialogue du lieu'});
  const people=dock.getByRole('combobox',{name:'Avec qui parler'});
  await people.locator('option[value="max"]').waitFor({state:'attached'});
  await people.selectOption('marty');
  const portrait=dock.locator('.bl-inline-portrait');
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Marty');
  await people.selectOption('natasha');
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Natasha');
  await people.selectOption('max');
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Max');
  await dock.getByRole('button',{name:'Voir la préparation'}).click();
  const clip=page.locator('.max-encounter-clip');
  await clip.waitFor();
  await page.waitForFunction(()=>{const v=document.querySelector('.max-encounter-clip');return v?.readyState>=2&&v.currentTime>0;});
  assert.equal(await clip.getAttribute('aria-label'),'Max prépare un cocktail');
  // Sherlock moves Max elsewhere: no voice, portrait or Max video remaining.
  residents=rows.map(r=>r.id==='max'?{...r,place:'rotas'}:r);
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await clip.waitFor({state:'detached'});
  assert.equal(await dock.getByRole('button',{name:'Voir la préparation'}).count(),0);
  assert.equal(await people.locator('option[value="max"]').count(),0);
  assert.notEqual(await portrait.getAttribute('alt'),'Max');
  assert.equal(await dock.getByRole('textbox').count(),1);
  // A rest state is also unavailable even at the bar.
  residents=[{...rows[0],occupation:'rest'}];
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await dock.getByText('Personne à qui parler ici pour le moment.').waitFor();
  assert.equal(await portrait.count(),0);
  await dock.getByRole('button',{name:'Voir les cocktails'}).click();
  await page.getByRole('button',{name:'Observer les agrumes'}).click();
  await clip.waitFor();await page.waitForFunction(()=>{const v=document.querySelector('.max-encounter-clip');return v?.readyState>=2&&v.currentTime>0;});
  await page.getByRole('button',{name:'Retour au décor'}).click();
  await clip.waitFor({state:'detached'});
  // Restore Max, then lose the feed while his clip is playing.
  residents=[rows[0]];
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await dock.getByRole('button',{name:'Voir la préparation'}).click();
  await clip.waitFor();
  offline=true;
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await clip.waitFor({state:'detached'});
  await dock.getByText('Personne à qui parler ici pour le moment.').waitFor();
  assert.equal(await portrait.count(),0);
  assert.equal(await dock.getByRole('textbox').count(),0);
  await dock.getByRole('button',{name:'Voir les cocktails'}).click();
  await page.getByRole('button',{name:'Observer le verre lumineux'}).click();
  await clip.waitFor();await page.waitForFunction(()=>{const v=document.querySelector('.max-encounter-clip');return v?.readyState>=2&&v.currentTime>0;});
  await page.getByRole('button',{name:'Retour au décor'}).click();
  await clip.waitFor({state:'detached'});
  assert.equal(await page.locator('.max-world--bar').count(),1);
  offline=false;residents=rows;
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await page.getByRole('button',{name:'S’installer au comptoir'}).click();
  await page.locator('.max-world--comptoir img.max-master[src$="/bar-comptoir-ancien.webp"]').evaluate(img=>img.decode());
  await page.getByRole('button',{name:'S’asseoir avec Marty'}).waitFor();
  assert.equal(await portrait.count(),0,'no unsolicited portrait in encounter view');
  await page.getByRole('button',{name:'S’asseoir avec Marty'}).click();
  await portrait.evaluate(img=>img.decode());
  assert.equal(await portrait.getAttribute('alt'),'Marty');
  residents=rows.filter(r=>r.id!=='marty');
  await page.evaluate(()=>window.dispatchEvent(new Event('hashchange')));
  await portrait.waitFor({state:'detached'});
  assert.equal(await page.getByRole('button',{name:'S’asseoir avec Marty'}).count(),0);
  await page.getByRole('button',{name:'← Retour au comptoir'}).click();
  await page.locator('.max-world--bar').waitFor();
  assert.deepEqual(errors,[]);
  console.log(`PASS ${w}×${h}: trois portraits autorisés, vidéo Max retirée lors du départ/absence, deux clips indépendants et bar accessible sans Sherlock.`);
  await context.close();
 }
 // Check the seasonal decoration through the same embedded entrance and
 // in actual portrait/landscape, with a different night/day fixture.
 for(const [w,h,month,date,hour,reduced,expected] of [
   [360,820,11,21,14,'reduce',true],
   [851,393,0,6,22,'no-preference',true],
   [360,820,0,7,14,'reduce',false],
   [851,393,11,20,22,'no-preference',false],
 ]){
   const context=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true,reducedMotion:reduced});
   await context.addInitScript(({month,date,hour})=>{Date.prototype.getMonth=()=>month;Date.prototype.getDate=()=>date;Date.prototype.getHours=()=>hour;},{month,date,hour});
   await context.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{world:{hour,feuch:0},residents:rows,entries:[],dialogues:[],signals:[]},headers:cors}));
   await context.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal',night:hour>=19},headers:cors}));
   await context.route('**/api/sherlock/visitor-count',r=>r.abort());
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'island/?qa=1#'+encodeURIComponent('map?place=max'));
   const frame=page.frameLocator('#scene');
   await frame.locator('.max-world--bar').waitFor();
   await page.locator('#enter').tap();
   await frame.locator('.max-master').evaluate(img=>img.decode());
   const deco=frame.locator('.max-noel-registration'), world=frame.locator('.max-world--bar');
   assert.equal(await deco.count(),expected?1:0);
   if(expected){
     const geometry=await deco.evaluate(el=>{
       const panel=el.parentElement.getBoundingClientRect(),box=el.getBoundingClientRect(), ratio=1672/941;
       const portrait=matchMedia('(orientation:portrait)').matches;
       const size=portrait?Math.max(panel.width,panel.height*ratio):Math.min(panel.width,panel.height*ratio);
       return {width:box.width,height:box.height,size,ratio,disabled:getComputedStyle(el).pointerEvents,
         night:el.closest('.max-world').dataset.aloisiaNight,
         animation:getComputedStyle(el.querySelector('.max-noel-bulb')).animationName,
         stars:el.querySelectorAll('.max-noel-star').length,
         sameDepth:getComputedStyle(el).getPropertyValue('--max-plane-depth')===getComputedStyle(el.previousElementSibling).getPropertyValue('--max-plane-depth')};
     });
     assert.ok(Math.abs(geometry.width-geometry.size)<2&&Math.abs(geometry.height-geometry.size/geometry.ratio)<2,JSON.stringify(geometry));
     assert.equal(geometry.disabled,'none');
     assert.equal(geometry.stars,5);
     assert.equal(geometry.sameDepth,true);
     await world.waitFor();
     if(reduced==='reduce')assert.equal(geometry.animation,'none');
     // Night comes from the same authoritative ambient stage already used here.
     await frame.locator('.max-world[data-aloisia-night="'+String(hour>=19)+'"]').waitFor({state:'attached'});
     await frame.getByRole('button',{name:'Bar côté plage →'}).tap();
     await frame.locator('.max-world--plage').waitFor();
     assert.equal(await deco.count(),0,'no garland projected over beach art');
     await frame.getByRole('button',{name:'← Retour au comptoir'}).tap();
     await deco.waitFor();
     const dock=frame.getByRole('region',{name:'Dialogue du lieu'});
     await dock.getByRole('button',{name:'Voir les cocktails'}).tap();
     await frame.getByRole('button',{name:'Observer les agrumes'}).waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log('PASS Noël Max Liberty '+w+'×'+h+' '+(expected?'guirlande et parcours':'hors saison'));
   await context.close();
 }
}finally{await browser.close();}
