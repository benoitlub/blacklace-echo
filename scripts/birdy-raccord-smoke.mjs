import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
try {
 for(const [name,viewport,night,embedded] of [
  ['portrait',{width:393,height:851},false,false],
  ['paysage',{width:820,height:360},true,true]
 ]){
  const ctx=await browser.newContext({viewport,hasTouch:true,reducedMotion:'reduce'});
  await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},night?23:12);
  await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:night?'phase-signal':'phase-pause',night}}));
  await ctx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  const page=await ctx.newPage(),errors=[],files=new Map();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>files.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
  await page.goto(base+(embedded?'island/#'+encodeURIComponent('coastal-walk/#coast'):'coastal-walk/#coast'));
  const scene=embedded?page.frameLocator('#scene'):page;
  const enter=page.locator('#enter');
  if(embedded&&await enter.isVisible())await enter.tap();
  const birdy=scene.getByRole('link',{name:'Café Birdy',exact:true});
  for(const candidate of [birdy,scene.getByRole('link',{name:'Vers Rotas par les maisons',exact:true}),scene.locator('#forward-marker')]){
   await candidate.waitFor();
   const target=await candidate.evaluate(el=>{const r=el.getBoundingClientRect();return {hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),h:r.height};});
   assert.ok(target.hit&&target.h>=44,'each path has its own usable target');
  }
  await birdy.tap();
  await scene.locator('html[data-birdy-phase="'+(night?'night':'day')+'"]').waitFor({state:'attached'});
  await scene.locator('#deck[data-art="ready"]').waitFor();
  assert.equal(files.get('vers-birdy-'+(night?'nuit':'jour')+'.webp'),200);
  assert.equal(await scene.getByRole('button',{name:'Demi-tour',exact:true}).isVisible(),true);
  await scene.locator('#walk-continue').tap();
  await scene.locator('#deck[data-art="ready"]').waitFor();
  await scene.locator('#walk-continue').tap();
  const table=scene.locator(night?'#soiree:not([hidden])':'#terrasse:not([hidden])');
  const dock=table.locator(night?'.nightTalk':'#conversation');
  await dock.waitFor();
  const box=await dock.boundingBox(); assert.ok(box.height<=viewport.height*.43,'discussion does not blanket the décor');
  assert.equal(await table.getByRole('button',{name:/swing/i}).count(),0);
  assert.equal(await scene.locator('#sound').getAttribute('aria-pressed'),'false','muted arrival stays muted');
  const choices=table.locator(night?'#nightChoices button':'#choices button');
  const next=table.locator(night?'#answer-next':'#speech-next');
  for(let n=0;n<8&&await next.isVisible();n++)await next.tap();
  assert.ok((await choices.count())>=2,'Birdy presents usable authored replies');
  await choices.first().tap();
  await table.getByRole('link',{name:'Redescendre',exact:true}).tap();
  const returnImage=page.waitForResponse(r=>new URL(r.url()).pathname.endsWith('/vers-sentier-'+(night?'nuit':'jour')+'.webp'));
  await scene.locator('#walk-continue').tap();
  assert.equal((await returnImage).status(),200);
  await scene.locator('#deck[data-art="ready"]').waitFor();
  await scene.locator('#walk-continue').tap();
  await scene.locator('#world[data-scene="coast"]').waitFor();
  assert.equal(await birdy.isVisible(),true);
  assert.deepEqual(errors,[]);
  console.log('PASS Birdy',name,'vraies marches et retour, réponses sans menu, son respecté');
  await ctx.close();
 }
} finally { await browser.close(); }
