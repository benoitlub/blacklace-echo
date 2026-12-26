import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {mkdir} from 'node:fs/promises';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const intersects=(a,b)=>a&&b&&a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+b.height&&b.y<a.y+a.height;
await mkdir('artifacts',{recursive:true});
try {
 for(const [name,viewport,night,embedded] of [
  ['portrait-jour',{width:360,height:820},false,false],
  ['portrait-nuit',{width:360,height:820},true,true],
  ['paysage-jour',{width:820,height:360},false,true],
  ['paysage-nuit',{width:820,height:360},true,false]
 ]){
  const ctx=await browser.newContext({viewport,hasTouch:true,reducedMotion:'reduce'});
  await ctx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;sessionStorage.setItem('blacklace-audio','off');},night?23:12);
  await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:night?'phase-signal':'phase-pause',night}}));
  await ctx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[],residents:[{id:'marie-jeanne',place:'port',scene:'marie-jeanne-booth',occupation:'welcome',available:true}]}}));
  const page=await ctx.newPage(),errors=[],files=new Map();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>files.set(new URL(r.url()).pathname.split('/').pop(),r.status()));
  await page.goto(base+(embedded?'port/':'coastal-walk/#coast'));
  const scene=embedded?page.frameLocator('#scene'):page;
  if(embedded){
   await scene.locator('#arrival-intro').tap();
   await scene.locator('#enter-without-camera').tap();
   await scene.getByRole('button',{name:'Marcher vers la guérite →'}).tap();
   await scene.locator('#mj-exterior').waitFor();
   if(night) await scene.locator('#port[data-night-art-ready="true"]').waitFor();
   await scene.locator('#mj-door').tap();
   await scene.locator(viewport.width>viewport.height?'#ring-mj':'#talk-mj').tap();
   await scene.locator('#close-mj').tap();
   await scene.locator('#leave-kiosk').tap();
   await scene.locator('#mj-exterior-explore').tap();
   assert.equal(await scene.locator('.landmark[data-place="coast"]').count(),0);
   await scene.locator('[data-place="roundabout"]').tap();
    await scene.locator('#porsa[data-place=quai][data-walk=idle]').waitFor();
    await scene.locator('[data-target=rond]').tap();
    await scene.locator('#porsa[data-place=rond][data-walk=idle]').waitFor();
    await scene.locator('[data-target=rotas]').tap();
   await scene.locator('.rotas-visit').waitFor();
   await page.evaluate(()=>window.blacklaceImmersion.navigate('map?place=rotas&room=cote'));
   await scene.getByRole('link',{name:'Longer les maisons blanches ↗',exact:true}).tap();
   await scene.getByRole('link',{name:/Découvrir la baie/}).tap();
    await scene.getByRole('link',{name:/Suivre le sentier/}).tap();
   await scene.locator('#world[data-scene="coast"]').waitFor();
  }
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
  const box=await dock.boundingBox(); assert.ok(box.height<=viewport.height*.47,'discussion does not blanket the décor');
  assert.equal(await table.getByRole('button',{name:/swing/i}).count(),0);
  assert.equal(await scene.locator('#sound').getAttribute('aria-pressed'),'false','muted arrival stays muted');
  const choices=table.locator(night?'#nightChoices button':'#choices button');
  const next=table.locator(night?'#answer-next':'#speech-next');
  for(let n=0;n<8&&await next.isVisible();n++)await next.tap();
  assert.ok((await choices.count())>=2,'Birdy presents usable authored replies');
  const sceneArt=table.locator(night?'#eveningPose':'.frame');
  const art=await sceneArt.boundingBox();
  assert.ok(art&&art.width>0&&art.height>=viewport.height*.70,'Birdy stays substantially in view');
  const painted=await table.evaluate((el,isNight)=>{
   const image=isNight?el:el.querySelector('#tablePhoto');
   const bg=getComputedStyle(image).backgroundImage;
   return bg.includes(isNight?'nuit.webp':'manche') && (!isNight
    ? getComputedStyle(el.querySelector('.frame'),'::before').backgroundImage==='none'
    : true);
  },night);
  assert.ok(painted,'the scene uses one continuous real art plate, not a duplicated background');
  if(!night)assert.ok(art.width>=viewport.width-1&&art.height>=viewport.height-1,'day art fills the frame');
  if(embedded){
   assert.equal(await page.locator('#sound').isHidden(),true,'no duplicate shell audio');
   const full=await page.locator('#full').boundingBox();
   const sound=await scene.locator('header #sound').boundingBox();
   assert.ok(full&&sound&&!intersects(full,sound),'fullscreen and café audio do not overlap');
   const bag=await page.locator('#island-bag').boundingBox();
   const answer=await choices.first().boundingBox();
   assert.ok(bag&&answer&&!intersects(bag,answer),'pocket does not cover the first answer');
   assert.ok(!intersects(bag,box),'pocket is outside the dialogue dock');
   await page.locator('#island-bag').tap();
   await page.getByRole('button',{name:'Fermer',exact:true}).tap();
  }
  await page.screenshot({path:'artifacts/birdy-'+name+'.png',animations:'disabled'});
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
