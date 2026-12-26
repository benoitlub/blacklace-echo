import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const launchOptions={headless:true,args:['--no-sandbox']};
if(process.env.CHROMIUM_PATH)launchOptions.executablePath=process.env.CHROMIUM_PATH;
const browser=await chromium.launch(launchOptions);
try{
 for(const [name,viewport,reducedMotion] of [['portrait',{width:393,height:851},'no-preference'],['paysage',{width:851,height:393},'reduce']]){
  const cx=await browser.newContext({viewport,reducedMotion,isMobile:true,hasTouch:true});
  await cx.addInitScript(()=>localStorage.setItem('blacklace-audio','off'));
  const p=await cx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const scene=(id)=>p.locator('#world[data-scene="'+id+'"]');
  async function wait(id){
   await scene(id).waitFor();
   await scene(id).locator('.layer[data-layer="far"]:not([hidden])').waitFor();
   if(id!=='sator')assert.equal(await p.locator('#film-walk').isVisible(),false);
  }
  await p.goto(base+'coastal-walk/#mangrove');
  await wait('mangrove');
  await p.getByRole('link',{name:'Sous les racines',exact:true}).tap();
  await wait('mangrove-inner');
  if(reducedMotion==='reduce')assert.equal(await p.locator('#walk-surface').evaluate(x=>x.classList.contains('visible')),false);
  else await p.locator('#walk-surface.visible').waitFor();

  // The return is real and doesn't copy the branch into the main atlas.
  await p.locator('#back-marker').tap();
  await wait('mangrove');
  await p.locator('#branch-marker').tap();
  await wait('mangrove-inner');
  await p.locator('#forward-marker').tap();
  await wait('sator-hidden');
  await p.locator('#back-marker').tap();
  await wait('mangrove-inner');
  await p.locator('#forward-marker').tap();
  await wait('sator-hidden');
  await p.locator('#forward-marker').tap();
  await wait('sator');
  assert.equal(await p.locator('#steps a[href="#sator-hidden"]').count(),0);
  await p.goto(base+'coastal-walk/#mangrove-inner');
  await wait('mangrove-inner');
  const cdp=await cx.newCDPSession(p);
  const xStart=Math.round(viewport.width*.16), y=Math.round(viewport.height*.65);
  const swipedHash=new URL(p.url()).hash;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:xStart,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:xStart+100,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:xStart+160,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(new URL(p.url()).hash,swipedHash,'one-finger drag stays on the same scene');
  assert.ok(await p.locator('#stage').evaluate(s=>Number(s.style.getPropertyValue('--x'))>.08),'finger drag changes the view');
  await cdp.detach();
  assert.deepEqual(errors,[]);
  console.log('PASS détour '+name+' : mangrove ↔ palétuviers ↔ second dolmen → première clairière, avec retour');
  await cx.close();
 }

 for(const [phase,viewport] of [['day',{width:851,height:393}],['night',{width:851,height:393}],['day',{width:393,height:851}],['night',{width:393,height:851}]]){
  const cx=await browser.newContext({viewport,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  await cx.addInitScript(hour=>{Date.prototype.getHours=()=>hour;localStorage.setItem('blacklace-audio','off');
    localStorage.setItem('blacklace.finds.v1',JSON.stringify({smoke:{name:'Mycélium test',kind:'mushroom',scene:'test'}}));}, phase==='day'?12:23);
  await cx.route('**/api/aloisia/ambience',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:phase==='night'}}));
  await cx.route('**/api/sherlock/public-feed',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{entries:[]}}));
  const p=await cx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const wait=async(id,asset=id)=>{const world=p.locator('#world[data-scene="'+id+'"]');await world.waitFor();
   const far=world.locator('img[data-layer="far"]:not([hidden])');await far.waitFor();await far.evaluate(i=>i.decode());
   assert.ok((await far.getAttribute('src')).endsWith('/'+asset+'/'+phase+'/master.webp'));
   return world;};
  await p.goto(base+'coastal-walk/?halte=1#mushroom-garden');await wait('mushroom-garden');
  await p.locator('#branch-marker').tap();await wait('moscovium-terraces');
  if(viewport.width>viewport.height){
    const touch=p.locator('#terrace-touch-mushroom');await touch.waitFor({state:'visible'});await touch.tap();
    await p.locator('#stage[data-mushroom-touch="active"]').waitFor();await p.locator('#terrace-mushroom-fx:not([hidden])').waitFor();
    await p.locator('#island-bag').tap();await p.getByRole('button',{name:'Manger · Mycélium test',exact:true}).tap();
    await p.locator('#world[data-terrace-vision="on"]').waitFor();await p.locator('#terrace-foliage-vision:not([hidden])').waitFor();
    await p.waitForFunction(()=>getComputedStyle(document.querySelector('#world img[data-layer="far"]')).filter==='none');
    assert.equal(await p.locator('#world img[data-layer="far"]').evaluate(el=>getComputedStyle(el).filter),'none');
  }
  await p.locator('#forward-marker').tap();await wait('moscovium-lower','moscovium-terraces');
  await p.locator('#back-marker').tap();await wait('moscovium-terraces');
  await p.locator('#forward-marker').tap();await wait('moscovium-lower','moscovium-terraces');
  await p.locator('#forward-marker').tap();await wait('moscovium-return');
  await p.locator('#forward-marker').tap();await wait('mushroom-garden');
  assert.equal(await p.locator('#steps a[href="#moscovium-terraces"]').count(),0);
  await p.goto(base+'coastal-walk/?halte=1#forest');
  await p.locator('#world[data-scene=forest]').waitFor();await p.locator('#forward-marker').tap();
  async function threshold(id){const world=p.locator('#world[data-scene="'+id+'"][data-forest-ready=true]');await world.waitFor();const imgs=world.locator('.forest-threshold-stack img.forest-depth');assert.equal(await imgs.count(),5);for(const img of await imgs.all()){await img.evaluate(i=>i.decode());assert.ok((await img.getAttribute('src')).includes('/'+id+'/'+phase+'/'));}assert.equal(await world.locator('svg .forest-light').count()>0,true);assert.equal(await world.locator('svg .forest-water').count(),1);assert.equal(await p.locator('.bl-inline-refuge:not([hidden])').count(),0);}
  await threshold('refuge-seuil');await p.locator('#forward-marker').tap();await p.locator('#world[data-scene=refuge]').waitFor();assert.equal(await p.locator('#forward-marker').isVisible(),false);await p.locator('#back-marker').tap();await threshold('refuge-seuil');await p.locator('#branch-marker').tap();await threshold('gateway-seuil');await p.locator('#forward-marker').tap();await p.locator('#world[data-scene=gateway]').waitFor();assert.equal(await p.locator('#forward-marker').isVisible(),false);await p.locator('#back-marker').tap();await threshold('gateway-seuil');await p.locator('#branch-marker').tap();await p.locator('#world[data-scene=waterfall]').waitFor();
  assert.equal(await p.locator('#back-marker').getAttribute('href'),'#gateway-seuil');
  await p.locator('#back-marker').tap();await threshold('gateway-seuil');
  assert.equal(await p.locator('#steps a[href="#cave"], a[href="#underwater-cave"], a[href*="grotte-splat"]').count(),0);
  await p.goto(base+'coastal-walk/?halte=1#cave');await threshold('gateway-seuil');assert.ok(p.url().endsWith('#gateway-seuil'));
  await p.evaluate(()=>localStorage.setItem('blacklace.passages.v1', JSON.stringify({'underwater-cave':true})));
  await p.goto(base+'coastal-walk/?halte=1#underwater-cave');await p.locator('#world[data-scene=waterfall]').waitFor();assert.ok(p.url().endsWith('#waterfall'));
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('blacklace.passages.v1'))['underwater-cave']),true);
  assert.deepEqual(errors,[]);
  console.log('PASS terraces '+phase+' '+viewport.width+'×'+viewport.height+': route, return, genuine artwork, touch and foliage in landscape');
  await cx.close();
 }
}finally{await browser.close();}
