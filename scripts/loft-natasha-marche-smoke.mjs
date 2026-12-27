import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const launch = {executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']};
const browser = await chromium.launch(launch);
async function verifyChristmas(scene){
 const decorated=scene.locator('#loft-christmas');
 await decorated.waitFor({state:'attached'});
 const props=await decorated.evaluate(async canvas=>{
  const original=document.querySelector('#decor');await original.decode();
  const context=canvas.getContext('2d');
  const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
  const raw=copy.getContext('2d');raw.drawImage(original,0,0);
  const a=context.getImageData(0,0,canvas.width,canvas.height).data;
  const b=raw.getImageData(0,0,canvas.width,canvas.height).data;
  let changed=0;
  for(let i=0;i<a.length;i+=16)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>15)changed++;
  const css=getComputedStyle(canvas);
  return {width:canvas.width,height:canvas.height,changed,fit:css.objectFit,position:css.objectPosition,events:css.pointerEvents,visibility:css.visibility};
 });
 assert.ok(props.width>=1500&&props.height>=800&&props.changed>30,'actual photograph with illuminated anchors');
 assert.equal(props.fit,'cover');assert.equal(props.position,'45% 50%');assert.equal(props.events,'none');
 return decorated;
}
async function test(width,height,reducedMotion='no-preference'){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion});
 try{
  await ctx.addInitScript(()=>{window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL='/test-feed';sessionStorage.setItem('blacklace-audio','off');Date.prototype.getHours=()=>14;Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;});
  await ctx.route('https://blacklace-sherlock.benoitlubert.workers.dev/**',r=>r.abort());
  await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal',night:false}}));
  await ctx.route('**/test-feed',route=>route.fulfill({json:{world:{cycle:78},residents:[{id:'natasha',place:'rotas',scene:'natasha-loft',occupation:'studio-session',available:true}],sceneProps:[{scene:'natasha-loft',kind:'frunch-letter',recipient:'natasha'},{scene:'natasha-loft',kind:'frunch-letter',recipient:'marty'}]}}));
  const page=await ctx.newPage(),errors=[];await page.clock.setFixedTime(new Date('2026-12-24T13:00:00Z'));
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'loft-natasha/',{waitUntil:'networkidle'});
  const festive=await verifyChristmas(page);
  assert.equal(await festive.isVisible(),true);
  if(reducedMotion!=='reduce'){
   const touch=await ctx.newCDPSession(page);
   for(const [type,xy] of [['touchStart',[width/2,height/2]],['touchMove',[width/2+45,height/2+22]],['touchEnd',null]]){
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{x:xy[0],y:xy[1]}]:[]});
   }
   await page.locator('body[data-loft-frame=true]').waitFor();
   assert.equal(new URL(page.url()).hash,'');
   assert.equal(await festive.isVisible(),false); // same canvas is now in the painter texture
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
  await page.waitForURL('**/#seuil');await page.locator('body[data-loft-stage="seuil"][data-loft-master]').waitFor();
  await page.locator('body[data-loft-stage=seuil]').waitFor();
  await verifyChristmas(page);
  assert.equal(await page.locator('#pause-walk').isHidden(),true);
  await page.locator('#forward').tap();
  await page.waitForURL('**/#interieur');await page.locator('body[data-loft-stage="interieur"][data-loft-master]').waitFor();
  await page.locator('body[data-loft-stage=interieur]').waitFor();
  await verifyChristmas(page);
  await page.locator('#figure[src$="lit-ses-notes.png"]').waitFor();
  const mail=page.getByRole('button',{name:'Examiner le courrier Frunch Drinks'});await mail.waitFor();
  const bounds=await mail.boundingBox();assert.ok(bounds&&bounds.width>=44&&bounds.height>=44&&bounds.x+bounds.width>0&&bounds.y+bounds.height>0);
  await mail.tap();const letter=page.getByRole('dialog',{name:'Courrier Frunch Drinks'});await letter.waitFor();
  assert.match(await letter.innerText(),/Natasha peut accepter, différer ou refuser/);assert.match(await letter.innerText(),/enveloppe scellée/);
  await letter.getByRole('button',{name:'Reposer les enveloppes'}).tap();await letter.waitFor({state:'hidden'});
  assert.equal(await page.locator('#loft-letter').isVisible(),true);
  await page.locator('[data-loft-topic=news]').tap();
  await page.locator('#figure[src$="accueille.png"]').waitFor();
  await page.locator('#conversation').getByRole('button',{name:'Répondre',exact:true}).tap();await page.locator('[data-loft-topic=studio]').tap();
  await page.locator('#figure[src$="au-micro.png"]').waitFor();

  await page.locator('#back').tap();
  await page.waitForURL('**/#retour-interieur');await page.locator('body[data-loft-stage="retour-interieur"][data-loft-master]').waitFor();
  await page.locator('body[data-loft-stage=retour-interieur][data-loft-heading=quai]').waitFor();
  await verifyChristmas(page);
  assert.equal(await mail.isHidden(),true);
  // A second turn at the same stop restores the desk, without walking backwards.
  await page.locator('#back').tap();await page.waitForURL('**/#interieur');await page.locator('body[data-loft-stage="interieur"][data-loft-master]').waitFor();
  await verifyChristmas(page);await mail.waitFor();
  await page.locator('#back').tap();await page.waitForURL('**/#retour-interieur');await page.locator('body[data-loft-stage="retour-interieur"][data-loft-master]').waitFor();
  await verifyChristmas(page);
  await page.locator('#forward').tap();
  await page.waitForURL('**/#retour-seuil');await page.locator('body[data-loft-stage="retour-seuil"][data-loft-master]').waitFor();
  await page.locator('body[data-loft-stage=retour-seuil][data-loft-heading=quai]').waitFor();
  await verifyChristmas(page);
  // Return-to-loft is a deliberate counter-view switch, never a reverse walk.
  await page.locator('#back').tap();
  await page.waitForURL('**/#seuil');await page.locator('body[data-loft-stage="seuil"][data-loft-master]').waitFor();await verifyChristmas(page);
  await page.locator('#back').tap();await page.waitForURL('**/#retour-seuil');await page.locator('body[data-loft-stage="retour-seuil"][data-loft-master]').waitFor();await verifyChristmas(page);
  await page.locator('#forward').tap();
  if(reducedMotion!=='reduce'){
    await page.locator('body[data-loft-stage=retour-quai][data-loft-heading=quai][data-loft-walking=true][data-loft-frame=true]').waitFor({timeout:30000});
    assert.equal(await page.locator('#forward').isHidden(),true);
    // Pause on the second leg: it must still be interruptible.
    await page.locator('#pause-walk').tap();
    await page.locator('#pause-walk[aria-label="Reprendre la marche"]').waitFor();
    await page.locator('#pause-walk').tap();
  }
  await page.locator('#scene[data-place=quai][data-walk=idle]').waitFor({timeout:45000});
  assert.equal(new URL(page.url()).searchParams.get('scene'),'quai');
  assert.equal(new URL(page.url()).searchParams.has('arrival'),false);
  assert.match(await page.locator('#decor').getAttribute('src'),/quai-jour\.webp$/);
  // A deliberate turn from the approach still stops at the independent counter-view.
  await page.goto(base+'loft-natasha/#approche');
  await page.locator('body[data-loft-stage=approche][data-loft-master]').waitFor();
  await page.locator('#back').tap();
  await page.waitForURL('**/#retour-quai');
  await page.locator('body[data-loft-stage=retour-quai][data-loft-walking=false][data-loft-master]').waitFor();
  await verifyChristmas(page);
  await page.locator('#back').tap();await page.waitForURL('**/#approche');await page.locator('body[data-loft-stage="approche"][data-loft-master]').waitFor();
  await verifyChristmas(page);
  assert.deepEqual(errors,[]);
  console.log(`Loft ${width}x${height} ${reducedMotion}: aller, retour et poses OK`);
 }finally{await ctx.close();}
}
async function shellSeason(month,day,expected){
 const ctx=await browser.newContext({viewport:{width:360,height:820},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 try{
  await ctx.addInitScript(({month,day})=>{Date.prototype.getHours=()=>14;Date.prototype.getMonth=()=>month;Date.prototype.getDate=()=>day;sessionStorage.setItem('blacklace-audio','off');},{month,day});
  await ctx.route('https://blacklace-sherlock.benoitlubert.workers.dev/**',r=>r.abort());
  await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal',night:false}}));
  const page=await ctx.newPage();await page.clock.setFixedTime(new Date('2026-12-24T13:00:00Z'));
  await page.goto(base+'island/?qa=1#petit-port-rotas%2F%3Fscene%3Dquai');
  const loft=page.frameLocator('#scene');
  await loft.locator('button[data-target="loft"]').waitFor();
  await page.locator('#enter').tap();
  await loft.locator('button[data-target="loft"]').press('Enter');
  await loft.locator('body[data-loft-stage=approche]').waitFor();
  if(expected){
   await verifyChristmas(loft);
   await loft.locator('#forward').tap();
   await loft.locator('body[data-loft-stage=seuil]').waitFor();
   await verifyChristmas(loft);
  }else{
   await loft.locator('#decor').evaluate(img=>img.decode());
   // advance to establish that preparation completed, not only the old photo load
   await loft.locator('#forward').tap();
   await loft.locator('body[data-loft-stage=seuil]').waitFor();
   await loft.locator('#decor').evaluate(img=>img.decode());
   assert.equal(await loft.locator('#loft-christmas').count(),0);
  }
  console.log(`Loft embarqué, ${day}/${month+1}: ${expected?'guirlandes intégrées':'hors saison'}`);
 }finally{await ctx.close();}
}
try{await Promise.all([test(393,800),test(800,360),test(393,800,'reduce')]);await shellSeason(0,6,true);await shellSeason(0,7,false);}
finally{await browser.close();}
